import { describe, it, expect } from 'vitest'
import express, { type Request, type Response, type NextFunction } from 'express'
import request from 'supertest'
import app from '../src/app.js'
import { notFound, errorHandler } from '../src/shared/middleware.js'

describe('404 handler', () => {
  it('returns 404 JSON for an unknown route', async () => {
    const res = await request(app).get('/this-does-not-exist')
    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })

  it('includes the method and path in the error message', async () => {
    const res = await request(app).post('/no-such-route')
    expect(res.status).toBe(404)
    expect(res.body.error).toMatch(/POST/)
    expect(res.body.error).toMatch(/\/no-such-route/)
  })
})

describe('error handler', () => {
  function makeErrApp(message: string) {
    const a = express()
    a.get('/boom', (_req: Request, _res: Response, next: NextFunction) => {
      next(new Error(message))
    })
    a.use(notFound)
    a.use(errorHandler)
    return a
  }

  it('returns 500 on unhandled errors', async () => {
    const res = await request(makeErrApp('something broke')).get('/boom')
    expect(res.status).toBe(500)
    expect(res.body).toHaveProperty('error', 'Internal server error')
  })

  it('includes the error message outside production', async () => {
    // vitest sets NODE_ENV=test, which is not "production"
    const res = await request(makeErrApp('details here')).get('/boom')
    expect(res.body).toHaveProperty('message', 'details here')
  })

  it('hides error details in production', async () => {
    const original = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const res = await request(makeErrApp('secret')).get('/boom')
      expect(res.status).toBe(500)
      expect(res.body).not.toHaveProperty('message')
    } finally {
      process.env.NODE_ENV = original
    }
  })
})
