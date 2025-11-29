import express from 'express'
import { signIn, signUp, updateUserState } from '../controllers/authController.js'
import { authenticateToken } from '../utils/auth.js'

const router = express.Router()

router.post('/signup', signUp)
router.post('/login', signIn)
router.post('/signin', signIn) // Keep for backward compatibility
router.put('/state', authenticateToken, updateUserState) // Update user state (missions, etc.)

export default router

