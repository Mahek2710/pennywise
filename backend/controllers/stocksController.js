import axios from 'axios'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const SAMPLE_STOCKS_FILE = path.join(__dirname, '../data/sampleStocks.json')

// Cache for stocks data
let stocksCache = {
  data: null,
  lastUpdated: null,
  isUpdating: false
}

const CACHE_DURATION = 15000 // 15 seconds

// Load fallback data from JSON file
const loadFallbackStocks = async () => {
  try {
    const data = await fs.readFile(SAMPLE_STOCKS_FILE, 'utf-8')
    const stocks = JSON.parse(data)
    // Add some randomness to prices for realism
    return stocks.map(stock => ({
      ...stock,
      price: stock.price * (1 + (Math.random() - 0.5) * 0.02), // ±1% variation
      changePercent: stock.changePercent + (Math.random() - 0.5) * 0.5, // ±0.25% variation
      volume: stock.volume + Math.floor((Math.random() - 0.5) * stock.volume * 0.1) // ±5% variation
    }))
  } catch (error) {
    console.error('Error loading fallback stocks:', error)
    return []
  }
}

// Fetch stocks from Yahoo Finance API
const fetchStocksFromAPI = async () => {
  // Top 30 NSE stocks symbols
  const nseSymbols = [
    'RELIANCE.NS', 'TCS.NS', 'HDFCBANK.NS', 'INFY.NS', 'ICICIBANK.NS',
    'HINDUNILVR.NS', 'BHARTIARTL.NS', 'SBIN.NS', 'BAJFINANCE.NS', 'LICI.NS',
    'ITC.NS', 'LT.NS', 'AXISBANK.NS', 'MARUTI.NS', 'SUNPHARMA.NS',
    'ONGC.NS', 'NTPC.NS', 'WIPRO.NS', 'POWERGRID.NS', 'ULTRACEMCO.NS',
    'NESTLEIND.NS', 'TITAN.NS', 'ADANIENT.NS', 'JSWSTEEL.NS', 'HCLTECH.NS',
    'ASIANPAINT.NS', 'DIVISLAB.NS', 'BAJAJFINSV.NS', 'TATAMOTORS.NS', 'COALINDIA.NS'
  ]

  try {
    // Try fetching individual stocks (Yahoo Finance API may have rate limits)
    // For production, consider using a paid API service or batch requests
    const symbols = nseSymbols[0] // Try with first symbol as test
    
    const response = await axios.get(`https://query1.finance.yahoo.com/v8/finance/chart/${symbols}`, {
      params: {
        interval: '1d',
        range: '1d'
      },
      timeout: 3000,
      headers: {
        'User-Agent': 'Mozilla/5.0'
      }
    })

    // If API works, we could fetch all stocks
    // For now, return null to use fallback (more reliable)
    // In production, implement proper batch fetching or use a paid API
    if (response.data && response.data.chart && response.data.chart.result) {
      // API is accessible, but we'll use fallback for reliability
      // Uncomment below to use real API data (may be rate-limited)
      /*
      const results = response.data.chart.result
      const stocks = results.map((result, index) => {
        const meta = result.meta
        const quote = result.indicators?.quote?.[0]
        const currentPrice = meta.regularMarketPrice || quote?.close?.[quote.close.length - 1] || 0
        const previousClose = meta.previousClose || quote?.close?.[quote.close.length - 2] || currentPrice
        const changePercent = previousClose ? ((currentPrice - previousClose) / previousClose) * 100 : 0
        const volume = meta.regularMarketVolume || quote?.volume?.[quote.volume.length - 1] || 0

        return {
          symbol: nseSymbols[index] || meta.symbol,
          companyName: meta.longName || meta.shortName || nseSymbols[index],
          price: parseFloat(currentPrice.toFixed(2)),
          changePercent: parseFloat(changePercent.toFixed(2)),
          volume: parseInt(volume)
        }
      }).filter(stock => stock.price > 0)

      return stocks
      */
    }

    return null
  } catch (error) {
    // API failed or rate-limited, will use fallback
    console.log('Stock API unavailable, using fallback data')
    return null
  }
}

// Update stocks cache
const updateStocksCache = async () => {
  if (stocksCache.isUpdating) {
    return stocksCache.data
  }

  stocksCache.isUpdating = true

  try {
    // Try API first
    let stocks = await fetchStocksFromAPI()

    // If API fails, use fallback
    if (!stocks || stocks.length === 0) {
      console.log('Using fallback stocks data')
      stocks = await loadFallbackStocks()
    }

    stocksCache.data = stocks
    stocksCache.lastUpdated = Date.now()
    return stocks
  } catch (error) {
    console.error('Error updating stocks cache:', error)
    // Return cached data if available, otherwise fallback
    if (stocksCache.data) {
      return stocksCache.data
    }
    return await loadFallbackStocks()
  } finally {
    stocksCache.isUpdating = false
  }
}

