import { describe, it, expect } from 'vitest'
import express from 'express'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { authenticate } from '../src/shared/authenticate.js'
import { config } from '../src/config.js'

function makeApp() {
  const app = express()
  app.get('/protected', authenticate, (req, res) => {
    res.json({ user: req.user })
  })
  return app
}

function validToken(overrides: object = {}) {
  return jwt.sign(
    { sub: 42, email: 'user@example.com', ...overrides },
    config.jwtSecret,
    { expiresIn: '1h' },
  )
}

describe('authenticate middleware', () => {
  it('passes and attaches user to req when token is valid', async () => {
    const token = validToken()
    const res = await request(makeApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body.user).toEqual({ id: 42, email: 'user@example.com' })
  })

  it('returns 401 when Authorization header is absent', async () => {
    const res = await request(makeApp()).get('/protected')

    expect(res.status).toBe(401)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 401 when scheme is not Bearer', async () => {
    const res = await request(makeApp())
      .get('/protected')
      .set('Authorization', `Basic dXNlcjpwYXNz`)

    expect(res.status).toBe(401)
  })

  it('returns 401 for a malformed token', async () => {
    const res = await request(makeApp())
      .get('/protected')
      .set('Authorization', 'Bearer not.a.jwt')

    expect(res.status).toBe(401)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 401 for an expired token', async () => {
    // Set exp explicitly in the past — no reliance on ms string parsing
    const expiredToken = jwt.sign(
      { sub: 42, email: 'user@example.com', exp: Math.floor(Date.now() / 1000) - 60 },
      config.jwtSecret,
    )
    const res = await request(makeApp())
      .get('/protected')
      .set('Authorization', `Bearer ${expiredToken}`)

    expect(res.status).toBe(401)
  })

  it('returns 401 for a token signed with a different secret', async () => {
    const token = jwt.sign({ sub: 42, email: 'user@example.com' }, 'wrong-secret')
    const res = await request(makeApp())
      .get('/protected')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(401)
  })
})
