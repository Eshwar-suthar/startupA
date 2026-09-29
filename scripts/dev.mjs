import { spawn, exec } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import net from 'node:net'
import fs from 'node:fs'
import os from 'node:os'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const serverDir = path.join(root, 'server')
const API_PORT = 5000
const MONGO_PORT = 27017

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

// A RozWork API left behind by an earlier run blocks this one with EADDRINUSE.
// Stop only our own stale server so `npm run dev` always works — a process that
// is not RozWork is reported with its PID instead of being killed.
const clearStaleApi = async (port) => {
  const pid = await getListenerPid(port)
  if (!pid) return null
  const cmd = await getCommandLine(pid)
  if (!/server\.js|dev\.mjs/i.test(cmd)) {
    console.log(`\n[API] Port ${port} किसी और program (PID ${pid}) के use में है — उसे नहीं छोड़ा।`)
    console.log(`[API] खाली करने के लिए: taskkill /PID ${pid} /F\n`)
    return null
  }
  console.log(`\n[API] पुराना RozWork API (PID ${pid}) बंद किया जा रहा है…`)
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

function findMongod() {
  const candidates = [
    path.join(os.homedir(), '.cache', 'mongodb-binaries'),
    path.join(root, 'node_modules', 'mongodb-memory-server', '.cache'),
  ]
  for (const dir of candidates) {
    let entries
    try {
      entries = fs.readdirSync(dir)
    } catch {
      continue
    }
    for (const f of entries) {
      if (/^mongod.*\.exe$/i.test(f)) return path.join(dir, f)
    }
  }
  return null
}

async function ensureLocalMongo() {
  const envPath = path.join(serverDir, '.env')
  let usesLocal = false
  try {
    const txt = fs.readFileSync(envPath, 'utf8')
    const line = txt.split('\n').find((l) => /^MONGODB_URI\s*=/.test(l.trim()))
    usesLocal = !!line && /(127\.0\.0\.1|localhost|::1|0\.0\.0\.0)/.test(line)
  } catch {}

  if (!usesLocal) {
    console.log('[DB] MONGODB_URI Atlas की ओर है — local MongoDB की ज़रूरत नहीं।\n')
    return
  }
  if (await portInUse(MONGO_PORT)) {
    console.log(`[DB] local MongoDB पहले से चल रहा है (port ${MONGO_PORT}).\n`)
    return
  }

  const mongoBin = findMongod()
  if (!mongoBin) {
    console.warn('[DB] MONGODB_URI local है पर mongod binary नहीं मिली — MongoDB start नहीं होगा.')
    return
  }

  const dataDir = path.join(root, 'data', 'mongodb')
  const logPath = path.join(root, 'data', 'logs', 'mongod.log')
  fs.mkdirSync(dataDir, { recursive: true })
  fs.mkdirSync(path.dirname(logPath), { recursive: true })

  console.log(`[DB] local MongoDB starting (${mongoBin})\n`)
  const mongo = spawn(
    mongoBin,
    ['--dbpath', dataDir, '--port', String(MONGO_PORT), '--bind_ip', '127.0.0.1', '--logpath', logPath],
    { stdio: 'ignore' }
  )
  kids.push(mongo)
  mongo.on('error', (err) => {
    console.error(`[DB] local MongoDB failed to start: ${err.message}`)
  })
  mongo.on('exit', (code) => {
    console.error(`\n[DB] local MongoDB exited (code ${code}).`)
  })

  const deadline = Date.now() + 15000
  while (!(await portInUse(MONGO_PORT)) && Date.now() < deadline) {
    await new Promise((r) => setTimeout(r, 800))
  }
  console.log('[DB] local MongoDB up on 127.0.0.1:27017\n')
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

await ensureLocalMongo()

if (await portInUse(API_PORT)) {
  await clearStaleApi(API_PORT)
}

if (await portInUse(API_PORT)) {
  console.log(`\n[API] Port ${API_PORT} पर कोई दूसरा app चल रहा है — API अलग से नहीं शुरू की।`)
  console.log('[API] सिर्फ Vite (localhost:5173) start होगा।\n')
} else {
  // --watch keeps the API in sync with backend edits, so a code change never
  // silently keeps running the previous version.
  const api = spawn('node', ['--watch', 'src/server.js'], { cwd: serverDir, stdio: 'inherit' })
  kids.push(api)
  console.log(`\n[API] starting: node --watch src/server.js (port ${API_PORT})\n`)
  api.on('error', (err) => {
    console.error(`[API] failed to start: ${err.message}`)
  })
  api.on('exit', (code) => {
    console.error(`\n[API] exited (code ${code}). Vite जारी रहेगा।\n`)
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