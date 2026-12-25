import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { checkClientBundle } from './check-client-bundle'

const temporaryDirectories: string[] = []

async function createPublicDir(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'lingora-client-bundle-'))
  temporaryDirectories.push(directory)
  await mkdir(join(directory, '_nuxt'), { recursive: true })
  return directory
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  )
})

describe('checkClientBundle', () => {
  it('passes when no server-only values appear in client files', async () => {
    const directory = await createPublicDir()
    await writeFile(join(directory, '_nuxt', 'entry.js'), 'console.log("Lingora")')

    const result = await checkClientBundle({
      publicDir: directory,
      env: { BETTER_AUTH_SECRET: 'placeholder-better-auth-secret', PATH: '/usr/bin' },
    })

    expect(result.issues).toEqual([])
    expect(result.filesChecked).toBe(1)
    expect(result.checkedEnvNames).toEqual(['BETTER_AUTH_SECRET'])
  })

  it('fails when a server-only value appears in the client output', async () => {
    const directory = await createPublicDir()
    await writeFile(
      join(directory, '_nuxt', 'entry.js'),
      'const leaked = "placeholder-better-auth-secret"',
    )

    const result = await checkClientBundle({
      publicDir: directory,
      env: { BETTER_AUTH_SECRET: 'placeholder-better-auth-secret' },
    })

    expect(result.issues).toEqual(['_nuxt/entry.js contains the value of BETTER_AUTH_SECRET'])
  })

  it('fails when a sensitive name is given a NUXT_PUBLIC_ prefix', async () => {
    const directory = await createPublicDir()
    await writeFile(join(directory, '_nuxt', 'entry.js'), 'console.log("Lingora")')

    const result = await checkClientBundle({
      publicDir: directory,
      env: { NUXT_PUBLIC_AI_API_KEY: 'placeholder-ai-api-key' },
    })

    expect(result.issues).toEqual([
      'NUXT_PUBLIC_AI_API_KEY is exposed with the public NUXT_PUBLIC_ prefix',
    ])
  })

  it('requires a built client bundle', async () => {
    await expect(
      checkClientBundle({ publicDir: join(tmpdir(), 'lingora-missing-client-bundle') }),
    ).rejects.toThrow('Client bundle directory not found')
  })
})
