import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { createDatabase } from './client.js'

const defaultMigrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../drizzle',
)

/**
 * Apply pending Drizzle migrations once. Drizzle tracks applied migrations in
 * the database, so rerunning this release/pre-start step is idempotent.
 */
export async function runMigrations(
  databaseUrl: string,
  migrationsFolder = defaultMigrationsFolder,
): Promise<void> {
  const { db, client } = createDatabase(databaseUrl, { max: 1 })
  try {
    await migrate(db, { migrationsFolder })
  } finally {
    await client.end({ timeout: 5 })
  }
}
