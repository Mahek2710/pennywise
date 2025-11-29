import fs from 'fs/promises'
import path from 'path'
import { fileURLToPath } from 'url'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { updateStreak, getDefaultState } from '../utils/userUtils.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const USERS_FILE = path.join(__dirname, '../user.json')

// Initialize user.json if it doesn't exist
const ensureUsersFile = async () => {
  try {
    await fs.access(USERS_FILE)
  } catch {
    await fs.writeFile(USERS_FILE, JSON.stringify([], null, 2))
  }
}

// Read users from file
const readUsers = async () => {
  await ensureUsersFile()
  const data = await fs.readFile(USERS_FILE, 'utf-8')
  return JSON.parse(data)
}

// Write users to file
const writeUsers = async (users) => {
  await fs.writeFile(USERS_FILE, JSON.stringify(users, null, 2))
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

export const signUp = async (req, res) => {
  try {
    const { name, email, password } = req.body

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' })
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Invalid email format' })
    }

    // Validate password length
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' })
    }

    const users = await readUsers()

    // Check if user already exists
    if (users.find(u => u.email === email)) {
      return res.status(400).json({ error: 'User with this email already exists' })
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10)

    // Create new user with required structure
    const newUser = {
      id: Date.now().toString(),
      name,
      email,
      passwordHash,
      xp: 0,
      level: 1,
      wallet: 10000,
      portfolio: [],
      trades: [],
      state: getDefaultState()
    }

    users.push(newUser)
    await writeUsers(users)

    // Generate token
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email },
      process.env.JWT_SECRET || 'default-secret-key',
      { expiresIn: '7d' }
    )

    // Return user object without passwordHash
    const { passwordHash: _, ...userResponse } = newUser

    res.status(201).json({
      user: userResponse,
      token
    })
  } catch (error) {
    console.error('Sign up error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

export const signIn = async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' })
    }

    const users = await readUsers()
    const user = users.find(u => u.email === email)

    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Verify password - check both old 'password' field and new 'passwordHash' field for migration
    const passwordHash = user.passwordHash || user.password
    if (!passwordHash) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const isValidPassword = await bcrypt.compare(password, passwordHash)

    if (!isValidPassword) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    // Initialize state if missing
    if (!user.state) {
      user.state = getDefaultState()
    }

    // Ensure all state fields exist
    if (!user.state.badges) user.state.badges = []
    if (!user.state.mentorHistory) user.state.mentorHistory = []
    if (!user.state.completedMissions) user.state.completedMissions = []

    // Update streak using standardized logic
    const now = Date.now()
    const currentStreak = user.state.streak || 1
    const lastLogin = user.state.lastLogin || 0
    
    const { streak, lastLogin: updatedLastLogin } = updateStreak(currentStreak, lastLogin, now)
    
    // Update user state with new streak values
    user.state.streak = streak
    user.state.lastLogin = updatedLastLogin

    // Save updated user
    await updateUser(user)

    // Generate token
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET || 'default-secret-key',
      { expiresIn: '7d' }
    )

    // Return user object without passwordHash
    const { passwordHash: _, password: __, ...userResponse } = user

    res.json({
      user: userResponse,
      token
    })
  } catch (error) {
    console.error('Sign in error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

// Get user by ID (helper function)
const getUserById = async (userId) => {
  const users = await readUsers()
  return users.find(u => u.id === userId)
}

// Update user state (for mission completions, etc.)
export const updateUserState = async (req, res) => {
  try {
    const userId = req.user.userId
    const { state } = req.body

    if (!state) {
      return res.status(400).json({ error: 'State is required' })
    }

    const user = await getUserById(userId)
    if (!user) {
      return res.status(404).json({ error: 'User not found' })
    }

    // Merge state updates
    if (!user.state) {
      user.state = getDefaultState()
    }

    // Update state fields (but don't allow frontend to modify streak/lastLogin)
    if (state.badges !== undefined) user.state.badges = state.badges
    if (state.completedMissions !== undefined) user.state.completedMissions = state.completedMissions
    if (state.mentorHistory !== undefined) user.state.mentorHistory = state.mentorHistory
    // Don't update streak or lastLogin from frontend - backend controls these

    await updateUser(user)

    const { passwordHash, ...userResponse } = user
    res.json({
      success: true,
      user: userResponse
    })
  } catch (error) {
    console.error('Update user state error:', error)
    res.status(500).json({ error: 'Internal server error' })
  }
}

