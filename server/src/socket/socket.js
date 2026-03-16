const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const { get, run, all } = require("../config/db");

const JWT_SECRET = process.env.JWT_SECRET || "your_super_secure_jwt_secret_key";

// Store connected users
const connectedUsers = new Map(); // userId -> socketId
const userSockets = new Map(); // socketId -> userId

function socketHandler(server) {
  const io = new Server(server, {
    cors: {
      origin: process.env.NODE_ENV === "production" 
        ? false 
        : ["http://localhost:5173", "http://localhost:3000"],
      credentials: true
    }
  });

  // Authentication middleware
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      
      if (!token) {
        return next(new Error("Authentication required"));
      }

      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await get(
        "SELECT id, username, email, avatar_url FROM users WHERE id = ?",
        [decoded.userId]
      );

      if (!user) {
        return next(new Error("User not found"));
      }

      socket.user = user;
      next();
    } catch (error) {
      if (error.name === "JsonWebTokenError") {
        return next(new Error("Invalid token"));
      }
      if (error.name === "TokenExpiredError") {
        return next(new Error("Token expired"));
      }
      next(error);
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user.id;
    console.log(`User connected: ${socket.user.username} (${userId})`);

    // Store connection
    connectedUsers.set(userId, socket.id);
    userSockets.set(socket.id, userId);

    // Update user status to online
    run("UPDATE users SET status = 'online' WHERE id = ?", [userId]);

    // Broadcast user online status to contacts
    socket.broadcast.emit("user_online", {
      userId: userId,
      username: socket.user.username,
      status: "online"
    });

    // Send current online users to the connected user
    const onlineUsers = Array.from(connectedUsers.keys());
    socket.emit("online_users", onlineUsers);

    // Join personal room for direct messages
    socket.join(`user:${userId}`);

    // Handle joining a chat room
    socket.on("join_room", async (data) => {
      try {
        const { type, id } = data;

        if (type === "user") {
          // Create a unique room for 1-to-1 chat
          const roomId = [userId, id].sort().join("_");
          socket.join(`chat:${roomId}`);
          console.log(`User ${userId} joined chat room: chat:${roomId}`);
        } else if (type === "group") {
          // Check if user is a member of the group
          const membership = await get(
            "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
            [id, userId]
          );

          if (membership) {
            socket.join(`group:${id}`);
            console.log(`User ${userId} joined group room: group:${id}`);
          } else {
            socket.emit("error", { message: "Not a member of this group" });
          }
        }
      } catch (error) {
        console.error("Join room error:", error);
        socket.emit("error", { message: "Failed to join room" });
      }
    });

    // Handle leaving a chat room
    socket.on("leave_room", (data) => {
      try {
        const { type, id } = data;

        if (type === "user") {
          const roomId = [userId, id].sort().join("_");
          socket.leave(`chat:${roomId}`);
          console.log(`User ${userId} left chat room: chat:${roomId}`);
        } else if (type === "group") {
          socket.leave(`group:${id}`);
          console.log(`User ${userId} left group room: group:${id}`);
        }
      } catch (error) {
        console.error("Leave room error:", error);
      }
    });

    // Handle sending message
    socket.on("send_message", async (data) => {
      try {
        const { receiverId, groupId, message, type = "text", fileUrl, fileName, fileSize } = data;

        let result;
        let messageData;

        if (receiverId) {
          // 1-to-1 message
          result = await run(
            `INSERT INTO messages (sender_id, receiver_id, message, type, file_url, file_name, file_size) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, receiverId, message, type, fileUrl || null, fileName || null, fileSize || null]
          );

          // Get the created message with sender info
          messageData = await get(
            `SELECT m.*, s.username as sender_username, s.avatar_url as sender_avatar
             FROM messages m
             JOIN users s ON m.sender_id = s.id
             WHERE m.id = ?`,
            [result.id]
          );

          // Send to the specific room (excluding sender to avoid duplicates)
          const roomId = [userId, receiverId].sort().join("_");
          socket.to(`chat:${roomId}`).emit("receive_message", messageData);
          
          // Send confirmation to sender with the real message data
          socket.emit("message_sent", {
            messageId: result.id,
            tempId: data.tempId,
            message: messageData
          });

          // Also send to receiver's personal room if they're online
          const receiverSocketId = connectedUsers.get(receiverId);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("new_message_notification", {
              message: messageData,
              sender: {
                id: userId,
                username: socket.user.username
              }
            });
          }
        } else if (groupId) {
          // Group message
          const membership = await get(
            "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
            [groupId, userId]
          );

          if (!membership) {
            socket.emit("error", { message: "Not a member of this group" });
            return;
          }

          result = await run(
            `INSERT INTO messages (sender_id, group_id, message, type, file_url, file_name, file_size) 
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [userId, groupId, message, type, fileUrl || null, fileName || null, fileSize || null]
          );

          // Get the created message with sender info
          messageData = await get(
            `SELECT m.*, s.username as sender_username, s.avatar_url as sender_avatar
             FROM messages m
             JOIN users s ON m.sender_id = s.id
             WHERE m.id = ?`,
            [result.id]
          );

          // Broadcast to all members in the group room
          io.to(`group:${groupId}`).emit("receive_message", messageData);
        }

        // Acknowledge message sent
        socket.emit("message_sent", {
          messageId: result.id,
          tempId: data.tempId // Client-side temporary ID for matching
        });

      } catch (error) {
        console.error("Send message error:", error);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // Handle typing indicator
    socket.on("typing", async (data) => {
      try {
        const { type, id, isTyping } = data;

        if (type === "user") {
          const roomId = [userId, id].sort().join("_");
          socket.to(`chat:${roomId}`).emit("user_typing", {
            userId: userId,
            username: socket.user.username,
            isTyping
          });

          // Also emit to receiver's personal room
          const receiverSocketId = connectedUsers.get(id);
          if (receiverSocketId) {
            io.to(receiverSocketId).emit("user_typing", {
              userId: userId,
              username: socket.user.username,
              isTyping
            });
          }
        } else if (type === "group") {
          socket.to(`group:${id}`).emit("user_typing", {
            userId: userId,
            username: socket.user.username,
            isTyping
          });
        }
      } catch (error) {
        console.error("Typing indicator error:", error);
      }
    });

    // Handle message status updates
    socket.on("message_status", async (data) => {
      try {
        const { messageId, status } = data;

        // Update message status in database
        await run(
          "UPDATE messages SET status = ? WHERE id = ?",
          [status, messageId]
        );

        // Get message details
        const message = await get(
          "SELECT sender_id, receiver_id, group_id FROM messages WHERE id = ?",
          [messageId]
        );

        if (message) {
          // Notify sender about status update
          const senderSocketId = connectedUsers.get(message.sender_id);
          if (senderSocketId) {
            io.to(senderSocketId).emit("message_status_update", {
              messageId,
              status
            });
          }
        }
      } catch (error) {
        console.error("Message status update error:", error);
      }
    });

    // Handle message read receipt
    socket.on("mark_read", async (data) => {
      try {
        const { senderId, groupId } = data;

        if (senderId) {
          // Mark all messages from sender as read
          await run(
            `UPDATE messages SET status = 'read' 
             WHERE sender_id = ? AND receiver_id = ? AND status != 'read'`,
            [senderId, userId]
          );

          // Notify sender
          const senderSocketId = connectedUsers.get(senderId);
          if (senderSocketId) {
            io.to(senderSocketId).emit("messages_read", {
              by: userId,
              timestamp: new Date().toISOString()
            });
          }
        } else if (groupId) {
          // For group messages, we might want to track individual read receipts
          // For simplicity, we'll just broadcast to the group
          socket.to(`group:${groupId}`).emit("messages_read", {
            by: userId,
            groupId,
            timestamp: new Date().toISOString()
          });
        }
      } catch (error) {
        console.error("Mark read error:", error);
      }
    });

    // Handle disconnect
    socket.on("disconnect", async () => {
      console.log(`User disconnected: ${socket.user.username} (${userId})`);

      // Remove from connected users
      connectedUsers.delete(userId);
      userSockets.delete(socket.id);

      // Update user status and last seen
      await run(
        "UPDATE users SET status = 'offline', last_seen = CURRENT_TIMESTAMP WHERE id = ?",
        [userId]
      );

      // Broadcast user offline status
      socket.broadcast.emit("user_offline", {
        userId: userId,
        username: socket.user.username,
        status: "offline",
        lastSeen: new Date().toISOString()
      });
    });
  });

  return io;
}

// Helper function to get connected users
function getConnectedUsers() {
  return Array.from(connectedUsers.keys());
}

// Helper function to check if user is online
function isUserOnline(userId) {
  return connectedUsers.has(userId);
}

// Helper function to get user's socket ID
function getUserSocketId(userId) {
  return connectedUsers.get(userId);
}

module.exports = socketHandler;
module.exports.getConnectedUsers = getConnectedUsers;
module.exports.isUserOnline = isUserOnline;
module.exports.getUserSocketId = getUserSocketId;
