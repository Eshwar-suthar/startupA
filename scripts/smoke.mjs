// Live smoke test against the running dev server (http://localhost:5000).
// Verifies login + core flows for worker, employer and admin.
const BASE = process.env.SMOKE_BASE || 'http://localhost:5000/api'

let pass = 0
let fail = 0
const check = (name, ok, detail = '') => {
  if (ok) pass++; else fail++
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`)
}

async function req(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  let json = null
  try { json = await res.json() } catch { /* ignore */ }
  return { status: res.status, json }
}

const stamp = Date.now()
// Stable accounts so repeated runs reuse them instead of burning the
// registration rate limit.
const accounts = {
  worker: { name: 'कामू मज़दूर', email: 'smoke.worker@t.com', mobile: '9610000001', password: 'secret123', role: 'worker' },
  employer: { name: 'धनराज नियोक्ता', email: 'smoke.employer@t.com', mobile: '9610000002', password: 'secret123', role: 'employer' },
}

console.log('=== 1. Registration ===')
const tokens = {}
for (const [role, body] of Object.entries(accounts)) {
  let r = await req('POST', '/auth/register', { body })
  // The account usually already exists on re-runs; either way, log in.
  if (r.status !== 201) r = await req('POST', '/auth/login', { body: { email: body.email, password: body.password } })
  check(`${role} signed in`, r.status === 200 || r.status === 201, `status=${r.status} msg=${r.json?.message}`)
  tokens[role] = r.json?.token
  if (tokens[role]) check(`${role} token + role correct`, r.json?.user?.role === role, `role=${r.json?.user?.role}`)
}

// admin from env
const adminEmail = process.env.ADMIN_EMAIL
const adminPassword = process.env.ADMIN_PASSWORD
let adminLogin = await req('POST', '/auth/login', { body: { email: adminEmail, password: adminPassword } })
if (adminLogin.status !== 200) {
  // env not loaded in this shell; read it from server/.env
  const fs = await import('node:fs')
  const txt = fs.readFileSync('server/.env', 'utf8')
  const get = (k) => (txt.split('\n').find((l) => l.startsWith(k + '=')) || '').split('=').slice(1).join('=').trim()
  adminLogin = await req('POST', '/auth/login', { body: { email: get('ADMIN_EMAIL'), password: get('ADMIN_PASSWORD') } })
}
check('admin login', adminLogin.status === 200, `status=${adminLogin.status} msg=${adminLogin.json?.message}`)
tokens.admin = adminLogin.json?.token
if (tokens.admin) check('admin role correct', adminLogin.json?.user?.role === 'admin', `role=${adminLogin.json?.user?.role}`)

console.log('\n=== 2. /auth/me for each role ===')
for (const [role, token] of Object.entries(tokens)) {
  if (!token) { check(`${role} /auth/me`, false, 'no token'); continue }
  const r = await req('GET', '/auth/me', { token })
  check(`${role} /auth/me`, r.status === 200 && r.json?.user?.role === role, `status=${r.status} role=${r.json?.user?.role}`)
}

console.log('\n=== 3. Bad credentials are rejected (not silently accepted) ===')
let r = await req('POST', '/auth/login', { body: { email: accounts.worker.email, password: 'wrongpass' } })
check('wrong password rejected', r.status !== 200, `status=${r.status}`)
r = await req('POST', '/auth/login', { body: { email: 'nobody@nowhere.com', password: 'secret123' } })
check('unknown email rejected', r.status !== 200, `status=${r.status}`)

console.log('\n=== 4. Landing-page data loads for each role (what the UI calls right after login) ===')
const rolePages = {
  worker: ['/jobs', '/users/workers', '/wallet/me', '/applications/my', '/bookings/my', '/notifications', '/conversations', '/reports/my'],
  employer: ['/jobs', '/users/employers', '/jobs/my', '/bookings/my', '/notifications', '/conversations', '/stats'],
  admin: ['/admin/stats', '/admin/charts', '/admin/users', '/admin/jobs', '/admin/applications', '/admin/bookings', '/admin/transactions', '/admin/reports', '/admin/payments', '/admin/settings', '/admin/locations', '/admin/coins/summary', '/admin/coin-requests', '/categories', '/stats'],
}
for (const [role, paths] of Object.entries(rolePages)) {
  for (const p of paths) {
    const rr = await req('GET', p, { token: tokens[role] })
    check(`${role} GET ${p}`, rr.status === 200, `status=${rr.status} ${rr.json?.message || ''}`)
  }
}

console.log('\n=== 5. Role guards ===')
r = await req('GET', '/admin/users', { token: tokens.worker })
check('worker blocked from admin API', r.status === 403, `status=${r.status}`)
r = await req('GET', '/admin/users', { token: tokens.employer })
check('employer blocked from admin API', r.status === 403, `status=${r.status}`)
r = await req('GET', '/auth/me')
check('no token -> 401', r.status === 401, `status=${r.status}`)

console.log('\n=== 6. Full worker journey: post-apply-book-verify ===')
let job = await req('POST', '/jobs', {
  token: tokens.employer,
  body: { title: 'Smoke test job', category: 'Plumber', price: 500, location: 'Jaipur', unit: 'दिन', requirements: ['बाल्टी'] },
})
check('employer posts a job', job.status === 201, `status=${job.status} msg=${job.json?.message}`)
const jobId = job.json?.job?._id

let apply = await req('POST', `/jobs/${jobId}/apply`, { token: tokens.worker, body: {} })
check('worker applies', apply.status === 201, `status=${apply.status} msg=${apply.json?.message}`)
const appId = apply.json?.application?._id

let apps = await req('GET', `/jobs/${jobId}/applications`, { token: tokens.employer })
check('employer sees the application', apps.status === 200 && (apps.json?.applications?.length ?? 0) === 1,
  `status=${apps.status} count=${apps.json?.applications?.length}`)

let decide = await req('PUT', `/applications/${appId}`, { token: tokens.employer, body: { status: 'accepted' } })
check('employer accepts -> booking created', decide.status === 200, `status=${decide.status} msg=${decide.json?.message}`)

let bookings = await req('GET', '/bookings/my', { token: tokens.worker })
const booking = bookings.json?.bookings?.[0]
check('worker sees the booking', bookings.status === 200 && Boolean(booking), `count=${bookings.json?.bookings?.length}`)
check('booking starts pending', booking?.status === 'pending', `status=${booking?.status}`)

for (const [action, expected] of [['accept', 'accepted'], ['start', 'work_started'], ['complete', 'completed']]) {
  const rr = await req('PUT', `/bookings/${booking._id}`, { token: tokens.worker, body: { action } })
  check(`worker ${action} -> ${expected}`, rr.status === 200 && rr.json?.booking?.status === expected,
    `status=${rr.status} got=${rr.json?.booking?.status}`)
}

const beforeVerify = (await req('GET', '/wallet/me', { token: tokens.worker })).json?.wallet?.balance
let verify = await req('PUT', `/bookings/${booking._id}`, { token: tokens.employer, body: { action: 'verify' } })
check('employer verifies', verify.status === 200 && verify.json?.booking?.status === 'verified',
  `status=${verify.status} got=${verify.json?.booking?.status}`)
const afterVerify = (await req('GET', '/wallet/me', { token: tokens.worker })).json?.wallet?.balance
check('verify credited the worker', afterVerify > beforeVerify, `${beforeVerify} -> ${afterVerify}`)

let reVerify = await req('PUT', `/bookings/${booking._id}`, { token: tokens.employer, body: { action: 'verify' } })
const afterReVerify = (await req('GET', '/wallet/me', { token: tokens.worker })).json?.wallet?.balance
check('double verify does not double-credit', afterReVerify === afterVerify, `${afterVerify} -> ${afterReVerify}`)

console.log('\n=== 7. Chat between the two roles ===')
const meWorker = (await req('GET', '/auth/me', { token: tokens.worker })).json?.user
const meEmployer = (await req('GET', '/auth/me', { token: tokens.employer })).json?.user
let msg = await req('POST', '/messages', { token: tokens.employer, body: { to: meWorker._id, text: 'काम शुरू कर दो' } })
check('employer sends a message', msg.status === 201, `status=${msg.status}`)

let convos = await req('GET', '/conversations', { token: tokens.worker })
const convoList = Array.isArray(convos.json) ? convos.json : convos.json?.conversations
check('worker conversation list loads', convos.status === 200 && Array.isArray(convoList) && convoList.length > 0,
  `status=${convos.status} count=${convoList?.length}`)
check('conversation entry carries the other user', Boolean(convoList?.[0]?.user?._id),
  `user=${convoList?.[0]?.user?.name}`)

let thread = await req('GET', `/messages/${meEmployer._id}`, { token: tokens.worker })
check('worker reads the thread', thread.status === 200 && thread.json?.messages?.length > 0,
  `status=${thread.status} count=${thread.json?.messages?.length}`)
check('message sender is populated (chat bubble alignment)',
  typeof thread.json?.messages?.[0]?.sender?._id === 'string',
  `senderType=${typeof thread.json?.messages?.[0]?.sender}`)

let selfMsg = await req('POST', '/messages', { token: tokens.employer, body: { to: meEmployer._id, text: 'khud ko' } })
check('cannot message yourself', selfMsg.status >= 400, `status=${selfMsg.status}`)

console.log(`\n==== ROLE SMOKE SUMMARY: ${pass}/${pass + fail} passed, ${fail} failed ====`)
process.exit(fail ? 1 : 0)
