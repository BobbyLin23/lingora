import type { LocalDataContext } from '../context'
import { LOCAL_SCHEMA_VERSION } from '../database'
import {
  LocalStorageValidationError,
  LocalStorageVersionError,
  runStorageOperation,
} from '../errors'
import { isUuid } from '../ids'
import {
  LOCAL_EXPORT_FORMAT,
  LOCAL_EXPORT_VERSION,
  type LocalDataExport,
  type LocalDataTables,
  type LocalStoreName,
  type SettingRecord,
} from '../types'
import { assertNonEmptyString, normalizeIsoTimestamp } from '../validation'
import type { SettingsRepository } from './settings'

export const LOCAL_STORE_NAMES: readonly LocalStoreName[] = [
  'sources',
  'expressions',
  'conversations',
  'messages',
  'scenarios',
  'attempts',
  'judgments',
  'decisions',
  'reviewItems',
  'xpEvents',
  'settings',
  'drafts',
]

export interface SnapshotRepository {
  exportSnapshot(): Promise<LocalDataExport>
  restoreSnapshot(snapshot: unknown): Promise<void>
  deleteAllLocalData(): Promise<void>
}

function sortById<T extends { id: string }>(records: T[]): T[] {
  return [...records].sort((left, right) => left.id.localeCompare(right.id))
}

