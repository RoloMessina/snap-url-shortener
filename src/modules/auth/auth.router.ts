import { Router } from 'express'
import { register, login } from './auth.service.js'

export const authRouter = Router()

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

authRouter.post('/register', async (req, res, next) => {
  try {
    const { email, password, name } = req.body as {
      email?: string
      password?: string
      name?: string
    }

    if (!email || !password || !name) {
      res.status(400).json({ error: 'email, password and name are required' })
      return
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Invalid email format' })
      return
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters' })
      return
    }

    const result = await register(email, password, name)
    res.status(201).json(result)
  } catch (err) {
    if (err instanceof Error && err.message === 'Email already in use') {
      res.status(409).json({ error: err.message })
      return
    }
    next(err)
  }
})

authRouter.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body as {
      email?: string
      password?: string
    }

    if (!email || !password) {
      res.status(400).json({ error: 'email and password are required' })
      return
    }

    const result = await login(email, password)
    res.json(result)
  } catch (err) {
    if (err instanceof Error && err.message === 'Invalid credentials') {
      res.status(401).json({ error: err.message })
      return
    }
    next(err)
  }
})
