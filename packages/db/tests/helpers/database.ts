import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { schema } from '../../src/schema/index.js'

export const migrationsFolder = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../drizzle',
)

export async function createEmptyTestDatabase() {
  const client = new PGlite()
  await client.waitReady
  const db = drizzle(client, { schema })
  return { client, db }
}

export async function createMigratedTestDatabase() {
  const database = await createEmptyTestDatabase()
  await migrate(database.db, { migrationsFolder })
  return database
}
