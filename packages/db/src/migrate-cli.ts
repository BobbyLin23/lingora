import { runMigrations } from './migrate.js'

const databaseUrl = process.env.DATABASE_URL
const migrationsFolder = process.argv[2] || undefined

if (!databaseUrl) {
  console.error('DATABASE_URL is required to run Drizzle migrations')
  process.exit(1)
}

try {
  await runMigrations(databaseUrl, migrationsFolder)
  console.log('Database migrations applied')
} catch (error) {
  const message = error instanceof Error ? error.message : String(error)
  console.error(`Database migration failed: ${message.replaceAll(databaseUrl, '[redacted]')}`)
  process.exit(1)
}
