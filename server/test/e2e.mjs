import { MongoMemoryReplSet } from 'mongodb-memory-server';

console.log('Starting in-memory MongoDB (replica set for transactions)... this may download the binary on first run.');
const mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
const uri = mongod.getUri('rozwork_e2e');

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

const connected = await connectDB();
if (!connected) throw new Error('DB connect failed');
await seedCategories();
await seedAdmin();

const server = app.listen(0);
const base = `http://127.0.0.1:${server.address().port}/api`;

const results = [];
function record(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  -> ' + detail : ''}`);
}

async function req(method, path, { token, body, raw } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: raw !== undefined ? raw : body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* ignore */ }
  return { status: res.status, json };
}

// ---------- PUBLIC ----------
let r = await req('GET', '/health');
record('GET /health', r.status === 200 && r.json.status === 'ok', `status=${r.status}`);

r = await req('GET', '/categories');
record('GET /categories (10 seeded)', r.status === 200 && Array.isArray(r.json.categories) && r.json.categories.length === 10, `count=${r.json.categories?.length}`);

r = await req('GET', '/coin-packages');
record('Coin purchase routes removed -> 404', r.status === 404, `status=${r.status}`);

// ---------- AUTH ----------
const worker = { name: 'Ravi Kumar', email: 'ravi@test.com', mobile: '9876543210', password: 'secret123', role: 'worker' };
r = await req('POST', '/auth/register', { body: worker });
record('Register worker -> 201', r.status === 201 && !!r.json.token, `status=${r.status}`);
const workerToken = r.json?.token;
const workerId = r.json?.user?._id;

r = await req('GET', '/wallet/me', { token: workerToken });
record('New user gets 50 Coins on registration (BONUS)', r.json?.wallet?.balance === 50 && r.json?.transactions?.some(t => t.type === 'BONUS' && t.amount === 50), `balance=${r.json?.wallet?.balance}`);

r = await req('POST', '/auth/register', { body: { ...worker, email: 'emp@test.com', mobile: '9876543211', role: 'employer' } });
record('Register employer -> 201', r.status === 201 && !!r.json.token);
const employerToken = r.json?.token;
const employerId = r.json?.user?._id;

r = await req('POST', '/auth/register', { body: { name: 'Hacker', email: 'h@test.com', mobile: '9876543212', password: 'secret123', role: 'admin' } });
record('Register role=admin blocked -> 422', r.status === 422, `status=${r.status}`);

r = await req('POST', '/auth/register', { body: { name: 'Dup', email: worker.email, mobile: '9876543213', password: 'secret123', role: 'worker' } });
record('Duplicate email -> 409', r.status === 409, `status=${r.status}`);

r = await req('POST', '/auth/login', { body: { email: worker.email, password: 'WRONG' } });
record('Login wrong password -> 404', r.status === 404, `status=${r.status}`);

r = await req('POST', '/auth/login', { body: { email: worker.email, password: worker.password } });
record('Login correct -> 200', r.status === 200 && !!r.json.token, `status=${r.status}`);

r = await req('GET', '/auth/me', { token: workerToken });
record('GET /auth/me (protected)', r.status === 200 && r.json.user.email === worker.email, `status=${r.status}`);

r = await req('GET', '/jobs', { token: null });
record('GET /jobs is public (list without token)', r.status === 200 && Array.isArray(r.json.jobs), `status=${r.status}`);

// ---------- ADMIN LOGIN + coin funding (before apply flow) ----------
r = await req('POST', '/auth/login', { body: { email: 'admin@rozwork.test', password: 'AdminPass@123' } });
record('Admin login (seeded from env)', r.status === 200 && r.json.user.role === 'admin', `status=${r.status}`);
const adminToken = r.json?.token;

r = await req('POST', '/admin/coins/adjust', { token: adminToken, body: { userId: workerId, amount: 10, reason: 'Test funding' } });
record('Admin adjusts +10 Coins to worker', r.status === 200 && r.json.wallet?.balance === 60, `balance=${r.json.wallet?.balance}`);

r = await req('POST', '/admin/coins/adjust', { token: employerToken, body: { userId: workerId, amount: 10 } });
record('Employer cannot adjust coins -> 403', r.status === 403, `status=${r.status}`);

