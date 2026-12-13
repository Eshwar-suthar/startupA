import { spawn, exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import net from 'node:net'
import fs from 'node:fs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverDir = path.join(root, 'server')
const API_PORT = 5000

const portInUse = (port) =>
  new Promise((resolve) => {
    const s = net.connect(port, '127.0.0.1')
    s.once('connect', () => {
      s.destroy()
      resolve(true)
    })
    s.once('error', () => resolve(false))
    s.setTimeout(1500, () => {
      s.destroy()
      resolve(false)
    })
  })

const getListenerPid = (port) =>
  new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(null)
    exec(
      `powershell -NoProfile -Command "(Get-NetTCPConnection -State Listen -LocalPort ${port} -ErrorAction SilentlyContinue | Select-Object -First 1).OwningProcess"`,
      (err, stdout) => {
        const pid = Number(String(stdout || '').trim())
        resolve(err || !pid || !Number.isInteger(pid) ? null : pid)
      }
    )
  })

const getCommandLine = (pid) =>
  new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve('')
    exec(
      `powershell -NoProfile -Command "(Get-CimInstance Win32_Process -Filter 'ProcessId=${pid}' -ErrorAction SilentlyContinue).CommandLine"`,
      (err, stdout) => resolve(err ? '' : String(stdout || '').trim())
    )
  })

const clearStaleApi = async (port) => {
  const pid = await getListenerPid(port)
  if (!pid) return null
  const cmd = await getCommandLine(pid)
  if (!/server\.js|dev\.mjs/i.test(cmd)) {
    console.log(`\n[API] Port ${port} is in use by another process (PID ${pid}) — not stopping it.`)
    console.log(`[API] To free it: taskkill /PID ${pid} /F\n`)
    return null
  }
  console.log(`\n[API] Stopping stale RozWork API (PID ${pid})…`)
  try {
    process.kill(pid, 'SIGTERM')
  } catch {}
  const deadline = Date.now() + 8000
  while (await portInUse(port) && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 400))
  }
  if (await portInUse(port)) {
    try {
      process.kill(pid, 'SIGKILL')
    } catch {}
    await new Promise((r) => setTimeout(r, 800))
  }
  return pid
}

const readConfiguredMongoUri = () => {
  try {
    const txt = fs.readFileSync(path.join(serverDir, '.env'), 'utf8')
    const line = txt.split('\n').find((l) => /^(MONGO_URI|MONGODB_URI)\s*=/.test(l.trim()))
    return line ? line.split('=').slice(1).join('=').trim() : ''
  } catch {
    return ''
  }
}

let shuttingDown = false
const kids = []

function shutdown(code = 0) {
  if (shuttingDown) return
  shuttingDown = true
  console.log('\nStopping RozWork dev servers…')
  for (const k of kids) {
    try {
      k.kill('SIGTERM')
    } catch {}
  }
  setTimeout(() => {
    for (const k of kids) {
      try {
        k.kill('SIGKILL')
      } catch {}
    }
  }, 1500).unref()
  process.exitCode = code
}

process.on('SIGINT', () => {
  console.log('\n[dev] Ctrl+C pressed — stopping…')
  shutdown(0)
})
process.on('SIGTERM', () => shutdown(0))

const mongoUri = readConfiguredMongoUri()
if (!mongoUri || mongoUri.includes('<')) {
  console.error('[DB] MONGO_URI is missing or placeholder in server/.env. Set a real MongoDB Atlas (or remote) URI.')
  process.exit(1)
}
if (/(127\.0\.0\.1|localhost|::1)/i.test(mongoUri)) {
  console.warn('[DB] Warning: MONGO_URI points to localhost. Use a real remote MongoDB (MongoDB Atlas) for production-like setup.')
}

if (await portInUse(API_PORT)) {
  await clearStaleApi(API_PORT)
}

if (await portInUse(API_PORT)) {
  console.log(`\n[API] Port ${API_PORT} is in use by another app — API not started by this script.`)
  console.log('[API] Only Vite (localhost:5173) will start.\n')
} else {
  const api = spawn('node', ['--watch', 'src/server.js'], { cwd: serverDir, stdio: 'inherit' })
  kids.push(api)
  console.log(`\n[API] starting: node --watch src/server.js (port ${API_PORT})\n`)
  api.on('error', (err) => {
    console.error(`[API] failed to start: ${err.message}`)
  })
  api.on('exit', (code) => {
    console.error(`\n[API] exited (code ${code}).\n`)
  })
}

const vite = spawn('node', [path.join(root, 'node_modules', 'vite', 'bin', 'vite.js')], {
  cwd: root,
  stdio: 'inherit',
})
kids.push(vite)
console.log('[Vite] starting: vite\n')

vite.on('error', (err) => {
  console.error(`[Vite] failed to start: ${err.message}`)
  shutdown(1)
})
vite.on('exit', (code) => {
  if (!shuttingDown) shutdown(code === 0 ? 0 : 1)
})

process.on('uncaughtException', (err) => {
  console.error('[dev] unexpected error:', err)
  shutdown(1)
})
