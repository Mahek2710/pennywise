/**
 * User utility functions for streak management
 * All streak logic is centralized here to ensure consistency
 */

// Constants
const ONE_HOUR_MS = 1000 * 60 * 60
const ONE_DAY_MS = 24 * ONE_HOUR_MS
const TWO_DAYS_MS = 48 * ONE_HOUR_MS

/**
 * Convert lastLogin to timestamp if it's stored as ISO string
 * @param {number|string} lastLogin - Last login time (timestamp or ISO string)
 * @returns {number} - Timestamp in milliseconds
 */
const normalizeLastLogin = (lastLogin) => {
  if (typeof lastLogin === 'string') {
    const timestamp = new Date(lastLogin).getTime()
    return isNaN(timestamp) ? 0 : timestamp
  }
  if (typeof lastLogin === 'number') {
    return lastLogin
  }
  return 0
}

/**
 * Validate streak and lastLogin values
 * @param {number} streak - Current streak value
 * @param {number} lastLogin - Last login timestamp
 * @param {number} now - Current timestamp
 * @returns {boolean} - True if values are valid
 */
const isValidStreak = (streak, lastLogin, now) => {
  // Check for invalid streak
  if (streak < 0 || isNaN(streak)) {
    return false
  }
  
  // Check for invalid lastLogin
  if (isNaN(lastLogin) || lastLogin === 0) {
    return false
  }
  
  // Check if lastLogin is in the future (allow 1 hour buffer for clock skew)
  if (lastLogin > now + ONE_HOUR_MS) {
    return false
  }
  
  return true
}

/**
 * Update streak based on time difference
 * @param {number} currentStreak - Current streak value
 * @param {number} lastLogin - Last login timestamp (normalized)
 * @param {number} now - Current timestamp
 * @returns {object} - { streak, lastLogin } with updated values
 */
export const updateStreak = (currentStreak, lastLogin, now = Date.now()) => {
  // Normalize lastLogin to timestamp
  const normalizedLastLogin = normalizeLastLogin(lastLogin)
  
  // Validate current values
  if (!isValidStreak(currentStreak || 1, normalizedLastLogin, now)) {
    // Reset to valid state
    return {
      streak: 1,
      lastLogin: now
    }
  }
  
  // If lastLogin is missing or invalid, initialize
  if (!normalizedLastLogin || normalizedLastLogin === 0) {
    return {
      streak: 1,
      lastLogin: now
    }
  }
  
  // Calculate time difference
  const diff = now - normalizedLastLogin
  
  // If less than 24 hours, don't increment (same day login)
  if (diff < ONE_DAY_MS) {
    return {
      streak: currentStreak || 1,
      lastLogin: now
    }
  }
  
  // If between 24-48 hours, increment streak (consecutive day)
  if (diff >= ONE_DAY_MS && diff < TWO_DAYS_MS) {
    const newStreak = (currentStreak || 1) + 1
    
    // Safety check: prevent streak from jumping more than 1
    if (newStreak > (currentStreak || 1) + 1) {
      return {
        streak: 1,
        lastLogin: now
      }
    }
    
    return {
      streak: newStreak,
      lastLogin: now
    }
  }
  
  // More than 48 hours - streak broken, reset to 1
  return {
    streak: 1,
    lastLogin: now
  }
}

/**
 * Initialize default user state
 * @returns {object} - Default state object
 */
export const getDefaultState = () => {
  return {
    streak: 1,
    lastLogin: Date.now(),
    badges: [],
    mentorHistory: [],
    completedMissions: []
  }
}

