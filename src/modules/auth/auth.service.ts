import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { db } from '../../db/database.js'
import { config } from '../../config.js'
import type { AuthResult, AuthUser } from './auth.types.js'

interface DbUser {
  id: number
  email: string
  password_hash: string
  name: string
  created_at: string
}

// Fewer rounds in test keeps the suite fast without affecting logic
const SALT_ROUNDS = config.env === 'test' ? 4 : 10

const insertStmt = db.prepare(
  'INSERT INTO users (email, password_hash, name) VALUES (?, ?, ?) RETURNING *',
)
const findByEmailStmt = db.prepare('SELECT * FROM users WHERE email = ?')

function mapUser(row: DbUser): AuthUser {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    createdAt: row.created_at,
  }
}

function signToken(user: AuthUser): string {
  return jwt.sign({ sub: user.id, email: user.email }, config.jwtSecret, {
    expiresIn: '24h',
  })
}

export async function register(
  email: string,
  password: string,
  name: string,
): Promise<AuthResult> {
  const normalizedEmail = email.toLowerCase()
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS)

  let row: DbUser
  try {
    row = insertStmt.get(normalizedEmail, passwordHash, name) as DbUser
  } catch (err) {
    if (err instanceof Error && err.message.includes('UNIQUE constraint failed')) {
      throw new Error('Email already in use')
    }
    throw err
  }

  const user = mapUser(row)
  return { token: signToken(user), user }
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const normalizedEmail = email.toLowerCase()
  const row = findByEmailStmt.get(normalizedEmail) as DbUser | undefined

  // Same message for missing user and wrong password — avoids user enumeration
  if (!row) throw new Error('Invalid credentials')

  const valid = await bcrypt.compare(password, row.password_hash)
  if (!valid) throw new Error('Invalid credentials')

  const user = mapUser(row)
  return { token: signToken(user), user }
}