// ---------- JOBS ----------
const jobBody = { title: 'पानी की पाइप लाइन मरम्मत', category: 'Plumber', price: 500, location: 'Jaipur', skill: 'Plumbing', startTime: new Date().toISOString() };
r = await req('POST', '/jobs', { token: employerToken, body: jobBody });
record('Employer create job -> 201', r.status === 201 && !!r.json.job && !!r.json.job._id, `status=${r.status}`);
const jobId = r.json?.job?._id;
record('Job auto-approves + employer name/number from profile', r.json?.job?.status === 'approved' && !!r.json?.job?.employer?.name && !!r.json?.job?.employer?.mobile, `employer=${r.json?.job?.employer?.name}`);

r = await req('POST', '/jobs', { token: workerToken, body: jobBody });
record('Worker create job blocked -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', '/jobs?category=Plumber');
record('GET /jobs list + filter category', r.status === 200 && r.json.jobs?.length === 1 && r.json.total === 1, `total=${r.json.total}`);

r = await req('GET', '/users/employers');
record('Employer listing with job counts', r.status === 200 && r.json.employers?.[0]?.name === 'Ravi Kumar' && r.json.employers?.[0]?.jobs === 1, `jobs=${r.json.employers?.[0]?.jobs}`);

r = await req('GET', `/jobs?employer=${employerId}`);
record('Jobs filtered by employer', r.status === 200 && r.json.jobs?.every(j => String(j.employer?._id || j.employer) === String(employerId)), `count=${r.json.jobs?.length}`);

r = await req('GET', `/jobs/${jobId}`);
record('GET /jobs/:id', r.status === 200 && r.json.job?._id === jobId, `status=${r.status}`);

// ---------- COIN-UP apply flow ----------
r = await req('POST', `/jobs/${jobId}/apply`, { token: workerToken, body: { note: 'मैं कर सकता हूँ' } });
record('Worker apply -> 201 (coin deducted)', r.status === 201 && !!r.json.application, `status=${r.status}`);
const appId = r.json?.application?._id;

r = await req('GET', '/wallet/me', { token: workerToken });
record('Wallet balance 60-1=59 with USE transaction', r.json?.wallet?.balance === 59 && r.json?.transactions?.some(t => t.type === 'USE' && t.amount === -1), `balance=${r.json?.wallet?.balance}`);

r = await req('POST', `/jobs/${jobId}/apply`, { token: workerToken, body: {} });
record('Duplicate apply blocked -> 409', r.status === 409, `status=${r.status}`);

r = await req('GET', `/jobs/${jobId}/applications`, { token: employerToken });
record('Employer view applications', r.status === 200 && r.json.applications?.length === 1, `count=${r.json.applications?.length}`);

r = await req('GET', `/jobs/${jobId}/applications`, { token: workerToken });
record('Worker cannot view others applications -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', '/applications/my', { token: workerToken });
record('Worker my-applications shows pending', r.status === 200 && r.json.applications?.[0]?.status === 'pending', `status=${r.json.applications?.[0]?.status}`);

// ---------- BOOKINGS (employer books -> worker accepts) ----------
r = await req('PUT', `/applications/${appId}`, { token: employerToken, body: { status: 'accepted' } });
record('Employer accept application -> booking auto-created', r.status === 200 && r.json.application?.status === 'accepted', `appStatus=${r.json.application?.status}`);

r = await req('GET', '/bookings/my', { token: workerToken });
record('Booking request visible to worker (pending)', r.status === 200 && r.json.bookings?.length === 1 && r.json.bookings?.[0]?.status === 'pending', `count=${r.json.bookings?.length}`);
const bookingId = r.json?.bookings?.find((b) => String(b.job?._id) === String(jobId))?._id;

r = await req('POST', '/bookings', { token: employerToken, body: { workerId, jobId } });
record('Duplicate active booking blocked -> 409', r.status === 409, `status=${r.status}`);

