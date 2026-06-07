import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { db } from '../src/db/database.js'

const VALID_USER = {
  email: 'alice@example.com',
  password: 'password123',
  name: 'Alice',
}

beforeEach(() => {
  db.exec('DELETE FROM users')
})

describe('POST /auth/register', () => {
  it('returns 201 with token and user on success', async () => {
    const res = await request(app).post('/auth/register').send(VALID_USER)

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      token: expect.any(String),
      user: {
        id: expect.any(Number),
        email: 'alice@example.com',
        name: 'Alice',
        createdAt: expect.any(String),
      },
    })
  })

  it('does not expose the password hash', async () => {
    const res = await request(app).post('/auth/register').send(VALID_USER)

    expect(res.body.user).not.toHaveProperty('password_hash')
    expect(res.body.user).not.toHaveProperty('passwordHash')
  })

  it('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ password: 'password123', name: 'Alice' })

    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 when password is missing', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'alice@example.com', name: 'Alice' })

    expect(res.status).toBe(400)
  })

  it('returns 400 when name is missing', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: 'password123' })

    expect(res.status).toBe(400)
  })

  it('returns 400 for an invalid email format', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ ...VALID_USER, email: 'not-an-email' })

    expect(res.status).toBe(400)
  })

  it('returns 400 when password is shorter than 8 characters', async () => {
    const res = await request(app)
      .post('/auth/register')
      .send({ ...VALID_USER, password: 'short' })

    expect(res.status).toBe(400)
  })

  it('returns 409 when the email is already registered', async () => {
    await request(app).post('/auth/register').send(VALID_USER)
    const res = await request(app).post('/auth/register').send(VALID_USER)

    expect(res.status).toBe(409)
    expect(res.body).toHaveProperty('error')
  })
})

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/auth/register').send(VALID_USER)
  })

  it('returns 200 with token and user on success', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: VALID_USER.email, password: VALID_USER.password })

    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({
      token: expect.any(String),
      user: { email: VALID_USER.email, name: VALID_USER.name },
    })
  })

  it('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: VALID_USER.email, password: 'wrong-password' })

    expect(res.status).toBe(401)
  })

  it('returns 401 for an unknown email', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: 'nobody@example.com', password: VALID_USER.password })

    expect(res.status).toBe(401)
  })

  it('returns 400 when email is missing', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ password: VALID_USER.password })

    expect(res.status).toBe(400)
  })

  it('returns 400 when password is missing', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: VALID_USER.email })

    expect(res.status).toBe(400)
  })

  it('accepts email in any case', async () => {
    const res = await request(app)
      .post('/auth/login')
      .send({ email: VALID_USER.email.toUpperCase(), password: VALID_USER.password })

    expect(res.status).toBe(200)
    expect(res.body.user.email).toBe(VALID_USER.email)
  })
})
