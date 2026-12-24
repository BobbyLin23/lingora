import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { drizzle } from 'drizzle-orm/postgres-js'
import postgres from 'postgres'
import { schema } from './schema/index.js'

export interface DatabaseOptions {
  max?: number
}

export function createDatabase(databaseUrl: string, options: DatabaseOptions = {}) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is required to connect to Neon PostgreSQL')
  }

  // `prepare: false` keeps the client compatible with Neon's pooled
  // connections, where prepared statements can move between backends.
  const client = postgres(databaseUrl, {
    max: options.max ?? 5,
    prepare: false,
  })
  const db = drizzle(client, { schema })

  return { db, client }
}

export type Database = ReturnType<typeof createDatabase>['db']

// Both the postgres-js runtime client and the PGlite test driver satisfy this
// structural database type, so repositories are exercised by real migration
// tests without a network PostgreSQL instance.
export type QueryableDatabase = PgDatabase<PgQueryResultHKT, typeof schema>
