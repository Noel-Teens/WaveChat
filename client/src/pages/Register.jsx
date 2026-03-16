import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../store/authStore'
import { MessageSquare, Loader2, CheckCircle, XCircle } from 'lucide-react'

function Register() {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: ''
  })
  const [validationErrors, setValidationErrors] = useState({})
  
  const { register, isLoading, error, clearError } = useAuthStore()

  const validateForm = () => {
    const errors = {}
    
    if (formData.username.length < 3) {
      errors.username = 'Username must be at least 3 characters'
    } else if (!/^[a-zA-Z0-9_]+$/.test(formData.username)) {
      errors.username = 'Username can only contain letters, numbers, and underscores'
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Please enter a valid email'
    }

    if (formData.password.length < 6) {
      errors.password = 'Password must be at least 6 characters'
    }

    if (formData.password !== formData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match'
    }

    setValidationErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
    // Clear validation error when user types
    if (validationErrors[name]) {
      setValidationErrors(prev => ({ ...prev, [name]: null }))
    }
    // Only clear auth error if one exists
    if (error) {
      clearError()
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) return
    
    const result = await register(
      formData.username,
      formData.email,
      formData.password
    )

    if (!result.success) {
      // Error is already set in the store
    }
  }

  const getPasswordStrength = () => {
    const { password } = formData
    if (password.length < 6) return { strength: 0, label: 'Too short' }
    if (password.length < 8) return { strength: 1, label: 'Weak' }
    if (password.length < 10 && /[A-Z]/.test(password) && /[0-9]/.test(password)) {
      return { strength: 2, label: 'Good' }
    }
    if (password.length >= 10 && /[A-Z]/.test(password) && /[0-9]/.test(password) && /[^A-Za-z0-9]/.test(password)) {
      return { strength: 3, label: 'Strong' }
    }
    return { strength: 2, label: 'Good' }
  }

  const passwordStrength = getPasswordStrength()
  const strengthColors = ['bg-red-500', 'bg-yellow-500', 'bg-blue-500', 'bg-green-500']

  return (
    <div className="min-h-screen flex items-center justify-center bg-whatsapp-darker p-4">
      <div className="w-full max-w-md">
        {/* Logo and Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-whatsapp-green mb-4">
            <MessageSquare className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-semibold text-white mb-2">Create Account</h1>
          <p className="text-whatsapp-gray">Join the conversation today</p>
        </div>

        {/* Register Form */}
        <div className="bg-whatsapp-panel rounded-lg shadow-lg p-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Username
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-whatsapp-lighter border rounded-lg text-white placeholder-whatsapp-gray focus:ring-1 transition-colors ${
                  validationErrors.username 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-whatsapp-lighter focus:border-whatsapp-green focus:ring-whatsapp-green'
                }`}
                placeholder="Choose a username"
                required
              />
              {validationErrors.username && (
                <p className="mt-1 text-red-400 text-sm flex items-center gap-1">
                  <XCircle className="w-4 h-4" />
                  {validationErrors.username}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Email
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-whatsapp-lighter border rounded-lg text-white placeholder-whatsapp-gray focus:ring-1 transition-colors ${
                  validationErrors.email 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-whatsapp-lighter focus:border-whatsapp-green focus:ring-whatsapp-green'
                }`}
                placeholder="Enter your email"
                required
              />
              {validationErrors.email && (
                <p className="mt-1 text-red-400 text-sm flex items-center gap-1">
                  <XCircle className="w-4 h-4" />
                  {validationErrors.email}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Password
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-whatsapp-lighter border rounded-lg text-white placeholder-whatsapp-gray focus:ring-1 transition-colors ${
                  validationErrors.password 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : 'border-whatsapp-lighter focus:border-whatsapp-green focus:ring-whatsapp-green'
                }`}
                placeholder="Create a password"
                required
              />
              {formData.password && (
                <div className="mt-2">
                  <div className="flex gap-1 h-1 mb-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className={`flex-1 rounded-full transition-colors ${
                          i <= passwordStrength.strength 
                            ? strengthColors[passwordStrength.strength] 
                            : 'bg-whatsapp-lighter'
                        }`}
                      />
                    ))}
                  </div>
                  <p className={`text-xs ${
                    passwordStrength.strength >= 2 ? 'text-green-400' : 'text-yellow-400'
                  }`}>
                    Password strength: {passwordStrength.label}
                  </p>
                </div>
              )}
              {validationErrors.password && (
                <p className="mt-1 text-red-400 text-sm flex items-center gap-1">
                  <XCircle className="w-4 h-4" />
                  {validationErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-whatsapp-gray-light mb-2">
                Confirm Password
              </label>
              <input
                type="password"
                name="confirmPassword"
                value={formData.confirmPassword}
                onChange={handleChange}
                className={`w-full px-4 py-3 bg-whatsapp-lighter border rounded-lg text-white placeholder-whatsapp-gray focus:ring-1 transition-colors ${
                  validationErrors.confirmPassword 
                    ? 'border-red-500 focus:border-red-500 focus:ring-red-500' 
                    : formData.confirmPassword && formData.password === formData.confirmPassword
                    ? 'border-green-500 focus:border-green-500 focus:ring-green-500'
                    : 'border-whatsapp-lighter focus:border-whatsapp-green focus:ring-whatsapp-green'
                }`}
                placeholder="Confirm your password"
                required
              />
              {formData.confirmPassword && formData.password === formData.confirmPassword && (
                <p className="mt-1 text-green-400 text-sm flex items-center gap-1">
                  <CheckCircle className="w-4 h-4" />
                  Passwords match
                </p>
              )}
              {validationErrors.confirmPassword && (
                <p className="mt-1 text-red-400 text-sm flex items-center gap-1">
                  <XCircle className="w-4 h-4" />
                  {validationErrors.confirmPassword}
                </p>
              )}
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
                  Creating account...
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-whatsapp-gray">
              Already have an account?{' '}
              <Link
                to="/login"
                className="text-whatsapp-green hover:text-whatsapp-green-light font-medium transition-colors"
              >
                Sign in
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

export default Register
