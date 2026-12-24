import { and, desc, eq } from 'drizzle-orm'
import type { QueryableDatabase } from '../client.js'
import { backupSnapshots, type BackupSnapshotStatus } from '../schema/index.js'

export type BackupSnapshot = typeof backupSnapshots.$inferSelect
export type NewBackupSnapshot = Omit<
  typeof backupSnapshots.$inferInsert,
  'userId' | 'createdAt' | 'updatedAt'
>

export interface ListBackupSnapshotsOptions {
  limit?: number
}

export function createBackupSnapshotRepository(db: QueryableDatabase) {
  return {
    async create(userId: string, input: NewBackupSnapshot): Promise<BackupSnapshot> {
      const [row] = await db
        .insert(backupSnapshots)
        .values({ ...input, userId })
        .returning()
      if (!row) throw new Error('Failed to create backup snapshot metadata')
      return row
    },

    async listByUser(
      userId: string,
      options: ListBackupSnapshotsOptions = {},
    ): Promise<BackupSnapshot[]> {
      const limit = Math.min(Math.max(options.limit ?? 20, 1), 100)
      return db
        .select()
        .from(backupSnapshots)
        .where(eq(backupSnapshots.userId, userId))
        .orderBy(desc(backupSnapshots.snapshotAt), desc(backupSnapshots.id))
        .limit(limit)
    },

    async findByIdForUser(userId: string, snapshotId: string): Promise<BackupSnapshot | undefined> {
      const [row] = await db
        .select()
        .from(backupSnapshots)
        .where(and(eq(backupSnapshots.id, snapshotId), eq(backupSnapshots.userId, userId)))
        .limit(1)
      return row
    },

    async updateStatusForUser(
      userId: string,
      snapshotId: string,
      status: BackupSnapshotStatus,
    ): Promise<BackupSnapshot | undefined> {
      const [row] = await db
        .update(backupSnapshots)
        .set({ status })
        .where(and(eq(backupSnapshots.id, snapshotId), eq(backupSnapshots.userId, userId)))
        .returning()
      return row
    },

    async deleteForUser(userId: string, snapshotId: string): Promise<boolean> {
      const rows = await db
        .delete(backupSnapshots)
        .where(and(eq(backupSnapshots.id, snapshotId), eq(backupSnapshots.userId, userId)))
        .returning({ id: backupSnapshots.id })
      return rows.length > 0
    },
  }
}
