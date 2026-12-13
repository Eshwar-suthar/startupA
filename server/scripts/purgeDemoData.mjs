// Removes demo/test data from the dev database while leaving the admin account
// completely untouched.
//
//   node scripts/purgeDemoData.mjs            -> backup only (dry run)
//   node scripts/purgeDemoData.mjs --confirm   -> backup, then purge
//
// Safety rules:
//   * the admin user, the admin's wallet, all categories and settings are kept
//   * a full JSON backup is always written before anything is deleted
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envTxt = fs.readFileSync(path.join(serverDir, '.env'), 'utf8')
const env = (k) => (envTxt.split('\n').find((l) => l.startsWith(k + '=')) || '').split('=').slice(1).join('=').trim()

const CONFIRM = process.argv.includes('--confirm')

await mongoose.connect(env('MONGO_URI') || env('MONGODB_URI'))
const db = mongoose.connection.db

const adminEmail = env('ADMIN_EMAIL').toLowerCase()
const admin = await db.collection('users').findOne({ email: adminEmail })
if (!admin) {
  console.error(`ABORT: admin ${adminEmail} not found — refusing to touch the database.`)
  await mongoose.disconnect()
  process.exit(1)
}
console.log(`admin preserved: ${admin.email} (${admin._id})\n`)

const cols = (await db.listCollections().toArray()).map((c) => c.name).sort()
const users = await db.collection('users').find({}).toArray()
const nonAdminIds = users.filter((u) => String(u.email).toLowerCase() !== adminEmail).map((u) => u._id)
const ownerFields = ['user', 'worker', 'employer', 'reporter', 'reviewer', 'sender', 'receiver', 'requestedBy']

// ---------- 1. backup ----------
const stamp = new Date().toISOString().replace(/[:.]/g, '-')
const backupDir = path.resolve(serverDir, '..', 'data', 'backups')
fs.mkdirSync(backupDir, { recursive: true })
const backupFile = path.join(backupDir, `rozwork_dev-${stamp}.json`)

const backup = { database: db.databaseName, createdAt: new Date().toISOString(), collections: {} }
for (const c of cols) {
  backup.collections[c] = await db.collection(c).find({}).toArray()
}
fs.writeFileSync(backupFile, JSON.stringify(backup, null, 2))

const backedUp = Object.values(backup.collections).reduce((n, docs) => n + docs.length, 0)
const backupSize = fs.statSync(backupFile).size
console.log(`backup written: ${path.relative(path.resolve(serverDir, '..'), backupFile)}`)
console.log(`  ${cols.length} collections, ${backedUp} documents, ${(backupSize / 1024).toFixed(1)} KB\n`)

if (!CONFIRM) {
  console.log('dry run — nothing deleted. Re-run with --confirm to purge.')
  await mongoose.disconnect()
  process.exit(0)
}

// ---------- 2. purge ----------
// Delete child documents first so nothing is ever orphaned mid-way.
const removed = {}
for (const c of cols) {
  if (c === 'users' || c === 'categories' || c === 'settings') continue
  const res = await db.collection(c).deleteMany({
    $or: ownerFields.map((f) => ({ [f]: { $in: nonAdminIds } })),
  })
  if (res.deletedCount) removed[c] = res.deletedCount
}

// Wallets for non-admin users (the admin's wallet has a different _id, so it is
// not matched and stays).
const walletRes = await db.collection('wallets').deleteMany({ user: { $in: nonAdminIds } })
if (walletRes.deletedCount) removed.wallets = (removed.wallets || 0) + walletRes.deletedCount

// Finally the demo/test user accounts themselves.
const userRes = await db.collection('users').deleteMany({ _id: { $in: nonAdminIds } })
removed.users = userRes.deletedCount

console.log('=== deleted ===')
for (const [c, n] of Object.entries(removed)) console.log(`  ${c.padEnd(18)} ${n}`)
console.log(`  ${'TOTAL'.padEnd(18)} ${Object.values(removed).reduce((a, b) => a + b, 0)}`)

// ---------- 3. verify ----------
console.log('\n=== after purge ===')
for (const c of cols) {
  console.log(`  ${c.padEnd(18)} ${await db.collection(c).countDocuments()}`)
}
const adminAfter = await db.collection('users').findOne({ email: adminEmail })
const adminWallet = await db.collection('wallets').findOne({ user: admin._id })
console.log(`\n  admin user    : ${adminAfter ? 'PRESENT' : 'MISSING !!!'}`)
console.log(`  admin wallet  : ${adminWallet ? 'PRESENT' : 'MISSING !!'}`)
console.log(`  categories    : ${await db.collection('categories').countDocuments()}`)
console.log(`  settings      : ${await db.collection('settings').countDocuments()}`)
console.log(`  users left    : ${await db.collection('users').countDocuments()} (admin only)`)
console.log(`\n  restore with the backup file if anything was deleted by mistake.`)

await mongoose.disconnect()
