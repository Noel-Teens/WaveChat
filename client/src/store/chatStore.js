import { create } from 'zustand'
import axios from 'axios'

export const useChatStore = create((set, get) => ({
  // State
  contacts: [],
  recentChats: [],
  currentChat: null,
  messages: [],
  onlineUsers: [],
  typingUsers: {},
  isLoading: false,
  error: null,
  socket: null,

  // Actions
  setSocket: (socket) => set({ socket }),

  // Load contacts
  loadContacts: async () => {
    try {
      const response = await axios.get('/api/users/contacts/list')
      set({ contacts: response.data.data.contacts })
    } catch (error) {
      console.error('Failed to load contacts:', error)
    }
  },

  // Load recent chats
  loadRecentChats: async () => {
    try {
      const response = await axios.get('/api/messages/chats/recent')
      set({ recentChats: response.data.data })
    } catch (error) {
      console.error('Failed to load recent chats:', error)
    }
  },

  // Search users
  searchUsers: async (query) => {
    if (!query || query.length < 2) return []
    try {
      const response = await axios.get(`/api/users/search?q=${encodeURIComponent(query)}`)
      return response.data.data.users
    } catch (error) {
      console.error('Failed to search users:', error)
      return []
    }
  },

  // Add contact
  addContact: async (contactId) => {
    try {
      await axios.post('/api/users/contacts/add', { contactId })
      await get().loadContacts()
      return { success: true }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error?.message || 'Failed to add contact' 
      }
    }
  },

  // Set current chat
  setCurrentChat: (chat) => {
    const { socket, currentChat } = get()
    
    // Leave previous chat room
    if (socket && currentChat) {
      socket.emit('leave_room', {
        type: currentChat.type,
        id: currentChat.type === 'user' ? currentChat.id : currentChat.group_id
      })
    }

    set({ currentChat: chat, messages: [] })

    // Join new chat room
    if (socket && chat) {
      socket.emit('join_room', {
        type: chat.type,
        id: chat.type === 'user' ? chat.id : chat.group_id
      })
      
      // Load messages for this chat
      get().loadMessages(chat)
    }
  },

  // Load messages
  loadMessages: async (chat, limit = 50, offset = 0) => {
    if (!chat) return
    
    set({ isLoading: true })
    try {
      const chatId = chat.type === 'user' ? chat.id : chat.group_id
      const response = await axios.get(
        `/api/messages/${chatId}?type=${chat.type}&limit=${limit}&offset=${offset}`
      )
      set({ 
        messages: response.data.data.messages,
        isLoading: false 
      })
    } catch (error) {
      set({ isLoading: false, error: 'Failed to load messages' })
      console.error('Failed to load messages:', error)
    }
  },

  // Send message
  sendMessage: async (content, type = 'text', fileData = null) => {
    const { socket, currentChat } = get()
    
    if (!socket || !currentChat) {
      return { success: false, error: 'No active chat' }
    }

    const tempId = Date.now().toString()

    // Create temporary message for optimistic UI
    const tempMessage = {
      id: tempId,
      sender_id: get().user?.id,
      sender_username: get().user?.username,
      message: content,
      type,
      status: 'sent',
      created_at: new Date().toISOString(),
      isTemp: true
    }

    // Add to messages immediately (optimistic update)
    set(state => ({ 
      messages: [...state.messages, tempMessage] 
    }))

    // Send via socket
    socket.emit('send_message', {
      tempId,
      receiverId: currentChat.type === 'user' ? currentChat.id : null,
      groupId: currentChat.type === 'group' ? currentChat.group_id : null,
      message: content,
      type,
      ...fileData
    })

    return { success: true, tempId }
  },

  // Send typing indicator
  sendTyping: (isTyping) => {
    const { socket, currentChat } = get()
    if (!socket || !currentChat) return

    socket.emit('typing', {
      type: currentChat.type,
      id: currentChat.type === 'user' ? currentChat.id : currentChat.group_id,
      isTyping
    })
  },

  // Handle received message
  handleReceiveMessage: (message) => {
    const { currentChat, messages, user } = get()
    
    // Check if message belongs to current chat
    const isCurrentChat = currentChat && (
      (currentChat.type === 'user' && 
       (message.receiver_id === currentChat.id || message.sender_id === currentChat.id)) ||
      (currentChat.type === 'group' && message.group_id === currentChat.group_id)
    )

    if (isCurrentChat) {
      // Check if message already exists (by id)
      const exists = messages.find(m => m.id === message.id)
      if (exists) return
      
      // Check if this is our own message that we already have as temp
      // If sender is current user, look for a temp message with matching content to replace
      if (message.sender_id === user?.id) {
        // Find the most recent temp message with matching content
        const tempMessageIndex = messages.findIndex(m => 
          m.isTemp && 
          m.sender_id === user?.id && 
          m.message === message.message
        )
        
        if (tempMessageIndex !== -1) {
          // Replace the temp message with the real one
          const newMessages = [...messages]
          newMessages[tempMessageIndex] = { ...message, isTemp: false }
          set({ messages: newMessages })
          return
        }
      }
      
      // Add new message
      set(state => ({ 
        messages: [...state.messages, message] 
      }))
    }

    // Update recent chats
    get().loadRecentChats()
  },

  // Handle message sent confirmation
  handleMessageSent: ({ messageId, tempId, message }) => {
    set(state => ({
      messages: state.messages.map(m => {
        if (m.id === tempId || (m.isTemp && m.message === message?.message)) {
          // Replace temp message with server message data
          return { ...message, isTemp: false }
        }
        return m
      })
    }))
  },

  // Handle typing indicator
  handleTyping: ({ userId, username, isTyping }) => {
    set(state => ({
      typingUsers: {
        ...state.typingUsers,
        [userId]: isTyping ? { username, timestamp: Date.now() } : null
      }
    }))

    // Auto-clear typing after 3 seconds
    if (isTyping) {
      setTimeout(() => {
        set(state => ({
          typingUsers: {
            ...state.typingUsers,
            [userId]: null
          }
        }))
      }, 3000)
    }
  },

  // Handle online users update
  setOnlineUsers: (users) => {
    set({ onlineUsers: users })
  },

  // Handle user online/offline
  handleUserStatus: (userId, status) => {
    set(state => {
      const newOnlineUsers = status === 'online'
        ? [...new Set([...state.onlineUsers, userId])]
        : state.onlineUsers.filter(id => id !== userId)
      
      return { onlineUsers: newOnlineUsers }
    })
  },

  // Update message status
  updateMessageStatus: (messageId, status) => {
    set(state => ({
      messages: state.messages.map(m => 
        m.id === messageId ? { ...m, status } : m
      )
    }))
  },

  // Mark messages as read
  markMessagesAsRead: () => {
    const { socket, currentChat } = get()
    if (!socket || !currentChat) return

    socket.emit('mark_read', {
      senderId: currentChat.type === 'user' ? currentChat.id : null,
      groupId: currentChat.type === 'group' ? currentChat.group_id : null
    })
  },

  // Upload file
  uploadFile: async (file, receiverId = null, groupId = null) => {
    const formData = new FormData()
    formData.append('file', file)
    if (receiverId) formData.append('receiverId', receiverId)
    if (groupId) formData.append('groupId', groupId)

    try {
      const response = await axios.post('/api/messages/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      })
      
      const message = response.data.data.message
      
      // Add the message to local state immediately
      const { currentChat, messages } = get()
      const isCurrentChat = currentChat && (
        (receiverId && (currentChat.id === receiverId || currentChat.id === message.sender_id)) ||
        (groupId && currentChat.group_id === groupId)
      )
      
      if (isCurrentChat) {
        // Check if message already exists
        const exists = messages.find(m => m.id === message.id)
        if (!exists) {
          set(state => ({
            messages: [...state.messages, message]
          }))
        }
      }
      
      // Update recent chats
      get().loadRecentChats()
      
      return { success: true, message }
    } catch (error) {
      return { 
        success: false, 
        error: error.response?.data?.error?.message || 'Failed to upload file' 
      }
    }
  },

  // Clear error
  clearError: () => {
    set({ error: null })
  }
}))
