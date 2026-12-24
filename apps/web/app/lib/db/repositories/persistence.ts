export interface StorageHealth {
  supported: boolean
  persisted: boolean | null
  usage: number | null
  quota: number | null
  usageRatio: number | null
}

function getStorageManager(): StorageManager | undefined {
  if (typeof navigator === 'undefined') return undefined
  return navigator.storage
}

export async function requestPersistentStorage(): Promise<boolean> {
  const storage = getStorageManager()
  if (!storage || typeof storage.persist !== 'function') return false
  try {
    return await storage.persist()
  } catch {
    return false
  }
}

export async function getStorageHealth(): Promise<StorageHealth> {
  const storage = getStorageManager()
  if (!storage) {
    return { supported: false, persisted: null, usage: null, quota: null, usageRatio: null }
  }

  let persisted: boolean | null = null
  if (typeof storage.persisted === 'function') {
    try {
      persisted = await storage.persisted()
    } catch {
      persisted = null
    }
  }

  let usage: number | null = null
  let quota: number | null = null
  if (typeof storage.estimate === 'function') {
    try {
      const estimate = await storage.estimate()
      if (typeof estimate.usage === 'number') usage = estimate.usage
      if (typeof estimate.quota === 'number') quota = estimate.quota
    } catch {
      usage = null
      quota = null
    }
  }

  const usageRatio =
    usage !== null && quota !== null && quota > 0 ? Math.min(1, usage / quota) : null

  return {
    supported: true,
    persisted,
    usage,
    quota,
    usageRatio,
  }
}
