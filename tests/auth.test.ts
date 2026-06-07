import { describe, it, expect, beforeEach } from 'vitest'
import jwt from 'jsonwebtoken'
import { register, login } from '../src/modules/auth/auth.service.js'
import { db } from '../src/db/database.js'
import { config } from '../src/config.js'

beforeEach(() => {
  db.exec('DELETE FROM users')
})

describe('register', () => {
  it('returns a JWT and user on success', async () => {
    const result = await register('user@example.com', 'password123', 'Alice')

    expect(result.token).toBeTypeOf('string')
    expect(result.user).toMatchObject({
      id: expect.any(Number),
      email: 'user@example.com',
      name: 'Alice',
      createdAt: expect.any(String),
    })
  })

  it('JWT payload contains sub and email', async () => {
    const { token } = await register('user@example.com', 'password123', 'Alice')
    const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload

    expect(payload.sub).toBeTypeOf('number')
    expect(payload.email).toBe('user@example.com')
  })

  it('throws when the email is already in use', async () => {
    await register('dup@example.com', 'password123', 'Alice')

    await expect(
      register('dup@example.com', 'other-pass', 'Bob'),
    ).rejects.toThrow('Email already in use')
  })
})

describe('login', () => {
  beforeEach(async () => {
    await register('user@example.com', 'correct-pass', 'Alice')
  })

  it('returns a JWT and user on success', async () => {
    const result = await login('user@example.com', 'correct-pass')

    expect(result.token).toBeTypeOf('string')
    expect(result.user).toMatchObject({
      email: 'user@example.com',
      name: 'Alice',
    })
  })

  it('throws on wrong password', async () => {
    await expect(
      login('user@example.com', 'wrong-pass'),
    ).rejects.toThrow('Invalid credentials')
  })

  it('throws on unknown email', async () => {
    await expect(
      login('nobody@example.com', 'any-pass'),
    ).rejects.toThrow('Invalid credentials')
  })

  it('normalizes email to lowercase before looking up', async () => {
    const result = await login('USER@EXAMPLE.COM', 'correct-pass')
    expect(result.user.email).toBe('user@example.com')
  })
})
