import { useState, useRef, useEffect, useCallback } from 'react'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import MessageInput from './MessageInput'
import MessageBubble from './MessageBubble'
import ImageModal from './ImageModal'
import { 
  MoreVertical, 
  Phone, 
  Video, 
  Search, 
  ArrowLeft,
  Image as ImageIcon,
  FileText
} from 'lucide-react'

function ChatWindow() {
  const { user } = useAuthStore()
  const { 
    currentChat, 
    messages, 
    onlineUsers,
    typingUsers,
    isLoading,
    setCurrentChat,
    markMessagesAsRead,
    loadMessages
  } = useChatStore()

  const messagesEndRef = useRef(null)
  const messagesContainerRef = useRef(null)
  const [showChatInfo, setShowChatInfo] = useState(false)
  const [selectedImage, setSelectedImage] = useState(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  // Mark messages as read when chat changes
  useEffect(() => {
    if (currentChat) {
      markMessagesAsRead()
    }
  }, [currentChat, markMessagesAsRead])

  // Load more messages when scrolling to top (pagination)
  const handleScroll = useCallback(() => {
    const container = messagesContainerRef.current
    if (container && container.scrollTop === 0 && !isLoading) {
      // Could implement pagination here
    }
  }, [isLoading])

  const isUserOnline = (userId) => onlineUsers.includes(userId)

  const getTypingText = () => {
    const typing = Object.entries(typingUsers)
      .filter(([_, data]) => data && data.timestamp > Date.now() - 3000)
      .map(([_, data]) => data.username)
    
    if (typing.length === 0) return null
    if (typing.length === 1) return `${typing[0]} is typing...`
    if (typing.length === 2) return `${typing[0]} and ${typing[1]} are typing...`
    return 'Several people are typing...'
  }

  const getChatTitle = () => {
    if (!currentChat) return ''
    if (currentChat.type === 'user') {
      return currentChat.username
    }
    return currentChat.group_name
  }

  const getChatStatus = () => {
    if (!currentChat) return ''
    if (currentChat.type === 'user') {
      return isUserOnline(currentChat.id) ? 'online' : 'offline'
    }
    return 'group'
  }

  if (!currentChat) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center bg-whatsapp-dark">
        <div className="text-center">
          <div className="w-24 h-24 rounded-full bg-whatsapp-panel flex items-center justify-center mx-auto mb-4">
            <ImageIcon className="w-12 h-12 text-whatsapp-gray" />
          </div>
          <h2 className="text-xl font-medium text-white mb-2">WhatsApp Clone</h2>
          <p className="text-whatsapp-gray max-w-sm">
            Select a chat to start messaging or add new contacts to begin a conversation.
          </p>
        </div>
      </div>
    )
  }

  const typingText = getTypingText()

  return (
    <div className="flex-1 flex flex-col bg-whatsapp-dark">
      {/* Chat Header */}
      <div className="h-16 px-4 flex items-center justify-between bg-whatsapp-panel border-l border-whatsapp-lighter">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setCurrentChat(null)}
            className="lg:hidden p-2 text-whatsapp-gray hover:text-white"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="relative">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold ${
              currentChat.type === 'group' ? 'bg-whatsapp-green' : 'bg-whatsapp-lighter'
            }`}>
              {getChatTitle()?.charAt(0).toUpperCase()}
            </div>
            {currentChat.type === 'user' && isUserOnline(currentChat.id) && (
              <div className="absolute bottom-0 right-0 w-3 h-3 bg-whatsapp-green rounded-full border-2 border-whatsapp-panel" />
            )}
          </div>
          <div>
            <h2 className="font-medium text-white">{getChatTitle()}</h2>
            <p className="text-sm text-whatsapp-gray">
              {typingText || getChatStatus()}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button className="p-2 text-whatsapp-gray-light hover:text-white hover:bg-whatsapp-lighter rounded-full transition-colors">
            <Search className="w-5 h-5" />
          </button>
          <button className="p-2 text-whatsapp-gray-light hover:text-white hover:bg-whatsapp-lighter rounded-full transition-colors">
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Messages Area */}
      <div 
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-4 space-y-2"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='100' height='100' viewBox='0 0 100 100' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M11 18c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm48 25c3.866 0 7-3.134 7-7s-3.134-7-7-7-7 3.134-7 7 3.134 7 7 7zm-43-7c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm63 31c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM34 90c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zm56-76c1.657 0 3-1.343 3-3s-1.343-3-3-3-3 1.343-3 3 1.343 3 3 3zM12 86c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm28-65c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm23-11c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-6 60c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm29 22c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zM32 63c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm57-13c2.76 0 5-2.24 5-5s-2.24-5-5-5-5 2.24-5 5 2.24 5 5 5zm-9-21c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM60 91c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM35 41c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2zM12 60c1.105 0 2-.895 2-2s-.895-2-2-2-2 .895-2 2 .895 2 2 2z' fill='%23202c33' fill-opacity='0.4' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          backgroundColor: '#0b141a'
        }}
      >
        {isLoading && messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="spinner" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-whatsapp-gray">
            <FileText className="w-12 h-12 mb-3 opacity-50" />
            <p>No messages yet</p>
            <p className="text-sm mt-1">Start the conversation!</p>
          </div>
        ) : (
          <>
            {messages.map((message, index) => {
              const isOwn = message.sender_id === user?.id
              const showAvatar = !isOwn && (
                index === 0 || 
                messages[index - 1].sender_id !== message.sender_id
              )

              return (
                <MessageBubble
                  key={message.id || message.tempId}
                  message={message}
                  isOwn={isOwn}
                  showAvatar={showAvatar}
                  onImageClick={(imageUrl, fileName) => setSelectedImage({ url: imageUrl, fileName })}
                />
              )
            })}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>

      {/* Message Input */}
      <MessageInput />

      {/* Image Modal */}
      {selectedImage && (
        <ImageModal
          imageUrl={selectedImage.url}
          fileName={selectedImage.fileName}
          onClose={() => setSelectedImage(null)}
        />
      )}
    </div>
  )
}

export default ChatWindow
