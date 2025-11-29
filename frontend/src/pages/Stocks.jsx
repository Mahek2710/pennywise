import { useState, useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { stocksService } from '../services/stocksService'

const Stocks = () => {
  const [stocks, setStocks] = useState([])
  const [filteredStocks, setFilteredStocks] = useState([])
  const [searchQuery, setSearchQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [priceChanges, setPriceChanges] = useState({})
  const navigate = useNavigate()
  const intervalRef = useRef(null)
  const previousPricesRef = useRef({})

  // Fetch stocks data
  const fetchStocks = async () => {
    try {
      const response = await stocksService.getAllStocks()
      const newStocks = response.stocks || []
      
      // Track price changes for animation
      const newPriceChanges = {}
      newStocks.forEach(stock => {
        const prevPrice = previousPricesRef.current[stock.symbol]
        if (prevPrice && prevPrice !== stock.price) {
          newPriceChanges[stock.symbol] = stock.price > prevPrice ? 'up' : 'down'
        }
        previousPricesRef.current[stock.symbol] = stock.price
      })
      setPriceChanges(newPriceChanges)
      
      // Clear price changes after animation
      setTimeout(() => setPriceChanges({}), 1000)
      
      setStocks(newStocks)
      setLastUpdated(response.lastUpdated || Date.now())
      setLoading(false)
    } catch (error) {
      console.error('Error fetching stocks:', error)
      setLoading(false)
    }
  }

  // Filter stocks based on search query
  useEffect(() => {
    if (!searchQuery.trim()) {
      setFilteredStocks(stocks)
    } else {
      const query = searchQuery.toLowerCase()
      const filtered = stocks.filter(
        stock =>
          stock.symbol.toLowerCase().includes(query) ||
          stock.companyName.toLowerCase().includes(query)
      )
      setFilteredStocks(filtered)
    }
  }, [searchQuery, stocks])

  // Initial fetch and auto-refresh
  useEffect(() => {
    fetchStocks()
    
    // Auto-refresh every 11 seconds (between 10-12 seconds)
    intervalRef.current = setInterval(() => {
      fetchStocks()
    }, 11000)

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [])

  // Format number with commas
  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-IN').format(num)
  }

  // Format price
  const formatPrice = (price) => {
    return `₹${price.toFixed(2)}`
  }

  // Handle row click
  const handleRowClick = (symbol) => {
    navigate(`/stocks/${symbol}`)
  }

  // Get change color class
  const getChangeColor = (changePercent) => {
    if (changePercent > 0) return 'text-green-400'
    if (changePercent < 0) return 'text-red-400'
    return 'text-muted-foreground'
  }

  // Get change indicator
  const getChangeIndicator = (changePercent) => {
    if (changePercent > 0) return '▲'
    if (changePercent < 0) return '▼'
    return '—'
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-slate-300 via-indigo-300 to-slate-200 bg-clip-text text-transparent">
            Stock Market
          </h1>
          <p className="text-muted-foreground text-sm">
            Real-time NSE stock prices
            {lastUpdated && (
              <span className="ml-2">
                • Last updated: {new Date(lastUpdated).toLocaleTimeString()}
              </span>
            )}
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-6">
          <div className="relative">
            <input
              type="text"
              placeholder="Search by symbol or company name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-4 py-3 pl-12 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all backdrop-blur-sm text-foreground placeholder:text-muted-foreground/50"
            />
            <svg
              className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-muted-foreground"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>

        {/* Stocks Table */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="text-muted-foreground">Loading stocks...</div>
            </div>
          ) : filteredStocks.length === 0 ? (
            <div className="p-12 text-center">
              <div className="text-muted-foreground">No stocks found</div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/50 bg-muted/20">
                    <th className="px-4 md:px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Symbol
                    </th>
                    <th className="px-4 md:px-6 py-4 text-left text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden sm:table-cell">
                      Company Name
                    </th>
                    <th className="px-4 md:px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Price
                    </th>
                    <th className="px-4 md:px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Change %
                    </th>
                    <th className="px-4 md:px-6 py-4 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider hidden md:table-cell">
                      Volume
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/30">
                  {filteredStocks.map((stock, index) => {
                    const priceChange = priceChanges[stock.symbol]
                    const changeColor = getChangeColor(stock.changePercent)
                    const changeIndicator = getChangeIndicator(stock.changePercent)
                    
                    return (
                      <tr
                        key={stock.symbol}
                        onClick={() => handleRowClick(stock.symbol)}
                        className="hover:bg-muted/10 active:bg-muted/20 transition-all cursor-pointer group relative"
                        style={{
                          animation: priceChange
                            ? `fadeInOut 1s ease-in-out`
                            : 'none'
                        }}
                      >
                        <td className="px-4 md:px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-semibold text-foreground group-hover:text-indigo-400 transition-colors">
                            {stock.symbol.replace('.NS', '')}
                          </div>
                          <div className="text-xs text-muted-foreground sm:hidden mt-1">
                            {stock.companyName.length > 30 
                              ? stock.companyName.substring(0, 30) + '...'
                              : stock.companyName}
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-4 hidden sm:table-cell">
                          <div className="text-sm text-foreground/90">
                            {stock.companyName}
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-4 whitespace-nowrap text-right">
                          <div
                            className={`text-sm font-semibold ${
                              priceChange === 'up'
                                ? 'text-green-400'
                                : priceChange === 'down'
                                ? 'text-red-400'
                                : 'text-foreground'
                            } transition-all duration-300`}
                            style={{
                              animation: priceChange ? 'pulse 1s ease-in-out' : 'none'
                            }}
                          >
                            {formatPrice(stock.price)}
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-4 whitespace-nowrap text-right">
                          <div className={`text-sm font-semibold ${changeColor} flex items-center justify-end gap-1`}>
                            <span className="text-xs">{changeIndicator}</span>
                            <span>{Math.abs(stock.changePercent).toFixed(2)}%</span>
                          </div>
                        </td>
                        <td className="px-4 md:px-6 py-4 whitespace-nowrap text-right hidden md:table-cell">
                          <div className="text-sm text-foreground/70">
                            {formatNumber(stock.volume)}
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

        {/* Results count */}
        {!loading && (
          <div className="mt-4 text-sm text-muted-foreground text-center">
            Showing {filteredStocks.length} of {stocks.length} stocks
          </div>
        )}
      </div>

      <style>{`
        @keyframes fadeInOut {
          0%, 100% { opacity: 1; background-color: transparent; }
          50% { opacity: 0.7; background-color: rgba(99, 102, 241, 0.1); }
        }
      `}</style>
    </div>
  )
}

export default Stocks

