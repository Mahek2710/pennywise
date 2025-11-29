import api from './api'

export const tradeService = {
  buyStock: async (symbol, price, quantity) => {
    try {
      const response = await api.post('/trade/buy', { symbol, price, quantity })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to buy stock'
      throw new Error(message)
    }
  },

  sellStock: async (symbol, price, quantity) => {
    try {
      const response = await api.post('/trade/sell', { symbol, price, quantity })
      return response.data
    } catch (error) {
      const message = error.response?.data?.error || error.message || 'Failed to sell stock'
      throw new Error(message)
    }
  }
}

