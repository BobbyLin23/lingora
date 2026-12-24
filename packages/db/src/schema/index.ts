export * from './auth.js'
export * from './backup.js'
export * from './usage.js'

import { authSchema } from './auth.js'
import { backupSnapshots } from './backup.js'
import { usageEvents } from './usage.js'

export const schema = {
  ...authSchema,
  backupSnapshots,
  usageEvents,
}