function sortSettings(settings: SettingRecord[]): SettingRecord[] {
  return [...settings].sort((left, right) => left.key.localeCompare(right.key))
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validateRecordList(value: unknown, store: LocalStoreName): Record<string, unknown>[] {
  if (!Array.isArray(value)) {
    throw new LocalStorageValidationError(`Export data.${store} must be a list.`)
  }
  const keyField = store === 'settings' ? 'key' : 'id'
  for (let index = 0; index < value.length; index += 1) {
    const entry = value[index]
    if (!isRecord(entry)) {
      throw new LocalStorageValidationError(`Export data.${store}[${index}] must be a record.`)
    }
    assertNonEmptyString(entry[keyField], `data.${store}[${index}].${keyField}`)
  }
  return value as Record<string, unknown>[]
}

export function parseLocalExport(value: unknown): LocalDataExport {
  if (!isRecord(value)) {
    throw new LocalStorageValidationError('Local export must be a JSON object.')
  }
  if (value.format !== LOCAL_EXPORT_FORMAT) {
    throw new LocalStorageValidationError(`Local export format must be "${LOCAL_EXPORT_FORMAT}".`)
  }
  if (typeof value.snapshotVersion !== 'number' || !Number.isInteger(value.snapshotVersion)) {
    throw new LocalStorageValidationError('Local export snapshotVersion must be an integer.')
  }
  if (value.snapshotVersion > LOCAL_EXPORT_VERSION) {
    throw new LocalStorageVersionError(
      'This local export was created by a newer app version and cannot be restored yet.',
    )
  }
  if (value.snapshotVersion !== LOCAL_EXPORT_VERSION) {
    throw new LocalStorageValidationError('Unsupported local export snapshot version.')
  }
  if (typeof value.schemaVersion !== 'number' || !Number.isInteger(value.schemaVersion)) {
    throw new LocalStorageValidationError('Local export schemaVersion must be an integer.')
  }
  if (value.schemaVersion > LOCAL_SCHEMA_VERSION) {
    throw new LocalStorageVersionError(
      'This local export uses a newer database schema and cannot be restored yet.',
    )
  }
  if (value.schemaVersion !== LOCAL_SCHEMA_VERSION) {
    throw new LocalStorageValidationError('Unsupported local database schema version.')
  }
  assertNonEmptyString(value.appVersion, 'appVersion')
  const exportedAt = normalizeIsoTimestamp(value.exportedAt, 'exportedAt')
  if (!isUuid(value.deviceId)) {
    throw new LocalStorageValidationError('deviceId must be a UUID.')
  }
  if (!isRecord(value.data)) {
    throw new LocalStorageValidationError('Local export data must be an object.')
  }

  const validated: Partial<Record<LocalStoreName, Record<string, unknown>[]>> = {}
  for (const store of LOCAL_STORE_NAMES) {
    validated[store] = validateRecordList(value.data[store], store)
  }

  return {
    format: LOCAL_EXPORT_FORMAT,
    snapshotVersion: value.snapshotVersion,
    schemaVersion: value.schemaVersion,
    appVersion: value.appVersion,
    exportedAt,
    deviceId: value.deviceId,
    data: validated as unknown as LocalDataTables,
  }
}

export function createSnapshotRepository(
  ctx: LocalDataContext,
  settings: SettingsRepository,
): SnapshotRepository {
  const { db, appVersion, now } = ctx

  return {
    async exportSnapshot() {
      const deviceId = await settings.getDeviceId()
      const exportedAt = now()
      const data = await runStorageOperation(() =>
        db.transaction('r', db.tables, async () => {
          const [
            sources,
            expressions,
            conversations,
            messages,
            scenarios,
            attempts,
            judgments,
            decisions,
            reviewItems,
            xpEvents,
            settingsRecords,
            drafts,
          ] = await Promise.all([
            db.sources.toArray(),
            db.expressions.toArray(),
            db.conversations.toArray(),
            db.messages.toArray(),
            db.scenarios.toArray(),
            db.attempts.toArray(),
            db.judgments.toArray(),
            db.decisions.toArray(),
            db.reviewItems.toArray(),
            db.xpEvents.toArray(),
            db.settings.toArray(),
            db.drafts.toArray(),
          ])
          return {
            sources: sortById(sources),
            expressions: sortById(expressions),
            conversations: sortById(conversations),
            messages: sortById(messages),
            scenarios: sortById(scenarios),
            attempts: sortById(attempts),
            judgments: sortById(judgments),
            decisions: sortById(decisions),
            reviewItems: sortById(reviewItems),
            xpEvents: sortById(xpEvents),
            settings: sortSettings(settingsRecords),
            drafts: sortById(drafts),
          }
        }),
      )

      return {
        format: LOCAL_EXPORT_FORMAT,
        snapshotVersion: LOCAL_EXPORT_VERSION,
        schemaVersion: LOCAL_SCHEMA_VERSION,
        appVersion,
        exportedAt,
        deviceId,
        data,
      }
    },

    async restoreSnapshot(snapshot) {
      const parsed = parseLocalExport(snapshot)
      return runStorageOperation(() =>
        db.transaction('rw', db.tables, async () => {
          await db.sources.clear()
          await db.expressions.clear()
          await db.conversations.clear()
          await db.messages.clear()
          await db.scenarios.clear()
          await db.attempts.clear()
          await db.judgments.clear()
          await db.decisions.clear()
          await db.reviewItems.clear()
          await db.xpEvents.clear()
          await db.settings.clear()
          await db.drafts.clear()

          await db.sources.bulkPut(parsed.data.sources)
          await db.expressions.bulkPut(parsed.data.expressions)
          await db.conversations.bulkPut(parsed.data.conversations)
          await db.messages.bulkPut(parsed.data.messages)
          await db.scenarios.bulkPut(parsed.data.scenarios)
          await db.attempts.bulkPut(parsed.data.attempts)
          await db.judgments.bulkPut(parsed.data.judgments)
          await db.decisions.bulkPut(parsed.data.decisions)
          await db.reviewItems.bulkPut(parsed.data.reviewItems)
          await db.xpEvents.bulkPut(parsed.data.xpEvents)
          await db.settings.bulkPut(parsed.data.settings)
          await db.drafts.bulkPut(parsed.data.drafts)
        }),
      )
    },

    async deleteAllLocalData() {
      return runStorageOperation(() =>
        db.transaction('rw', db.tables, async () => {
          await db.sources.clear()
          await db.expressions.clear()
          await db.conversations.clear()
          await db.messages.clear()
          await db.scenarios.clear()
          await db.attempts.clear()
          await db.judgments.clear()
          await db.decisions.clear()
          await db.reviewItems.clear()
          await db.xpEvents.clear()
          await db.settings.clear()
          await db.drafts.clear()
        }),
      )
    },
  }
}
