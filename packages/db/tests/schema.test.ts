import { randomUUID } from 'node:crypto'
import type { PGlite } from '@electric-sql/pglite'
import { eq, getTableColumns } from 'drizzle-orm'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import {
  account,
  authSchema,
  backupSnapshots,
  createBackupSnapshotRepository,
  createUsageEventRepository,
  rateLimit,
  schema as databaseSchema,
  session,
  UsageOwnershipError,
  usageEvents,
  user,
  verification,
} from '../src/index.js'
import { createMigratedTestDatabase } from './helpers/database.js'

const backupSnapshotColumns = [
  'id',
  'user_id',
  'device_id',
  'snapshot_version',
  'snapshot_at',
  'object_key',
  'size_bytes',
  'content_hash',
  'encryption_metadata',
  'schema_version',
  'app_version',
  'status',
  'created_at',
  'updated_at',
]

const usageEventColumns = [
  'id',
  'user_id',
  'request_id',
  'task',
  'provider',
  'model',
  'input_tokens',
  'output_tokens',
  'cost_micros',
  'created_at',
]

let client: PGlite
let db: Awaited<ReturnType<typeof createMigratedTestDatabase>>['db']

function uuid(): string {
  return randomUUID()
}

async function expectDatabaseError(promise: Promise<unknown>, expectedCode: string): Promise<void> {
  await expect(promise).rejects.toSatisfy((error: unknown) => {
    let current: unknown = error
    while (current && typeof current === 'object') {
      const code = (current as { code?: unknown }).code
      if (code === expectedCode) return true
      current = (current as { cause?: unknown }).cause
    }
    return false
  })
}

async function createUser(id = uuid(), email = `${id}@example.com`): Promise<string> {
  await db.insert(user).values({ id, name: 'Test Learner', email })
  return id
}

function snapshotInput(
  overrides: Partial<typeof backupSnapshots.$inferInsert> = {},
): typeof backupSnapshots.$inferInsert {
  return {
    id: uuid(),
    userId: '',
    deviceId: uuid(),
    snapshotVersion: 1,
    snapshotAt: new Date('2026-12-24T08:00:00.000Z'),
    objectKey: `u/placeholder/backups/${uuid()}.enc`,
    sizeBytes: 1024,
    contentHash: 'a'.repeat(64),
    encryptionMetadata: { algorithm: 'AES-256-GCM', keyId: 'key-1' },
    schemaVersion: 1,
    appVersion: '0.1.0',
    ...overrides,
  }
}

function usageInput(
  overrides: Partial<typeof usageEvents.$inferInsert> = {},
): typeof usageEvents.$inferInsert {
  return {
    id: uuid(),
    userId: '',
    requestId: uuid(),
    task: 'judge',
    provider: 'openai-compatible',
    model: 'test-model',
    inputTokens: 100,
    outputTokens: 50,
    costMicros: 1234,
    ...overrides,
  }
}

beforeAll(async () => {
  const migrated = await createMigratedTestDatabase()
  client = migrated.client
  db = migrated.db
})

afterAll(async () => {
  await client.close()
})

