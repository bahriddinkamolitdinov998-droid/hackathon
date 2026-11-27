import { spawn } from 'node:child_process'

const children = [
  spawn(process.execPath, ['server/index.js'], { stdio: 'inherit' }),
  spawn('npm', ['run', 'dev:web'], {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  }),
]

function shutdown() {
  for (const child of children) child.kill()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

for (const child of children) {
  child.on('exit', (code) => {
    if (code) {
      shutdown()
      process.exitCode = code
    }
  })
}