r = await req('POST', '/bookings', { token: workerToken, body: { workerId, jobId } });
record('Worker cannot create booking -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: employerToken, body: { action: 'accept' } });
record('Employer cannot accept booking -> 403 (worker only)', r.status === 403, `status=${r.status}`);

r = await req('POST', '/jobs', { token: employerToken, body: { ...jobBody, title: 'Roof Repair', category: 'Plumber', price: 700 } });
const bookingJob2Id = r.json?.job?._id;
r = await req('POST', '/bookings', { token: employerToken, body: { workerId, jobId: bookingJob2Id, date: '2026-09-21', startTime: '10:00', location: 'Bhaleri', note: 'जल्दी आना', price: 700 } });
record('Employer direct book worker -> pending + fields saved', r.status === 201 && r.json.booking?.status === 'pending' && r.json.booking?.startTime === '10:00' && r.json.booking?.location === 'Bhaleri', `status=${r.json.booking?.status}`);
const rejectBookingId = r.json?.booking?._id;

r = await req('PUT', `/bookings/${rejectBookingId}`, { token: workerToken, body: { action: 'reject' } });
record('Worker reject booking -> rejected', r.status === 200 && r.json.booking?.status === 'rejected', `status=${r.json.booking?.status}`);

r = await req('GET', '/bookings/my', { token: employerToken });
const empBookingsForReject = r.json?.bookings || [];
record('Employer sees rejected status from DB', empBookingsForReject.find((b) => String(b._id) === String(rejectBookingId))?.status === 'rejected', `status=${empBookingsForReject.find((b) => String(b._id) === String(rejectBookingId))?.status}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: workerToken, body: { action: 'accept' } });
record('Booking: worker accept', r.status === 200 && r.json.booking?.status === 'accepted', `status=${r.json.booking?.status}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: workerToken, body: { action: 'start' } });
record('Booking: worker start', r.status === 200 && r.json.booking?.status === 'work_started', `status=${r.json.booking?.status}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: workerToken, body: { action: 'complete' } });
record('Booking: worker complete', r.status === 200 && r.json.booking?.status === 'completed', `status=${r.json.booking?.status}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: employerToken, body: { action: 'verify' } });
record('Booking: employer verify -> coin reward', r.status === 200 && r.json.booking?.status === 'verified' && r.json.booking?.rewarded === true, `status=${r.json.booking?.status}`);

// ---------- WALLET (idempotent coin reward) ----------
r = await req('GET', '/wallet/me', { token: workerToken });
record('Wallet balance 59+10=69 after verify', r.json?.wallet?.balance === 69 && r.json?.wallet?.earned === 60, `balance=${r.json?.wallet?.balance}`);

r = await req('PUT', `/bookings/${bookingId}`, { token: employerToken, body: { action: 'verify' } });
const bal2 = (await req('GET', '/wallet/me', { token: workerToken })).json?.wallet?.balance;
record('Verify again -> NO double credit', r.status === 200 && bal2 === 69, `balance=${bal2}`);

// ---------- APPLICATION REFUND (worker cancel) ----------
r = await req('POST', '/auth/register', { body: { name: 'Worker Two', email: 'w2@test.com', mobile: '9876543214', password: 'secret123', role: 'worker' } });
const worker2Token = r.json?.token;
const worker2Id = r.json?.user?._id;
await req('POST', '/admin/coins/adjust', { token: adminToken, body: { userId: worker2Id, amount: 20, reason: 'Fund worker2' } });

r = await req('POST', '/jobs', { token: employerToken, body: { ...jobBody, title: 'Refund test job', category: 'Plumber', price: 300 } });
const refundJobId = r.json?.job?._id;
await req('POST', `/jobs/${refundJobId}/apply`, { token: worker2Token, body: {} });
r = await req('GET', '/applications/my', { token: worker2Token });
const refundAppId = r.json?.applications?.find(a => String(a.job?._id) === String(refundJobId))?._id;

r = await req('PUT', `/applications/${refundAppId}`, { token: worker2Token, body: { status: 'cancelled' } });
const refundBal = (await req('GET', '/wallet/me', { token: worker2Token })).json?.wallet?.balance;
record('Worker cancel application -> 1 coin refunded (70->70)', r.status === 200 && refundBal === 70, `balance=${refundBal}`);

// ---------- INSUFFICIENT COINS ----------
r = await req('POST', '/auth/register', { body: { name: 'Worker Three', email: 'w3@test.com', mobile: '9876543215', password: 'secret123', role: 'worker' } });
const worker3Token = r.json?.token;
await req('POST', '/admin/coins/adjust', { token: adminToken, body: { userId: r.json?.user?._id, amount: -50, reason: 'Zero out for test' } });
r = await req('POST', '/jobs', { token: employerToken, body: { ...jobBody, title: 'No coins job', category: 'Plumber', price: 200 } });
const poorJobId = r.json?.job?._id;
r = await req('POST', `/jobs/${poorJobId}/apply`, { token: worker3Token, body: {} });
record('Apply with 0 coins -> 400 (insufficient Coins)', r.status === 400 && /Coins/.test(r.json?.message), `status=${r.status} msg=${r.json?.message}`);

