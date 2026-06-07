import { randomBytes } from 'node:crypto'
import { db } from '../../db/database.js'
import type { Url } from './urls.types.js'

interface DbRow {
  id: number
  user_id: number
  code: string
  original_url: string
  created_at: string
}

function mapRow(row: DbRow): Url {
  return {
    id: row.id,
    userId: row.user_id,
    code: row.code,
    originalUrl: row.original_url,
    createdAt: row.created_at,
  }
}

function generateCode(): string {
  return randomBytes(4).toString('hex').slice(0, 6)
}

const insertStmt = db.prepare(
  'INSERT INTO urls (user_id, code, original_url) VALUES (?, ?, ?) RETURNING *',
)
const findStmt = db.prepare('SELECT * FROM urls WHERE code = ?')
const listStmt = db.prepare('SELECT * FROM urls ORDER BY id DESC')
const deleteStmt = db.prepare('DELETE FROM urls WHERE code = ?')

export function createUrl(originalUrl: string, userId: number): Url {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const row = insertStmt.get(userId, generateCode(), originalUrl) as DbRow
      return mapRow(row)
    } catch (err) {
      const isCollision =
        err instanceof Error && err.message.includes('UNIQUE constraint failed')
      if (!isCollision || attempt === 4) throw err
    }
  }
  throw new Error('Could not generate a unique code')
}

export function findByCode(code: string): Url | undefined {
  const row = findStmt.get(code) as DbRow | undefined
  return row ? mapRow(row) : undefined
}

export function listUrls(): Url[] {
  return (listStmt.all() as DbRow[]).map(mapRow)
}

export function deleteUrl(code: string, userId: number): void {
  const row = findStmt.get(code) as DbRow | undefined
  if (!row) throw new Error('Short URL not found')
  if (row.user_id !== userId) throw new Error('Forbidden')
  deleteStmt.run(code)
}
