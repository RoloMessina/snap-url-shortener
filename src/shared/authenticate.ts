import jwt from 'jsonwebtoken'
import type { Request, Response, NextFunction } from 'express'
import { config } from '../config.js'

declare global {
  namespace Express {
    interface Request {
      user?: { id: number; email: string }
    }
  }
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization

  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authorization header missing or malformed' })
    return
  }

  const token = header.slice(7)

  try {
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload
    req.user = { id: Number(payload.sub), email: payload.email as string }
    next()
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' })
  }
}
