import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { user } from './auth.js'

export const backupSnapshotStatuses = ['available', 'failed', 'deleted'] as const
export type BackupSnapshotStatus = (typeof backupSnapshotStatuses)[number]

export type BackupEncryptionMetadata = Record<string, unknown>

// Encrypted snapshot metadata only. Snapshot content lives in private R2 and
// never enters Postgres. Field mapping with the local export envelope:
// snapshot_version = snapshotVersion, schema_version = schemaVersion,
// app_version = appVersion, snapshot_at = exportedAt, device_id = deviceId.
export const backupSnapshots = pgTable(
  'backup_snapshots',
  {
    id: uuid('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id').notNull(),
    snapshotVersion: integer('snapshot_version').notNull(),
    snapshotAt: timestamp('snapshot_at', { withTimezone: true, mode: 'date' }).notNull(),
    objectKey: text('object_key').notNull().unique(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull(),
    contentHash: text('content_hash').notNull(),
    encryptionMetadata: jsonb('encryption_metadata').$type<BackupEncryptionMetadata>().notNull(),
    schemaVersion: integer('schema_version').notNull(),
    appVersion: text('app_version').notNull(),
    status: text('status', { enum: backupSnapshotStatuses })
      .$type<BackupSnapshotStatus>()
      .notNull()
      .default('available'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('backup_snapshots_user_id_snapshot_at_idx').on(table.userId, table.snapshotAt),
    index('backup_snapshots_user_id_device_id_idx').on(table.userId, table.deviceId),
    check('backup_snapshots_snapshot_version_check', sql`${table.snapshotVersion} >= 1`),
    check('backup_snapshots_size_bytes_check', sql`${table.sizeBytes} >= 0`),
    check('backup_snapshots_object_key_check', sql`length(${table.objectKey}) > 0`),
    check('backup_snapshots_content_hash_check', sql`length(${table.contentHash}) > 0`),
    check(
      'backup_snapshots_encryption_metadata_check',
      sql`jsonb_typeof(${table.encryptionMetadata}) = 'object'`,
    ),
    check('backup_snapshots_schema_version_check', sql`${table.schemaVersion} >= 1`),
    check('backup_snapshots_app_version_check', sql`length(${table.appVersion}) > 0`),
    check(
      'backup_snapshots_status_check',
      sql`${table.status} in ('available', 'failed', 'deleted')`,
    ),
  ],
)
