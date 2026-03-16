const express = require("express");
const { body, param, validationResult } = require("express-validator");
const path = require("path");
const fs = require("fs");
const { get, all, run } = require("../config/db");
const { authenticateToken } = require("../middleware/auth.middleware");
const upload = require("../utils/upload");

const router = express.Router();

// Validation middleware
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        message: "Validation failed",
        statusCode: 400,
        details: errors.array()
      }
    });
  }
  next();
};

// Get messages for a chat (1-to-1 or group)
router.get("/:chatId", authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;
    const chatId = parseInt(req.params.chatId);
    const { type = "user", limit = 50, offset = 0 } = req.query;

    let messages;

    if (type === "user") {
      // Get 1-to-1 messages
      messages = await all(
        `SELECT m.*, 
                s.username as sender_username, s.avatar_url as sender_avatar,
                r.username as receiver_username
         FROM messages m
         JOIN users s ON m.sender_id = s.id
         LEFT JOIN users r ON m.receiver_id = r.id
         WHERE (m.sender_id = ? AND m.receiver_id = ?) 
            OR (m.sender_id = ? AND m.receiver_id = ?)
         ORDER BY m.created_at DESC
         LIMIT ? OFFSET ?`,
        [userId, chatId, chatId, userId, parseInt(limit), parseInt(offset)]
      );
    } else if (type === "group") {
      // Get group messages
      // First check if user is a member of the group
      const membership = await get(
        "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
        [chatId, userId]
      );

      if (!membership) {
        return res.status(403).json({
          success: false,
          error: {
            message: "You are not a member of this group",
            statusCode: 403
          }
        });
      }

      messages = await all(
        `SELECT m.*, 
                s.username as sender_username, s.avatar_url as sender_avatar
         FROM messages m
         JOIN users s ON m.sender_id = s.id
         WHERE m.group_id = ?
         ORDER BY m.created_at DESC
         LIMIT ? OFFSET ?`,
        [chatId, parseInt(limit), parseInt(offset)]
      );
    } else {
      return res.status(400).json({
        success: false,
        error: {
          message: "Invalid chat type",
          statusCode: 400
        }
      });
    }

    // Reverse to get chronological order
    messages.reverse();

    res.json({
      success: true,
      data: {
        messages
      }
    });
  } catch (error) {
    next(error);
  }
});

