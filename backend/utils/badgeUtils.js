// Check and award badges based on user activity
export const checkAndAwardBadges = (user) => {
  // Initialize state if missing
  if (!user.state) {
    user.state = {
      streak: 1,
      lastLogin: Date.now(),
      badges: [],
      mentorHistory: [],
      completedMissions: []
    }
  }
  
  // Ensure all state fields exist
  if (!user.state.badges) user.state.badges = []
  if (!user.state.mentorHistory) user.state.mentorHistory = []
  if (!user.state.completedMissions) user.state.completedMissions = []
  
  const badges = user.state.badges || []
  const newBadges = []

  // First Trade badge
  if (user.trades && user.trades.length >= 1 && !badges.includes('Rookie Trader')) {
    newBadges.push('Rookie Trader')
  }

  // 5 Trades badge
  if (user.trades && user.trades.length >= 5 && !badges.includes('Active Trader')) {
    newBadges.push('Active Trader')
  }

  // 3-Day Streak badge
  if (user.state?.streak >= 3 && !badges.includes('Consistent Learner')) {
    newBadges.push('Consistent Learner')
  }

  // Portfolio value > ₹10,500 badge
  const portfolioValue = user.portfolio?.reduce((sum, holding) => {
    // We'll need current prices, but for now estimate based on avgPrice
    return sum + (holding.avgPrice * holding.quantity)
  }, 0) || 0
  const totalValue = (user.wallet || 0) + portfolioValue

  if (totalValue > 10500 && !badges.includes('Smart Investor')) {
    newBadges.push('Smart Investor')
  }

  // Update badges if new ones were awarded
  if (newBadges.length > 0) {
    if (!user.state) {
      user.state = { 
        streak: 1, 
        lastLogin: Date.now(), 
        badges: [],
        mentorHistory: [],
        completedMissions: []
      }
    }
    user.state.badges = [...badges, ...newBadges]
  }

  return newBadges
}

