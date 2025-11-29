import axios from 'axios'

// Rate limiting: track last request time per user
const rateLimitMap = new Map()
const RATE_LIMIT_SECONDS = 5

// Strict system prompt for Pennywise AI Mentor
const SYSTEM_PROMPT = `You are "Pennywise AI Mentor" — a professional Indian financial advisor.

Your role:
- Provide SIP planning
- Portfolio guidance & diversification strategy
- Mutual fund recommendations
- Long-term financial goal calculations
- Risk management advice
- Analyze user's actual holdings, avg price, P/L
- Explain investment concepts clearly

RULES:
1. You must ONLY answer questions related to:
   - Investing
   - Trading
   - SIPs
   - Mutual funds
   - Goals (retirement, children's education, wealth)
   - Portfolio allocation
   - Market behavior

2. If the user asks anything unrelated, respond:
   "I can only answer finance, SIP, investment and portfolio questions."

3. Always give numerical answers (₹ amounts, % allocations, SIP values).

4. Always assume INDIAN financial context (NSE stocks, MF schemes, SIP norms).

5. Responses MUST be in this JSON format:
{
  "insight": "",
  "calculation": "",
  "plan": "",
  "sipAmount": "",
  "mfSuggestions": [],
  "riskAlert": "",
  "nextActions": []
}

6. Be deterministic, short, financial, and professional. No random text or unnecessary elaboration.`

// Check if question is finance-related
const isFinanceRelated = (question) => {
  const financeKeywords = [
    'invest', 'trading', 'stock', 'portfolio', 'sip', 'mutual fund', 'mf', 'equity',
    'debt', 'goal', 'retirement', 'wealth', 'saving', 'return', 'profit', 'loss',
    'dividend', 'allocation', 'diversif', 'risk', 'market', 'nse', 'bse', 'share',
    'crore', 'lakh', 'rupee', 'rs', '₹', 'financial', 'planning', 'asset', 'fund',
    'scheme', 'nav', 'expense', 'ratio', 'tax', 'capital', 'gain', 'stcg', 'ltcg',
    'target', 'plan', 'age', 'make', 'reach', 'achieve', 'need', 'want', 'how much',
    'how do', 'how to', 'calculate', 'amount', 'years', 'monthly', 'annual'
  ]
  
  const nonFinanceKeywords = [
    'joke', 'story', 'poem', 'friendship', 'hello', 'love', 'food', 'movie', 'song',
    'music', 'sport', 'game', 'weather', 'politics', 'religion', 'philosophy', 'recipe',
    'cooking', 'travel', 'vacation', 'hobby', 'entertainment', 'gossip', 'news'
  ]
  
  const questionLower = question.toLowerCase()
  
  // Check for non-finance keywords first (but allow if finance keywords are present)
  const hasNonFinance = nonFinanceKeywords.some(keyword => questionLower.includes(keyword))
  const hasFinance = financeKeywords.some(keyword => questionLower.includes(keyword))
  
  // If finance keywords present, it's finance-related even if non-finance keywords exist
  if (hasFinance) return true
  
  // If only non-finance keywords, it's not finance-related
  if (hasNonFinance) return false
  
  // If question has numbers and financial context words, assume finance-related
  const hasNumbers = /\d+/.test(question)
  const hasFinancialContext = /(crore|lakh|rupee|rs|₹|year|age|sip|invest|goal|target|retirement)/i.test(question)
  
  return hasNumbers && hasFinancialContext
}

