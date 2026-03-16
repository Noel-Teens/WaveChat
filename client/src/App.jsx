import { Routes, Route, Navigate } from 'react-router-dom'
import { useEffect } from 'react'
import { useAuthStore } from './store/authStore'
import Login from './pages/Login'
import Register from './pages/Register'
import Chat from './pages/Chat'

function App() {
  const { user, token, initializeAuth } = useAuthStore()

  useEffect(() => {
    initializeAuth()
  }, [initializeAuth])

  // Protected route component
  const ProtectedRoute = ({ children }) => {
    if (!token || !user) {
      return <Navigate to="/login" replace />
    }
    return children
  }

  // Public route component (redirects to chat if already logged in)
  const PublicRoute = ({ children }) => {
    if (token && user) {
      return <Navigate to="/chat" replace />
    }
    return children
  }

  return (
    <div className="h-screen w-screen bg-whatsapp-dark">
      <Routes>
        <Route 
          path="/login" 
          element={
            <PublicRoute>
              <Login />
            </PublicRoute>
          } 
        />
        <Route 
          path="/register" 
          element={
            <PublicRoute>
              <Register />
            </PublicRoute>
          } 
        />
        <Route 
          path="/chat" 
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          } 
        />
        <Route 
          path="/" 
          element={<Navigate to={token ? "/chat" : "/login"} replace />} 
        />
      </Routes>
    </div>
  )
}

export default App
