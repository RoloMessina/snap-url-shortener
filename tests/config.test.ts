import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { loadConfig } from '../src/config.js'

const TRACKED = ['PORT', 'NODE_ENV', 'DB_NAME'] as const
const saved: Record<string, string | undefined> = {}

beforeEach(() => {
  for (const k of TRACKED) saved[k] = process.env[k]
})

afterEach(() => {
  for (const k of TRACKED) {
    if (saved[k] === undefined) delete process.env[k]
    else process.env[k] = saved[k]
  }
})

describe('loadConfig – defaults', () => {
  it('uses port 3000 when PORT is not set', () => {
    delete process.env.PORT
    expect(loadConfig().port).toBe(3000)
  })

  it('uses "development" when NODE_ENV is not set', () => {
    delete process.env.NODE_ENV
    expect(loadConfig().env).toBe('development')
  })

  it('uses "snap.db" when DB_NAME is not set', () => {
    delete process.env.DB_NAME
    expect(loadConfig().dbName).toBe('snap.db')
  })
})

describe('loadConfig – env var overrides', () => {
  it('reads PORT from env', () => {
    process.env.PORT = '8080'
    expect(loadConfig().port).toBe(8080)
  })

  it('reads DB_NAME from env', () => {
    process.env.DB_NAME = 'custom.db'
    expect(loadConfig().dbName).toBe('custom.db')
  })
})

describe('loadConfig – production validation', () => {
  it('throws a clear error when DB_NAME is missing in production', () => {
    process.env.NODE_ENV = 'production'
    delete process.env.DB_NAME
    expect(() => loadConfig()).toThrow('DB_NAME must be set when NODE_ENV=production')
  })

  it('does not throw when DB_NAME is provided in production', () => {
    process.env.NODE_ENV = 'production'
    process.env.DB_NAME = 'prod.db'
    expect(() => loadConfig()).not.toThrow()
  })
})