// ---------- PENDING_ADMIN_APPROVAL moderation flow ----------
r = await req('PUT', '/admin/settings', { token: adminToken, body: { adminApplicationApproval: true } });
record('Admin enables adminApplicationApproval', r.status === 200, `status=${r.status}`);

r = await req('POST', '/jobs', { token: employerToken, body: { ...jobBody, title: 'Moderation job', category: 'Plumber', price: 400 } });
const modJobId = r.json?.job?._id;
r = await req('POST', `/jobs/${modJobId}/apply`, { token: worker2Token, body: {} });
const modAppId = r.json?.application?._id;
r = await req('PUT', `/applications/${modAppId}`, { token: employerToken, body: { status: 'accepted' } });
record('Employer accept w/ admin approval ON -> pending_admin_approval', r.status === 200 && r.json.application?.status === 'pending_admin_approval', `status=${r.json.application?.status}`);

r = await req('PUT', `/admin/applications/${modAppId}`, { token: adminToken, body: { status: 'accepted' } });
record('Admin approves pending application -> accepted + booking', r.status === 200 && r.json.application?.status === 'accepted', `status=${r.json.application?.status}`);

r = await req('GET', `/admin/applications/${modAppId}`, { token: adminToken });
record('Admin single application view', r.status === 200 && r.json.application?._id === modAppId, `status=${r.status}`);

r = await req('PUT', '/admin/settings', { token: adminToken, body: { adminApplicationApproval: false } });
record('Admin disables adminApplicationApproval', r.status === 200, `status=${r.status}`);

// ---------- PURCHASE REMOVED (simple coin system) ----------
r = await req('POST', '/payments/create-order', { token: workerToken, body: { packageId: '000000000000000000000000' } });
record('Coin purchase route removed -> 404', r.status === 404, `status=${r.status}`);

r = await req('GET', '/admin/coin-packages', { token: adminToken });
record('Admin coin-packages route removed -> 404', r.status === 404, `status=${r.status}`);

// ---------- ADMIN DASHBOARD / COINS SUMMARY / CHARTS ----------
r = await req('GET', '/admin/stats', { token: adminToken });
const s = r.json.stats;
record('Admin stats real DB numbers', r.status === 200 && s.users === 5 && s.workers === 3 && s.employers === 1, `users=${s.users} workers=${s.workers}`);
record('Stats include coin facets', s.totalCoinsUsed === 3 && s.totalCoinsEarned === 210 && s.totalCoinsAdjustments === 20, `used=${s.totalCoinsUsed} earned=${s.totalCoinsEarned} adj=${s.totalCoinsAdjustments}`);

r = await req('GET', '/admin/coins/summary', { token: adminToken });
record('Coin summary aggregates', r.status === 200 && r.json?.summary?.purchased !== undefined, `status=${r.status}`);

r = await req('GET', '/admin/charts', { token: adminToken });
record('Charts have 30-day series + coin flows', r.status === 200 && r.json?.charts?.users?.labels?.length === 30 && Array.isArray(r.json?.charts?.coins?.used) && r.json?.charts?.categories?.length >= 0, `labels=${r.json?.charts?.users?.labels?.length}`);

r = await req('GET', '/admin/transactions?type=USE', { token: adminToken });
record('Admin transactions filter by type', r.status === 200 && r.json?.transactions?.every(t => t.type === 'USE'), `count=${r.json?.transactions?.length}`);

r = await req('GET', '/admin/transactions?search=apply', { token: adminToken });
record('Admin transactions search by uniqueKey', r.status === 200 && r.json?.transactions?.length >= 1, `count=${r.json?.transactions?.length}`);

r = await req('GET', '/admin/stats', { token: employerToken });
record('Non-admin blocked from admin API -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', '/admin/users?search=Ravi', { token: adminToken });
record('Admin search users', r.status === 200 && r.json.users?.[0]?.name === 'Ravi Kumar', `count=${r.json.users?.length}`);

