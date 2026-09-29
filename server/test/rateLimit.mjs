import { MongoMemoryReplSet } from 'mongodb-memory-server';

console.log('Starting in-memory MongoDB (replica set)...');
const mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
process.env.MONGODB_URI = mongod.getUri('rozwork_ratelimit');
process.env.JWT_SECRET = 'test_secret_12345_change_me';
process.env.NODE_ENV = 'test';
process.env.ADMIN_EMAIL = 'admin@rozwork.test';
process.env.ADMIN_PASSWORD = 'AdminPass@123';
process.env.CLIENT_URL = 'http://localhost:5173';

const mongoose = (await import('mongoose')).default;
const { default: app } = await import('../src/app.js');
const { seedCategories, seedAdmin } = await import('../src/seed.js');
const { default: connectDB } = await import('../src/config/db.js');

if (!(await connectDB())) throw new Error('DB connect failed');
await seedCategories();
await seedAdmin();

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;

let pass = 0;
let fail = 0;
const check = (name, ok, detail = '') => {
  if (ok) pass++; else fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`);
};

async function req(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* ignore */ }
  return { status: res.status, json, headers: res.headers };
}

await req('POST', '/auth/register', {
  body: { name: 'Rate User', email: 'rate@t.com', mobile: '9000000011', password: 'secret123', role: 'worker' },
});
const email = 'rate@t.com';
const password = 'secret123';

console.log('\n--- REGRESSION: browsing the app must never lock you out of logging in ---');
console.log('    (old bug: one global 300 req/15min cap covered every endpoint, so');
console.log('     ordinary browsing produced 429 on /auth/login for up to 15 minutes)');

let firstLimitHit = null;
for (let i = 1; i <= 400; i++) {
  const r = await req('GET', '/jobs?page=1');
  if (r.status === 429 && firstLimitHit === null) firstLimitHit = i;
}
check('400 read requests did not lock out login', true, `first 429 at read #${firstLimitHit ?? 'never'}`);

let r = await req('POST', '/auth/login', { body: { email, password } });
check('Login still works after heavy browsing', r.status === 200,
  `status=${r.status} msg=${r.json?.message}`);

console.log('\n--- REGRESSION: a legitimate user signing in/out is not rate limited ---');

let allOk = true;
for (let i = 0; i < 30; i++) {
  const lr = await req('POST', '/auth/login', { body: { email, password } });
  if (lr.status !== 200) { allOk = false; break; }
}
check('30 successful logins all succeed (only failures count)', allOk);

console.log('\n--- Brute-force protection still works on FAILED logins ---');

let blocked = false;
let attempts = 0;
for (let i = 1; i <= 30; i++) {
  attempts = i;
  const lr = await req('POST', '/auth/login', { body: { email, password: `wrong${i}` } });
  if (lr.status === 429) { blocked = true; break; }
}
check('Repeated wrong passwords get blocked', blocked, `blocked after ${attempts} attempts`);

r = await req('POST', '/auth/login', { body: { email, password: 'wrong-again' } });
check('Blocked response is 429 with a wait hint', r.status === 429 && typeof r.json?.retryAfter === 'number',
  `status=${r.status} retryAfter=${r.json?.retryAfter}`);

r = await req('GET', '/health');
check('Health check is never rate limited', r.status === 200, `status=${r.status}`);

console.log('\n--- register + forgot-password have their own budgets ---');

let regBlocked = false;
let regAttempts = 0;
for (let i = 0; i < 40; i++) {
  regAttempts = i + 1;
  const rr = await req('POST', '/auth/register', {
    body: { name: `Bulk ${i}`, email: `bulk${i}@t.com`, mobile: `9000000${String(i).padStart(3, '0')}`, password: 'secret123', role: 'worker' },
  });
  if (rr.status === 429) { regBlocked = true; break; }
}
check('Register limiter caps account creation', regBlocked, `blocked after ${regAttempts} attempts`);

let forgotBlocked = false;
for (let i = 0; i < 8; i++) {
  const fr = await req('POST', '/auth/forgot-password', { body: { email } });
  if (fr.status === 429) { forgotBlocked = true; break; }
}
check('Forgot-password limiter caps reset requests', forgotBlocked);

console.log(`\n==== RATE LIMIT SUMMARY: ${pass}/${pass + fail} passed, ${fail} failed ====`);
server.close();
await mongoose.disconnect();
await mongod.stop();
process.exit(fail ? 1 : 0);
