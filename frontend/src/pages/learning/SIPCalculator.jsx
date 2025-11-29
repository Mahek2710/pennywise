import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js'
import { useAuth } from '../../context/AuthContext'

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
)

const SIPCalculator = () => {
  const navigate = useNavigate()
  const { user, updateUser } = useAuth()
  
  const [monthlyInvestment, setMonthlyInvestment] = useState(5000)
  const [years, setYears] = useState(10)
  const [expectedReturn, setExpectedReturn] = useState(12)
  const [results, setResults] = useState(null)
  const [chartData, setChartData] = useState(null)
  const [completed, setCompleted] = useState(false)

  // Check if mission already completed
  useEffect(() => {
    const completedMissions = user?.state?.completedMissions || []
    setCompleted(completedMissions.includes('sip-calculator'))
  }, [user])

  // Calculate SIP
  useEffect(() => {
    if (monthlyInvestment > 0 && years > 0 && expectedReturn > 0) {
      calculateSIP()
    }
  }, [monthlyInvestment, years, expectedReturn])

  const calculateSIP = () => {
    const monthlyRate = expectedReturn / 100 / 12
    const totalMonths = years * 12
    const totalInvested = monthlyInvestment * totalMonths

    // Calculate future value using SIP formula: FV = P * [((1 + r)^n - 1) / r] * (1 + r)
    const futureValue = monthlyInvestment * 
      (((Math.pow(1 + monthlyRate, totalMonths) - 1) / monthlyRate) * (1 + monthlyRate))
    
    const estimatedReturns = futureValue - totalInvested
    const finalCorpus = futureValue

    setResults({
      totalInvested: totalInvested,
      estimatedReturns: estimatedReturns,
      finalCorpus: finalCorpus
    })

    // Generate chart data (yearly progression)
    const yearlyData = []
    const labels = []
    
    for (let year = 1; year <= years; year++) {
      const months = year * 12
      const yearInvested = monthlyInvestment * months
      const yearFV = monthlyInvestment * 
        (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate))
      const yearReturns = yearFV - yearInvested
      
      labels.push(`Year ${year}`)
      yearlyData.push({
        invested: yearInvested,
        returns: yearReturns,
        corpus: yearFV
      })
    }

    setChartData({
      labels,
      datasets: [
        {
          label: 'Total Invested',
          data: yearlyData.map(d => d.invested),
          borderColor: 'rgb(99, 102, 241)',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.4
        },
        {
          label: 'Estimated Returns',
          data: yearlyData.map(d => d.returns),
          borderColor: 'rgb(99, 102, 241)',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          fill: true,
          tension: 0.4
        },
        {
          label: 'Final Corpus',
          data: yearlyData.map(d => d.corpus),
          borderColor: 'rgb(251, 146, 60)',
          backgroundColor: 'rgba(251, 146, 60, 0.1)',
          fill: true,
          tension: 0.4
        }
      ]
    })
  }

  const handleCompleteMission = () => {
    if (completed) return

    const completedMissions = user?.state?.completedMissions || []
    if (completedMissions.includes('sip-calculator')) return

    // Award XP
    const newXP = (user.xp || 0) + 20
    const newLevel = Math.floor(newXP / 100) + 1

    // Add badge if not already present
    const badges = user?.state?.badges || []
    const newBadges = badges.includes('SIP Beginner') 
      ? badges 
      : [...badges, 'SIP Beginner']

    // Update user
    updateUser({
      xp: newXP,
      level: newLevel > (user.level || 1) ? newLevel : (user.level || 1),
      state: {
        ...user.state,
        badges: newBadges,
        completedMissions: [...completedMissions, 'sip-calculator']
      }
    })

    setCompleted(true)
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount)
  }

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: '#9CA3AF',
          font: {
            size: 12
          }
        }
      },
      tooltip: {
        mode: 'index',
        intersect: false,
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${formatCurrency(context.parsed.y)}`
          }
        }
      }
    },
    scales: {
      x: {
        grid: {
          color: 'rgba(55, 65, 81, 0.3)'
        },
        ticks: {
          color: '#9CA3AF'
        }
      },
      y: {
        grid: {
          color: 'rgba(55, 65, 81, 0.3)'
        },
        ticks: {
          color: '#9CA3AF',
          callback: function(value) {
            return formatCurrency(value)
          }
        }
      }
    }
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <button
            onClick={() => navigate('/home')}
            className="mb-4 text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </button>
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-slate-300 via-indigo-300 to-slate-200 bg-clip-text text-transparent">
            SIP Calculator
          </h1>
          <p className="text-muted-foreground text-sm">Calculate your Systematic Investment Plan returns</p>
        </div>

        {/* Calculator Card */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6 md:p-8 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Monthly Investment */}
            <div>
              <label className="block text-sm font-medium mb-2 text-foreground/90">
                Monthly Investment (₹)
              </label>
              <input
                type="number"
                value={monthlyInvestment}
                onChange={(e) => setMonthlyInvestment(Math.max(0, parseFloat(e.target.value) || 0))}
                min="0"
                step="100"
                className="w-full px-4 py-3 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all text-foreground"
                placeholder="5000"
              />
            </div>

            {/* Years */}
            <div>
              <label className="block text-sm font-medium mb-2 text-foreground/90">
                Investment Period (Years)
              </label>
              <input
                type="number"
                value={years}
                onChange={(e) => setYears(Math.max(1, Math.min(50, parseFloat(e.target.value) || 1)))}
                min="1"
                max="50"
                step="1"
                className="w-full px-4 py-3 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all text-foreground"
                placeholder="10"
              />
            </div>

            {/* Expected Return */}
            <div>
              <label className="block text-sm font-medium mb-2 text-foreground/90">
                Expected Return (% p.a.)
              </label>
              <input
                type="number"
                value={expectedReturn}
                onChange={(e) => setExpectedReturn(Math.max(0, Math.min(30, parseFloat(e.target.value) || 0)))}
                min="0"
                max="30"
                step="0.1"
                className="w-full px-4 py-3 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all text-foreground"
                placeholder="12"
              />
            </div>
          </div>

          {/* Results */}
          {results && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="bg-background/50 border border-border/50 rounded-lg p-6">
                <div className="text-sm text-muted-foreground mb-2">Total Invested</div>
                <div className="text-2xl font-bold text-foreground">{formatCurrency(results.totalInvested)}</div>
              </div>

              <div className="bg-background/50 border border-border/50 rounded-lg p-6">
                <div className="text-sm text-muted-foreground mb-2">Estimated Returns</div>
                <div className="text-2xl font-bold text-green-400">{formatCurrency(results.estimatedReturns)}</div>
              </div>

              <div className="bg-background/50 border border-border/50 rounded-lg p-6">
                <div className="text-sm text-muted-foreground mb-2">Final Corpus</div>
                <div className="text-2xl font-bold text-indigo-400">{formatCurrency(results.finalCorpus)}</div>
              </div>
            </div>
          )}

          {/* Chart */}
          {chartData && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">Growth Over Time</h3>
              <div className="bg-background/30 rounded-lg p-4" style={{ height: '400px' }}>
                <Line data={chartData} options={chartOptions} />
              </div>
            </div>
          )}

          {/* Mission Completion Button */}
          <div className="border-t border-border/50 pt-6">
            {completed ? (
              <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <div>
                  <div className="font-semibold text-green-400">Mission Completed!</div>
                  <div className="text-sm text-muted-foreground">You earned 20 XP and "SIP Beginner" badge</div>
                </div>
              </div>
            ) : (
              <button
                onClick={handleCompleteMission}
                className="w-full py-4 px-6 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all font-semibold text-lg shadow-lg shadow-indigo-500/20"
              >
                Complete Mission (+20 XP + "SIP Beginner" Badge)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default SIPCalculator

