import api from './api'

export const mentorService = {
  analyze: async (question = null) => {
    try {
      const response = await api.post('/mentor/analyze', { question })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to get mentor analysis'
      throw new Error(message)
    }
  }
}

