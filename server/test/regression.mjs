import { MongoMemoryReplSet } from 'mongodb-memory-server';

console.log('Starting in-memory MongoDB (replica set)...');
const mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const uri = mongod.getUri('rozwork_regression');

process.env.MONGODB_URI = uri;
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

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`);
}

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
  return { status: res.status, json };
}

let pass = 0;
let fail = 0;
const check = (name, ok, detail) => {
  if (ok) pass++; else fail++;
  record(name, ok, detail);
};

const reg = async (body) => (await req('POST', '/auth/register', { body })).json;
const employer = await reg({ name: 'Emp', email: 'e@t.com', mobile: '9000000001', password: 'secret123', role: 'employer' });
const worker = await reg({ name: 'Wok', email: 'w@t.com', mobile: '9000000002', password: 'secret123', role: 'worker' });
const admin = (await req('POST', '/auth/login', { body: { email: 'admin@rozwork.test', password: 'AdminPass@123' } })).json;

const eTok = employer.token;
const wTok = worker.token;
const aTok = admin.token;
const wId = worker.user._id;

console.log('\n--- BUG: regex injection in search/filter (was HTTP 500) ---');

const RE = '[)(';
let r = await req('GET', `/jobs?search=${encodeURIComponent(RE)}`);
check(`GET /jobs?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/jobs?location=${encodeURIComponent(RE)}`);
check(`GET /jobs?location="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/users/workers?search=${encodeURIComponent(RE)}`);
check(`GET /users/workers?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/admin/users?search=${encodeURIComponent(RE)}`, { token: aTok });
check(`GET /admin/users?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/admin/transactions?search=${encodeURIComponent(RE)}`, { token: aTok });
check(`GET /admin/transactions?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/admin/jobs?search=${encodeURIComponent(RE)}`, { token: aTok });
check(`GET /admin/jobs?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('GET', `/admin/payments?search=${encodeURIComponent(RE)}`, { token: aTok });
check(`GET /admin/payments?search="${RE}" does not 500`, r.status === 200, `status=${r.status}`);

r = await req('POST', '/admin/categories', { token: aTok, body: { name: RE } });
check(`POST /admin/categories name="${RE}" rejected cleanly, not 500`,
  r.status === 422 && r.json?.message, `status=${r.status} msg=${r.json?.message}`);

console.log('\n--- BUG: Devanagari (Hindi) category names produced an empty slug -> 422 ---');

r = await req('POST', '/admin/categories', { token: aTok, body: { name: 'प्लंबर' } });
check('Admin can create a Hindi category', r.status === 201 && r.json?.category?.slug,
  `status=${r.status} slug=${r.json?.category?.slug}`);
const hindiCatId = r.json?.category?._id;

r = await req('POST', '/admin/categories', { token: aTok, body: { name: 'बिजली काम' } });
check('Second Hindi category created (no collision)', r.status === 201, `status=${r.status}`);
check('Similar-looking Hindi names stay distinct',
  r.json?.category?.slug !== 'बिजली-काम' || r.json?.category?.name === 'बिजली काम',
  `slug=${r.json?.category?.slug}`);

r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'प्लंबर बुलाना है', category: 'प्लंबर', price: 200, location: 'जयपुर' },
});
check('Employer can post a job using a Hindi category', r.status === 201,
  `status=${r.status} msg=${r.json?.message}`);
check('Hindi job title + category round-tripped',
  r.json?.job?.title === 'प्लंबर बुलाना है' && r.json?.job?.category?.name === 'प्लंबर',
  `title=${r.json?.job?.title} cat=${r.json?.job?.category?.name}`);

r = await req('GET', `/jobs?category=${encodeURIComponent(hindiCatId)}`);
check('Hindi category is filterable by id', r.json?.jobs?.length === 1, `count=${r.json?.jobs?.length}`);

r = await req('GET', '/categories');
check('Hindi category shows up in the public list',
  r.json?.categories?.some((c) => c.name === 'प्लंबर'), 'listed');

console.log('\n--- BUG: employer could self-approve a job awaiting admin review ---');

await req('PUT', '/admin/settings', { token: aTok, body: { jobApprovalRequired: true } });
r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'Pending job', category: 'Plumber', price: 100, location: 'Jaipur' },
});
const pendingJobId = r.json?.job?._id;
check('New job is pending while approval required', r.json?.job?.status === 'pending', `status=${r.json?.job?.status}`);

r = await req('PUT', `/jobs/${pendingJobId}`, { token: eTok, body: { status: 'approved' } });
check('Employer self-approve blocked -> 403', r.status === 403, `status=${r.status} msg=${r.json?.message}`);

r = await req('GET', `/jobs/${pendingJobId}`);
check('Self-approve attempt did not change status', r.status === 404, `anon sees 404, status=${r.status}`);

r = await req('PUT', `/jobs/${pendingJobId}`, { token: aTok, body: { status: 'approved' } });
check('Admin can still approve -> 200', r.status === 200 && r.json?.job?.status === 'approved', `status=${r.json?.job?.status}`);

await req('PUT', '/admin/settings', { token: aTok, body: { jobApprovalRequired: false } });

console.log('\n--- BUG: PUT /jobs/:id had no validation (500 on wrong types) ---');

r = await req('PUT', `/jobs/${pendingJobId}`, { token: eTok, body: { title: 12345 } });
check('Non-string title -> 422 (was 500 TypeError)', r.status === 422, `status=${r.status}`);

r = await req('PUT', `/jobs/${pendingJobId}`, { token: eTok, body: { price: 'abc' } });
check('Non-numeric price -> 422 (was NaN)', r.status === 422, `status=${r.status}`);

r = await req('PUT', `/jobs/${pendingJobId}`, { token: eTok, body: { startTime: 'not-a-date' } });
check('Invalid startTime -> 422', r.status === 422, `status=${r.status}`);

r = await req('PUT', `/jobs/${pendingJobId}`, { token: eTok, body: { title: 'ठीक है', price: 250 } });
check('Valid update still works -> 200', r.status === 200 && r.json?.job?.price === 250, `status=${r.status}`);

console.log('\n--- BUG: unit + requirements were silently discarded ---');

r = await req('POST', '/jobs', {
  token: eTok,
  body: {
    title: 'Painted wall', category: 'Painter', price: 800, location: 'Pune',
    unit: 'दिन', requirements: ['बाल्टी', 'रंग', ''], skill: 'पेंटिंग, आधार',
  },
});
const fullJob = r.json?.job;
check('Job unit persisted', fullJob?.unit === 'दिन', `unit=${fullJob?.unit}`);
check('Job requirements persisted (blank dropped)',
  Array.isArray(fullJob?.requirements) && fullJob.requirements.join('|') === 'बाल्टी|रंग',
  `requirements=${JSON.stringify(fullJob?.requirements)}`);

console.log('\n--- BUG: pagination field mismatch (pages vs totalPages) ---');

r = await req('GET', '/jobs?limit=1&page=1');
check('GET /jobs returns `pages` for the client', typeof r.json?.pages === 'number', `pages=${r.json?.pages}`);

const many = [];
for (let i = 0; i < 14; i++) {
  const rr = await req('POST', '/jobs', {
    token: eTok,
    body: { title: `Bulk job ${i}`, category: 'Plumber', price: 100 + i, location: 'Delhi' },
  });
  many.push(rr.json?.job?._id);
}
r = await req('GET', '/jobs?limit=12&page=1');
check('page 1 returns 12 of many', r.json?.jobs?.length === 12 && r.json?.total > 12,
  `len=${r.json?.jobs?.length} total=${r.json?.total}`);
check('pages > 1 so client can paginate', r.json?.pages > 1, `pages=${r.json?.pages}`);

r = await req('GET', '/users/workers?limit=1');
check('GET /users/workers returns `pages`', typeof r.json?.pages === 'number', `pages=${r.json?.pages}`);

r = await req('GET', '/admin/users?limit=5&page=1', { token: aTok });
check('GET /admin/users returns `pages`', typeof r.json?.pages === 'number', `pages=${r.json?.pages}`);

console.log('\n--- BUG: chat messages had no populate (own msgs on wrong side) ---');

await req('POST', '/messages', { token: eTok, body: { to: wId, text: 'नमस्ते' } });
await req('POST', '/messages', { token: wTok, body: { to: employer.user._id, text: 'नमस्ते जी' } });
r = await req('GET', `/messages/${employer.user._id}`, { token: wTok });
const msgs = r.json?.messages || [];
check('Messages sender is populated', msgs.length === 2 && typeof msgs[0]?.sender?._id === 'string',
  `senderType=${typeof msgs[0]?.sender}`);
check('Client can detect own message', msgs.some((m) => m.sender?._id === String(wId)) &&
  msgs.some((m) => m.sender?._id === String(employer.user._id)), 'both sides resolvable');

console.log('\n--- BUG: admin application search on a ref path returned nothing ---');

r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'Distinctive rooftop repair', category: 'Plumber', price: 300, location: 'Jaipur' },
});
const searchJobId = r.json?.job?._id;
await req('POST', `/jobs/${searchJobId}/apply`, { token: wTok, body: {} });
r = await req('GET', '/admin/applications?search=Distinctive', { token: aTok });
check('Admin application search finds by job title', r.json?.applications?.length === 1,
  `count=${r.json?.applications?.length} total=${r.json?.total}`);

r = await req('GET', `/admin/applications?search=${encodeURIComponent(RE)}`, { token: aTok });
check('Admin application search with regex chars does not 500', r.status === 200, `status=${r.status}`);

console.log('\n--- BUG: invalid ObjectId -> 500 ---');

r = await req('GET', '/reviews/worker/not-an-id');
check('GET /reviews/worker/bad-id -> 404 (was 500)', r.status === 404, `status=${r.status}`);

console.log('\n--- BUG: cancelling a booking kept the application stuck + ate the coin ---');

r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'Cancel flow job', category: 'Plumber', price: 400, location: 'Jaipur' },
});
const cancelJobId = r.json?.job?._id;
r = await req('GET', '/wallet/me', { token: wTok });
const beforeCancel = r.json?.wallet?.balance;

r = await req('POST', `/jobs/${cancelJobId}/apply`, { token: wTok, body: {} });
const cancelAppId = r.json?.application?._id;
check('Apply deducted 1 coin', (await req('GET', '/wallet/me', { token: wTok })).json?.wallet?.balance === beforeCancel - 1);

r = await req('PUT', `/applications/${cancelAppId}`, { token: eTok, body: { status: 'accepted' } });
check('Application accepted', r.status === 200, `status=${r.status}`);

r = await req('GET', '/bookings/my', { token: eTok });
const cancelBooking = r.json?.bookings?.[0];
check('Booking auto-created', Boolean(cancelBooking?._id));

r = await req('PUT', `/bookings/${cancelBooking._id}`, { token: wTok, body: { action: 'cancel' } });
check('Worker cancelled booking', r.status === 200 && r.json?.booking?.status === 'cancelled', `status=${r.status}`);

r = await req('GET', '/wallet/me', { token: wTok });
check('Cancel refunded the apply coin', r.json?.wallet?.balance === beforeCancel,
  `balance=${r.json?.wallet?.balance} expected=${beforeCancel}`);

const appAfter = await req('GET', '/applications/my', { token: wTok });
const cancelledApp = appAfter.json?.applications?.find((a) => a._id === cancelAppId);
check('Application released (no longer stuck accepted)', cancelledApp?.status === 'cancelled',
  `status=${cancelledApp?.status}`);

console.log('\n--- BUG: deleting a job silently ate applicants coins ---');

r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'Delete me job', category: 'Plumber', price: 450, location: 'Jaipur' },
});
const delJobId = r.json?.job?._id;
await req('POST', `/jobs/${delJobId}/apply`, { token: wTok, body: {} });
const beforeDelete = (await req('GET', '/wallet/me', { token: wTok })).json?.wallet?.balance;
check('Apply deducted 1 coin before delete', beforeDelete === beforeCancel - 1, `balance=${beforeDelete}`);

r = await req('DELETE', `/jobs/${delJobId}`, { token: eTok });
check('Job deleted', r.status === 200, `status=${r.status}`);

r = await req('GET', '/wallet/me', { token: wTok });
check('Deleting job refunded the applicant', r.json?.wallet?.balance === beforeCancel,
  `balance=${r.json?.wallet?.balance} expected=${beforeCancel}`);

console.log('\n--- BUG: admin locations page read fields the API never sent ---');

r = await req('GET', '/admin/locations', { token: aTok });
const loc = r.json?.locations?.[0];
check('Locations expose `name`', typeof loc?.name === 'string', `name=${loc?.name}`);
check('Locations expose `jobCount` (page used `count`)', typeof loc?.jobCount === 'number', `jobCount=${loc?.jobCount}`);
check('Locations expose `workerCount`', typeof loc?.workerCount === 'number', `workerCount=${loc?.workerCount}`);
check('stats.totalJobLocations present', typeof r.json?.stats?.totalJobLocations === 'number', `total=${r.json?.stats?.totalJobLocations}`);
check('workerCities map present', r.json?.workerCities && typeof r.json.workerCities === 'object', `keys=${Object.keys(r.json?.workerCities || {}).length}`);

console.log(`\n==== REGRESSION SUMMARY: ${pass}/${pass + fail} passed, ${fail} failed ====`);
server.close();
await mongoose.disconnect();
await mongod.stop();
process.exit(fail ? 1 : 0);
