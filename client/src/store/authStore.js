import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

// Configure axios defaults
axios.defaults.baseURL = API_URL.replace('/api', '')

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isLoading: false,
      error: null,

      // Initialize auth state from storage
      initializeAuth: () => {
        const state = get()
        if (state.token) {
          axios.defaults.headers.common['Authorization'] = `Bearer ${state.token}`
        }
      },

      // Register new user
      register: async (username, email, password) => {
        set({ isLoading: true, error: null })
        try {
          const response = await axios.post('/api/auth/register', {
            username,
            email,
            password
          })

          const { user, token } = response.data.data
          
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          set({ 
            user, 
            token, 
            isLoading: false,
            error: null 
          })
          
          return { success: true }
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error.response?.data?.error?.message || 'Registration failed' 
          })
          return { 
            success: false, 
            error: error.response?.data?.error?.message || 'Registration failed' 
          }
        }
      },

      // Login user
      login: async (username, password) => {
        set({ isLoading: true, error: null })
        try {
          const response = await axios.post('/api/auth/login', {
            username,
            password
          })

          const { user, token } = response.data.data
          
          axios.defaults.headers.common['Authorization'] = `Bearer ${token}`
          
          set({ 
            user, 
            token, 
            isLoading: false,
            error: null 
          })
          
          return { success: true }
        } catch (error) {
          set({ 
            isLoading: false, 
            error: error.response?.data?.error?.message || 'Login failed' 
          })
          return { 
            success: false, 
            error: error.response?.data?.error?.message || 'Login failed' 
          }
        }
      },

      // Logout user
      logout: () => {
        delete axios.defaults.headers.common['Authorization']
        set({ 
          user: null, 
          token: null, 
          error: null 
        })
      },

      // Update user profile
      updateUser: (userData) => {
        set({ user: { ...get().user, ...userData } })
      },

      // Clear error
      clearError: () => {
        set({ error: null })
      },

      // Get auth headers for socket connection
      getAuthHeaders: () => {
        const token = get().token
        return token ? { Authorization: `Bearer ${token}` } : {}
      }
    }),
    {
      name: 'whatsapp-auth-storage',
      partialize: (state) => ({ user: state.user, token: state.token })
    }
  )
)
