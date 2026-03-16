import { useState, useEffect, useCallback } from 'react'
import { useAuthStore } from '../store/authStore'
import { useChatStore } from '../store/chatStore'
import { 
  MessageCircle, 
  Users, 
  Search, 
  MoreVertical, 
  LogOut,
  Plus,
  X,
  Check,
  Loader2
} from 'lucide-react'

function Sidebar({ onLogout }) {
  const { user } = useAuthStore()
  const { 
    contacts, 
    recentChats, 
    onlineUsers, 
    currentChat, 
    setCurrentChat,
    searchUsers,
    addContact,
    loadContacts
  } = useChatStore()

  const [activeTab, setActiveTab] = useState('chats')
  const [searchQuery, setSearchQuery] = useState('')
  const [searchResults, setSearchResults] = useState([])
  const [isSearching, setIsSearching] = useState(false)
  const [showAddContact, setShowAddContact] = useState(false)
  const [addingContact, setAddingContact] = useState(null)

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true)
        const results = await searchUsers(searchQuery)
        setSearchResults(results)
        setIsSearching(false)
      } else {
        setSearchResults([])
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchQuery, searchUsers])

  const handleAddContact = async (contactId) => {
    setAddingContact(contactId)
    const result = await addContact(contactId)
    if (result.success) {
      await loadContacts()
      setSearchQuery('')
      setSearchResults([])
      setShowAddContact(false)
    }
    setAddingContact(null)
  }

  const isUserOnline = (userId) => onlineUsers.includes(userId)

  const formatTime = (timestamp) => {
    if (!timestamp) return ''
    const date = new Date(timestamp)
    const now = new Date()
    const diff = now - date
    
    // Less than 24 hours
    if (diff < 24 * 60 * 60 * 1000) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
    // Less than 7 days
    if (diff < 7 * 24 * 60 * 60 * 1000) {
      return date.toLocaleDateString([], { weekday: 'short' })
    }
    // Otherwise
    return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
  }

  const getLastMessagePreview = (chat) => {
    if (!chat.last_message) return 'No messages yet'
    if (chat.last_message_type === 'image') return '📷 Photo'
    if (chat.last_message_type === 'video') return '🎥 Video'
    if (chat.last_message_type === 'document') return '📎 Document'
    return chat.last_message
  }

  return (
    <div className="w-[400px] min-w-[400px] flex flex-col bg-whatsapp-panel border-r border-whatsapp-lighter">
      {/* Header */}
      <div className="h-16 px-4 flex items-center justify-between bg-whatsapp-panel">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-whatsapp-green flex items-center justify-center text-white font-semibold">
            {user?.username?.charAt(0).toUpperCase()}
          </div>
          <span className="font-medium text-white">{user?.username}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowAddContact(true)}
            className="p-2 text-whatsapp-gray-light hover:text-white hover:bg-whatsapp-lighter rounded-full transition-colors"
            title="Add Contact"
          >
            <Plus className="w-5 h-5" />
          </button>
          <button
            onClick={onLogout}
            className="p-2 text-whatsapp-gray-light hover:text-red-400 hover:bg-whatsapp-lighter rounded-full transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-whatsapp-lighter">
        <button
          onClick={() => setActiveTab('chats')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
            activeTab === 'chats' 
              ? 'text-whatsapp-green border-b-2 border-whatsapp-green' 
              : 'text-whatsapp-gray hover:text-whatsapp-gray-light'
          }`}
        >
          <MessageCircle className="w-4 h-4" />
          Chats
        </button>
        <button
          onClick={() => setActiveTab('contacts')}
          className={`flex-1 py-3 flex items-center justify-center gap-2 text-sm font-medium transition-colors ${
            activeTab === 'contacts' 
              ? 'text-whatsapp-green border-b-2 border-whatsapp-green' 
              : 'text-whatsapp-gray hover:text-whatsapp-gray-light'
          }`}
        >
          <Users className="w-4 h-4" />
          Contacts
        </button>
      </div>

      {/* Search */}
      <div className="p-3 bg-whatsapp-panel">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-whatsapp-gray" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={activeTab === 'chats' ? "Search chats" : "Search contacts"}
            className="w-full pl-10 pr-4 py-2 bg-whatsapp-lighter rounded-lg text-white placeholder-whatsapp-gray text-sm focus:outline-none"
          />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'chats' ? (
          <div className="divide-y divide-whatsapp-lighter/30">
            {/* User Chats */}
            {recentChats?.userChats?.length === 0 && recentChats?.groupChats?.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="w-12 h-12 text-whatsapp-gray mx-auto mb-3" />
                <p className="text-whatsapp-gray">No chats yet</p>
                <p className="text-whatsapp-gray text-sm mt-1">Start a conversation with your contacts</p>
              </div>
            ) : (
              <>
                {recentChats?.userChats?.map((chat) => (
                  <button
                    key={chat.contact_id}
                    onClick={() => setCurrentChat({ 
                      type: 'user', 
                      id: chat.contact_id,
                      username: chat.username,
                      avatar_url: chat.avatar_url
                    })}
                    className={`w-full p-3 flex items-center gap-3 hover:bg-whatsapp-lighter transition-colors ${
                      currentChat?.type === 'user' && currentChat?.id === chat.contact_id 
                        ? 'bg-whatsapp-lighter' 
                        : ''
                    }`}
                  >
                    <div className="relative">
                      <div className="w-12 h-12 rounded-full bg-whatsapp-lighter flex items-center justify-center text-white font-semibold">
                        {chat.username?.charAt(0).toUpperCase()}
                      </div>
                      {isUserOnline(chat.contact_id) && (
                        <div className="absolute bottom-0 right-0 w-3 h-3 bg-whatsapp-green rounded-full border-2 border-whatsapp-panel" />
                      )}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-white truncate">{chat.username}</h3>
                        {chat.last_message_time && (
                          <span className="text-xs text-whatsapp-gray">
                            {formatTime(chat.last_message_time)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-whatsapp-gray truncate">
                          {getLastMessagePreview(chat)}
                        </p>
                        {chat.unread_count > 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-whatsapp-green text-white text-xs rounded-full">
                            {chat.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}

                {/* Group Chats */}
                {recentChats?.groupChats?.map((chat) => (
                  <button
                    key={chat.group_id}
                    onClick={() => setCurrentChat({ 
                      type: 'group', 
                      group_id: chat.group_id,
                      group_name: chat.group_name,
                      group_avatar: chat.group_avatar
                    })}
                    className={`w-full p-3 flex items-center gap-3 hover:bg-whatsapp-lighter transition-colors ${
                      currentChat?.type === 'group' && currentChat?.group_id === chat.group_id 
                        ? 'bg-whatsapp-lighter' 
                        : ''
                    }`}
                  >
                    <div className="w-12 h-12 rounded-full bg-whatsapp-green flex items-center justify-center text-white font-semibold">
                      {chat.group_name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="font-medium text-white truncate">{chat.group_name}</h3>
                        {chat.last_message_time && (
                          <span className="text-xs text-whatsapp-gray">
                            {formatTime(chat.last_message_time)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-whatsapp-gray truncate">
                          {chat.last_sender_username && `${chat.last_sender_username}: `}
                          {getLastMessagePreview(chat)}
                        </p>
                        {chat.unread_count > 0 && (
                          <span className="ml-2 px-2 py-0.5 bg-whatsapp-green text-white text-xs rounded-full">
                            {chat.unread_count}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </>
            )}
          </div>
        ) : (
          <div className="divide-y divide-whatsapp-lighter/30">
            {contacts.length === 0 ? (
              <div className="p-8 text-center">
                <Users className="w-12 h-12 text-whatsapp-gray mx-auto mb-3" />
                <p className="text-whatsapp-gray">No contacts yet</p>
                <p className="text-whatsapp-gray text-sm mt-1">Add contacts to start chatting</p>
              </div>
            ) : (
              contacts.map((contact) => (
                <button
                  key={contact.id}
                  onClick={() => setCurrentChat({ 
                    type: 'user', 
                    id: contact.id,
                    username: contact.username,
                    avatar_url: contact.avatar_url
                  })}
                  className={`w-full p-3 flex items-center gap-3 hover:bg-whatsapp-lighter transition-colors ${
                    currentChat?.type === 'user' && currentChat?.id === contact.id 
                      ? 'bg-whatsapp-lighter' 
                      : ''
                  }`}
                >
                  <div className="relative">
                    <div className="w-12 h-12 rounded-full bg-whatsapp-lighter flex items-center justify-center text-white font-semibold">
                      {contact.username?.charAt(0).toUpperCase()}
                    </div>
                    {isUserOnline(contact.id) && (
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-whatsapp-green rounded-full border-2 border-whatsapp-panel" />
                    )}
                  </div>
                  <div className="flex-1 text-left">
                    <h3 className="font-medium text-white">{contact.username}</h3>
                    <p className="text-sm text-whatsapp-gray">
                      {isUserOnline(contact.id) ? 'Online' : 'Offline'}
                    </p>
                  </div>
                </button>
              ))
            )}
          </div>
        )}
      </div>

      {/* Add Contact Modal */}
      {showAddContact && (
        <div className="absolute inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-whatsapp-panel rounded-lg shadow-xl w-96 max-w-[90%]">
            <div className="p-4 border-b border-whatsapp-lighter flex items-center justify-between">
              <h2 className="text-lg font-medium text-white">Add Contact</h2>
              <button
                onClick={() => {
                  setShowAddContact(false)
                  setSearchQuery('')
                  setSearchResults([])
                }}
                className="p-1 text-whatsapp-gray hover:text-white rounded-full hover:bg-whatsapp-lighter"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4">
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-whatsapp-gray" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by username or email"
                  className="w-full pl-10 pr-4 py-2 bg-whatsapp-lighter rounded-lg text-white placeholder-whatsapp-gray text-sm focus:outline-none"
                  autoFocus
                />
              </div>

              {isSearching ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 text-whatsapp-green animate-spin" />
                </div>
              ) : searchResults.length > 0 ? (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {searchResults.map((result) => (
                    <div
                      key={result.id}
                      className="flex items-center gap-3 p-2 hover:bg-whatsapp-lighter rounded-lg"
                    >
                      <div className="w-10 h-10 rounded-full bg-whatsapp-lighter flex items-center justify-center text-white font-semibold">
                        {result.username?.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium">{result.username}</p>
                        <p className="text-whatsapp-gray text-sm">{result.email}</p>
                      </div>
                      <button
                        onClick={() => handleAddContact(result.id)}
                        disabled={addingContact === result.id}
                        className="p-2 bg-whatsapp-green hover:bg-whatsapp-green-dark text-white rounded-full transition-colors disabled:opacity-50"
                      >
                        {addingContact === result.id ? (
                          <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              ) : searchQuery.length >= 2 ? (
                <p className="text-center text-whatsapp-gray py-8">No users found</p>
              ) : (
                <p className="text-center text-whatsapp-gray py-8">
                  Type at least 2 characters to search
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default Sidebar