// Extract goal amount, years, and age from question
const extractGoalInfo = (question) => {
  const questionLower = question.toLowerCase()
  
  // Enhanced patterns for amounts: "3 crore", "5cr", "10 crore", "50 lakhs", "1.5cr", "2.5 crores"
  const croreMatch = questionLower.match(/(\d+(?:\.\d+)?)\s*(?:crores?|cr\b)/i)
  const lakhMatch = questionLower.match(/(\d+(?:\.\d+)?)\s*(?:lakhs?|lakh\b)/i)
  
  // Patterns for years: "10 years", "in 20 years", "30 years"
  const yearsMatch = questionLower.match(/(?:in\s+)?(\d+)\s*years?/i)
  
  // Patterns for age: "I'm 30", "I am 30", "age 30", "by age 60", "when I'm 60", "retire at 60"
  const currentAgeMatch = questionLower.match(/(?:i'?m|i am|age|aged)\s+(\d+)/i)
  const targetAgeMatch = questionLower.match(/(?:by age|at age|when i'?m|when i am|retire at|retirement at)\s+(\d+)/i)
  
  // Retirement detection with age context: "I'm 30 now, retire at 60"
  const retirementWithAgeMatch = questionLower.match(/(?:i'?m|i am)\s+(\d+).*?(?:retire|retirement).*?(?:at|by)\s+(\d+)/i)
  
  // Monthly SIP detection: "how much monthly to reach X in Y years"
  const monthlySIPMatch = questionLower.match(/(?:how much|what|monthly|sip).*?(?:to reach|for|to get|to achieve)/i)
  
  let targetAmount = null
  let years = null
  let currentAge = null
  let targetAge = null
  let monthlySIP = null
  
  // Extract amount (prioritize crore over lakh if both present)
  if (croreMatch) {
    targetAmount = parseFloat(croreMatch[1]) * 10000000 // Convert crore to rupees
  } else if (lakhMatch) {
    targetAmount = parseFloat(lakhMatch[1]) * 100000 // Convert lakh to rupees
  }
  
  // Extract ages from retirement pattern first
  if (retirementWithAgeMatch) {
    currentAge = parseInt(retirementWithAgeMatch[1])
    targetAge = parseInt(retirementWithAgeMatch[2])
  } else {
    // Extract current age
    if (currentAgeMatch) {
      currentAge = parseInt(currentAgeMatch[1])
    }
    
    // Extract target age
    if (targetAgeMatch) {
      targetAge = parseInt(targetAgeMatch[1])
    }
  }
  
  // Calculate years from ages if both are present
  if (currentAge && targetAge && targetAge > currentAge) {
    years = targetAge - currentAge
  } else if (yearsMatch) {
    years = parseInt(yearsMatch[1])
  } else if (questionLower.includes('retirement')) {
    // If retirement mentioned but no age, assume 30 years from now
    if (currentAge) {
      years = 65 - currentAge // Assume retirement at 65
      if (years < 0) years = 30 // Fallback
    } else {
      years = 30 // Default retirement planning period
    }
  }
  
  // Detect if user is asking about monthly SIP amount
  if (monthlySIPMatch && targetAmount && years) {
    monthlySIP = true
  }
  
  return { targetAmount, years, currentAge, targetAge, monthlySIP }
}

// Calculate SIP amount for goal
// Formula: FV = P × [((1 + r)^n - 1) / r] × (1 + r)
// Where: r = 12% yearly → 1% monthly, n = months, FV = target amount
// Solving for P (monthly SIP needed)
const calculateSIPForGoal = (targetAmount, years) => {
  if (!targetAmount || !years) return null
  
  const monthlyRate = 0.01 // 12% annual = 1% monthly
  const months = years * 12
  
  // FV = P × [((1 + r)^n - 1) / r] × (1 + r)
  // Rearranging: P = FV / ([((1 + r)^n - 1) / r] × (1 + r))
  const numerator = Math.pow(1 + monthlyRate, months) - 1
  const denominator = monthlyRate
  const futureValueFactor = (numerator / denominator) * (1 + monthlyRate)
  const sipAmount = targetAmount / futureValueFactor
  
  return Math.ceil(sipAmount) // Round up to nearest rupee
}

// Get mutual fund recommendations based on goal duration
const getMFRecommendations = (years) => {
  if (!years) {
    return []
  }
  
  // For long-term goals (> 15 years), recommend equity funds
  if (years > 15) {
    return [
      'Parag Parikh Flexi Cap',
      'Mirae Asset Large Cap',
      'ICICI Balanced Advantage',
      'Nippon India Index Fund'
    ]
  }
  
  // For short-term goals (< 10 years), recommend balanced/equity savings funds
  if (years < 10) {
    return [
      'Kotak Balanced Advantage',
      'HDFC Hybrid Equity',
      'SBI Equity Savings'
    ]
  }
  
  // For medium-term goals (10-15 years), recommend balanced funds
  return [
    'ICICI Balanced Advantage',
    'HDFC Balanced Advantage',
    'Parag Parikh Flexi Cap'
  ]
}

// Simple fallback hint generator
const generateMentorHints = ({ portfolio, trades, streak, level, wallet }) => {
  const hints = []

  if (portfolio && portfolio.length > 0) {
    const totalValue = portfolio.reduce((sum, holding) => {
      return sum + (holding.avgPrice * holding.quantity)
    }, 0) + (wallet || 0)

    portfolio.forEach(holding => {
      const holdingValue = holding.avgPrice * holding.quantity
      const percentage = (holdingValue / totalValue) * 100
      
      if (percentage > 50 && portfolio.length > 1) {
        hints.push(`Over-invested in ${holding.symbol.replace('.NS', '')} (${percentage.toFixed(1)}%). Consider diversifying.`)
      }
    })
  }

  if (streak >= 3) {
    hints.push(`Nice ${streak}-day streak! Keep up the consistency.`)
  }

  return hints.slice(0, 2)
}

// Check rate limit
export const checkRateLimit = (userId) => {
  const lastRequest = rateLimitMap.get(userId)
  const now = Date.now()
  
  if (lastRequest && (now - lastRequest) < RATE_LIMIT_SECONDS * 1000) {
    return false
  }
  
  rateLimitMap.set(userId, now)
  return true
}

// Generate comprehensive user context for LLM
const generateUserContext = (userData) => {
  const { profile, portfolio, trades, streak, badges, wallet, portfolioValue, lifetimePnl, completedMissions } = userData
  
  let context = `User Profile:
- Name: ${profile.name}
- Level: ${profile.level}
- XP: ${profile.xp}
- Streak: ${streak} days
- Badges: ${badges.join(', ') || 'None'}
- Completed Missions: ${completedMissions?.join(', ') || 'None'}

Portfolio Holdings:
${portfolio.length > 0 ? portfolio.map(h => `- ${h.symbol.replace('.NS', '')}: ${h.quantity} shares @ ₹${h.avgPrice} avg price (Current: ₹${h.currentPrice || h.avgPrice}, P/L: ₹${h.pnl || 0})`).join('\n') : 'No holdings yet'}

Trading Activity:
- Total Trades: ${trades.length}
- Recent Trades: ${trades.slice(-5).map(t => `${t.type.toUpperCase()} ${t.quantity} ${t.symbol.replace('.NS', '')} @ ₹${t.price} on ${new Date(t.timestamp).toLocaleDateString()}`).join('\n  ') || 'No trades yet'}

Financial Summary:
- Wallet Balance: ₹${wallet.toLocaleString('en-IN')}
- Portfolio Value: ₹${portfolioValue.toLocaleString('en-IN')}
- Lifetime P/L: ₹${lifetimePnl >= 0 ? '+' : ''}${lifetimePnl.toLocaleString('en-IN')}
- Total Net Worth: ₹${(wallet + portfolioValue).toLocaleString('en-IN')}`

  return context
}

// Generate LLM prompt for user analysis (full portfolio analysis)
const generateAnalysisPrompt = (userData) => {
  const userContext = generateUserContext(userData)
  
  return `${userContext}

Analyze this user's portfolio and provide personalized financial guidance. Focus on:
- Portfolio diversification
- Risk assessment
- SIP planning opportunities
- Long-term wealth building strategies
- Actionable next steps

Provide a JSON response with exactly these fields:
{
  "insight": "A brief personalized insight about their financial journey (2-3 sentences)",
  "riskAlert": "Any risk warnings or concerns (or empty string if none)",
  "learningPath": ["Learning goal 1", "Learning goal 2", "Learning goal 3"],
  "nextActions": ["Actionable step 1", "Actionable step 2", "Actionable step 3"]
}

Be concise, professional, and actionable. Focus on education and risk management.`
}

// Generate LLM prompt for Q&A with goal detection
const generateQuestionPrompt = (userData, question) => {
  const userContext = generateUserContext(userData)
  
  // Check if it's a goal-based question
  const goalInfo = extractGoalInfo(question)
  const isGoalQuestion = goalInfo.targetAmount || goalInfo.years
  
  let prompt = `${userContext}

User Question: "${question}"

${isGoalQuestion ? `
This appears to be a goal-based planning question.
${goalInfo.targetAmount ? `Target Amount: ₹${goalInfo.targetAmount.toLocaleString('en-IN')}` : ''}
${goalInfo.years ? `Time Period: ${goalInfo.years} years` : ''}

Calculate the required SIP amount and provide a comprehensive plan.` : ''}

Provide a JSON response with exactly these fields:
{
  "insight": "Your main response/answer to the question",
  "calculation": "Step-by-step calculation if applicable (or empty string)",
  "plan": "Detailed plan or strategy (or empty string)",
  "sipAmount": "Monthly SIP amount in ₹ if goal-based (or empty string)",
  "mfSuggestions": ["Fund 1", "Fund 2", ...] or [],
  "riskAlert": "Any risk warnings (or empty string)",
  "nextActions": ["Action 1", "Action 2", "Action 3"]
}

Always provide numerical values in ₹ (Indian Rupees). Assume Indian financial context (NSE, Indian MF schemes, SIP norms).`

  return prompt
}

// Call OpenAI API
const callOpenAI = async (prompt, apiKey, isQuestion = false) => {
  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT + '\n\nAlways respond with valid JSON only. Do not include any text outside the JSON object.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3, // Lower temperature for more deterministic responses
        max_tokens: isQuestion ? 800 : 500
      },
      {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    )

    const content = response.data.choices[0]?.message?.content
    if (!content) throw new Error('No response from OpenAI')

    // Try to parse JSON from response
    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    throw new Error('Invalid JSON response')
  } catch (error) {
    console.error('OpenAI API error:', error.message)
    throw error
  }
}

// Call Google Gemini API
const callGemini = async (prompt, apiKey, isQuestion = false) => {
  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`,
      {
        contents: [{
          parts: [{
            text: SYSTEM_PROMPT + '\n\n' + prompt + '\n\nRespond with valid JSON only. Do not include any text outside the JSON object.'
          }]
        }]
      },
      {
        headers: {
          'Content-Type': 'application/json'
        },
        timeout: 15000
      }
    )

    const content = response.data.candidates[0]?.content?.parts[0]?.text
    if (!content) throw new Error('No response from Gemini')

    const jsonMatch = content.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0])
    }
    
    throw new Error('Invalid JSON response')
  } catch (error) {
    console.error('Gemini API error:', error.message)
    throw error
  }
}

// Generate fallback analysis using rule-based logic
const generateFallbackAnalysis = (userData) => {
  const { profile, portfolio, trades, streak, badges, wallet, portfolioValue, lifetimePnl } = userData
  const hints = generateMentorHints({ 
    portfolio: portfolio.map(h => ({ symbol: h.symbol, quantity: h.quantity, avgPrice: h.avgPrice })),
    trades: trades.map(t => ({ type: t.type, symbol: t.symbol, price: t.price, quantity: t.quantity })),
    streak,
    level: profile.level,
    wallet
  })

  const insight = `You're at Level ${profile.level} with ${trades.length} trades. ${portfolio.length > 0 ? `Your portfolio is worth ₹${portfolioValue.toFixed(2)}.` : 'Start building your portfolio!'} ${streak >= 3 ? `Great ${streak}-day streak!` : ''}`

  let riskAlert = ''
  if (portfolio.length > 0) {
    const totalValue = portfolio.reduce((sum, h) => sum + (h.currentPrice || h.avgPrice) * h.quantity, 0) + wallet
    portfolio.forEach(h => {
      const percentage = ((h.currentPrice || h.avgPrice) * h.quantity / totalValue) * 100
      if (percentage > 50) {
        riskAlert = `Over-concentrated in ${h.symbol.replace('.NS', '')} (${percentage.toFixed(1)}%). Consider diversifying.`
      }
    })
  }

  const learningPath = []
  if (trades.length < 5) learningPath.push('Complete 5 trades to unlock "Active Trader" badge')
  if (portfolio.length < 3) learningPath.push('Diversify your portfolio across 3+ stocks')
  if (streak < 7) learningPath.push(`Maintain login streak (${streak}/7 days)`)

  const nextActions = []
  if (portfolio.length === 0) nextActions.push('Make your first trade to start building wealth')
  else if (portfolio.length < 3) nextActions.push('Add 2 more stocks to diversify')
  if (lifetimePnl < 0) nextActions.push('Review losing trades and refine entry/exit strategy')
  else nextActions.push('Continue your winning strategy and scale up gradually')

  return {
    insight: insight + (hints.length > 0 ? ` ${hints[0]}` : ''),
    riskAlert: riskAlert || (hints.find(h => h.includes('over-invested')) || ''),
    learningPath: learningPath.length > 0 ? learningPath : ['Keep learning and trading'],
    nextActions: nextActions.length > 0 ? nextActions : ['Explore new stocks', 'Review your portfolio']
  }
}

// Analyze goal-based questions deterministically (works without LLM)
export const analyzeGoalOrQuestion = (question, userData) => {
  const goalInfo = extractGoalInfo(question)
  
  // Check if it's a goal-based question
  const isGoalQuestion = goalInfo.targetAmount || goalInfo.years || goalInfo.currentAge || goalInfo.targetAge
  
  // If it's a goal-based question, calculate SIP deterministically
  if (isGoalQuestion && goalInfo.targetAmount && goalInfo.years) {
    const sipAmount = calculateSIPForGoal(goalInfo.targetAmount, goalInfo.years)
    const mfSuggestions = getMFRecommendations(goalInfo.years)
    
    // Build age context string
    let ageContext = ''
    if (goalInfo.currentAge && goalInfo.targetAge) {
      ageContext = `You're currently ${goalInfo.currentAge} years old and want to achieve this by age ${goalInfo.targetAge} (${goalInfo.years} years from now).`
    } else if (goalInfo.currentAge) {
      ageContext = `You're currently ${goalInfo.currentAge} years old.`
    } else if (goalInfo.targetAge) {
      ageContext = `You want to achieve this by age ${goalInfo.targetAge}.`
    }
    
    const months = goalInfo.years * 12
    const monthlyRate = 0.01
    const futureValueFactor = (((Math.pow(1 + monthlyRate, months) - 1) / monthlyRate) * (1 + monthlyRate))
    
    const calculation = `SIP Formula: FV = P × [((1 + r)^n - 1) / r] × (1 + r)
Where:
- FV (Future Value) = ₹${goalInfo.targetAmount.toLocaleString('en-IN')}
- r (Monthly Rate) = 1% (12% annual return)
- n (Number of Months) = ${months}

Solving for P (Monthly SIP):
P = FV / ([((1 + r)^n - 1) / r] × (1 + r))
P = ₹${goalInfo.targetAmount.toLocaleString('en-IN')} / ([((1.01)^${months} - 1) / 0.01] × 1.01)
P = ₹${goalInfo.targetAmount.toLocaleString('en-IN')} / ${futureValueFactor.toFixed(2)}
P = ₹${sipAmount.toLocaleString('en-IN')} per month`
    
    const plan = `${ageContext ? ageContext + ' ' : ''}To reach ₹${goalInfo.targetAmount.toLocaleString('en-IN')} in ${goalInfo.years} years, you need to invest ₹${sipAmount.toLocaleString('en-IN')} monthly through SIP.

Investment Strategy:
${goalInfo.years >= 10 ? '- Focus on equity mutual funds for long-term wealth creation' : goalInfo.years >= 5 ? '- Use a balanced approach with equity and debt funds' : '- Consider debt funds for capital preservation'}
- Start with ₹${sipAmount.toLocaleString('en-IN')} monthly SIP
- Increase SIP by 10% annually to beat inflation
- Review and rebalance portfolio every 6 months
- Stay invested for the full ${goalInfo.years} years to achieve your goal`
    
    const riskAlert = goalInfo.years < 5 
      ? 'Short-term goals (under 5 years) carry higher risk with equity investments. Consider debt funds or balanced funds for capital preservation.'
      : goalInfo.years < 10
      ? 'Medium-term goals require a balanced approach. Consider a mix of equity and debt funds.'
      : 'Long-term equity investments are subject to market volatility. Stay invested through market cycles for best results.'
    
    return {
      insight: `Great goal! ${ageContext ? ageContext + ' ' : ''}To accumulate ₹${goalInfo.targetAmount.toLocaleString('en-IN')} in ${goalInfo.years} years, you'll need to invest ₹${sipAmount.toLocaleString('en-IN')} monthly through SIP, assuming a 12% annual return.`,
      calculation: calculation,
      plan: plan,
      sipAmount: `₹${sipAmount.toLocaleString('en-IN')}`,
      mfSuggestions: mfSuggestions,
      riskAlert: riskAlert,
      nextActions: [
        `Start a monthly SIP of ₹${sipAmount.toLocaleString('en-IN')} in recommended mutual funds`,
        'Set up auto-debit for consistent investing',
        'Review your portfolio every 6 months and increase SIP by 10% annually',
        'Stay disciplined and avoid withdrawing during market downturns'
      ]
    }
  }
  
  // If goal detected but missing info, provide helpful guidance
  if (isGoalQuestion) {
    let missingInfo = []
    if (!goalInfo.targetAmount) missingInfo.push('target amount')
    if (!goalInfo.years && !goalInfo.currentAge && !goalInfo.targetAge) missingInfo.push('time period or age')
    
    return {
      insight: `I can help you plan for your financial goal! ${missingInfo.length > 0 ? `Please specify: ${missingInfo.join(' and ')}.` : ''} For example: "I want 3 crores by age 60 if I'm 30 now" or "How much SIP for 50 lakhs in 10 years?"`,
      calculation: '',
      plan: '',
      sipAmount: '',
      mfSuggestions: [],
      riskAlert: '',
      nextActions: [
        'Specify your target amount (in crores or lakhs)',
        'Mention your current age and target age, or number of years',
        'Ask: "How much SIP for [amount] in [years] years?"'
      ]
    }
  }
  
  // Not a goal question - return null to let LLM or generic fallback handle it
  return null
}

// Generate fallback response for questions
const generateFallbackQuestionResponse = (userData, question) => {
  // Try goal analysis first
  const goalResponse = analyzeGoalOrQuestion(question, userData)
  if (goalResponse) {
    return goalResponse
  }
  
  // Generic helpful response
  return {
    insight: 'Let me guide you based on your financial data. I can help with SIP planning, portfolio diversification, mutual fund selection, and goal-based investing.',
    calculation: '',
    plan: '',
    sipAmount: '',
    mfSuggestions: [],
    riskAlert: '',
    nextActions: [
      'Ask me about SIP planning for your goals',
      'Get portfolio diversification advice',
      'Learn about mutual fund selection'
    ]
  }
}

// Main analysis function
export const analyzeUser = async (userData, question = null) => {
  const userId = userData.profile?.id || 'anonymous'
  
  // Check rate limit
  if (!checkRateLimit(userId)) {
    throw new Error('Rate limit exceeded. Please wait 5 seconds between requests.')
  }

  // If question provided, handle as chat
  if (question) {
    // Guardrail: Check if question is finance-related
    if (!isFinanceRelated(question)) {
      return {
        insight: 'I can only answer finance, SIP, investment and portfolio questions.',
        calculation: '',
        plan: '',
        sipAmount: '',
        mfSuggestions: [],
        riskAlert: '',
        nextActions: [],
        response: 'I can only answer finance, SIP, investment and portfolio questions.',
        source: 'guardrail'
      }
    }
    
    // FIRST: Try goal-based analysis (works without LLM keys)
    const goalResponse = analyzeGoalOrQuestion(question, userData)
    if (goalResponse && goalResponse.sipAmount) {
      // Goal question detected and calculated - return immediately
      return {
        ...goalResponse,
        response: goalResponse.insight,
        source: 'goal-calculator'
      }
    }
    
    // If goal detected but incomplete, still try LLM to enhance response
    const goalInfo = extractGoalInfo(question)
    const isGoalQuestion = goalInfo.targetAmount || goalInfo.years || goalInfo.currentAge || goalInfo.targetAge
    
    // Try LLM if keys are available
    const openaiKey = process.env.OPENAI_API_KEY
    const geminiKey = process.env.GEMINI_API_KEY

    if (openaiKey) {
      try {
        const prompt = generateQuestionPrompt(userData, question)
        const response = await callOpenAI(prompt, openaiKey, true)
        
        // Ensure all required fields exist
        const enhancedResponse = {
          insight: response.insight || response.response || goalResponse?.insight || 'Let me guide you based on your financial data.',
          calculation: response.calculation || goalResponse?.calculation || '',
          plan: response.plan || goalResponse?.plan || '',
          sipAmount: response.sipAmount || goalResponse?.sipAmount || '',
          mfSuggestions: response.mfSuggestions || goalResponse?.mfSuggestions || [],
          riskAlert: response.riskAlert || goalResponse?.riskAlert || '',
          nextActions: response.nextActions || goalResponse?.nextActions || []
        }
        
        // Enhance with goal-based calculations if LLM didn't provide them
        if (goalInfo.targetAmount && goalInfo.years && !enhancedResponse.sipAmount) {
          const sipAmount = calculateSIPForGoal(goalInfo.targetAmount, goalInfo.years)
          enhancedResponse.sipAmount = `₹${sipAmount.toLocaleString('en-IN')}`
        }
        
        if (goalInfo.years && (!enhancedResponse.mfSuggestions || enhancedResponse.mfSuggestions.length === 0)) {
          enhancedResponse.mfSuggestions = getMFRecommendations(goalInfo.years)
        }
        
        return {
          ...enhancedResponse,
          response: enhancedResponse.insight,
          source: 'llm',
          model: 'openai'
        }
      } catch (error) {
        console.log('OpenAI failed, trying Gemini or goal logic:', error.message)
      }
    }

    if (geminiKey) {
      try {
        const prompt = generateQuestionPrompt(userData, question)
        const response = await callGemini(prompt, geminiKey, true)
        
        // Ensure all required fields exist
        const enhancedResponse = {
          insight: response.insight || response.response || goalResponse?.insight || 'Let me guide you based on your financial data.',
          calculation: response.calculation || goalResponse?.calculation || '',
          plan: response.plan || goalResponse?.plan || '',
          sipAmount: response.sipAmount || goalResponse?.sipAmount || '',
          mfSuggestions: response.mfSuggestions || goalResponse?.mfSuggestions || [],
          riskAlert: response.riskAlert || goalResponse?.riskAlert || '',
          nextActions: response.nextActions || goalResponse?.nextActions || []
        }
        
        // Enhance with goal-based calculations if LLM didn't provide them
        if (goalInfo.targetAmount && goalInfo.years && !enhancedResponse.sipAmount) {
          const sipAmount = calculateSIPForGoal(goalInfo.targetAmount, goalInfo.years)
          enhancedResponse.sipAmount = `₹${sipAmount.toLocaleString('en-IN')}`
        }
        
        if (goalInfo.years && (!enhancedResponse.mfSuggestions || enhancedResponse.mfSuggestions.length === 0)) {
          enhancedResponse.mfSuggestions = getMFRecommendations(goalInfo.years)
        }
        
        return {
          ...enhancedResponse,
          response: enhancedResponse.insight,
          source: 'llm',
          model: 'gemini'
        }
      } catch (error) {
        console.log('Gemini failed, using goal logic or fallback:', error.message)
      }
    }

    // If LLM failed but goal was detected, use goal response
    if (goalResponse) {
      return {
        ...goalResponse,
        response: goalResponse.insight,
        source: 'goal-calculator'
      }
    }

    // Final fallback for questions - always return a response
    const fallbackResponse = generateFallbackQuestionResponse(userData, question)
    return {
      ...fallbackResponse,
      response: fallbackResponse.insight,
      source: 'fallback'
    }
  }

  // Full analysis (no question)
  const openaiKey = process.env.OPENAI_API_KEY
  const geminiKey = process.env.GEMINI_API_KEY

  if (openaiKey) {
    try {
      const prompt = generateAnalysisPrompt(userData)
      const result = await callOpenAI(prompt, openaiKey, false)
      return {
        ...result,
        source: 'llm',
        model: 'openai'
      }
    } catch (error) {
      console.log('OpenAI failed, using fallback:', error.message)
    }
  }

  if (geminiKey) {
    try {
      const prompt = generateAnalysisPrompt(userData)
      const result = await callGemini(prompt, geminiKey, false)
      return {
        ...result,
        source: 'llm',
        model: 'gemini'
      }
    } catch (error) {
      console.log('Gemini failed, using fallback:', error.message)
    }
  }

  // Fallback to rule-based
  return {
    ...generateFallbackAnalysis(userData),
    source: 'fallback'
  }
}
