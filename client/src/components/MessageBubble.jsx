import { format } from 'date-fns'
import { Check, CheckCheck, Clock, FileText, Image as ImageIcon, Video } from 'lucide-react'

function MessageBubble({ message, isOwn, showAvatar, onImageClick }) {
  const formatTime = (timestamp) => {
    try {
      return format(new Date(timestamp), 'HH:mm')
    } catch {
      return ''
    }
  }

  const getStatusIcon = () => {
    if (message.status === 'read') {
      return <CheckCheck className="w-4 h-4 text-blue-400" />
    } else if (message.status === 'delivered') {
      return <CheckCheck className="w-4 h-4 text-whatsapp-gray" />
    } else if (message.isTemp) {
      return <Clock className="w-4 h-4 text-whatsapp-gray" />
    } else {
      return <Check className="w-4 h-4 text-whatsapp-gray" />
    }
  }

  const renderContent = () => {
    switch (message.type) {
      case 'image':
        return (
          <div className="space-y-2">
            {message.file_url ? (
              <img 
                src={`http://localhost:5000${message.file_url}`}
                alt={message.file_name || 'Image'}
                className="max-w-full rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
                style={{ maxHeight: '300px' }}
                onClick={() => onImageClick && onImageClick(`http://localhost:5000${message.file_url}`, message.file_name)}
              />
            ) : (
              <div className="flex items-center gap-2 p-4 bg-black/20 rounded-lg">
                <ImageIcon className="w-8 h-8" />
                <span>Image</span>
              </div>
            )}
            {message.message && (
              <p className="text-sm">{message.message}</p>
            )}
          </div>
        )

      case 'video':
        return (
          <div className="space-y-2">
            {message.file_url ? (
              <video 
                src={`http://localhost:5000${message.file_url}`}
                controls
                className="max-w-full rounded-lg"
                style={{ maxHeight: '300px' }}
              />
            ) : (
              <div className="flex items-center gap-2 p-4 bg-black/20 rounded-lg">
                <Video className="w-8 h-8" />
                <span>Video</span>
              </div>
            )}
            {message.message && (
              <p className="text-sm">{message.message}</p>
            )}
          </div>
        )

      case 'document':
        return (
          <div className="space-y-2">
            <a 
              href={`http://localhost:5000${message.file_url}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-3 bg-black/20 rounded-lg hover:bg-black/30 transition-colors"
            >
              <FileText className="w-10 h-10 text-whatsapp-green" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{message.file_name || 'Document'}</p>
                {message.file_size && (
                  <p className="text-xs text-whatsapp-gray">
                    {(message.file_size / 1024).toFixed(1)} KB
                  </p>
                )}
              </div>
            </a>
            {message.message && (
              <p className="text-sm">{message.message}</p>
            )}
          </div>
        )

      default:
        return <p className="text-sm whitespace-pre-wrap">{message.message}</p>
    }
  }

  return (
    <div className={`flex ${isOwn ? 'justify-end' : 'justify-start'} mb-2`}>
      <div className={`flex items-end gap-2 max-w-[70%] ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        {!isOwn && showAvatar && (
          <div className="w-8 h-8 rounded-full bg-whatsapp-lighter flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
            {message.sender_username?.charAt(0).toUpperCase()}
          </div>
        )}
        {!isOwn && !showAvatar && <div className="w-8 flex-shrink-0" />}

        {/* Message Bubble */}
        <div
          className={`relative px-3 py-2 rounded-lg ${
            isOwn 
              ? 'bg-whatsapp-message-out text-white rounded-br-none' 
              : 'bg-whatsapp-message-in text-white rounded-bl-none'
          } ${message.isTemp ? 'opacity-70' : ''}`}
        >
          {/* Sender name for group chats */}
          {!isOwn && message.group_id && (
            <p className="text-xs text-whatsapp-green mb-1">
              {message.sender_username}
            </p>
          )}

          {/* Message Content */}
          {renderContent()}

          {/* Time and Status */}
          <div className={`flex items-center gap-1 mt-1 ${isOwn ? 'justify-end' : 'justify-start'}`}>
            <span className="text-[10px] text-whatsapp-gray-light">
              {formatTime(message.created_at)}
            </span>
            {isOwn && (
              <span className="flex items-center">
                {getStatusIcon()}
              </span>
            )}
          </div>

          {/* Tail */}
          <div 
            className={`absolute bottom-0 w-2 h-2 ${
              isOwn 
                ? '-right-1 bg-whatsapp-message-out' 
                : '-left-1 bg-whatsapp-message-in'
            }`}
            style={{
              clipPath: isOwn 
                ? 'polygon(0 0, 0% 100%, 100% 100%)' 
                : 'polygon(100% 0, 0% 100%, 100% 100%)'
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default MessageBubble
