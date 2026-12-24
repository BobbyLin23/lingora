import type { LocalDataContext } from '../context'
import { LocalStorageValidationError, runStorageOperation } from '../errors'
import type { SettingRecord, Uuid } from '../types'
import { assertNonEmptyString } from '../validation'

export const DEVICE_ID_SETTING_KEY = 'device.id'

export interface SettingsRepository {
  getSetting<T>(key: string, fallback?: T): Promise<T | undefined>
  setSetting<T>(key: string, value: T): Promise<SettingRecord>
  deleteSetting(key: string): Promise<void>
  listSettings(): Promise<SettingRecord[]>
  getDeviceId(): Promise<Uuid>
}

export function createSettingsRepository(ctx: LocalDataContext): SettingsRepository {
  const { db, now, newId } = ctx

  return {
    async getSetting<T>(key: string, fallback?: T) {
      assertNonEmptyString(key, 'setting key')
      return runStorageOperation(async () => {
        const record = await db.settings.get(key)
        if (!record) return fallback
        return record.value as T
      })
    },

    async setSetting<T>(key: string, value: T) {
      assertNonEmptyString(key, 'setting key')
      if (value === undefined) {
        throw new LocalStorageValidationError(
          'Setting values must be defined; delete the setting instead.',
        )
      }
      const record: SettingRecord = { key, value, updatedAt: now() }
      return runStorageOperation(() =>
        db.transaction('rw', db.settings, async () => {
          await db.settings.put(record)
          return record
        }),
      )
    },

    async deleteSetting(key) {
      assertNonEmptyString(key, 'setting key')
      return runStorageOperation(() =>
        db.transaction('rw', db.settings, async () => {
          await db.settings.delete(key)
        }),
      )
    },

    async listSettings() {
      return runStorageOperation(async () => {
        const settings = await db.settings.toArray()
        return settings.sort((left, right) => left.key.localeCompare(right.key))
      })
    },

    async getDeviceId() {
      return runStorageOperation(() =>
        db.transaction('rw', db.settings, async () => {
          const existing = await db.settings.get(DEVICE_ID_SETTING_KEY)
          if (existing && typeof existing.value === 'string' && existing.value.length > 0) {
            return existing.value
          }
          const deviceId = newId()
          await db.settings.put({
            key: DEVICE_ID_SETTING_KEY,
            value: deviceId,
            updatedAt: now(),
          })
          return deviceId
        }),
      )
    },
  }
}
