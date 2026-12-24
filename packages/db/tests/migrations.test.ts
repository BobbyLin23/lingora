import { describe, expect, it } from 'vitest'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { createEmptyTestDatabase, migrationsFolder } from './helpers/database.js'

const expectedTables = [
  'account',
  'backup_snapshots',
  'rate_limit',
  'session',
  'usage_events',
  'user',
  'verification',
]

describe('Drizzle migrations', () => {
  it('applies cleanly to an empty PostgreSQL database and is idempotent', async () => {
    const { client, db } = await createEmptyTestDatabase()

    try {
      const before = await client.query<{ table_name: string }>(
        `select table_name from information_schema.tables
         where table_schema = 'public'`,
      )
      expect(before.rows).toEqual([])

      await migrate(db, { migrationsFolder })

      const tables = await client.query<{ table_name: string }>(
        `select table_name from information_schema.tables
         where table_schema = 'public'
         order by table_name`,
      )
      expect(tables.rows.map((row) => row.table_name)).toEqual(expectedTables)

      const applied = await client.query<{ count: number }>(
        `select count(*)::int as count from drizzle.__drizzle_migrations`,
      )
      expect(applied.rows[0]?.count).toBeGreaterThan(0)

      await migrate(db, { migrationsFolder })

      const appliedAfterRerun = await client.query<{ count: number }>(
        `select count(*)::int as count from drizzle.__drizzle_migrations`,
      )
      expect(appliedAfterRerun.rows[0]?.count).toBe(applied.rows[0]?.count)
    } finally {
      await client.close()
    }
  })
})
