import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const nextCli = join(root, 'back', 'node_modules', 'next', 'dist', 'bin', 'next')
const port = process.env.PORT || '10000'
const child = spawn(process.execPath, [nextCli, 'start', '-p', port], {
  cwd: join(root, 'back'),
  stdio: 'inherit',
  env: process.env,
})

child.on('exit', code => process.exit(code ?? 1))
child.on('error', error => {
  console.error('Could not start the backend:', error)
  process.exit(1)
})
