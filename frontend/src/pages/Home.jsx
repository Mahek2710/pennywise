import { useState, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { stocksService } from '../services/stocksService'
import { generateMentorHints } from '../services/mentorAgent.js'
import MentorMissionModal from '../components/MentorMissionModal'

const Home = () => {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [stocks, setStocks] = useState([])
  const [mentorHints, setMentorHints] = useState([])
  const [portfolioValue, setPortfolioValue] = useState(0)
  const [totalPNL, setTotalPNL] = useState(0)
  const [missionModalOpen, setMissionModalOpen] = useState(false)
  const [activeMission, setActiveMission] = useState(null)

  // Fetch stocks to calculate portfolio value
  useEffect(() => {
    const fetchStocks = async () => {
      try {
        const response = await stocksService.getAllStocks()
        setStocks(response.stocks || [])
      } catch (error) {
        console.error('Error fetching stocks:', error)
      }
    }
    fetchStocks()
  }, [])

  // Calculate portfolio value and P/L
  useEffect(() => {
    if (stocks.length > 0 && user?.portfolio) {
      let value = 0
      let pnl = 0

      user.portfolio.forEach(holding => {
        const stock = stocks.find(s => s.symbol === holding.symbol)
        const currentPrice = stock?.price || holding.avgPrice
        const holdingValue = currentPrice * holding.quantity
        const holdingPNL = (currentPrice - holding.avgPrice) * holding.quantity

        value += holdingValue
        pnl += holdingPNL
      })

      setPortfolioValue(value + (user.wallet || 0))
      setTotalPNL(pnl)
    }
  }, [stocks, user?.portfolio, user?.wallet])

  // Generate mentor hints
  useEffect(() => {
    if (user) {
      const hints = generateMentorHints({
        portfolio: user.portfolio || [],
        trades: user.trades || [],
        streak: user.state?.streak || 1,
        level: user.level || 1,
        wallet: user.wallet || 0
      })
      setMentorHints(hints)
    }
  }, [user])

  const handleLogout = () => {
    logout()
    navigate('/signin')
  }

  // Calculate XP progress
  const currentXP = (user?.xp || 0) % 100
  const xpProgress = (currentXP / 100) * 100
  const level = user?.level || 1
  const streak = user?.state?.streak || 1
  const badges = user?.state?.badges || []
  const wallet = user?.wallet || 0

  // Format number
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(price)
  }

  // Badge descriptions
  const badgeDescriptions = {
    'Rookie Trader': 'Made your first trade',
    'Active Trader': 'Completed 5 trades',
    'Consistent Learner': 'Maintained a 3-day streak',
    'Smart Investor': 'Portfolio value exceeded ₹10,500'
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-slate-300 via-indigo-300 to-slate-200 bg-clip-text text-transparent">
            Pennywise
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-muted-foreground">Welcome, {user?.name || user?.email}</span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-secondary text-secondary-foreground rounded-md hover:opacity-90 transition-opacity"
            >
              Logout
            </button>
          </div>
        </div>

        {/* XP & Level Progress Bar */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h2 className="text-2xl font-bold text-foreground">Level {level}</h2>
              <p className="text-sm text-muted-foreground">XP: {currentXP}/100</p>
            </div>
            <div className="text-right">
              <div className="text-sm text-muted-foreground">Total XP</div>
              <div className="text-xl font-semibold text-foreground">{user?.xp || 0}</div>
            </div>
          </div>
          <div className="w-full bg-muted/30 rounded-full h-4 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-slate-500 rounded-full transition-all duration-500 ease-out"
              style={{ width: `${xpProgress}%` }}
            />
          </div>
        </div>

        {/* Quick Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-sm text-muted-foreground mb-2">Wallet Balance</div>
            <div className="text-3xl font-bold text-foreground">{formatPrice(wallet)}</div>
          </div>

          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-sm text-muted-foreground mb-2">Portfolio Value</div>
            <div className="text-3xl font-bold text-foreground">{formatPrice(portfolioValue)}</div>
          </div>

          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
            <div className="text-sm text-muted-foreground mb-2">Total P/L</div>
            <div className={`text-3xl font-bold ${totalPNL >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {totalPNL >= 0 ? '+' : ''}{formatPrice(totalPNL)}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Daily Streak Tracker */}
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-4">
              <svg className="w-6 h-6 text-orange-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
              </svg>
              <h3 className="text-xl font-semibold text-foreground">Daily Streak</h3>
            </div>
            <div className="mb-4">
              <div className="text-4xl font-bold text-foreground mb-2">{streak} days</div>
              {streak < 7 && (
                <p className="text-sm text-muted-foreground">
                  Bonus XP in: {7 - streak} {7 - streak === 1 ? 'day' : 'days'}
                </p>
              )}
              {streak >= 7 && (
                <p className="text-sm text-green-400">Maximum streak bonus active!</p>
              )}
            </div>
          </div>

          {/* Achievement Badges */}
          <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-foreground mb-4">Achievements</h3>
            {badges.length === 0 ? (
              <p className="text-sm text-muted-foreground">No badges yet. Start trading to earn achievements!</p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {badges.map((badge, index) => (
                  <div
                    key={index}
                    className="group relative bg-gradient-to-br from-indigo-500/20 to-slate-500/20 border border-indigo-500/30 rounded-lg px-4 py-2 cursor-help"
                    title={badgeDescriptions[badge] || badge}
                  >
                    <div className="text-sm font-semibold text-foreground">{badge}</div>
                    <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 hidden group-hover:block bg-card border border-border rounded-lg px-3 py-2 text-xs text-foreground shadow-lg z-10 whitespace-nowrap">
                      {badgeDescriptions[badge] || badge}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Mentor Suggestion Box */}
        {mentorHints.length > 0 && (
          <div className="bg-card/80 backdrop-blur-xl border border-indigo-500/30 rounded-xl shadow-2xl p-6 mb-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-slate-500 flex items-center justify-center">
                <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              </div>
              <h3 className="text-xl font-semibold text-foreground">Mentor Insights</h3>
            </div>
            <div className="space-y-3">
              {mentorHints.map((hint, index) => (
                <div key={index} className="text-sm text-foreground/90 bg-muted/20 rounded-lg p-4 border-l-4 border-indigo-500">
                  {hint}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Link
            to="/stocks"
            className="bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-xl p-6 hover:from-indigo-700 hover:to-slate-700 transition-all shadow-lg shadow-indigo-500/20 group"
          >
            <h3 className="text-xl font-semibold mb-2 group-hover:scale-105 transition-transform">
              Stock Market
            </h3>
            <p className="text-sm text-white/80">
              View real-time NSE stock prices and market data
            </p>
          </Link>

          <Link
            to="/portfolio"
            className="bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-xl p-6 hover:from-indigo-700 hover:to-slate-700 transition-all shadow-lg shadow-indigo-500/20 group"
          >
            <h3 className="text-xl font-semibold mb-2 group-hover:scale-105 transition-transform">
              Portfolio
            </h3>
            <p className="text-sm text-white/80">
              View your holdings and track P/L
            </p>
          </Link>

          <Link
            to="/mentor"
            className="bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-xl p-6 hover:from-indigo-700 hover:to-slate-700 transition-all shadow-lg shadow-indigo-500/20 group"
          >
            <h3 className="text-xl font-semibold mb-2 group-hover:scale-105 transition-transform">
              Mentor
            </h3>
            <p className="text-sm text-white/80">
              Get personalized trading guidance
            </p>
          </Link>
        </div>
      </div>

      {/* Mission Modal */}
      <MentorMissionModal
        isOpen={missionModalOpen}
        onClose={() => {
          setMissionModalOpen(false)
          setActiveMission(null)
        }}
        missionId={activeMission}
      />
    </div>
  )
}

export default Home
