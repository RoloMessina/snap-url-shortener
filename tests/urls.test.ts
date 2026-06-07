import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { db } from '../src/db/database.js'

const ALICE = { email: 'alice@example.com', password: 'password123', name: 'Alice' }
const BOB = { email: 'bob@example.com', password: 'password123', name: 'Bob' }

let token: string

beforeEach(async () => {
  db.exec('DELETE FROM urls')
  db.exec('DELETE FROM users')
  const res = await request(app).post('/auth/register').send(ALICE)
  token = res.body.token as string
})

async function createUrl(url = 'https://example.com') {
  return request(app)
    .post('/urls')
    .set('Authorization', `Bearer ${token}`)
    .send({ url })
}

describe('POST /urls', () => {
  it('creates a short URL and returns 201', async () => {
    const res = await createUrl()

    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({
      code: expect.stringMatching(/^[0-9a-f]{6}$/),
      originalUrl: 'https://example.com',
      createdAt: expect.any(String),
    })
  })

  it('returns 401 without a token', async () => {
    const res = await request(app).post('/urls').send({ url: 'https://example.com' })
    expect(res.status).toBe(401)
  })

  it('returns 400 when url field is missing', async () => {
    const res = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({})
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })

  it('returns 400 for a non-URL string', async () => {
    const res = await request(app)
      .post('/urls')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'not-a-url' })
    expect(res.status).toBe(400)
    expect(res.body).toHaveProperty('error')
  })
})

describe('GET /:code', () => {
  it('redirects to the original URL with 301', async () => {
    const { body } = await createUrl()
    const res = await request(app).get(`/${body.code as string}`)

    expect(res.status).toBe(301)
    expect(res.headers.location).toBe('https://example.com')
  })

  it('returns 404 for an unknown code', async () => {
    const res = await request(app).get('/xxxxxx')
    expect(res.status).toBe(404)
    expect(res.body).toHaveProperty('error')
  })
})

describe('GET /urls', () => {
  it('returns an empty array when no URLs exist', async () => {
    const res = await request(app).get('/urls')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })

  it('lists all created URLs in descending order', async () => {
    await createUrl('https://first.com')
    await createUrl('https://second.com')

    const res = await request(app).get('/urls')

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(2)
    expect(res.body[0].originalUrl).toBe('https://second.com')
  })

  it('each item has the expected shape', async () => {
    await createUrl()
    const res = await request(app).get('/urls')

    expect(res.body[0]).toMatchObject({
      id: expect.any(Number),
      userId: expect.any(Number),
      code: expect.stringMatching(/^[0-9a-f]{6}$/),
      originalUrl: 'https://example.com',
      createdAt: expect.any(String),
    })
  })
})

describe('DELETE /urls/:code', () => {
  it('deletes a URL and returns 204', async () => {
    const { body } = await createUrl()
    const res = await request(app)
      .delete(`/urls/${body.code as string}`)
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(204)
  })

  it('returns 401 without a token', async () => {
    const { body } = await createUrl()
    const res = await request(app).delete(`/urls/${body.code as string}`)

    expect(res.status).toBe(401)
  })

  it('returns 404 for a non-existent code', async () => {
    const res = await request(app)
      .delete('/urls/nonexist')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(404)
  })

  it('returns 403 when user does not own the URL', async () => {
    const { body } = await createUrl()

    const bobRes = await request(app).post('/auth/register').send(BOB)
    const bobToken = bobRes.body.token as string

    const res = await request(app)
      .delete(`/urls/${body.code as string}`)
      .set('Authorization', `Bearer ${bobToken}`)

    expect(res.status).toBe(403)
  })
})
