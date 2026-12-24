import { getLocalData, type LocalDataService } from '~/lib/db'

export function useLocalDatabase(): LocalDataService {
  return getLocalData()
}
