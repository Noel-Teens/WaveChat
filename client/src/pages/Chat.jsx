import { useEffect, useCallback } from 'react'
import { io } from 'socket.io-client'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import Sidebar from '../components/Sidebar'
import ChatWindow from '../components/ChatWindow'

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000'

function Chat() {
  const { user, token, logout } = useAuthStore()
  const { 
    setSocket, 
    socket,
    handleReceiveMessage, 
    handleMessageSent,
    handleTyping, 
    setOnlineUsers,
    handleUserStatus,
    updateMessageStatus,
    loadContacts,
    loadRecentChats
  } = useChatStore()

  // Initialize socket connection
  useEffect(() => {
    if (!token) return

    const newSocket = io(SOCKET_URL, {
      auth: { token }
    })

    newSocket.on('connect', () => {
      console.log('Socket connected')
    })

    newSocket.on('connect_error', (error) => {
      console.error('Socket connection error:', error)
    })

    newSocket.on('receive_message', (message) => {
      handleReceiveMessage(message)
    })

    newSocket.on('message_sent', (data) => {
      handleMessageSent(data)
    })

    newSocket.on('user_typing', (data) => {
      handleTyping(data)
    })

    newSocket.on('online_users', (users) => {
      setOnlineUsers(users)
    })

    newSocket.on('user_online', (data) => {
      handleUserStatus(data.userId, 'online')
    })

    newSocket.on('user_offline', (data) => {
      handleUserStatus(data.userId, 'offline')
    })

    newSocket.on('message_status_update', (data) => {
      updateMessageStatus(data.messageId, data.status)
    })

    newSocket.on('messages_read', (data) => {
      // Handle read receipts
      console.log('Messages read by:', data.by)
    })

    newSocket.on('error', (error) => {
      console.error('Socket error:', error)
    })

    setSocket(newSocket)

    return () => {
      newSocket.close()
      setSocket(null)
    }
  }, [token])

  // Load initial data
  useEffect(() => {
    loadContacts()
    loadRecentChats()
  }, [loadContacts, loadRecentChats])

  const handleLogout = useCallback(() => {
    if (socket) {
      socket.close()
    }
    logout()
  }, [socket, logout])

  if (!user) {
    return null
  }

  return (
    <div className="h-screen w-screen flex bg-whatsapp-dark overflow-hidden">
      {/* Sidebar */}
      <Sidebar onLogout={handleLogout} />
      
      {/* Chat Window */}
      <ChatWindow />
    </div>
  )
}

export default Chat
