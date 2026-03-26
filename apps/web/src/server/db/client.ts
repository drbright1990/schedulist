import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

type GlobalDb = { schedulistPool?: Pool; schedulistDb?: ReturnType<typeof drizzle> }

const globalForDb = globalThis as unknown as GlobalDb

export function getDb() {
  const databaseUrl = process.env.DATABASE_URL ?? process.env.POSTGRES_URL ?? process.env.POSTGRES_URL_NON_POOLING
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required')
  }

  const pool =
    globalForDb.schedulistPool ??
    new Pool({
      connectionString: databaseUrl,
      max: process.env.NODE_ENV === 'production' ? 1 : 5,
    })

  globalForDb.schedulistPool = pool
  globalForDb.schedulistDb = globalForDb.schedulistDb ?? drizzle(pool)

  return globalForDb.schedulistDb
}
