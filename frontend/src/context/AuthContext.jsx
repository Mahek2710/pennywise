import { createContext, useContext, useState, useEffect } from 'react'
import { authService } from '../services/authService'

const AuthContext = createContext(null)

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Check for stored auth token
    const token = localStorage.getItem('token')
    const userData = localStorage.getItem('user')
    if (token && userData) {
      const parsedUser = JSON.parse(userData)
      
      // Initialize state if missing
      if (!parsedUser.state) {
        parsedUser.state = { 
          streak: 1, 
          lastLogin: Date.now(), 
          badges: [],
          mentorHistory: [],
          completedMissions: []
        }
      } else {
        // Ensure all state fields exist
        if (!parsedUser.state.badges) parsedUser.state.badges = []
        if (!parsedUser.state.mentorHistory) parsedUser.state.mentorHistory = []
        if (!parsedUser.state.completedMissions) parsedUser.state.completedMissions = []
      }
      
      // Frontend does NOT modify streak - backend handles all streak logic
      // Just load the user data as-is from backend
      setUser(parsedUser)
    }
    setLoading(false)
  }, [])

  const login = (userData, token) => {
    // Backend handles ALL streak logic - frontend just stores the data
    // Ensure state structure exists (but don't modify streak/lastLogin)
    if (!userData.state) {
      userData.state = {
        streak: 1,
        lastLogin: Date.now(),
        badges: [],
        mentorHistory: [],
        completedMissions: []
      }
    } else {
      // Ensure all state fields exist (but don't touch streak/lastLogin)
      if (!userData.state.badges) userData.state.badges = []
      if (!userData.state.mentorHistory) userData.state.mentorHistory = []
      if (!userData.state.completedMissions) userData.state.completedMissions = []
    }
    
    // Frontend does NOT modify streak or lastLogin - backend controls these
    setUser(userData)
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
  }

  const markMissionCompleted = async (missionId, rewardXp, rewardBadge) => {
    setUser(prevUser => {
      if (!prevUser) return prevUser

      const completedMissions = prevUser.state?.completedMissions || []
      if (completedMissions.includes(missionId)) {
        return prevUser // Already completed
      }

      // Add XP
      const newXP = (prevUser.xp || 0) + rewardXp
      const newLevel = Math.floor(newXP / 100) + 1

      // Add badge if provided and not already present
      const badges = prevUser.state?.badges || []
      const newBadges = rewardBadge && !badges.includes(rewardBadge)
        ? [...badges, rewardBadge]
        : badges

      const updatedUser = {
        ...prevUser,
        xp: newXP,
        level: newLevel > (prevUser.level || 1) ? newLevel : (prevUser.level || 1),
        state: {
          ...prevUser.state,
          badges: newBadges,
          completedMissions: [...completedMissions, missionId]
        }
      }

      localStorage.setItem('user', JSON.stringify(updatedUser))
      
      // Sync to backend (fire and forget - don't block UI)
      authService.updateUserState(updatedUser.state).catch(error => {
        console.error('Failed to sync mission completion to backend:', error)
        // Mission completion is still saved in localStorage, so it's not lost
      })
      
      return updatedUser
    })
  }

  const updateUser = (updates) => {
    setUser(prevUser => {
      if (!prevUser) return prevUser
      const updatedUser = { 
        ...prevUser, 
        ...updates,
        state: {
          ...prevUser.state,
          ...(updates.state || {}),
          mentorHistory: updates.state?.mentorHistory || prevUser.state?.mentorHistory || [],
          completedMissions: updates.state?.completedMissions || prevUser.state?.completedMissions || []
        }
      }
      localStorage.setItem('user', JSON.stringify(updatedUser))
      return updatedUser
    })
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading, updateUser, markMissionCompleted }}>
      {children}
    </AuthContext.Provider>
  )
}

