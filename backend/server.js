import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { authenticateToken } from './utils/auth.js'
import authRoutes from './routes/auth.js'
import stocksRoutes from './routes/stocks.js'
import tradeRoutes from './routes/trade.js'
import portfolioRoutes from './routes/portfolio.js'
import mentorRoutes from './routes/mentor.js'
import learningRoutes from './routes/learning.js'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Public routes (no authentication required)
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Pennywise API is running' })
})
app.use('/api/auth', authRoutes)

// Protected routes (authentication required)
app.use('/api/stocks', authenticateToken, stocksRoutes)
app.use('/api/trade', authenticateToken, tradeRoutes)
app.use('/api/portfolio', authenticateToken, portfolioRoutes)
app.use('/api/mentor', authenticateToken, mentorRoutes)
app.use('/api/learning', authenticateToken, learningRoutes)

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' })
})

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack)
  res.status(500).json({ error: 'Something went wrong!' })
})

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
})

