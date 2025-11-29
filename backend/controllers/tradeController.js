import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import { calculateNewAveragePrice } from '../utils/tradeUtils.js'
import { checkAndAwardBadges } from '../utils/badgeUtils.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const USERS_FILE = path.join(__dirname, '../user.json')

// Read users from file
const readUsers = async () => {
  const data = await fs.readFile(USERS_FILE, 'utf-8')
  return JSON.parse(data)
}

// Write users to file
const writeUsers = async (users) => {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
}

// Get user by ID
const getUserById = async (userId) => {
  const users = await readUsers()
  return users.find(u => u.id === userId)
}

// Update user in file
const updateUser = async (user) => {
  const users = await readUsers()
  const index = users.findIndex(u => u.id === user.id)
  if (index !== -1) {
    users[index] = user
    await writeUsers(users)
  }
}

// Buy stock
export const buyStock = async (req, res) => {
  try {
    let { symbol, price, quantity } = req.body
    const userId = req.user.userId

    // Normalize symbol format
    if (symbol && !symbol.includes('.')) {
      symbol = `${symbol}.NS`
    }

    // Validation
    if (!symbol || !price || !quantity) {
      return res.status(400).json({ error: 'Symbol, price, and quantity are required' })
    }

    if (quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' })
    }

    if (price <= 0) {
      return res.status(400).json({ error: 'Price must be greater than 0' })
    }

    // Get user
    const user = await getUserById(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Initialize portfolio and trades if they don't exist
    if (!user.portfolio) user.portfolio = []
    if (!user.trades) user.trades = []
    if (user.wallet === undefined) user.wallet = 10000

    const totalCost = price * quantity

    // Check if user has enough funds
    if (user.wallet < totalCost) {
      return res.status(400).json({ error: 'Insufficient funds' })
    }

    // Deduct from wallet
    user.wallet = user.wallet - totalCost

    // Find or create holding
    let holding = user.portfolio.find(h => h.symbol === symbol)
    
    if (holding) {
      // Update existing holding
      const newAvgPrice = calculateNewAveragePrice(
        holding.quantity,
        holding.avgPrice,
        quantity,
        price
      )
      holding.quantity += quantity
      holding.avgPrice = parseFloat(newAvgPrice.toFixed(2))
    } else {
      // Create new holding
      holding = {
        symbol,
        quantity,
        avgPrice: price
      }
      user.portfolio.push(holding)
    }

    // Add trade to history
    const trade = {
      id: Date.now().toString(),
      symbol,
      type: 'buy',
      price: parseFloat(price.toFixed(2)),
      quantity,
      timestamp: new Date().toISOString()
    }
    user.trades.push(trade)

    // Add XP (10 per trade)
    user.xp = (user.xp || 0) + 10

    // Update level if needed (every 100 XP = 1 level)
    const newLevel = Math.floor(user.xp / 100) + 1
    if (newLevel > user.level) {
      user.level = newLevel
    }

    // Check and award badges
    const newBadges = checkAndAwardBadges(user)

    // Save user
    await updateUser(user)

    // Return updated data (excluding sensitive info)
    const { passwordHash, ...userResponse } = user

    res.json({
      success: true,
      message: 'Stock purchased successfully',
      wallet: user.wallet,
      portfolio: user.portfolio,
      xp: user.xp,
      level: user.level,
      state: user.state,
      newBadges: newBadges || [],
      trade
    })
  } catch (error) {
    console.error('Buy stock error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

// Sell stock
export const sellStock = async (req, res) => {
  try {
    let { symbol, price, quantity } = req.body
    const userId = req.user.userId

    // Normalize symbol format
    if (symbol && !symbol.includes('.')) {
      symbol = `${symbol}.NS`
    }

    // Validation
    if (!symbol || !price || !quantity) {
      return res.status(400).json({ error: 'Symbol, price, and quantity are required' })
    }

    if (quantity <= 0) {
      return res.status(400).json({ error: 'Quantity must be greater than 0' })
    }

    if (price <= 0) {
      return res.status(400).json({ error: 'Price must be greater than 0' })
    }

    // Get user
    const user = await getUserById(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Initialize portfolio and trades if they don't exist
    if (!user.portfolio) user.portfolio = []
    if (!user.trades) user.trades = []
    if (user.wallet === undefined) user.wallet = 10000

    // Find holding
    const holding = user.portfolio.find(h => h.symbol === symbol)
    
    if (!holding) {
      return res.status(400).json({ error: 'You do not own this stock' })
    }

    if (holding.quantity < quantity) {
      return res.status(400).json({ error: 'Insufficient quantity to sell' })
    }

    // Calculate proceeds
    const proceeds = price * quantity

    // Credit wallet
    user.wallet = user.wallet + proceeds

    // Update or remove holding
    holding.quantity -= quantity
    if (holding.quantity === 0) {
      // Remove holding if quantity becomes 0
      user.portfolio = user.portfolio.filter(h => h.symbol !== symbol)
    }

    // Add trade to history
    const trade = {
      id: Date.now().toString(),
      symbol,
      type: 'sell',
      price: parseFloat(price.toFixed(2)),
      quantity,
      timestamp: new Date().toISOString()
    }
    user.trades.push(trade)

    // Add XP (10 per trade)
    user.xp = (user.xp || 0) + 10

    // Update level if needed
    const newLevel = Math.floor(user.xp / 100) + 1
    if (newLevel > user.level) {
      user.level = newLevel
    }

    // Check and award badges
    const newBadges = checkAndAwardBadges(user)

    // Save user
    await updateUser(user)

    // Return updated data (excluding sensitive info)
    const { passwordHash, ...userResponse } = user

    res.json({
      success: true,
      message: 'Stock sold successfully',
      wallet: user.wallet,
      portfolio: user.portfolio,
      xp: user.xp,
      level: user.level,
      state: user.state,
      newBadges: newBadges,
      trade
    })
  } catch (error) {
    console.error('Sell stock error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}
