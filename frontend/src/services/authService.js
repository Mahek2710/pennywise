import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

export const authService = {
  login: async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to sign in'
      throw new Error(message)
    }
  },

  signIn: async (email, password) => {
    // Alias for login for backward compatibility
    return authService.login(email, password)
  },

  signUp: async (name, email, password) => {
    try {
      const response = await api.post('/auth/signup', { name, email, password })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to sign up'
      throw new Error(message)
    }
  },

  signOut: async () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  },

  updateUserState: async (state) => {
    try {
      const response = await api.put('/auth/state', { state })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to update user state'
      throw new Error(message)
    }
  },
}

