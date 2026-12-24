import { LOCAL_APP_VERSION, getLocalDatabase, type LingoraDatabase } from './database'
import { newUuidV7 } from './ids'
import type { IsoTimestamp, Uuid } from './types'

export interface LocalDataOptions {
  db?: LingoraDatabase
  now?: () => IsoTimestamp
  newId?: () => Uuid
  appVersion?: string
}

export interface LocalDataContext {
  db: LingoraDatabase
  now: () => IsoTimestamp
  newId: () => Uuid
  appVersion: string
}

export function resolveLocalDataContext(options: LocalDataOptions = {}): LocalDataContext {
  return {
    db: options.db ?? getLocalDatabase(),
    now: options.now ?? (() => new Date().toISOString()),
    newId: options.newId ?? (() => newUuidV7()),
    appVersion: options.appVersion ?? LOCAL_APP_VERSION,
  }
}
