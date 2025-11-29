import { analyzeUser } from '../utils/mentorLLM.js'
import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const USERS_FILE = path.join(__dirname, '../user.json')

// Read users from file
const readUsers = async () => {
  const data = await fs.readFile(USERS_FILE, 'utf-8')
  return JSON.parse(data)
}

// Update user in file
const updateUser = async (user) => {
  const users = await readUsers()
  const index = users.findIndex(u => u.id === user.id)
  if (index !== -1) {
    users[index] = user
    await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
  }
}

// Analyze user portfolio and provide insights
export const analyze = async (req, res) => {
  try {
    const userId = req.user.userId
    const { question } = req.body

    // Get user data
    const users = await readUsers()
    const user = users.find(u => u.id === userId)
    
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Prepare user data for analysis
    // Calculate current prices and P/L for portfolio
    const portfolio = (user.portfolio || []).map(holding => {
      // For now, use avgPrice as currentPrice (in production, fetch from stocks API)
      const currentPrice = holding.avgPrice * (1 + (Math.random() - 0.5) * 0.1) // Simulate price movement
      const pnl = (currentPrice - holding.avgPrice) * holding.quantity
      
      return {
        symbol: holding.symbol,
        quantity: holding.quantity,
        avgPrice: holding.avgPrice,
        currentPrice: parseFloat(currentPrice.toFixed(2)),
        pnl: parseFloat(pnl.toFixed(2))
      }
    })

    // Calculate portfolio value and lifetime P/L
    const portfolioValue = portfolio.reduce((sum, h) => sum + (h.currentPrice * h.quantity), 0) + (user.wallet || 0)
    const lifetimePnl = portfolio.reduce((sum, h) => sum + h.pnl, 0)

    const userData = {
      profile: {
        id: user.id,
        name: user.name,
        level: user.level || 1,
        xp: user.xp || 0
      },
      portfolio,
      trades: user.trades || [],
      streak: user.state?.streak || 1,
      badges: user.state?.badges || [],
      wallet: user.wallet || 0,
      portfolioValue: parseFloat(portfolioValue.toFixed(2)),
      lifetimePnl: parseFloat(lifetimePnl.toFixed(2)),
      completedMissions: user.state?.completedMissions || []
    }

    // Get analysis - ensure it always returns a response
    let analysis
    try {
      analysis = await analyzeUser(userData, question)
      
      // Ensure all required fields are present for questions
      if (question) {
        analysis = {
          insight: analysis.insight || analysis.response || 'Let me guide you based on your financial data.',
          calculation: analysis.calculation || '',
          plan: analysis.plan || '',
          sipAmount: analysis.sipAmount || '',
          mfSuggestions: analysis.mfSuggestions || [],
          riskAlert: analysis.riskAlert || '',
          nextActions: analysis.nextActions || [],
          response: analysis.response || analysis.insight || 'Let me guide you based on your financial data.',
          source: analysis.source || 'fallback',
          model: analysis.model
        }
      }
    } catch (error) {
      console.error('Error in analyzeUser:', error)
      // Return fallback response instead of throwing
      analysis = question 
        ? {
            insight: 'Let me guide you based on your financial data. I can help with SIP planning, portfolio diversification, and goal-based investing.',
            calculation: '',
            plan: '',
            sipAmount: '',
            mfSuggestions: [],
            riskAlert: '',
            nextActions: ['Ask about SIP planning', 'Get portfolio advice', 'Learn about mutual funds'],
            response: 'Let me guide you based on your financial data. I can help with SIP planning, portfolio diversification, and goal-based investing.',
            source: 'fallback'
          }
        : {
            insight: 'Welcome! I\'m here to help you with your trading journey.',
            riskAlert: '',
            learningPath: ['Start by making your first trade', 'Learn about diversification', 'Track your portfolio performance'],
            nextActions: ['Explore the stock market', 'Review your portfolio', 'Ask me any questions'],
            source: 'fallback'
          }
    }

    // If question was asked, save to mentor history
    if (question) {
      if (!user.state) user.state = { streak: 1, lastLogin: Date.now(), badges: [], mentorHistory: [], completedMissions: [] }
      if (!user.state.mentorHistory) user.state.mentorHistory = []
      
      // Store full response for history
      const responseText = analysis.response || analysis.insight || 'I understand your question. Keep learning!'
      user.state.mentorHistory.push({
        question,
        response: responseText,
        timestamp: new Date().toISOString(),
        source: analysis.source || 'fallback',
        // Store additional fields for reference
        calculation: analysis.calculation || '',
        plan: analysis.plan || '',
        sipAmount: analysis.sipAmount || '',
        mfSuggestions: analysis.mfSuggestions || []
      })

      // Keep only last 50 messages
      if (user.state.mentorHistory.length > 50) {
        user.state.mentorHistory = user.state.mentorHistory.slice(-50)
      }

      await updateUser(user)
    }

    res.json({
      success: true,
      ...analysis
    })
  } catch (error) {
    console.error('Mentor analyze error:', error)
    // Always return a valid response, never throw
    res.status(500).json({ 
      success: false,
      error: error.message || 'Internal server error',
      insight: question ? 'Let me guide you based on your financial data. Here\'s a safe plan to get started.' : 'Welcome! I\'m here to help you with your trading journey.',
      response: question ? 'Let me guide you based on your financial data. Here\'s a safe plan to get started.' : undefined,
      calculation: '',
      plan: question ? 'Start with a small SIP of ₹5,000 monthly in a diversified equity fund. Increase gradually as you learn more.' : '',
      sipAmount: '',
      mfSuggestions: [],
      riskAlert: '',
      nextActions: ['Start with SIP planning', 'Learn about diversification', 'Set financial goals'],
      source: 'fallback'
    })
  }
}
