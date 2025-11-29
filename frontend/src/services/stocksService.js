import api from './api'

export const stocksService = {
  getAllStocks: async () => {
    try {
      const response = await api.get('/stocks/all')
      return response.data
    } catch (error) {
      console.error('Error fetching stocks:', error)
      throw error
    }
  },

  getStockBySymbol: async (symbol) => {
    try {
      const response = await api.get(`/stocks/${symbol}`)
      return response.data
    } catch (error) {
      console.error('Error fetching stock details:', error)
      throw error
    }
  }
}

