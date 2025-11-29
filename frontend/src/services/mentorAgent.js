// Generate smart mentor hints based on user activity
export const generateMentorHints = ({ portfolio, trades, streak, level, wallet }) => {
  const hints = []

  // Check for over-investment in single stock
  if (portfolio && portfolio.length > 0) {
    const totalValue = portfolio.reduce((sum, holding) => {
      // Estimate value (we'll use avgPrice as approximation)
      return sum + (holding.avgPrice * holding.quantity)
    }, 0) + (wallet || 0)

    portfolio.forEach(holding => {
      const holdingValue = holding.avgPrice * holding.quantity
      const percentage = (holdingValue / totalValue) * 100
      
      if (percentage > 50 && portfolio.length > 1) {
        hints.push(`You are over-invested in ${holding.symbol.replace('.NS', '')} (${percentage.toFixed(1)}% of portfolio). Consider diversifying.`)
      }
    })
  }

  // Streak encouragement
  if (streak >= 3) {
    hints.push(`Nice ${streak}-day streak! Keep up the consistency to unlock bonus rewards.`)
  } else if (streak === 2) {
    hints.push(`You're on a 2-day streak! Log in tomorrow to reach 3 days and unlock the "Consistent Learner" badge.`)
  }

  // Trade analysis
  if (trades && trades.length > 0) {
    const recentTrades = trades.slice(-5) // Last 5 trades
    const buyTrades = recentTrades.filter(t => t.type === 'buy')
    const sellTrades = recentTrades.filter(t => t.type === 'sell')

    // Check for loss-making trades
    if (sellTrades.length > 0 && portfolio && portfolio.length > 0) {
      sellTrades.forEach(sellTrade => {
        const holding = portfolio.find(h => h.symbol === sellTrade.symbol)
        if (holding) {
          const pnl = (sellTrade.price - holding.avgPrice) * sellTrade.quantity
          if (pnl < 0) {
            hints.push(`Your recent sale of ${sellTrade.symbol.replace('.NS', '')} was at a loss. Review your entry strategy.`)
          }
        }
      })
    }

    // Check for frequent trading
    if (trades.length >= 5 && trades.length < 10) {
      hints.push(`You've made ${trades.length} trades. Great activity! Consider analyzing your portfolio performance.`)
    }
  }

  // Portfolio value milestone
  if (portfolio && portfolio.length > 0) {
    const portfolioValue = portfolio.reduce((sum, holding) => {
      return sum + (holding.avgPrice * holding.quantity)
    }, 0) + (wallet || 0)

    if (portfolioValue > 10500 && portfolioValue < 12000) {
      hints.push(`Your portfolio value has crossed ₹10,500! You've earned the "Smart Investor" badge.`)
    }
  }

  // Level progression
  if (level >= 2 && level < 5) {
    hints.push(`You're at Level ${level}! Keep trading to level up and unlock new features.`)
  }

  // First trade encouragement
  if (trades && trades.length === 1) {
    hints.push(`Congratulations on your first trade! You've earned the "Rookie Trader" badge.`)
  }

  // Return 1-2 hints (prioritize important ones)
  return hints.slice(0, 2)
}

