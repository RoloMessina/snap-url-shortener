type Env = 'development' | 'production' | 'test'

export interface Config {
  port: number
  env: Env
  dbName: string
  jwtSecret: string
}

export function loadConfig(): Config {
  const env = (process.env.NODE_ENV ?? 'development') as Env
  const isProduction = env === 'production'

  const dbName = process.env.DB_NAME
  if (isProduction && !dbName) {
    throw new Error('DB_NAME must be set when NODE_ENV=production')
  }

  return {
    port: process.env.PORT ? Number(process.env.PORT) : 3000,
    env,
    dbName: dbName ?? 'snap.db',
    jwtSecret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production',
  }
}

export const config = loadConfig()
