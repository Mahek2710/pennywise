import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { mentorService } from '../services/mentorService'
import MentorMissionModal from '../components/MentorMissionModal'

const Mentor = () => {
  const navigate = useNavigate()
  const { user, updateUser } = useAuth()
  const [analysis, setAnalysis] = useState(null)
  const [loading, setLoading] = useState(true)
  const [question, setQuestion] = useState('')
  const [asking, setAsking] = useState(false)
  const [conversation, setConversation] = useState([])
  const [missionModalOpen, setMissionModalOpen] = useState(false)
  const [activeMission, setActiveMission] = useState(null)

  // Load analysis on mount
  useEffect(() => {
    loadAnalysis()
    loadConversation()
  }, [])

  const loadAnalysis = async () => {
    try {
      setLoading(true)
      const result = await mentorService.analyze()
      setAnalysis(result)
    } catch (error) {
      console.error('Error loading analysis:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadConversation = () => {
    const history = user?.state?.mentorHistory || []
    // Interleave questions and responses in chronological order
    const conversation = []
    history.forEach(item => {
      conversation.push({
        type: 'user',
        content: item.question
      })
      conversation.push({
        type: 'mentor',
        content: item.response,
        source: item.source,
        calculation: item.calculation || '',
        plan: item.plan || '',
        sipAmount: item.sipAmount || '',
        mfSuggestions: item.mfSuggestions || [],
        riskAlert: item.riskAlert || '',
        nextActions: item.nextActions || []
      })
    })
    setConversation(conversation)
  }

  const handleAskQuestion = async (e) => {
    e.preventDefault()
    if (!question.trim() || asking) return

    try {
      setAsking(true)
      const userMessage = question.trim()
      setQuestion('')

      // Add user message to conversation
      const newUserMsg = { type: 'user', content: userMessage }
      setConversation(prev => [...prev, newUserMsg])

      // Get response
      const result = await mentorService.analyze(userMessage)
      
      // Add mentor response with all fields
      const mentorMsg = {
        type: 'mentor',
        content: result.response || result.insight || 'Let me guide you based on your financial data.',
        source: result.source,
        calculation: result.calculation,
        plan: result.plan,
        sipAmount: result.sipAmount,
        mfSuggestions: result.mfSuggestions || [],
        riskAlert: result.riskAlert,
        nextActions: result.nextActions || []
      }
      setConversation(prev => [...prev, mentorMsg])

      // Update user state with new history
      const history = user?.state?.mentorHistory || []
      const newHistory = [...history, {
        question: userMessage,
        response: mentorMsg.content,
        timestamp: new Date().toISOString(),
        source: result.source,
        calculation: result.calculation,
        plan: result.plan,
        sipAmount: result.sipAmount,
        mfSuggestions: result.mfSuggestions || []
      }].slice(-50) // Keep last 50

      updateUser({
        state: {
          ...user.state,
          mentorHistory: newHistory
        }
      })
    } catch (error) {
      console.error('Error asking question:', error)
      setConversation(prev => [...prev, {
        type: 'mentor',
        content: 'Let me guide you based on your financial data. Here\'s a safe plan to get started.',
        source: 'fallback',
        calculation: '',
        plan: 'Start with a small SIP of ₹5,000 monthly in a diversified equity fund. Increase gradually as you learn more.',
        sipAmount: '',
        mfSuggestions: [],
        riskAlert: '',
        nextActions: ['Start with SIP planning', 'Learn about diversification', 'Set financial goals']
      }])
    } finally {
      setAsking(false)
    }
  }

  const handleAction = (action) => {
    switch (action) {
      case 'sip':
        setActiveMission('sip')
        setMissionModalOpen(true)
        break
      case 'diversify':
        setActiveMission('diversify')
        setMissionModalOpen(true)
        break
      case 'risk':
        setActiveMission('risk')
        setMissionModalOpen(true)
        break
      case 'mf':
        setActiveMission('mf')
        setMissionModalOpen(true)
        break
      case 'highlight':
        navigate('/portfolio')
        break
      case 'addXP':
        // This would typically call an API, for now just show message
        alert('Feature coming soon!')
        break
      default:
        break
    }
  }

  return (
    <div className="min-h-screen p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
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
              AI Trading Mentor
            </h1>
            <p className="text-muted-foreground text-sm">Get personalized insights and guidance</p>
          </div>
          <button
            onClick={() => {
              setActiveMission(null)
              setMissionModalOpen(true)
            }}
            className="px-4 py-2 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all font-medium"
          >
            Missions
          </button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="text-muted-foreground">Analyzing your portfolio...</div>
          </div>
        ) : analysis ? (
          <>
            {/* Analysis Bubbles */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Insight */}
              {analysis.insight && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-slate-500 flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Insight</h3>
                  </div>
                  <p className="text-foreground/90 mb-4">{analysis.insight}</p>
                  <div className="text-xs text-muted-foreground">
                    Source: {analysis.source || 'fallback'} {analysis.model && `(${analysis.model})`}
                  </div>
                </div>
              )}

              {/* SIP Amount - Highlight Card */}
              {analysis.sipAmount && (
                <div className="bg-gradient-to-br from-green-500/20 to-emerald-500/20 backdrop-blur-xl border-2 border-green-500/50 rounded-xl shadow-2xl p-6 ring-2 ring-green-500/20">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-r from-green-500 to-emerald-500 flex items-center justify-center shadow-lg">
                      <svg className="w-7 h-7 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Recommended SIP</h3>
                  </div>
                  <p className="text-4xl font-bold text-green-400 mb-2">{analysis.sipAmount}</p>
                  <p className="text-sm text-muted-foreground font-medium">Monthly investment amount</p>
                </div>
              )}

              {/* Calculation */}
              {analysis.calculation && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-slate-500 to-indigo-500 flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Calculation</h3>
                  </div>
                  <pre className="text-foreground/90 whitespace-pre-wrap font-mono text-sm bg-background/80 p-4 rounded-lg border border-border/50 overflow-x-auto">{analysis.calculation}</pre>
                </div>
              )}

              {/* Plan */}
              {analysis.plan && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Plan</h3>
                  </div>
                  <p className="text-foreground/90 whitespace-pre-wrap">{analysis.plan}</p>
                </div>
              )}

              {/* Risk Alert */}
              {analysis.riskAlert && (
                <div className="bg-card/80 backdrop-blur-xl border border-red-500/30 rounded-xl shadow-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center">
                      <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Risk Alert</h3>
                  </div>
                  <p className="text-foreground/90">{analysis.riskAlert}</p>
                  <button
                    onClick={() => handleAction('highlight')}
                    className="mt-4 px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all text-sm font-medium"
                  >
                    View Portfolio
                  </button>
                </div>
              )}

              {/* Mutual Fund Suggestions */}
              {analysis.mfSuggestions && analysis.mfSuggestions.length > 0 && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-r from-indigo-500 to-slate-500 flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                      </svg>
                    </div>
                    <h3 className="text-xl font-semibold text-foreground">Mutual Fund Suggestions</h3>
                  </div>
                  <ul className="space-y-2">
                    {analysis.mfSuggestions.map((fund, index) => (
                      <li key={index} className="flex items-start gap-2">
                        <span className="text-indigo-400 mt-1">•</span>
                        <span className="text-foreground/90">{fund}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Learning Path & Next Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              {/* Learning Path */}
              {analysis.learningPath && analysis.learningPath.length > 0 && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <h3 className="text-xl font-semibold text-foreground mb-4">Learning Path</h3>
                  <ul className="space-y-3">
                    {analysis.learningPath.map((goal, index) => (
                      <li key={index} className="flex items-start gap-3">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-r from-indigo-500 to-slate-500 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <span className="text-white text-xs font-bold">{index + 1}</span>
                        </div>
                        <span className="text-foreground/90">{goal}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Next Actions */}
              {analysis.nextActions && analysis.nextActions.length > 0 && (
                <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
                  <h3 className="text-xl font-semibold text-foreground mb-4">Next Actions</h3>
                  <div className="space-y-3">
                    {analysis.nextActions.map((action, index) => (
                      <button
                        key={index}
                    onClick={() => {
                      const actionLower = action.toLowerCase()
                      if (actionLower.includes('sip')) {
                        handleAction('sip')
                      } else if (actionLower.includes('diversif')) {
                        handleAction('diversify')
                      } else if (actionLower.includes('risk')) {
                        handleAction('risk')
                      } else if (actionLower.includes('mission')) {
                        setActiveMission(null)
                        setMissionModalOpen(true)
                      } else {
                        navigate('/stocks')
                      }
                    }}
                        className="w-full text-left px-4 py-3 bg-gradient-to-r from-indigo-500/10 to-slate-500/10 border border-indigo-500/20 rounded-lg hover:from-indigo-500/20 hover:to-slate-500/20 transition-all group"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-foreground/90 group-hover:text-foreground">{action}</span>
                          <svg className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </>
        ) : null}

        {/* Chat Section */}
        <div className="bg-card/80 backdrop-blur-xl border border-border/50 rounded-xl shadow-2xl p-6">
          <h3 className="text-xl font-semibold text-foreground mb-4">Ask Your Mentor</h3>
          
          {/* Conversation History */}
          {conversation.length > 0 && (
            <div className="mb-4 space-y-4 max-h-96 overflow-y-auto">
              {conversation.map((msg, index) => (
                <div
                  key={index}
                  className={`flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-4 ${
                      msg.type === 'user'
                        ? 'bg-gradient-to-r from-indigo-600 to-slate-600 text-white'
                        : 'bg-muted/50 text-foreground'
                    }`}
                  >
                    <p className="text-sm">{msg.content}</p>
                    
                    {/* Show additional fields for mentor responses */}
                    {msg.type === 'mentor' && (
                      <div className="mt-3 space-y-2">
                        {msg.sipAmount && (
                          <div className="bg-green-500/20 border border-green-500/30 rounded p-2">
                            <p className="text-xs text-green-400 font-semibold">Recommended SIP: {msg.sipAmount}</p>
                          </div>
                        )}
                        {msg.calculation && (
                          <div className="bg-slate-500/20 border border-slate-500/30 rounded p-2">
                            <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono">{msg.calculation}</pre>
                          </div>
                        )}
                        {msg.plan && (
                          <div className="bg-orange-500/20 border border-orange-500/30 rounded p-2">
                            <p className="text-xs text-orange-400 whitespace-pre-wrap">{msg.plan}</p>
                          </div>
                        )}
                        {msg.mfSuggestions && msg.mfSuggestions.length > 0 && (
                          <div className="bg-slate-500/20 border border-slate-500/30 rounded p-2">
                            <p className="text-xs text-slate-300 font-semibold mb-1">MF Suggestions:</p>
                            <ul className="text-xs text-slate-400 space-y-1">
                              {msg.mfSuggestions.map((fund, idx) => (
                                <li key={idx}>• {fund}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {msg.riskAlert && (
                          <div className="bg-red-500/20 border border-red-500/30 rounded p-2">
                            <p className="text-xs text-red-400">⚠️ {msg.riskAlert}</p>
                          </div>
                        )}
                        {msg.nextActions && msg.nextActions.length > 0 && (
                          <div className="bg-indigo-500/20 border border-indigo-500/30 rounded p-2">
                            <p className="text-xs text-indigo-300 font-semibold mb-1">Next Actions:</p>
                            <ul className="text-xs text-indigo-400 space-y-1">
                              {msg.nextActions.map((action, idx) => (
                                <li key={idx}>• {action}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                    
                    {msg.source && msg.type === 'mentor' && (
                      <p className="text-xs opacity-70 mt-2">Source: {msg.source}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Question Input */}
          <form onSubmit={handleAskQuestion} className="flex gap-3">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask a question about trading, portfolio, or strategy..."
              className="flex-1 px-4 py-3 bg-background/50 border border-input/50 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 focus:border-indigo-500/50 transition-all text-foreground placeholder:text-muted-foreground/50"
              disabled={asking}
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-slate-600 text-white rounded-lg hover:from-indigo-700 hover:to-slate-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed font-medium"
            >
              {asking ? 'Asking...' : 'Ask'}
            </button>
          </form>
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

export default Mentor