// Send text message
router.post(
  "/send",
  authenticateToken,
  [
    body("receiverId").optional().isInt().withMessage("Invalid receiver ID"),
    body("groupId").optional().isInt().withMessage("Invalid group ID"),
    body("message").trim().notEmpty().withMessage("Message is required")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const senderId = req.user.id;
      const { receiverId, groupId, message } = req.body;

      // Validate that either receiverId or groupId is provided, but not both
      if ((!receiverId && !groupId) || (receiverId && groupId)) {
        return res.status(400).json({
          success: false,
          error: {
            message: "Provide either receiverId or groupId, not both",
            statusCode: 400
          }
        });
      }

      let result;

      if (receiverId) {
        // 1-to-1 message
        result = await run(
          `INSERT INTO messages (sender_id, receiver_id, message, type) 
           VALUES (?, ?, ?, 'text')`,
          [senderId, receiverId, message]
        );
      } else {
        // Group message
        // Check if user is a member of the group
        const membership = await get(
          "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
          [groupId, senderId]
        );

        if (!membership) {
          return res.status(403).json({
            success: false,
            error: {
              message: "You are not a member of this group",
              statusCode: 403
            }
          });
        }

        result = await run(
          `INSERT INTO messages (sender_id, group_id, message, type) 
           VALUES (?, ?, ?, 'text')`,
          [senderId, groupId, message]
        );
      }

      // Get the created message
      const newMessage = await get(
        `SELECT m.*, s.username as sender_username, s.avatar_url as sender_avatar
         FROM messages m
         JOIN users s ON m.sender_id = s.id
         WHERE m.id = ?`,
        [result.id]
      );

      res.status(201).json({
        success: true,
        data: {
          message: newMessage
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Upload and send file message
router.post(
  "/upload",
  authenticateToken,
  upload.single("file"),
  [
    body("receiverId").optional().isInt().withMessage("Invalid receiver ID"),
    body("groupId").optional().isInt().withMessage("Invalid group ID")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const senderId = req.user.id;
      const { receiverId, groupId } = req.body;
      const file = req.file;

      if (!file) {
        return res.status(400).json({
          success: false,
          error: {
            message: "No file uploaded",
            statusCode: 400
          }
        });
      }

      // Validate that either receiverId or groupId is provided, but not both
      if ((!receiverId && !groupId) || (receiverId && groupId)) {
        // Delete uploaded file
        fs.unlinkSync(file.path);
        return res.status(400).json({
          success: false,
          error: {
            message: "Provide either receiverId or groupId, not both",
            statusCode: 400
          }
        });
      }

      // Determine file type
      const ext = path.extname(file.originalname).toLowerCase();
      let fileType = "document";
      if ([".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"].includes(ext)) {
        fileType = "image";
      } else if ([".mp4", ".webm", ".ogg", ".mov", ".avi"].includes(ext)) {
        fileType = "video";
      }

      const fileUrl = `/uploads/${fileType}s/${file.filename}`;

      let result;

      if (receiverId) {
        // 1-to-1 message
        result = await run(
          `INSERT INTO messages (sender_id, receiver_id, message, type, file_url, file_name, file_size) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [senderId, receiverId, null, fileType, fileUrl, file.originalname, file.size]
        );
      } else {
        // Group message
        const membership = await get(
          "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
          [groupId, senderId]
        );

        if (!membership) {
          fs.unlinkSync(file.path);
          return res.status(403).json({
            success: false,
            error: {
              message: "You are not a member of this group",
              statusCode: 403
            }
          });
        }

        result = await run(
          `INSERT INTO messages (sender_id, group_id, message, type, file_url, file_name, file_size) 
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [senderId, groupId, null, fileType, fileUrl, file.originalname, file.size]
        );
      }

      // Get the created message
      const newMessage = await get(
        `SELECT m.*, s.username as sender_username, s.avatar_url as sender_avatar
         FROM messages m
         JOIN users s ON m.sender_id = s.id
         WHERE m.id = ?`,
        [result.id]
      );

      res.status(201).json({
        success: true,
        data: {
          message: newMessage
        }
      });
    } catch (error) {
      // Clean up uploaded file on error
      if (req.file && fs.existsSync(req.file.path)) {
        fs.unlinkSync(req.file.path);
      }
      next(error);
    }
  }
);

// Update message status
router.patch(
  "/:messageId/status",
  authenticateToken,
  [
    param("messageId").isInt().withMessage("Invalid message ID"),
    body("status").isIn(["sent", "delivered", "read"]).withMessage("Invalid status")
  ],
  handleValidationErrors,
  async (req, res, next) => {
    try {
      const userId = req.user.id;
      const messageId = parseInt(req.params.messageId);
      const { status } = req.body;

      // Get message to verify ownership
      const message = await get(
        "SELECT * FROM messages WHERE id = ?",
        [messageId]
      );

      if (!message) {
        return res.status(404).json({
          success: false,
          error: {
            message: "Message not found",
            statusCode: 404
          }
        });
      }

      // Only receiver can update status to delivered/read
      // Only sender can see status updates
      const isReceiver = message.receiver_id === userId || 
        (message.group_id && await get(
          "SELECT id FROM group_members WHERE group_id = ? AND user_id = ?",
          [message.group_id, userId]
        ));

      if (!isReceiver && message.sender_id !== userId) {
        return res.status(403).json({
          success: false,
          error: {
            message: "Unauthorized to update this message status",
            statusCode: 403
          }
        });
      }

      await run(
        "UPDATE messages SET status = ? WHERE id = ?",
        [status, messageId]
      );

      res.json({
        success: true,
        message: "Status updated successfully"
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get recent chats (conversations list)
router.get("/chats/recent", authenticateToken, async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get recent 1-to-1 conversations
    const userChats = await all(
      `SELECT 
        CASE 
          WHEN m.sender_id = ? THEN m.receiver_id 
          ELSE m.sender_id 
        END as contact_id,
        u.username,
        u.avatar_url,
        u.status,
        m.message as last_message,
        m.type as last_message_type,
        m.created_at as last_message_time,
        m.status as last_message_status,
        COUNT(CASE WHEN m.status != 'read' AND m.receiver_id = ? THEN 1 END) as unread_count
       FROM messages m
       JOIN users u ON u.id = CASE 
         WHEN m.sender_id = ? THEN m.receiver_id 
         ELSE m.sender_id 
       END
       WHERE (m.sender_id = ? OR m.receiver_id = ?)
       AND m.group_id IS NULL
       GROUP BY contact_id
       ORDER BY last_message_time DESC`,
      [userId, userId, userId, userId, userId]
    );

    // Get recent group conversations
    const groupChats = await all(
      `SELECT 
        g.id as group_id,
        g.group_name,
        g.group_avatar,
        m.message as last_message,
        m.type as last_message_type,
        m.created_at as last_message_time,
        u.username as last_sender_username,
        COUNT(CASE WHEN m.status != 'read' AND m.sender_id != ? THEN 1 END) as unread_count
       FROM groups g
       JOIN group_members gm ON g.id = gm.group_id
       LEFT JOIN messages m ON m.group_id = g.id
       LEFT JOIN users u ON m.sender_id = u.id
       WHERE gm.user_id = ?
       GROUP BY g.id
       ORDER BY last_message_time DESC`,
      [userId, userId]
    );

    res.json({
      success: true,
      data: {
        userChats,
        groupChats
      }
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
