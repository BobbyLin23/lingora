import { readdir, readFile, stat } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const SERVER_ONLY_ENV_NAMES = [
  'DATABASE_URL',
  'BETTER_AUTH_SECRET',
  'BETTER_AUTH_URL',
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'ALLOWED_EMAILS',
  'AI_BASE_URL',
  'AI_MODEL',
  'AI_API_KEY',
  'R2_ACCOUNT_ID',
  'R2_ACCESS_KEY_ID',
  'R2_SECRET_ACCESS_KEY',
  'R2_BUCKET_NAME',
  'BACKUP_ENCRYPTION_KEY',
]

const SENSITIVE_ENV_NAME_PATTERN =
  /(?:^|_)(?:SECRET|PASSWORD|PASSWD|TOKEN|API_KEY|ACCESS_KEY|PRIVATE_KEY|DATABASE_URL|ALLOWED_EMAILS|ENCRYPTION_KEY|CLIENT_ID)(?:$|_)/i

export interface ClientBundleCheckOptions {
  publicDir?: string
  env?: NodeJS.ProcessEnv
}

export interface ClientBundleCheckResult {
  filesChecked: number
  checkedEnvNames: string[]
  issues: string[]
}

function isServerOnlyEnvName(name: string): boolean {
  return SERVER_ONLY_ENV_NAMES.includes(name) || SENSITIVE_ENV_NAME_PATTERN.test(name)
}

async function listTextFiles(directory: string): Promise<string[]> {
  const entries = await readdir(directory, { withFileTypes: true })
  const files: string[] = []
  for (const entry of entries) {
    const fullPath = join(directory, entry.name)
    if (entry.isDirectory()) {
      files.push(...(await listTextFiles(fullPath)))
    } else if (entry.isFile()) {
      files.push(fullPath)
    }
  }
  return files.sort()
}

export async function checkClientBundle(
  options: ClientBundleCheckOptions = {},
): Promise<ClientBundleCheckResult> {
  const publicDir = resolve(options.publicDir ?? 'apps/web/.output/public')
  const env = options.env ?? process.env
  const directoryStat = await stat(publicDir).catch(() => null)
  if (!directoryStat?.isDirectory()) {
    throw new Error(`Client bundle directory not found: ${publicDir}. Run pnpm build first.`)
  }

  const issues: string[] = []
  const secretValues: Array<{ name: string; value: Buffer }> = []
  const checkedEnvNames: string[] = []

  for (const [name, value] of Object.entries(env)) {
    if (!isServerOnlyEnvName(name)) continue
    if (!value) continue
    if (name.startsWith('NUXT_PUBLIC_')) {
      issues.push(`${name} is exposed with the public NUXT_PUBLIC_ prefix`)
      continue
    }
    if (value.length < 6) continue
    checkedEnvNames.push(name)
    secretValues.push({ name, value: Buffer.from(value) })
  }

  const files = await listTextFiles(publicDir)
  let filesChecked = 0
  for (const file of files) {
    const contents = await readFile(file)
    if (contents.includes(0)) continue
    filesChecked += 1
    for (const secret of secretValues) {
      if (contents.includes(secret.value)) {
        issues.push(`${relative(publicDir, file)} contains the value of ${secret.name}`)
      }
    }
  }

  return { filesChecked, checkedEnvNames: checkedEnvNames.sort(), issues }
}

function parseDirectoryArg(args: string[]): string | undefined {
  const index = args.indexOf('--dir')
  if (index === -1) return undefined
  const value = args[index + 1]
  if (!value) throw new Error('--dir requires a directory path')
  return value
}

async function main(): Promise<void> {
  const result = await checkClientBundle({ publicDir: parseDirectoryArg(process.argv.slice(2)) })
  if (result.issues.length > 0) {
    for (const issue of result.issues) console.error(`Client bundle secret check failed: ${issue}`)
    process.exitCode = 1
    return
  }
  console.log(
    `Client bundle check passed: ${result.filesChecked} files scanned against ${
      result.checkedEnvNames.length
    } server-only environment value${result.checkedEnvNames.length === 1 ? '' : 's'}.`,
  )
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
