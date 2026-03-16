import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { MessageSquare, Loader2 } from 'lucide-react'

function Login() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { login, isLoading, error, clearError } = useAuthStore()

  const handleSubmit = async (e) => {
    e.preventDefault()
    clearError()
    await login(username, password)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-darker p-4">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-whatsapp-green mb-4">
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-semibold text-white mb-2">Welcome Back</h1>
          <p className="text-whatsapp-gray">Sign in to continue messaging</p>
        </div>

        {/* Login Form */}
        <div className="bg-whatsapp-panel rounded-lg shadow-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-whatsapp-lighter border border-whatsapp-lighter rounded-lg text-white placeholder-whatsapp-gray focus:border-whatsapp-green focus:ring-1 focus:ring-whatsapp-green transition-colors"
                placeholder="Enter your username"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-whatsapp-lighter border border-whatsapp-lighter rounded-lg text-white placeholder-whatsapp-gray focus:border-whatsapp-green focus:ring-1 focus:ring-whatsapp-green transition-colors"
                placeholder="Enter your password"
                required
              />
            </div>

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                <p className="text-red-400 text-sm text-center">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 bg-whatsapp-green hover:bg-whatsapp-green-dark text-white font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-whatsapp-gray">
              Don't have an account?{' '}
              <Link
                to="/register"
                className="text-whatsapp-green hover:text-whatsapp-green-light font-medium transition-colors"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-whatsapp-gray text-sm mt-8">
          WhatsApp Clone - Learning Project
        </p>
      </div>
    </div>
  )
}

export default Login
