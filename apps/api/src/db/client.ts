import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'

const databaseUrl =
  process.env.DATABASE_URL ?? 'postgres://schedulist:schedulist@localhost:5432/schedulist'

export const pool = new Pool({ connectionString: databaseUrl })

export const db = drizzle(pool)

