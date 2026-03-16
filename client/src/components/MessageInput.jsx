import { useState, useRef, useCallback } from 'react'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import EmojiPicker from 'emoji-picker-react'
import { 
  Smile, 
  Paperclip, 
  Send, 
  X,
  Image as ImageIcon,
  Video,
  FileText
} from 'lucide-react'

function MessageInput() {
  const { user } = useAuthStore()
  const { 
    currentChat, 
    sendMessage, 
    sendTyping,
    uploadFile
  } = useChatStore()

  const [message, setMessage] = useState('')
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState(null)
  const [filePreview, setFilePreview] = useState(null)
  
  const fileInputRef = useRef(null)
  const typingTimeoutRef = useRef(null)

  const handleTyping = useCallback(() => {
    sendTyping(true)
    
    // Clear existing timeout
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    
    // Set new timeout to stop typing indicator
    typingTimeoutRef.current = setTimeout(() => {
      sendTyping(false)
    }, 1000)
  }, [sendTyping])

  const handleMessageChange = (e) => {
    setMessage(e.target.value)
    handleTyping()
  }

  const handleEmojiClick = (emojiData) => {
    setMessage(prev => prev + emojiData.emoji)
    handleTyping()
  }

  const handleFileSelect = (e) => {
    const file = e.target.files[0]
    if (!file) return

    // Check file size (10MB limit)
    if (file.size > 10 * 1024 * 1024) {
      alert('File size must be less than 10MB')
      return
    }

    setSelectedFile(file)

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = (e) => setFilePreview(e.target.result)
      reader.readAsDataURL(file)
    } else {
      setFilePreview(null)
    }
  }

  const clearSelectedFile = () => {
    setSelectedFile(null)
    setFilePreview(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleSend = async () => {
    if (!currentChat) return

    // If there's a selected file, upload it
    if (selectedFile) {
      setIsUploading(true)
      const result = await uploadFile(
        selectedFile,
        currentChat.type === 'user' ? currentChat.id : null,
        currentChat.type === 'group' ? currentChat.group_id : null
      )
      setIsUploading(false)
      clearSelectedFile()

      if (!result.success) {
        alert(result.error || 'Failed to upload file')
      }
      return
    }

    // Send text message
    if (message.trim()) {
      const result = await sendMessage(message.trim())
      if (!result.success) {
        alert(result.error || 'Failed to send message')
      }
      setMessage('')
      sendTyping(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  const getFileIcon = () => {
    if (!selectedFile) return null
    if (selectedFile.type.startsWith('image/')) return <ImageIcon className="w-6 h-6 text-whatsapp-green" />
    if (selectedFile.type.startsWith('video/')) return <Video className="w-6 h-6 text-whatsapp-green" />
    return <FileText className="w-6 h-6 text-whatsapp-green" />
  }

  if (!currentChat) return null

  return (
    <div className="bg-whatsapp-panel border-l border-whatsapp-lighter">
      {/* File Preview */}
      {selectedFile && (
        <div className="px-4 py-2 border-b border-whatsapp-lighter">
          <div className="flex items-center gap-3 bg-whatsapp-lighter rounded-lg p-2">
            {filePreview ? (
              <img 
                src={filePreview} 
                alt="Preview" 
                className="w-12 h-12 object-cover rounded"
              />
            ) : (
              <div className="w-12 h-12 bg-whatsapp-panel rounded flex items-center justify-center">
                {getFileIcon()}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{selectedFile.name}</p>
              <p className="text-xs text-whatsapp-gray">
                {(selectedFile.size / 1024).toFixed(1)} KB
              </p>
            </div>
            <button
              onClick={clearSelectedFile}
              className="p-1 text-whatsapp-gray hover:text-white hover:bg-whatsapp-panel rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="px-4 py-3 flex items-end gap-2">
        {/* Emoji Button */}
        <div className="relative">
          <button
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 text-whatsapp-gray-light hover:text-white hover:bg-whatsapp-lighter rounded-full transition-colors"
          >
            <Smile className="w-6 h-6" />
          </button>
          
          {showEmojiPicker && (
            <div className="absolute bottom-12 left-0 z-50">
              <EmojiPicker
                onEmojiClick={handleEmojiClick}
                theme="dark"
                width={300}
                height={400}
              />
              <button
                onClick={() => setShowEmojiPicker(false)}
                className="absolute -top-2 -right-2 w-6 h-6 bg-whatsapp-lighter rounded-full flex items-center justify-center text-white hover:bg-whatsapp-panel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Attachment Button */}
        <button
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-whatsapp-gray-light hover:text-white hover:bg-whatsapp-lighter rounded-full transition-colors"
          disabled={isUploading}
        >
          <Paperclip className="w-6 h-6" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          onChange={handleFileSelect}
          className="hidden"
          accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.txt"
        />

        {/* Message Input */}
        <div className="flex-1 bg-whatsapp-lighter rounded-lg">
          <textarea
            value={message}
            onChange={handleMessageChange}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            className="w-full px-4 py-2 bg-transparent text-white placeholder-whatsapp-gray resize-none outline-none max-h-32"
            rows={1}
            style={{ minHeight: '40px' }}
            disabled={isUploading}
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSend}
          disabled={(!message.trim() && !selectedFile) || isUploading}
          className="p-2 bg-whatsapp-green hover:bg-whatsapp-green-dark text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isUploading ? (
            <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <Send className="w-6 h-6" />
          )}
        </button>
      </div>
    </div>
  )
}

export default MessageInput
