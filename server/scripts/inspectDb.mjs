// Read-only inspection of the dev database. Reports what exists per collection
// and which users are demo/test accounts vs the real admin.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envTxt = fs.readFileSync(path.join(serverDir, '.env'), 'utf8')
const env = (k) => (envTxt.split('\n').find((l) => l.startsWith(k + '=')) || '').split('=').slice(1).join('=').trim()

await mongoose.connect(env('MONGO_URI') || env('MONGODB_URI'))
const db = mongoose.connection.db

console.log(`database: ${db.databaseName}\n`)

const cols = (await db.listCollections().toArray()).map((c) => c.name).sort()
const adminEmail = env('ADMIN_EMAIL').toLowerCase()

const admin = await db.collection('users').findOne({ email: adminEmail })
console.log(`ADMIN (must be preserved): ${admin ? `${admin.email}  role=${admin.role}  _id=${admin._id}` : 'NOT FOUND'}\n`)

console.log('=== documents per collection ===')
const counts = {}
for (const c of cols) {
  const n = await db.collection(c).countDocuments()
  counts[c] = n
  console.log(`  ${c.padEnd(18)} ${n}`)
}

console.log('\n=== users ===')
const users = await db.collection('users').find({}, { projection: { name: 1, email: 1, role: 1, mobile: 1 } }).sort({ email: 1 }).toArray()
for (const u of users) {
  const isAdmin = String(u.email).toLowerCase() === adminEmail
  console.log(`  ${isAdmin ? '[ADMIN] ' : '         '}${String(u.role).padEnd(9)} ${String(u.email).padEnd(34)} ${u.name}  ${u.mobile}`)
}
console.log(`\n  total users: ${users.length}  (admin: 1, non-admin: ${users.length - 1})`)

const nonAdminIds = users.filter((u) => String(u.email).toLowerCase() !== adminEmail).map((u) => u._id)
const adminId = admin?._id
const ownerFields = ['user', 'worker', 'employer', 'reporter', 'reviewer', 'sender', 'receiver', 'requestedBy']

console.log('\n=== would be deleted (owned by non-admin accounts) ===')
let grandTotal = 0
for (const c of cols) {
  if (c === 'users' || c === 'categories' || c === 'settings') continue
  const byUser = await db.collection(c).countDocuments({
    $or: ownerFields.map((f) => ({ [f]: { $in: nonAdminIds } })),
  })
  if (byUser > 0) {
    grandTotal += byUser
    console.log(`  ${c.padEnd(18)} ${String(byUser).padStart(5)} of ${String(counts[c]).padStart(5)}`)
  }
}
console.log(`  ${'TOTAL'.padEnd(18)} ${String(grandTotal).padStart(5)} documents`)

console.log('\n=== per-collection review ===')
for (const c of cols) {
  if (c === 'users' || c === 'categories' || c === 'settings') continue
  if (!counts[c]) continue
  const leftover = await db.collection(c).countDocuments({
    $nor: ownerFields.map((f) => ({ [f]: { $in: nonAdminIds } })),
  })
  if (leftover === 0) console.log(`  ${c.padEnd(18)} ${counts[c]} — fully removable`)
  else console.log(`  ${c.padEnd(18)} ${counts[c]} total, ${leftover} NOT tied to a user (manual review)`)
}

if (adminId) {
  console.log('\n=== admin-owned documents (kept) ===')
  for (const [c, field] of [['jobs', 'employer'], ['applications', 'worker'], ['bookings', 'employer'], ['bookings', 'worker'], ['reviews', 'reviewer'], ['messages', 'sender'], ['wallet', 'user'], ['transactions', 'user']]) {
    if (!cols.includes(c)) continue
    const n = await db.collection(c).countDocuments({ [field]: adminId })
    if (n) console.log(`  ${c}.${field}: ${n}`)
  }
}

console.log('\n=== kept intact ===')
console.log(`  users      : admin only (${users.length - 1} non-admin removed)`)
console.log(`  categories : ${counts.categories ?? 0} (app needs these to post a job)`)
console.log(`  settings   : ${counts.settings ?? 0} (platform config)`)

await mongoose.disconnect()
