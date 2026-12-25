import { build } from 'esbuild'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..')
const entryPoint = path.join(repositoryRoot, 'packages/db/src/migrate-cli.ts')
const outfile = path.join(repositoryRoot, 'apps/web/.output/server/migrate-cli.mjs')

await build({
  entryPoints: [entryPoint],
  outfile,
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  logLevel: 'info',
})