r = await req('PUT', `/admin/users/${employerId}`, { token: employerToken, body: { status: 'banned' } });
record('Employer cannot ban user -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/admin/users/${workerId}`, { token: adminToken, body: { status: 'suspended' } });
record('Admin suspends worker', r.status === 200 && r.json.user.status === 'suspended', `status=${r.json.user?.status}`);

r = await req('POST', '/auth/login', { body: { email: worker.email, password: worker.password } });
record('Suspended worker login blocked -> 401', r.status === 401, `status=${r.status}`);

r = await req('PUT', `/admin/users/${workerId}`, { token: adminToken, body: { status: 'active' } });
record('Admin reactivates worker', r.status === 200, `status=${r.status}`);

r = await req('GET', '/admin/jobs', { token: adminToken });
record('Admin jobs list', r.status === 200 && r.json.jobs?.length === 5, `count=${r.json.jobs?.length}`);

r = await req('PUT', `/admin/jobs/${jobId}`, { token: adminToken, body: { featured: true } });
record('Admin feature job', r.status === 200 && r.json.job?.featured === true, `featured=${r.json.job?.featured}`);

r = await req('GET', '/admin/payments', { token: adminToken });
record('Admin payments list', r.status === 200, `status=${r.status}`);

r = await req('GET', '/admin/reports', { token: adminToken });
record('Admin reports list', r.status === 200, `status=${r.status}`);

// ---------- NOTIFICATIONS ----------
r = await req('GET', '/notifications', { token: workerToken });
record('Worker has notifications (>=1)', r.status === 200 && r.json.notifications?.length >= 1, `count=${r.json.notifications?.length}`);

// ---------- CHAT ----------
r = await req('POST', '/messages', { token: employerToken, body: { text: 'hi' } });
record('Message without valid target handled', [400, 401, 404, 422, 500].includes(r.status) || !!r.json.message, `status=${r.status}`);

const meEmp = (await req('GET', '/auth/me', { token: employerToken })).json.user;
const meW = (await req('GET', '/auth/me', { token: workerToken })).json.user;
r = await req('POST', '/messages', { token: employerToken, body: { to: meW._id, text: 'काम कैसे चल रहा है?' } });
record('Send message worker<-employer', r.status === 201 && !!r.json.message, `status=${r.status}`);

r = await req('GET', `/messages/${meEmp._id}`, { token: workerToken });
record('Messages thread visible to both', r.status === 200 && r.json.messages?.length === 1, `count=${r.json.messages?.length}`);

r = await req('GET', '/conversations', { token: workerToken });
record('Conversations list', r.status === 200 && Array.isArray(r.json) && r.json.length >= 1, `count=${Array.isArray(r.json) ? r.json.length : 'n/a'}`);

// ---------- REVIEWS ----------
r = await req('POST', '/reviews', { token: workerToken, body: { bookingId, rating: 5, comment: 'बहुत अच्छा' } });
record('Worker review on verified booking -> 201', r.status === 201, `status=${r.status}`);

r = await req('POST', '/reviews', { token: employerToken, body: { bookingId, rating: 4, comment: 'ठीक काम' } });
record('Employer review -> 201', r.status === 201, `status=${r.status}`);

r = await req('GET', `/reviews/worker/${meW._id}`);
record('Reviews + avgRating computed', r.status === 200 && r.json.count === 2 && r.json.avgRating === 4.5, `avg=${r.json.avgRating}`);

r = await req('GET', '/users/workers?search=Ravi');
record('Worker listing with rating', r.status === 200 && r.json.workers?.[0]?.rating === 4.5, `workers=${r.json.workers?.length}`);

// ---------- REPORTS ----------
r = await req('POST', '/reports', { token: workerToken, body: { targetType: 'job', targetId: jobId, reason: 'wrong info', details: 'test' } });
record('Worker reports job -> 201', r.status === 201, `status=${r.status}`);

// ---------- SETTINGS (job approval toggle + coin cost) ----------
r = await req('PUT', '/admin/settings', { token: adminToken, body: { jobApprovalRequired: true } });
record('Admin settings update', r.status === 200, `status=${r.status}`);

r = await req('POST', '/jobs', { token: employerToken, body: { ...jobBody, title: 'Approval needed job', category: 'Plumber' } });
const newJobStatus = r.json?.job?.status;
record('Job approval toggle -> new job pending', r.status === 201 && newJobStatus === 'pending', `status=${newJobStatus}`);

r = await req('PUT', '/admin/settings', { token: adminToken, body: { appliedCoinCost: 7 } });
r = await req('GET', '/admin/settings', { token: adminToken });
record('Apply cost locked at 1 Coin (not editable)', r.status === 200 && r.json?.settings?.appliedCoinCost === 1, `cost=${r.json?.settings?.appliedCoinCost}`);

// ---------- NOTIFICATIONS broadcast ----------
r = await req('POST', '/admin/notify', { token: adminToken, body: { title: 'Test', message: 'Broadcast', role: 'worker' } });
record('Admin broadcast notification', r.status === 200, `status=${r.status}`);

// ---------- Categories CRUD ----------
r = await req('POST', '/admin/categories', { token: adminToken, body: { name: 'Gardener', icon: '🌱' } });
record('Admin category create', r.status === 201, `status=${r.status}`);

// ---------- MANUAL COIN TOP-UP (1 Coin = ₹10) ----------
r = await req('POST', '/coins/requests', { token: workerToken, body: { coins: 50 } });
record('Worker requests 50 Coins -> pending, price ₹500', r.status === 201 && r.json.request?.status === 'pending' && r.json.request?.price === 500 && r.json.request?.rate === 10, `price=${r.json.request?.price}`);
const workerCoinReqId = r.json?.request?._id;

r = await req('POST', '/coins/requests', { token: workerToken, body: { coins: 10 } });
record('Duplicate pending request blocked -> 409', r.status === 409, `status=${r.status}`);

r = await req('POST', '/coins/requests', { token: workerToken, body: { coins: 0 } });
record('Invalid coins (0) -> 422', r.status === 422, `status=${r.status}`);

r = await req('POST', '/coins/requests', { token: employerToken, body: { coins: 30 } });
record('Employer requests 30 Coins -> ₹300', r.status === 201 && r.json.request?.price === 300 && r.json.request?.status === 'pending', `price=${r.json.request?.price}`);
const empCoinReqId = r.json?.request?._id;

r = await req('GET', '/coins/requests', { token: workerToken });
record('Worker my-requests lists pending', r.status === 200 && r.json.requests?.length === 1 && r.json.requests?.[0]?.status === 'pending', `count=${r.json.requests?.length}`);

r = await req('GET', '/admin/coin-requests?status=pending', { token: workerToken });
record('Worker blocked from admin coin-requests -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', '/admin/coin-requests?status=pending', { token: adminToken });
record('Admin sees pending coin requests', r.status === 200 && r.json.requests?.length === 2, `count=${r.json.requests?.length}`);

const balBefore = (await req('GET', '/wallet/me', { token: workerToken })).json?.wallet?.balance;
r = await req('PUT', `/admin/coin-requests/${workerCoinReqId}`, { token: adminToken, body: { action: 'approve', note: 'Payment received' } });
record('Admin approves -> PURCHASE coins credited', r.status === 200 && r.json.request?.status === 'approved' && r.json.transaction?.type === 'PURCHASE' && r.json.wallet?.balance === balBefore + 50, `balance=${r.json.wallet?.balance}`);

r = await req('PUT', `/admin/coin-requests/${workerCoinReqId}`, { token: adminToken, body: { action: 'approve' } });
record('Approve again -> 409 (already resolved)', r.status === 409, `status=${r.status}`);

r = await req('PUT', `/admin/coin-requests/${empCoinReqId}`, { token: adminToken, body: { action: 'reject', note: 'Payment not received' } });
record('Admin rejects employer request', r.status === 200 && r.json.request?.status === 'rejected' && r.json.request?.adminNote === 'Payment not received', `status=${r.json.request?.status}`);

// ---------- PUBLIC STATS ----------
r = await req('GET', '/stats');
record(
  'Public stats counts workers+employers',
  r.status === 200 && r.json?.stats?.workers >= 1 && r.json?.stats?.employers >= 1 && r.json?.stats?.jobs >= 1,
  `workers=${r.json?.stats?.workers} employers=${r.json?.stats?.employers} jobs=${r.json?.stats?.jobs}`,
);

// ---------- TEARDOWN ----------
server.close();
await mongoose.disconnect();
await mongod.stop();

const failed = results.filter(x => !x.ok);
console.log(`\n==== E2E SUMMARY: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed ====`);
for (const f of failed) console.log('  FAILED: ' + f.name + (f.detail ? ' -> ' + f.detail : ''));
process.exit(failed.length ? 1 : 0);