// Initialize cache on startup
updateStocksCache()

// Auto-refresh cache every 15 seconds
setInterval(() => {
  const now = Date.now()
  if (!stocksCache.lastUpdated || (now - stocksCache.lastUpdated) >= CACHE_DURATION) {
    updateStocksCache()
  }
}, CACHE_DURATION)

// Generate OHLC data for a stock
const generateOHLCData = (basePrice, timeframe, changePercent = 0) => {
  const data = []
  let intervals = 0
  let intervalMs = 0

  switch (timeframe) {
    case '1D':
      intervals = 24 // Hourly data for 1 day
      intervalMs = 60 * 60 * 1000 // 1 hour
      break
    case '1W':
      intervals = 7 // Daily data for 1 week
      intervalMs = 24 * 60 * 60 * 1000 // 1 day
      break
    case '1M':
      intervals = 30 // Daily data for 1 month
      intervalMs = 24 * 60 * 60 * 1000 // 1 day
      break
    default:
      intervals = 24
      intervalMs = 60 * 60 * 1000
  }

  const now = Date.now()
  let currentPrice = basePrice

  for (let i = intervals - 1; i >= 0; i--) {
    const time = now - (i * intervalMs)
    
    // Simulate price movement with some volatility
    const volatility = 0.02 // 2% volatility
    const trend = changePercent / intervals // Gradual trend
    const randomChange = (Math.random() - 0.5) * volatility
    
    // Calculate OHLC
    const open = currentPrice
    const close = open * (1 + trend + randomChange)
    const high = Math.max(open, close) * (1 + Math.random() * 0.01)
    const low = Math.min(open, close) * (1 - Math.random() * 0.01)
    
    data.push({
      time: Math.floor(time / 1000), // Unix timestamp in seconds
      open: parseFloat(open.toFixed(2)),
      high: parseFloat(high.toFixed(2)),
      low: parseFloat(low.toFixed(2)),
      close: parseFloat(close.toFixed(2))
    })
    
    currentPrice = close
  }

  return data
}

// Get stock details by symbol
export const getStockBySymbol = async (req, res) => {
  try {
    const { symbol } = req.params
    const symbolWithNS = symbol.includes('.NS') ? symbol : `${symbol}.NS`
    
    // Get current stock data
    const now = Date.now()
    if (!stocksCache.data || !stocksCache.lastUpdated || (now - stocksCache.lastUpdated) >= CACHE_DURATION) {
      await updateStocksCache()
    }

    const allStocks = stocksCache.data || await loadFallbackStocks()
    const stock = allStocks.find(s => s.symbol === symbolWithNS || s.symbol.replace('.NS', '') === symbol)

    if (!stock) {
      return res.status(404).json({ error: 'Stock not found' })
    }

    // Generate OHLC data for different timeframes
    const ohlc1D = generateOHLCData(stock.price, '1D', stock.changePercent)
    const ohlc1W = generateOHLCData(stock.price, '1W', stock.changePercent)
    const ohlc1M = generateOHLCData(stock.price, '1M', stock.changePercent)

    // Calculate 52-week high/low (simulated)
    const priceVariation = 0.3 // 30% variation
    const week52High = stock.price * (1 + priceVariation * (0.5 + Math.random() * 0.5))
    const week52Low = stock.price * (1 - priceVariation * (0.5 + Math.random() * 0.5))

    // Calculate today's high/low from 1D data
    const todayHigh = Math.max(...ohlc1D.map(d => d.high))
    const todayLow = Math.min(...ohlc1D.map(d => d.low))

    res.json({
      symbol: stock.symbol,
      companyName: stock.companyName,
      price: stock.price,
      changePercent: stock.changePercent,
      volume: stock.volume,
      high: todayHigh,
      low: todayLow,
      week52High: parseFloat(week52High.toFixed(2)),
      week52Low: parseFloat(week52Low.toFixed(2)),
      ohlc: {
        '1D': ohlc1D,
        '1W': ohlc1W,
        '1M': ohlc1M
      }
    })
  } catch (error) {
    console.error('Error getting stock details:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

// Get all stocks
export const getAllStocks = async (req, res) => {
  try {
    const now = Date.now()
    
    // Check if cache needs refresh
    if (!stocksCache.data || !stocksCache.lastUpdated || (now - stocksCache.lastUpdated) >= CACHE_DURATION) {
      await updateStocksCache()
    }

    // Return cached data (might be slightly stale, but ensures fast response)
    const stocks = stocksCache.data || await loadFallbackStocks()

    res.json({
      stocks,
      lastUpdated: stocksCache.lastUpdated,
      count: stocks.length
    })
  } catch (error) {
    console.error('Error getting stocks:', error)
    // Fallback to sample data on error
    const fallbackStocks = await loadFallbackStocks()
    res.json({
      stocks: fallbackStocks,
      lastUpdated: Date.now(),
      count: fallbackStocks.length
    })
  }
}
