import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const missions = [
  {
    id: 'sip',
    title: 'SIP Mission',
    description: 'Set up a Systematic Investment Plan and invest ₹500 weekly for 4 weeks',
    reward: { xp: 50, badge: null },
    steps: [
      'Learn about SIP (Systematic Investment Plan)',
      'Use the SIP Calculator to plan your investment',
      'Make 4 weekly investments of ₹500 each',
      'Track your progress and complete the mission'
    ],
    progress: 0,
    target: 4
  },
  {
    id: 'diversify',
    title: 'Diversification Challenge',
    description: 'Build a portfolio with at least 3 different stocks',
    reward: { xp: 30, badge: null },
    steps: [
      'Research different stocks',
      'Buy stocks from at least 3 different companies',
      'Maintain a diversified portfolio',
      'Complete when you have 3+ different holdings'
    ],
    progress: 0,
    target: 3
  },
  {
    id: 'risk',
    title: 'Risk Management',
    description: 'Maintain portfolio allocation: no single stock > 40%',
    reward: { xp: 40, badge: null },
    steps: [
      'Review your current portfolio allocation',
      'Ensure no single stock exceeds 40% of total value',
      'Rebalance if necessary',
      'Complete when allocation is balanced'
    ],
    progress: 0,
    target: 1
  },
  {
    id: 'mf',
    title: 'Mutual Fund Basics',
    description: 'Learn about mutual funds and complete 5 educational trades',
    reward: { xp: 60, badge: 'Smart Investor' },
    steps: [
      'Learn about mutual funds',
      'Complete 5 trades to gain experience',
      'Understand diversification benefits',
      'Complete when you reach 5 trades'
    ],
    progress: 0,
    target: 5
  }
]

