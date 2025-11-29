import { useState, useEffect, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { createChart, ColorType } from 'lightweight-charts'
import { stocksService } from '../services/stocksService'
import TradeModal from '../components/TradeModal'

const StockDetail = () => {
  const { symbol } = useParams()
  const navigate = useNavigate()
  const chartContainerRef = useRef(null)
  const chartRef = useRef(null)
  const seriesRef = useRef(null)

  const [stockData, setStockData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [timeframe, setTimeframe] = useState('1D')
  const [priceAnimation, setPriceAnimation] = useState(false)
  const [chartFade, setChartFade] = useState(false)
  const [tradeModalOpen, setTradeModalOpen] = useState(false)
  const previousPriceRef = useRef(null)

  // Fetch stock data
  useEffect(() => {
    const fetchStockData = async () => {
      try {
        setLoading(true)
        const data = await stocksService.getStockBySymbol(symbol)
        setStockData(data)
        
        // Trigger price animation if price changed
        if (previousPriceRef.current && previousPriceRef.current !== data.price) {
          setPriceAnimation(true)
          setTimeout(() => setPriceAnimation(false), 1000)
        }
        previousPriceRef.current = data.price
      } catch (error) {
        console.error('Error fetching stock data:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchStockData()
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchStockData, 10000)
    return () => clearInterval(interval)
  }, [symbol])

  // Initialize and update chart
  useEffect(() => {
    if (!chartContainerRef.current || !stockData) return

    // Create chart
    if (!chartRef.current) {
      chartRef.current = createChart(chartContainerRef.current, {
        layout: {
          background: { type: ColorType.Solid, color: 'transparent' },
          textColor: '#9CA3AF',
        },
        grid: {
          vertLines: { color: 'rgba(55, 65, 81, 0.3)' },
          horzLines: { color: 'rgba(55, 65, 81, 0.3)' },
        },
        width: chartContainerRef.current.clientWidth,
        height: 400,
        timeScale: {
          timeVisible: true,
          secondsVisible: false,
        },
      })

      seriesRef.current = chartRef.current.addCandlestickSeries({
        upColor: '#10B981',
        downColor: '#EF4444',
        borderVisible: false,
        wickUpColor: '#10B981',
        wickDownColor: '#EF4444',
      })
    }

    // Update chart data
    if (seriesRef.current && stockData.ohlc[timeframe]) {
      const ohlcData = stockData.ohlc[timeframe].map(item => ({
        time: item.time,
        open: item.open,
        high: item.high,
        low: item.low,
        close: item.close,
      }))

      seriesRef.current.setData(ohlcData)
      chartRef.current.timeScale().fitContent()
    }

    // Handle resize
    const handleResize = () => {
      if (chartRef.current && chartContainerRef.current) {
        chartRef.current.applyOptions({
          width: chartContainerRef.current.clientWidth,
        })
      }
    }

    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
    }
  }, [stockData, timeframe])

  // Cleanup chart on unmount
  useEffect(() => {
    return () => {
      if (chartRef.current) {
        chartRef.current.remove()
        chartRef.current = null
        seriesRef.current = null
      }
    }
  }, [])

  // Format number
  const formatNumber = (num) => {
    return new Intl.NumberFormat('en-IN').format(num)
  }

  // Format price
  const formatPrice = (price) => {
    return `₹${price.toFixed(2)}`
  }

  // Get change color
  const getChangeColor = (changePercent) => {
    if (changePercent > 0) return 'text-green-400'
    if (changePercent < 0) return 'text-red-400'
    return 'text-muted-foreground'
  }

  // Handle simulate trade
  const handleSimulateTrade = () => {
    if (stockData) {
      setTradeModalOpen(true)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen p-6 md:p-8 flex items-center justify-center">
        <div className="text-muted-foreground">Loading stock data...</div>
      </div>
    )
  }

  if (!stockData) {
    return (
      <div className="min-h-screen p-6 md:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-8 text-center">
            <p className="text-muted-foreground">Stock not found</p>
            <button
              onClick={() => navigate('/stocks')}
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 transition-opacity"
            >
              Back to Stocks
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Back button */}
        <button
          onClick={() => navigate('/stocks')}
          className="mb-6 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          Back to Stocks
        </button>

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-slate-300 via-indigo-300 to-slate-200 bg-clip-text text-transparent">
            {stockData.companyName}
          </h1>
          <p className="text-muted-foreground">{stockData.symbol.replace('.NS', '')}</p>
        </div>

        {/* Price and Stats Card */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Current Price */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">Current Price</div>
              <div
                className={`text-3xl font-bold transition-all duration-300 ${
                  priceAnimation ? 'scale-110' : 'scale-100'
                } ${getChangeColor(stockData.changePercent)}`}
                style={{
                  animation: priceAnimation ? 'priceTick 0.5s ease-in-out' : 'none'
                }}
              >
                {formatPrice(stockData.price)}
              </div>
              <div className={`text-sm mt-1 ${getChangeColor(stockData.changePercent)}`}>
                {stockData.changePercent > 0 ? '▲' : stockData.changePercent < 0 ? '▼' : '—'}{' '}
                {Math.abs(stockData.changePercent).toFixed(2)}%
              </div>
            </div>

            {/* High / Low */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">Today's Range</div>
              <div className="text-xl font-semibold text-foreground">
                {formatPrice(stockData.high)} / {formatPrice(stockData.low)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">High / Low</div>
            </div>

            {/* Volume */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">Volume</div>
              <div className="text-xl font-semibold text-foreground">
                {formatNumber(stockData.volume)}
              </div>
            </div>

            {/* 52 Week Range */}
            <div>
              <div className="text-sm text-muted-foreground mb-2">52 Week Range</div>
              <div className="text-xl font-semibold text-foreground">
                {formatPrice(stockData.week52High)} / {formatPrice(stockData.week52Low)}
              </div>
              <div className="text-xs text-muted-foreground mt-1">High / Low</div>
            </div>
          </div>
        </div>

        {/* Chart Card */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6 mb-6">
          {/* Timeframe Toggle */}
          <div className="flex gap-2 mb-6">
            {['1D', '1W', '1M'].map((tf) => (
              <button
                key={tf}
                onClick={() => {
                  setChartFade(true)
                  setTimeout(() => {
                    setTimeframe(tf)
                    setChartFade(false)
                  }, 150)
                }}
                className={`px-4 py-2 rounded-lg font-medium transition-all ${
                  timeframe === tf
                    ? 'bg-gradient-to-r from-indigo-600 to-slate-600 text-white shadow-lg shadow-indigo-500/20'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted/70'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>

          {/* Chart Container */}
          <div
            className={`transition-opacity duration-150 ${chartFade ? 'opacity-0' : 'opacity-100'}`}
          >
            <div
              ref={chartContainerRef}
              className="w-full"
              style={{ height: '400px' }}
            />
          </div>
        </div>

        {/* Simulate Trade Button */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
          <button
            onClick={handleSimulateTrade}
            className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all font-semibold text-lg shadow-lg shadow-indigo-500/20"
          >
            Simulate Trade
          </button>
        </div>
      </div>

      {/* Trade Modal */}
      {stockData && (
        <TradeModal
          isOpen={tradeModalOpen}
          onClose={() => setTradeModalOpen(false)}
          symbol={stockData.symbol}
          price={stockData.price}
          companyName={stockData.companyName}
        />
      )}

      <style>{`
        @keyframes priceTick {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }
      `}</style>
    </div>
  )
}

export default StockDetail