describe('Neon server schema', () => {
  it('contains only auth, backup-metadata, and usage-metadata tables and columns', async () => {
    const tables = await client.query<{ table_name: string }>(
      `select table_name from information_schema.tables
       where table_schema = 'public' order by table_name`,
    )
    expect(tables.rows.map((row) => row.table_name)).toEqual([
      'account',
      'backup_snapshots',
      'rate_limit',
      'session',
      'usage_events',
      'user',
      'verification',
    ])

    const backupColumns = await client.query<{ column_name: string }>(
      `select column_name from information_schema.columns
       where table_schema = 'public' and table_name = 'backup_snapshots'
       order by ordinal_position`,
    )
    expect(backupColumns.rows.map((row) => row.column_name)).toEqual(backupSnapshotColumns)

    const usageColumns = await client.query<{ column_name: string }>(
      `select column_name from information_schema.columns
       where table_schema = 'public' and table_name = 'usage_events'
       order by ordinal_position`,
    )
    expect(usageColumns.rows.map((row) => row.column_name)).toEqual(usageEventColumns)

    // Guard the privacy boundary: no prompt/response/source/learning content.
    const forbiddenColumnPattern =
      /prompt|response|content_text|source_text|draft|attempt|judgment|expression|scenario/i
    for (const column of [...backupColumns.rows, ...usageColumns.rows]) {
      expect(column.column_name).not.toMatch(forbiddenColumnPattern)
    }
  })

  it('enforces Better Auth identity, session, account, verification, and rate-limit constraints with cascading ownership', async () => {
    const userId = await createUser('user_auth_constraints', 'owner@example.com')

    await expectDatabaseError(
      db.insert(user).values({
        id: uuid(),
        name: 'Duplicate Email',
        email: 'owner@example.com',
      }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(user).values({
        id: userId,
        name: 'Duplicate ID',
        email: 'other@example.com',
      }),
      '23505',
    )

    const sessionValues = {
      id: 'session-1',
      userId,
      expiresAt: new Date('2026-12-25T08:00:00.000Z'),
      token: 'session-token-1',
    }
    await db.insert(session).values(sessionValues)
    await expectDatabaseError(
      db.insert(session).values({
        ...sessionValues,
        id: 'session-2',
      }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(session).values({
        id: 'session-orphan',
        userId: 'missing-user',
        expiresAt: sessionValues.expiresAt,
        token: 'session-token-orphan',
      }),
      '23503',
    )

    await db.insert(account).values({
      id: 'account-1',
      userId,
      accountId: 'github-123',
      providerId: 'github',
    })
    await db.insert(account).values({
      id: 'account-2',
      userId,
      accountId: 'github-123',
      providerId: 'google',
    })
    await expectDatabaseError(
      db.insert(account).values({
        id: 'account-3',
        userId,
        accountId: 'github-123',
        providerId: 'github',
      }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(account).values({
        id: 'account-orphan',
        userId: 'missing-user',
        accountId: 'google-123',
        providerId: 'google',
      }),
      '23503',
    )

    await db.insert(verification).values({
      id: 'verification-1',
      identifier: 'owner@example.com',
      value: 'token-hash',
      expiresAt: new Date('2026-12-25T08:00:00.000Z'),
    })
    const verificationIndexes = await client.query<{ indexname: string }>(
      `select indexname from pg_indexes
       where schemaname = 'public' and tablename = 'verification'`,
    )
    expect(verificationIndexes.rows.map((row) => row.indexname)).toContain(
      'verification_identifier_idx',
    )

    await db.insert(rateLimit).values({
      id: 'rate-limit-1',
      key: 'sign-in:127.0.0.1',
      count: 1,
      lastRequest: 1798099200000,
    })
    await expectDatabaseError(
      db.insert(rateLimit).values({
        id: 'rate-limit-2',
        key: 'sign-in:127.0.0.1',
        count: 2,
        lastRequest: 1798099200001,
      }),
      '23505',
    )

    await db.delete(user).where(eq(user.id, userId))

    const remainingSessions = await db.select().from(session).where(eq(session.userId, userId))
    const remainingAccounts = await db.select().from(account).where(eq(account.userId, userId))
    expect(remainingSessions).toHaveLength(0)
    expect(remainingAccounts).toHaveLength(0)
  })

  it('enforces backup snapshot uniqueness, validation, and user ownership', async () => {
    const userA = await createUser('user_backup_a')
    const userB = await createUser('user_backup_b')

    const first = snapshotInput({
      userId: userA,
      objectKey: 'u/user_backup_a/snapshots/1.enc',
    })
    await db.insert(backupSnapshots).values(first)

    await expectDatabaseError(
      db.insert(backupSnapshots).values({ ...snapshotInput({ userId: userB }), id: first.id }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(backupSnapshots).values(
        snapshotInput({
          userId: userB,
          objectKey: first.objectKey,
        }),
      ),
      '23505',
    )
    await expectDatabaseError(
      db.insert(backupSnapshots).values(snapshotInput({ userId: 'missing-user' })),
      '23503',
    )

    const invalidCases: Array<Partial<typeof backupSnapshots.$inferInsert>> = [
      { snapshotVersion: 0 },
      { schemaVersion: 0 },
      { sizeBytes: -1 },
      { contentHash: '' },
      { objectKey: '' },
      { appVersion: '' },
      { encryptionMetadata: ['not', 'an', 'object'] as unknown as Record<string, unknown> },
      { status: 'unknown' as 'available' },
    ]
    for (const overrides of invalidCases) {
      await expectDatabaseError(
        db.insert(backupSnapshots).values(
          snapshotInput({
            userId: userA,
            ...overrides,
          }),
        ),
        '23514',
      )
    }

    const repository = createBackupSnapshotRepository(db)
    const scopedSnapshot = await repository.create(userA, {
      id: uuid(),
      deviceId: uuid(),
      snapshotVersion: 1,
      snapshotAt: new Date('2026-12-24T09:00:00.000Z'),
      objectKey: 'u/user_backup_a/snapshots/2.enc',
      sizeBytes: 2048,
      contentHash: 'b'.repeat(64),
      encryptionMetadata: { algorithm: 'AES-256-GCM', keyId: 'key-2' },
      schemaVersion: 1,
      appVersion: '0.1.0',
    })
    expect(scopedSnapshot.userId).toBe(userA)
    expect(scopedSnapshot.status).toBe('available')

    const userBSnapshot = await repository.create(userB, {
      id: uuid(),
      deviceId: uuid(),
      snapshotVersion: 1,
      snapshotAt: new Date('2026-12-24T10:00:00.000Z'),
      objectKey: 'u/user_backup_b/snapshots/1.enc',
      sizeBytes: 4096,
      contentHash: 'c'.repeat(64),
      encryptionMetadata: { algorithm: 'AES-256-GCM', keyId: 'key-3' },
      schemaVersion: 1,
      appVersion: '0.1.0',
    })

    const listA = await repository.listByUser(userA)
    expect(listA.map((row) => row.id)).toEqual([scopedSnapshot.id, first.id])
    const listB = await repository.listByUser(userB)
    expect(listB.map((row) => row.id)).toEqual([userBSnapshot.id])

    expect(await repository.findByIdForUser(userA, first.id)).toBeDefined()
    expect(await repository.findByIdForUser(userB, first.id)).toBeUndefined()
    expect(await repository.updateStatusForUser(userB, first.id, 'deleted')).toBeUndefined()
    expect((await repository.findByIdForUser(userA, first.id))?.status).toBe('available')
    expect(await repository.deleteForUser(userB, first.id)).toBe(false)
    expect(await repository.deleteForUser(userA, first.id)).toBe(true)

    await db.delete(user).where(eq(user.id, userA))
    expect(await repository.listByUser(userA)).toHaveLength(0)
    expect(await repository.listByUser(userB)).toHaveLength(1)
  })

  it('enforces usage event idempotency, validation, user ownership, and cascade deletion', async () => {
    const userA = await createUser('user_usage_a')
    const userB = await createUser('user_usage_b')
    const repository = createUsageEventRepository(db)

    const input = usageInput()
    const first = await repository.record(userA, input)
    expect(first.created).toBe(true)
    expect(first.event.userId).toBe(userA)
    expect(first.event.inputTokens).toBe(100)

    const retry = await repository.record(userA, {
      ...input,
      inputTokens: 999,
    })
    expect(retry.created).toBe(false)
    expect(retry.event.id).toBe(first.event.id)
    expect(retry.event.inputTokens).toBe(100)

    await expect(repository.record(userB, { ...input, id: uuid() })).rejects.toBeInstanceOf(
      UsageOwnershipError,
    )

    await expectDatabaseError(
      db.insert(usageEvents).values({
        ...usageInput({ userId: userA }),
        id: uuid(),
        requestId: input.requestId,
      }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(usageEvents).values({ ...usageInput({ userId: userA }), id: input.id }),
      '23505',
    )
    await expectDatabaseError(
      db.insert(usageEvents).values(usageInput({ userId: 'missing-user' })),
      '23503',
    )

    const invalidCases: Array<Partial<typeof usageEvents.$inferInsert>> = [
      { task: '' },
      { provider: '' },
      { model: '' },
      { inputTokens: -1 },
      { outputTokens: -1 },
      { costMicros: -1 },
    ]
    for (const overrides of invalidCases) {
      await expectDatabaseError(
        db.insert(usageEvents).values(usageInput({ userId: userA, ...overrides })),
        '23514',
      )
    }

    const secondA = await repository.record(userA, usageInput())
    const onlyB = await repository.record(userB, usageInput())

    expect((await repository.listByUser(userA)).map((row) => row.id).sort()).toEqual(
      [first.event.id, secondA.event.id].sort(),
    )
    expect((await repository.listByUser(userB)).map((row) => row.id)).toEqual([onlyB.event.id])
    expect(await repository.findByRequestIdForUser(userA, input.requestId)).toBeDefined()
    expect(await repository.findByRequestIdForUser(userB, input.requestId)).toBeUndefined()

    await db.delete(user).where(eq(user.id, userA))
    expect(await repository.listByUser(userA)).toHaveLength(0)
    expect(await repository.listByUser(userB)).toHaveLength(1)
  })

  it('exposes the Better Auth model keys and camelCase field keys', () => {
    expect(Object.keys(authSchema)).toEqual([
      'user',
      'session',
      'account',
      'verification',
      'rateLimit',
    ])
    expect(Object.keys(databaseSchema)).toEqual([
      'user',
      'session',
      'account',
      'verification',
      'rateLimit',
      'backupSnapshots',
      'usageEvents',
    ])

    expect(Object.keys(getTableColumns(user))).toEqual([
      'id',
      'name',
      'email',
      'emailVerified',
      'image',
      'createdAt',
      'updatedAt',
    ])
    expect(Object.keys(getTableColumns(session))).toEqual([
      'id',
      'expiresAt',
      'token',
      'createdAt',
      'updatedAt',
      'ipAddress',
      'userAgent',
      'userId',
    ])
    expect(Object.keys(getTableColumns(account))).toEqual([
      'id',
      'accountId',
      'providerId',
      'userId',
      'accessToken',
      'refreshToken',
      'idToken',
      'accessTokenExpiresAt',
      'refreshTokenExpiresAt',
      'scope',
      'password',
      'createdAt',
      'updatedAt',
    ])
    expect(Object.keys(getTableColumns(verification))).toEqual([
      'id',
      'identifier',
      'value',
      'expiresAt',
      'createdAt',
      'updatedAt',
    ])
    expect(Object.keys(getTableColumns(rateLimit))).toEqual(['id', 'key', 'count', 'lastRequest'])
  })
})