const MentorMissionModal = ({ isOpen, onClose, missionId = null }) => {
  const { user, markMissionCompleted } = useAuth()
  const navigate = useNavigate()
  const [selectedMission, setSelectedMission] = useState(null)

  const completedMissions = user?.state?.completedMissions || []

  // Set selected mission when modal opens with missionId
  useEffect(() => {
    if (isOpen && missionId) {
      const mission = missions.find(m => m.id === missionId)
      if (mission) {
        setSelectedMission(mission)
      }
    } else if (!isOpen) {
      setSelectedMission(null)
    }
  }, [isOpen, missionId])

  const handleStartMission = (mission) => {
    setSelectedMission(mission)
  }

  const handleCompleteMission = (mission) => {
    if (!mission) return

    const missionId = mission.id
    if (completedMissions.includes(missionId)) {
      return // Already completed
    }

    // Use markMissionCompleted from context
    markMissionCompleted(
      missionId,
      mission.reward.xp,
      mission.reward.badge
    )

    setSelectedMission(null)
    // Keep modal open to show all missions
  }

  // Calculate progress for each mission
  const getMissionProgress = (mission) => {
    switch (mission.id) {
      case 'diversify':
        return user?.portfolio?.length || 0
      case 'risk':
        // Check if no stock > 40%
        if (user?.portfolio && user.portfolio.length > 0) {
          const totalValue = user.portfolio.reduce((sum, h) => {
            return sum + (h.avgPrice * h.quantity)
          }, 0) + (user.wallet || 0)
          
          const hasOverConcentration = user.portfolio.some(h => {
            const percentage = ((h.avgPrice * h.quantity) / totalValue) * 100
            return percentage > 40
          })
          return hasOverConcentration ? 0 : 1
        }
        return 0
      case 'mf':
        return user?.trades?.length || 0
      case 'sip':
        // For SIP, check if user has used the calculator
        return completedMissions.includes('sip-calculator') ? 1 : 0
      default:
        return 0
    }
  }

  if (!isOpen) return null

  // If a specific mission is selected, show mission detail view
  if (selectedMission) {
    const progress = getMissionProgress(selectedMission)
    const isCompleted = completedMissions.includes(selectedMission.id)

    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
        <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="p-6 border-b border-border/50 sticky top-0 bg-card/95 backdrop-blur-xl">
            <div className="flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-300 to-indigo-300 bg-clip-text text-transparent">
                  {selectedMission.title}
                </h2>
                <p className="text-sm text-muted-foreground mt-1">{selectedMission.description}</p>
              </div>
              <button
                onClick={() => setSelectedMission(null)}
                className="text-muted-foreground hover:text-foreground transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Mission Steps */}
          <div className="p-6">
            <h3 className="text-lg font-semibold text-foreground mb-4">Mission Steps</h3>
            <div className="space-y-3 mb-6">
              {selectedMission.steps.map((step, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-gradient-to-r from-indigo-500 to-slate-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <span className="text-white text-xs font-bold">{index + 1}</span>
                  </div>
                  <span className="text-foreground/90">{step}</span>
                </div>
              ))}
            </div>

            {/* Progress */}
            <div className="mb-6">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-foreground">Progress</span>
                <span className="text-sm text-muted-foreground">{progress}/{selectedMission.target}</span>
              </div>
              <div className="w-full bg-muted/30 rounded-full h-2">
                <div
                  className="h-2 bg-gradient-to-r from-indigo-500 to-slate-500 rounded-full transition-all duration-300"
                  style={{ width: `${Math.min((progress / selectedMission.target) * 100, 100)}%` }}
                />
              </div>
            </div>

            {/* Actions */}
            {isCompleted ? (
              <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
                <svg className="w-6 h-6 text-green-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
                <div>
                  <div className="font-semibold text-green-400">Mission Completed!</div>
                  <div className="text-sm text-muted-foreground">
                    You earned +{selectedMission.reward.xp} XP
                    {selectedMission.reward.badge && ` and "${selectedMission.reward.badge}" badge`}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex gap-3">
                {selectedMission.id === 'sip' && (
                  <button
                    onClick={() => {
                      navigate('/learning/sip-calculator')
                      onClose()
                    }}
                    className="flex-1 px-4 py-3 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all font-medium"
                  >
                    Open SIP Calculator
                  </button>
                )}
                {progress >= selectedMission.target && (
                  <button
                    onClick={() => handleCompleteMission(selectedMission)}
                    className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-medium"
                  >
                    Complete Mission
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  // Show all missions list
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-card/95 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-6 border-b border-border/50 sticky top-0 bg-card/95 backdrop-blur-xl">
          <div className="flex justify-between items-center">
            <h2 className="text-2xl font-bold bg-gradient-to-r from-slate-300 to-indigo-300 bg-clip-text text-transparent">
              Learning Missions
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
        </div>

        {/* Missions List */}
        <div className="p-6 space-y-4">
          {missions.map((mission) => {
            const isCompleted = completedMissions.includes(mission.id)
            const progress = getMissionProgress(mission)

            return (
              <div
                key={mission.id}
                className={`bg-background/50 border rounded-xl p-5 ${
                  isCompleted 
                    ? 'border-green-500/30 bg-green-500/10' 
                    : 'border-border/50'
                }`}
              >
                <div className="flex justify-between items-start mb-3">
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-foreground mb-1">
                      {mission.title}
                      {isCompleted && (
                        <span className="ml-2 text-green-400 text-sm">✓ Completed</span>
                      )}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">{mission.description}</p>
                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span>Reward: +{mission.reward.xp} XP</span>
                      {mission.reward.badge && <span>+ {mission.reward.badge} Badge</span>}
                    </div>
                  </div>
                </div>

                {!isCompleted && (
                  <div className="flex gap-2 mt-4">
                    <button
                      onClick={() => handleStartMission(mission)}
                      className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all text-sm font-medium"
                    >
                      Start Mission
                    </button>
                    {progress >= mission.target && (
                      <button
                        onClick={() => handleCompleteMission(mission)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all text-sm font-medium"
                      >
                        Complete ({progress}/{mission.target})
                      </button>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default MentorMissionModal
