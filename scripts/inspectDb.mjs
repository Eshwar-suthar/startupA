// Read-only inspection of the dev database. Reports what exists per collection
// and which users are "demo/test" accounts vs the real admin.
import fs from 'node:fs'
import mongoose from 'mongoose'

const envTxt = fs.readFileSync('server/.env', 'utf8')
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
const users = await db.collection('users').find({}, { projection: { name: 1, email: 1, role: 1, mobile: 1, createdAt: 1 } }).sort({ createdAt: 1 }).toArray()
for (const u of users) {
  const isAdmin = String(u.email).toLowerCase() === adminEmail
  console.log(`  ${isAdmin ? '[ADMIN] ' : '         '}${String(u.role).padEnd(9)} ${String(u.email).padEnd(34)} ${u.name}  ${u.mobile}`)
}
console.log(`\n  total users: ${users.length}  (admin: 1, non-admin: ${users.length - 1})`)

console.log('\n=== what would be deleted (everything owned by non-admin accounts) ===')
const nonAdminIds = users.filter((u) => String(u.email).toLowerCase() !== adminEmail).map((u) => u._id)
const adminId = admin?._id

const plan = {}
for (const c of cols) {
  if (c === 'users' || c === 'categories' || c === 'settings') continue
  const byUser = await db.collection(c).countDocuments({ $or: [
    { user: { $in: nonAdminIds } },
    { worker: { $in: nonAdminIds } },
    { employer: { $in: nonAdminIds } },
    { reporter: { $in: nonAdminIds } },
    { reviewer: { $in: nonAdminIds } },
    { sender: { $in: nonAdminIds } },
    { receiver: { $in: nonAdminIds } },
    { requestedBy: { $in: nonAdminIds } },
  ] })
  const total = counts[c]
  if (byUser > 0) plan[c] = { owned: byUser, total }
}
for (const [c, v] of Object.entries(plan)) {
  console.log(`  ${c.padEnd(18)} ${String(v.owned).padStart(5)} of ${String(v.total).padStart(5)}`)
}

// jobs / applications / bookings / reviews can also belong to the admin
if (adminId) {
  for (const [c, field] of [['jobs', 'employer'], ['applications', 'worker'], ['bookings', 'employer'], ['reviews', 'reviewer']]) {
    if (!cols.includes(c)) continue
    const n = await db.collection(c).countDocuments({ [field]: adminId })
    if (n) console.log(`  ${c}: ${n} document(s) owned by the ADMIN (will be kept)`)
  }
}

console.log('\n=== kept intact ===')
console.log(`  users      : 1 (admin only) — ${users.length - 1} non-admin removed`)
console.log(`  categories : ${counts.categories ?? 0} (app needs these to post a job)`)
console.log(`  settings   : ${counts.settings ?? 0} (platform config)`)

await mongoose.disconnect()
