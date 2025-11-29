import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { stocksService } from '../services/stocksService'

const Portfolio = () => {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [stocks, setStocks] = useState([])
  const [loading, setLoading] = useState(true)

  // Fetch all stocks to get current prices
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const response = await stocksService.getAllStocks()
        setStocks(response.stocks || [])
      } catch (error) {
        console.error('Error fetching stocks:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStocks()
  }, [])

  // Get current price for a symbol
  const getCurrentPrice = (symbol) => {
    const stock = stocks.find(s => s.symbol === symbol)
    return stock?.price || 0
  }

  // Calculate P/L
  const calculatePNL = (holding) => {
    const currentPrice = getCurrentPrice(holding.symbol)
    const pnl = (currentPrice - holding.avgPrice) * holding.quantity
    return pnl
  }

  // Calculate P/L percentage
  const calculatePNLPercent = (holding) => {
    if (holding.avgPrice === 0) return 0
    const currentPrice = getCurrentPrice(holding.symbol)
    return ((currentPrice - holding.avgPrice) / holding.avgPrice) * 100
  }

  // Format number
  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-IN').format(num)
  }

  // Format price
  const formatPrice = (price) => {
    return `₹${price.toFixed(2)}`
  }

  const portfolio = user?.portfolio || []
  const wallet = user?.wallet || 0
  const totalValue = portfolio.reduce((sum, holding) => {
    const currentPrice = getCurrentPrice(holding.symbol)
    return sum + (currentPrice * holding.quantity)
  }, 0)
  const totalPNL = portfolio.reduce((sum, holding) => sum + calculatePNL(holding), 0)

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-slate-300 via-indigo-300 to-slate-200 bg-clip-text text-transparent">
            Portfolio
          </h1>
          <p className="text-muted-foreground text-sm">Your trading portfolio and holdings</p>
        </div>

        {/* Wallet and Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Wallet */}
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
            <div className="text-sm text-muted-foreground mb-2">Available Balance</div>
            <div className="text-3xl font-bold text-foreground">
              {formatPrice(wallet)}
            </div>
          </div>

          {/* Total Value */}
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
            <div className="text-sm text-muted-foreground mb-2">Portfolio Value</div>
            <div className="text-3xl font-bold text-foreground">
              {formatPrice(totalValue)}
            </div>
          </div>

          {/* Total P/L */}
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
            <div className="text-sm text-muted-foreground mb-2">Total P/L</div>
            <div className={`text-3xl font-bold ${totalPNL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {totalPNL >= 0 ? '+' : ''}{formatPrice(totalPNL)}
            </div>
            {totalValue > 0 && (
              <div className={`text-sm mt-1 ${totalPNL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                {((totalPNL / (totalValue - totalPNL)) * 100).toFixed(2)}%
              </div>
            )}
          </div>
        </div>

        {/* Holdings Table */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="text-muted-foreground">Loading portfolio...</div>
            </div>
          ) : portfolio.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-muted-foreground mb-4">No holdings yet</div>
              <button
                onClick={() => navigate('/stocks')}
                className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all font-semibold"
              >
                Browse Stocks
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/20">
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Symbol
                    </th>
                    <th className="px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Company
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Quantity
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Avg Price
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Current Price
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      P/L
                    </th>
                    <th className="px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Value
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {portfolio.map((holding) => {
                    const currentPrice = getCurrentPrice(holding.symbol)
                    const pnl = calculatePNL(holding)
                    const pnlPercent = calculatePNLPercent(holding)
                    const value = currentPrice * holding.quantity
                    const stock = stocks.find(s => s.symbol === holding.symbol)

                    return (
                      <tr
                        key={holding.symbol}
                        onClick={() => navigate(`/stocks/${holding.symbol.replace('.NS', '')}`)}
                        className="hover:bg-muted/10 transition-colors cursor-pointer"
                      >
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-foreground">
                            {holding.symbol.replace('.NS', '')}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm text-foreground/90">
                            {stock?.companyName || holding.symbol}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm text-foreground">
                            {formatNumber(holding.quantity)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm text-foreground">
                            {formatPrice(holding.avgPrice)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm font-semibold text-foreground">
                            {formatPrice(currentPrice)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-2">
                            <span className={`text-sm font-semibold ${pnl >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                              {pnl >= 0 ? '+' : ''}{formatPrice(pnl)}
                            </span>
                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                              pnl >= 0 
                                ? 'bg-green-500/20 text-green-400 border border-green-500/30' 
                                : 'bg-red-500/20 text-red-400 border border-red-500/30'
                            }`}>
                              {pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(2)}%
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-right">
                          <div className="text-sm font-semibold text-foreground">
                            {formatPrice(value)}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default Portfolio

