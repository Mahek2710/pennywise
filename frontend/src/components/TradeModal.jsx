import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { tradeService } from '../services/tradeService'

const TradeModal = ({ isOpen, onClose, symbol, price, companyName }) => {
  const [tradeType, setTradeType] = useState('buy')
  const [quantity, setQuantity] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const { user, updateUser } = useAuth()

  // Get current holding for this symbol
  const currentHolding = user?.portfolio?.find(h => h.symbol === symbol) || null
  const maxSellQuantity = currentHolding?.quantity || 0

  // Calculate total cost/value
  const totalCost = quantity && price ? (parseFloat(quantity) * price).toFixed(2) : '0.00'
  const availableBalance = user?.wallet || 0
  const canAfford = tradeType === 'buy' ? availableBalance >= parseFloat(totalCost) : true
  const canSell = tradeType === 'sell' ? parseFloat(quantity) <= maxSellQuantity : true

  useEffect(() => {
    if (isOpen) {
      setQuantity('')
      setError('')
      setSuccess(false)
      setTradeType('buy')
    }
  }, [isOpen])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess(false)

    const qty = parseFloat(quantity)
    if (!qty || qty <= 0) {
      setError('Quantity must be greater than 0')
      return
    }

    if (tradeType === 'buy' && !canAfford) {
      setError('Insufficient funds')
      return
    }

    if (tradeType === 'sell' && !canSell) {
      setError('Insufficient quantity to sell')
      return
    }

    setLoading(true)

    try {
      const response = tradeType === 'buy'
        ? await tradeService.buyStock(symbol, price, qty)
        : await tradeService.sellStock(symbol, price, qty)

      // Update user context
      updateUser({
        wallet: response.wallet,
        portfolio: response.portfolio,
        xp: response.xp,
        level: response.level,
        state: response.state
      })
      
      // Show badge notification if new badges earned
      if (response.newBadges && response.newBadges.length > 0) {
        // Badge notification will be handled by Home page
      }

      setSuccess(true)
      setTimeout(() => {
        onClose()
        setSuccess(false)
      }, 1500)
    } catch (err) {
      setError(err.message || 'Trade failed')
    } finally {
      setLoading(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="p-6 border-b border-border/50">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-300 to-indigo-300 bg-clip-text text-transparent">
              {tradeType === 'buy' ? 'Buy Stock' : 'Sell Stock'}
            </h2>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          <p className="text-sm text-muted-foreground mt-2">{companyName}</p>
          <p className="text-sm font-semibold text-foreground">{symbol.replace('.NS', '')}</p>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Trade Type Toggle */}
          <div className="flex gap-2 p-1 bg-muted/30 rounded-lg">
            <button
              type="button"
              onClick={() => {
                setTradeType('buy')
                setQuantity('')
                setError('')
              }}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                tradeType === 'buy'
                  ? 'bg-gradient-to-r from-indigo-600 to-slate-600 text-white shadow-lg'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Buy
            </button>
            <button
              type="button"
              onClick={() => {
                setTradeType('sell')
                setQuantity('')
                setError('')
              }}
              className={`flex-1 py-2 px-4 rounded-md font-medium transition-all ${
                tradeType === 'sell'
                  ? 'bg-gradient-to-r from-indigo-600 to-slate-600 text-white shadow-lg'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              Sell
            </button>
          </div>

          {/* Price Display */}
          <div>
            <label className="block text-sm font-medium mb-2 text-muted-foreground">
              Current Price
            </label>
            <div className="px-4 py-3 bg-background/50 border border-input/50 rounded-lg text-lg font-semibold text-foreground">
              ₹{price.toFixed(2)}
            </div>
          </div>

          {/* Quantity Input */}
          <div>
            <label className="block text-sm font-medium mb-2 text-muted-foreground">
              Quantity
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => {
                const val = e.target.value
                if (val === '' || (!isNaN(val) && parseFloat(val) >= 0)) {
                  setQuantity(val)
                  setError('')
                }
              }}
              min="1"
              step="1"
              placeholder="Enter quantity"
              required
              className="w-full px-4 py-3 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all text-foreground"
            />
            {tradeType === 'sell' && maxSellQuantity > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Available: {maxSellQuantity} shares
              </p>
            )}
          </div>

          {/* Total Cost/Value */}
          <div>
            <label className="block text-sm font-medium mb-2 text-muted-foreground">
              {tradeType === 'buy' ? 'Total Cost' : 'Total Value'}
            </label>
            <div className="px-4 py-3 bg-background/50 border border-input/50 rounded-lg text-lg font-semibold text-foreground">
              ₹{parseFloat(totalCost).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          {/* Wallet/Balance Info */}
          {tradeType === 'buy' && (
            <div className="p-4 bg-muted/20 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Available Balance:</span>
                <span className="font-semibold text-foreground">₹{availableBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {quantity && (
                <div className="flex justify-between text-sm mt-2">
                  <span className="text-muted-foreground">After Trade:</span>
                  <span className={`font-semibold ${canAfford ? 'text-green-400' : 'text-red-400'}`}>
                    ₹{(availableBalance - parseFloat(totalCost)).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="p-4 bg-destructive/10 border border-destructive/30 rounded-lg text-destructive text-sm">
              {error}
            </div>
          )}

          {/* Success Message */}
          {success && (
            <div className="p-4 bg-green-500/10 border border-green-500/30 rounded-lg text-green-400 text-sm flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              Trade executed successfully!
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={loading || !quantity || parseFloat(quantity) <= 0 || (tradeType === 'buy' && !canAfford) || (tradeType === 'sell' && !canSell)}
            className="w-full py-3 px-4 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-lg shadow-indigo-500/20"
          >
            {loading ? 'Processing...' : tradeType === 'buy' ? 'Buy Stock' : 'Sell Stock'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default TradeModal

