// Verifies the real MongoDB file paths are matched by the ignore globs now set
// in vite.config.js, and that real source files are NOT ignored.
import path from 'node:path'
import fs from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const picomatch = require('picomatch')

// Same globs as vite.config.js -> server.watch.ignored
const ignored = ['**/data/**', '**/dist/**', '**/.git/**']
const isIgnored = picomatch(ignored, { dot: true })

let pass = 0
let fail = 0
const check = (name, ok, detail = '') => {
  if (ok) pass++; else fail++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`)
}

console.log('=== MongoDB data files (these caused the reload loop) ===')
const mongoFiles = [
  'data/mongodb/WiredTiger.wt',
  'data/mongodb/WiredTiger.turtle',
  'data/mongodb/journal/WiredTigerLog.0000000002',
  'data/mongodb/diagnostic.data/metrics.interim',
  'data/mongodb/diagnostic.data/FTDC',
  'data/logs/mongod.log',
]
for (const f of mongoFiles) {
  check(`ignored: ${f}`, isIgnored(f))
}

console.log('\n=== Real source files (these MUST still trigger HMR) ===')
const sourceFiles = [
  'src/App.jsx',
  'src/main.jsx',
  'src/pages/Login.jsx',
  'src/context/AuthContext.jsx',
  'src/services/api.js',
  'index.html',
  'vite.config.js',
  'package.json',
  'server/src/app.js',
  'server/src/seed.js',
]
for (const f of sourceFiles) {
  check(`watched: ${f}`, !isIgnored(f))
}

console.log('\n=== Sanity: data/ really is where mongod writes ===')
const dbDir = path.resolve('data/mongodb')
if (fs.existsSync(dbDir)) {
  const recent = []
  const walk = (dir, depth = 0) => {
    if (depth > 2) return
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p, depth + 1)
      else recent.push({ p: path.relative(process.cwd(), p), mtime: fs.statSync(p).mtimeMs })
    }
  }
  walk(dbDir)
  recent.sort((a, b) => b.mtime - a.mtime)
  check('data/mongodb contains MongoDB files', recent.length > 0, `${recent.length} files`)
  for (const f of recent.slice(0, 4)) {
    check(`live path ignored: ${f.p.replace(/\\/g, '/')}`, isIgnored(f.p.replace(/\\/g, '/')))
  }
} else {
  check('data/mongodb exists', false, 'directory not found')
}

console.log(`\n=== WATCH IGNORE SUMMARY: ${pass}/${pass + fail} passed, ${fail} failed ===`)
process.exit(fail ? 1 : 0)
