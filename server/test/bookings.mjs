import { MongoMemoryReplSet } from 'mongodb-memory-server';

// End-to-end coverage of the RozWork booking flow:
//   Employer -> Book Worker -> Send Booking Request
//   -> Worker Accept / Reject
//   -> Start Work -> Work Completed -> Employer Verify
// Every assertion reads back from the API, never from a local variable only.

console.log('Starting in-memory MongoDB (replica set)...');
const mongod = await MongoMemoryReplSet.create({ replSet: { count: 1 } });

process.env.MONGODB_URI = mongod.getUri('rozwork_bookings');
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

const reg = async (body) => (await req('POST', '/auth/register', { body })).json;
const notificationsOf = async (token) =>
  (await req('GET', '/notifications', { token })).json?.notifications || [];
const hasNotification = (list, titleFragment) =>
  list.some((n) => (n.title || '').includes(titleFragment));
const bookingOf = async (token, id) =>
  (await req('GET', `/bookings/${id}`, { token })).json?.booking;
const statusOf = async (token, id) => (await bookingOf(token, id))?.status;

let mobile = 9000001000;
const nextMobile = () => String(++mobile);

const employer = await reg({ name: 'Sunita Verma', email: 'emp1@bk.com', mobile: nextMobile(), password: 'secret123', role: 'employer' });
const worker = await reg({ name: 'Ramesh Kumar', email: 'wrk1@bk.com', mobile: nextMobile(), password: 'secret123', role: 'worker' });
const worker2 = await reg({ name: 'Geeta Devi', email: 'wrk2@bk.com', mobile: nextMobile(), password: 'secret123', role: 'worker' });
const otherEmployer = await reg({ name: 'Other Employer', email: 'emp2@bk.com', mobile: nextMobile(), password: 'secret123', role: 'employer' });
const admin = (await req('POST', '/auth/login', { body: { email: 'admin@rozwork.test', password: 'AdminPass@123' } })).json;

const eTok = employer.token;
const wTok = worker.token;
const w2Tok = worker2.token;
const oTok = otherEmployer.token;
const aTok = admin.token;
const workerId = worker.user._id;
const worker2Id = worker2.user._id;

// Give the workers enough coins to apply for jobs.
await req('POST', '/admin/coins/adjust', { token: aTok, body: { userId: workerId, amount: 30, reason: 'test' } });
await req('POST', '/admin/coins/adjust', { token: aTok, body: { userId: worker2Id, amount: 30, reason: 'test' } });

// ---------------------------------------------------------------------------
console.log('\n--- 1. Employer books a worker from the worker profile ---');

let r = await req('POST', '/jobs', {
  token: eTok,
  body: {
    title: 'Kitchen pipe repair',
    category: 'Plumber',
    price: 650,
    location: 'Bhaleri',
    startTime: new Date('2026-10-05T09:30:00.000Z').toISOString(),
  },
});
record('Employer posts a job', r.status === 201, `status=${r.status}`);
const jobId = r.json?.job?._id;

r = await req('POST', '/bookings', {
  token: eTok,
  body: {
    workerId,
    jobId,
    date: '2026-10-05',
    startTime: '09:30',
    price: 650,
    location: 'Bhaleri',
    note: 'सामान साथ लेकर आना है',
  },
});
record('Send Booking Request -> 201 pending', r.status === 201 && r.json?.booking?.status === 'pending', `status=${r.json?.booking?.status}`);
const booking = r.json?.booking;
record('Booking stores the right worker + employer IDs', String(booking?.worker?._id || booking?.worker) === String(workerId) && String(booking?.employer?._id || booking?.employer) === String(employer.user._id), `worker=${booking?.worker?._id} employer=${booking?.employer?._id}`);
record('Booking form fields persisted', booking?.date === '2026-10-05' && booking?.startTime === '09:30' && booking?.price === 650 && booking?.location === 'Bhaleri' && booking?.note?.includes('सामान'), `date=${booking?.date} time=${booking?.startTime} price=${booking?.price}`);
record('Booking links back to the job', String(booking?.job?._id || booking?.job) === String(jobId), `job=${booking?.job?._id}`);

record('Booking really reached MongoDB (GET /bookings/:id)', (await statusOf(eTok, booking._id)) === 'pending', `status=${await statusOf(eTok, booking._id)}`);

console.log('\n--- 2. Worker is notified with the full booking details ---');
let workerNotifs = await notificationsOf(wTok);
const newReq = workerNotifs.find((n) => (n.title || '').includes('नई बुकिंग अनुरोध'));
record('Worker gets "New Booking Request"', Boolean(newReq), `titles=${workerNotifs.map((n) => n.title).join('|')}`);
record('Notification message carries employer name', /Sunita Verma/.test(newReq?.message || ''), `message=${newReq?.message}`);
record('Notification message carries job title', /Kitchen pipe repair/.test(newReq?.message || ''), `message=${newReq?.message}`);
record('Notification message carries date, time, price, location', /2026-10-05/.test(newReq?.message || '') && /09:30/.test(newReq?.message || '') && /650/.test(newReq?.message || '') && /Bhaleri/.test(newReq?.message || ''), `message=${newReq?.message}`);
record('Notification message carries the note', /सामान/.test(newReq?.message || ''), `message=${newReq?.message}`);
record('Notification exposes the booking for Accept/Reject UI', newReq?.booking?._id === booking._id, `booking=${newReq?.booking?._id}`);
record('Populated booking gives the UI real job/price data', newReq?.booking?.job?.title === 'Kitchen pipe repair' && newReq?.booking?.price === 650, `job=${newReq?.booking?.job?.title} price=${newReq?.booking?.price}`);
record('Populated booking shows the employer to the worker', newReq?.booking?.employer?.name === 'Sunita Verma', `employer=${newReq?.booking?.employer?.name}`);

console.log('\n--- 3. Duplicate / security guards on create ---');
r = await req('POST', '/bookings', { token: eTok, body: { workerId, jobId, price: 650 } });
record('Duplicate active booking blocked -> 409', r.status === 409, `status=${r.status}`);

r = await req('POST', '/bookings', { token: wTok, body: { workerId, jobId, price: 650 } });
record('Worker cannot create a booking -> 403', r.status === 403, `status=${r.status}`);

r = await req('POST', '/bookings', { body: { workerId, jobId, price: 650 } });
record('Booking without login -> 401', r.status === 401, `status=${r.status}`);

r = await req('POST', '/bookings', { token: oTok, body: { workerId, jobId, price: 650 } });
record("Cannot book against someone else's job -> 403", r.status === 403, `status=${r.status}`);

r = await req('POST', '/bookings', { token: eTok, body: { workerId, price: 0 } });
record('Booking without a valid price -> 422', r.status === 422, `status=${r.status}`);

r = await req('POST', '/bookings', { token: eTok, body: { jobId, price: 100 } });
record('Booking without workerId/applicationId -> 422', r.status === 422, `status=${r.status}`);

console.log('\n--- 4. Booking a worker when no job has been posted ---');
r = await req('POST', '/bookings', {
  token: oTok,
  body: { workerId: worker2Id, price: 400, date: '2026-10-08', startTime: '11:00', location: 'Jaipur', note: 'सीधा आना है' },
});
record('Book without a job -> 201 (job is optional)', r.status === 201 && r.json?.booking?.status === 'pending', `status=${r.status} msg=${r.json?.message || ''}`);
const joblessBooking = r.json?.booking;
record('Job-less booking keeps the entered details', joblessBooking?.price === 400 && joblessBooking?.date === '2026-10-08' && joblessBooking?.startTime === '11:00' && joblessBooking?.location === 'Jaipur', `price=${joblessBooking?.price} date=${joblessBooking?.date}`);
record('Job-less booking persisted in MongoDB', (await statusOf(oTok, joblessBooking._id)) === 'pending', `status=${await statusOf(oTok, joblessBooking._id)}`);

r = await req('POST', '/bookings', { token: oTok, body: { workerId: worker2Id, price: 400 } });
record('Duplicate job-less booking blocked -> 409', r.status === 409, `status=${r.status}`);

console.log('\n--- 5. Only participants can see a booking ---');
r = await req('GET', `/bookings/${booking._id}`, { token: oTok });
record('Unrelated employer cannot read the booking -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', `/bookings/${booking._id}`, { token: w2Tok });
record('Unrelated worker cannot read the booking -> 403', r.status === 403, `status=${r.status}`);

r = await req('GET', `/bookings/${booking._id}`, { token: wTok });
record('Assigned worker can read the booking', r.status === 200 && r.json?.booking?._id === booking._id, `status=${r.status}`);

r = await req('GET', `/bookings/${booking._id}`, { token: eTok });
record('Booking employer can read the booking', r.status === 200 && r.json?.booking?._id === booking._id, `status=${r.status}`);

const wList = (await req('GET', '/bookings/my', { token: wTok })).json?.bookings || [];
const eList = (await req('GET', '/bookings/my', { token: eTok })).json?.bookings || [];
record('My Bookings: worker sees only their own', wList.length === 1 && String(wList[0].worker?._id || wList[0].worker) === String(workerId), `count=${wList.length}`);
record('My Bookings: employer sees only their own', eList.length === 1 && String(eList[0].employer?._id || eList[0].employer) === String(employer.user._id), `count=${eList.length}`);

console.log('\n--- 6. Only the worker can accept/reject ---');
r = await req('PUT', `/bookings/${booking._id}`, { token: eTok, body: { action: 'accept' } });
record('Employer cannot accept -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: oTok, body: { action: 'accept' } });
record('Third party cannot accept -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'accept' } });
record('Worker accept -> accepted', r.status === 200 && r.json?.booking?.status === 'accepted', `status=${r.json?.booking?.status}`);

let empNotifs = await notificationsOf(eTok);
record('Employer notified "बुकिंग स्वीकृत"', hasNotification(empNotifs, 'बुकिंग स्वीकृत'), `titles=${empNotifs.map((n) => n.title).join('|')}`);

console.log('\n--- 7. Only the worker can start work, and only from accepted ---');
r = await req('PUT', `/bookings/${booking._id}`, { token: eTok, body: { action: 'start' } });
record('Employer cannot start work -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'complete' } });
record('Cannot complete before work started -> 400', r.status === 400, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'start' } });
record('Start Work -> work_started', r.status === 200 && r.json?.booking?.status === 'work_started', `status=${r.json?.booking?.status}`);

empNotifs = await notificationsOf(eTok);
record('Employer notified "कार्य शुरू"', hasNotification(empNotifs, 'कार्य शुरू'), `titles=${empNotifs.map((n) => n.title).join('|')}`);

console.log('\n--- 8. Complete, then only the employer can verify ---');
r = await req('PUT', `/bookings/${booking._id}`, { token: eTok, body: { action: 'complete' } });
record('Employer cannot complete the worker\'s task -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'complete' } });
record('Work Completed -> completed', r.status === 200 && r.json?.booking?.status === 'completed', `status=${r.json?.booking?.status}`);

empNotifs = await notificationsOf(eTok);
record('Employer notified "कार्य पूर्ण"', hasNotification(empNotifs, 'कार्य पूर्ण'), `titles=${empNotifs.map((n) => n.title).join('|')}`);
const verifyNudge = empNotifs.find((n) => (n.title || '').includes('कार्य पूर्ण'));
record('Completion notification asks the employer to verify', /verify|सत्यापित/i.test(verifyNudge?.title + verifyNudge?.message), `title=${verifyNudge?.title} message=${verifyNudge?.message}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'verify' } });
record('Worker cannot verify their own work -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: oTok, body: { action: 'verify' } });
record('Unrelated employer cannot verify -> 403', r.status === 403, `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: eTok, body: { action: 'verify' } });
record('Verify Work -> verified', r.status === 200 && r.json?.booking?.status === 'verified', `status=${r.json?.booking?.status}`);

workerNotifs = await notificationsOf(wTok);
record('Worker notified the booking is complete', hasNotification(workerNotifs, 'बुकिंग पूर्ण'), `titles=${workerNotifs.map((n) => n.title).join('|')}`);

console.log('\n--- 9. Both sides see the final status ---');
record('Worker My Bookings shows verified', (await req('GET', '/bookings/my', { token: wTok })).json?.bookings?.[0]?.status === 'verified', 'status');
record('Employer My Bookings shows verified', (await req('GET', '/bookings/my', { token: eTok })).json?.bookings?.[0]?.status === 'verified', 'status');

console.log('\n--- 10. A verified booking cannot be re-run through the flow ---');
for (const action of ['accept', 'start', 'complete', 'reject']) {
  r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action } });
  record(`Verified booking rejects "${action}" -> 400`, r.status === 400, `status=${r.status}`);
}
r = await req('PUT', `/bookings/${booking._id}`, { token: eTok, body: { action: 'verify' } });
record('Second verify is idempotent -> 200 verified', r.status === 200 && r.json?.booking?.status === 'verified', `status=${r.status}`);

r = await req('PUT', `/bookings/${booking._id}`, { token: wTok, body: { action: 'teleport' } });
record('Unknown action -> 422', r.status === 422, `status=${r.status}`);

console.log('\n--- 11. Worker rejects a booking request ---');
r = await req('PUT', `/bookings/${joblessBooking._id}`, { token: w2Tok, body: { action: 'reject' } });
record('Worker reject -> rejected', r.status === 200 && r.json?.booking?.status === 'rejected', `status=${r.json?.booking?.status}`);

empNotifs = await notificationsOf(oTok);
record('Employer notified "बुकिंग अस्वीकृत"', hasNotification(empNotifs, 'बुकिंग अस्वीकृत'), `titles=${empNotifs.map((n) => n.title).join('|')}`);
record('Rejected booking is visible with the right status', (await statusOf(oTok, joblessBooking._id)) === 'rejected', 'status');

console.log('\n--- 12. Re-booking is allowed once the previous booking is closed ---');
r = await req('POST', '/bookings', { token: oTok, body: { workerId: worker2Id, price: 450, date: '2026-10-12' } });
record('New booking after a rejection -> 201', r.status === 201 && r.json?.booking?.status === 'pending', `status=${r.status}`);
const rebookId = r.json?.booking?._id;

console.log('\n--- 13. Booking from an accepted application ---');
r = await req('POST', '/jobs', {
  token: eTok,
  body: { title: 'Wall paint', category: 'Painter', price: 900, location: 'Kota', startTime: new Date('2026-10-20T08:00:00.000Z').toISOString() },
});
const appJobId = r.json?.job?._id;

r = await req('POST', `/jobs/${appJobId}/apply`, { token: w2Tok, body: { note: 'पेंटिंग का अनुभव है' } });
record('Worker applies', r.status === 201, `status=${r.status}`);
const appId = r.json?.application?._id;

r = await req('POST', '/bookings', { token: eTok, body: { applicationId: appId } });
record('Cannot book a non-accepted application -> 400', r.status === 400, `status=${r.status}`);

r = await req('PUT', `/applications/${appId}`, { token: eTok, body: { status: 'accepted' } });
record('Employer accepts the application', r.status === 200 && r.json?.application?.status === 'accepted', `status=${r.json?.application?.status}`);

const w2Bookings = (await req('GET', '/bookings/my', { token: w2Tok })).json?.bookings || [];
const appBooking = w2Bookings.find((b) => String(b.application) === String(appId));
record('Accepting the application creates a pending booking', appBooking?.status === 'pending', `status=${appBooking?.status}`);
record('Application booking copies the job price', appBooking?.price === 900, `price=${appBooking?.price}`);
record('Application booking copies the job location', appBooking?.location === 'Kota', `location=${appBooking?.location}`);
record('Application booking derives a date from the job startTime', Boolean(appBooking?.date), `date=${appBooking?.date}`);

const w2Notifs = await notificationsOf(w2Tok);
const appNotif = w2Notifs.find((n) => (n.title || '').includes('नई बुकिंग अनुरोध') && n.booking?._id === appBooking?._id);
record('Worker notified of the new booking request from the application', Boolean(appNotif), `titles=${w2Notifs.map((n) => n.title).join('|')}`);
record('Application booking notification includes the job and price', /Wall paint/.test(appNotif?.message || '') && /900/.test(appNotif?.message || ''), `message=${appNotif?.message}`);

r = await req('POST', '/bookings', { token: eTok, body: { applicationId: appId } });
record('Duplicate application booking blocked -> 409', r.status === 409, `status=${r.status}`);

r = await req('POST', '/bookings', { token: oTok, body: { applicationId: appId } });
record("Cannot book someone else's application -> 403", r.status === 403, `status=${r.status}`);

console.log('\n--- 14. Booking from a profile is a normal, direct booking ---');
r = await req('POST', '/bookings', {
  token: eTok,
  body: { workerId, jobId, date: '2026-10-25', startTime: '07:00', price: 500, location: 'Bundi', note: 'सुबह जल्दी' },
});
record('Direct booking while another closed booking exists -> 201', r.status === 201, `status=${r.status}`);
const directId = r.json?.booking?._id;
r = await req('PUT', `/bookings/${directId}`, { token: wTok, body: { action: 'accept' } });
record('New booking can be accepted (old verified one does not block)', r.status === 200 && r.json?.booking?.status === 'accepted', `status=${r.json?.booking?.status}`);
r = await req('PUT', `/bookings/${directId}`, { token: eTok, body: { action: 'start' } });
record('Employer cannot start work on it -> 403', r.status === 403, `status=${r.status}`);
await req('PUT', `/bookings/${rebookId}`, { token: w2Tok, body: { action: 'cancel' } });

console.log('\n--- 15. Worker phone number stays private until booked ---');
// A fresh employer/worker pair: nobody has booked this worker yet.
const gateEmployer = await reg({ name: 'Gate Employer', email: 'gate.emp@bk.com', mobile: nextMobile(), password: 'secret123', role: 'employer' });
const gateWorker = await reg({ name: 'Gate Worker', email: 'gate.wrk@bk.com', mobile: nextMobile(), password: 'secret123', role: 'worker' });
const geTok = gateEmployer.token;
const gwTok = gateWorker.token;
const gateWorkerId = gateWorker.user._id;
const WORKER_MOBILE = gateWorker.user.mobile;

r = await req('GET', `/users/${gateWorkerId}`, { token: geTok });
record('Employer cannot see the worker number before booking', r.status === 200 && !r.json?.user?.mobile, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', `/users/${gateWorkerId}`);
record('Logged-out visitor cannot see the worker number', r.status === 200 && !r.json?.user?.mobile, `mobile=${r.json?.user?.mobile}`);

r = await req('POST', '/jobs', { token: geTok, body: { title: 'Phone visibility job', category: 'Plumber', price: 750, location: 'Kota' } });
const phoneGateJobId = r.json?.job?._id;
r = await req('POST', '/bookings', {
  token: geTok,
  body: { workerId: gateWorkerId, jobId: phoneGateJobId, date: '2026-10-30', startTime: '09:00', price: 750, location: 'Kota' },
});
const phoneBookingId = r.json?.booking?._id;
record('Employer books the worker', r.status === 201, `status=${r.status}`);

r = await req('GET', `/users/${gateWorkerId}`, { token: geTok });
record('Employer sees the number after booking', r.json?.user?.mobile === WORKER_MOBILE, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', `/users/${gateWorkerId}`, { token: oTok });
record('Another employer still cannot see the number', !r.json?.user?.mobile, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', `/users/${gateWorkerId}`, { token: gwTok });
record('The worker still sees their own number', r.json?.user?.mobile === WORKER_MOBILE, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', `/users/${gateWorkerId}`, { token: aTok });
record('Admin can always see the number', r.json?.user?.mobile === WORKER_MOBILE, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', `/bookings/${phoneBookingId}`, { token: geTok });
record('Booking carries the worker number for the employer', r.json?.booking?.worker?.mobile === WORKER_MOBILE, `mobile=${r.json?.booking?.worker?.mobile}`);

r = await req('GET', `/bookings/${phoneBookingId}`, { token: gwTok });
record('Booking carries the employer number for the worker', Boolean(r.json?.booking?.employer?.mobile), `mobile=${r.json?.booking?.employer?.mobile}`);

r = await req('PUT', `/bookings/${phoneBookingId}`, { token: gwTok, body: { action: 'cancel' } });
record('Booking cancelled', r.status === 200, `status=${r.status}`);

r = await req('GET', `/users/${gateWorkerId}`, { token: geTok });
record('Number stays visible after the booking closes', r.json?.user?.mobile === WORKER_MOBILE, `mobile=${r.json?.user?.mobile}`);

r = await req('GET', '/users/workers');
record('Worker directory never exposes phone numbers', (r.json?.workers || []).every((w) => !w.mobile), 'no mobile leaked');

r = await req('POST', '/jobs', { token: eTok, body: { title: 'Applicants phone test', category: 'Plumber', price: 200, location: 'Pali' } });
const phoneJobId = r.json?.job?._id;
await req('POST', `/jobs/${phoneJobId}/apply`, { token: w2Tok, body: {} });
r = await req('GET', `/jobs/${phoneJobId}/applications`, { token: eTok });
record('Application list does not leak the applicant number', (r.json?.applications || []).every((a) => !a.worker?.mobile), 'no mobile leaked');

console.log('\n--- 16. Every booking status is one of the seven allowed values ---');
const ALLOWED = new Set(['pending', 'accepted', 'rejected', 'work_started', 'completed', 'verified', 'cancelled']);
const allBookings = [
  ...(await req('GET', '/bookings/my', { token: eTok })).json?.bookings || [],
  ...(await req('GET', '/bookings/my', { token: oTok })).json?.bookings || [],
  ...(await req('GET', '/bookings/my', { token: wTok })).json?.bookings || [],
  ...(await req('GET', '/bookings/my', { token: w2Tok })).json?.bookings || [],
];
record('No booking uses an unexpected status', allBookings.every((b) => ALLOWED.has(b.status)), `statuses=${[...new Set(allBookings.map((b) => b.status))].join(',')}`);
record('Every booking has worker, employer, price and status', allBookings.every((b) => b.worker && b.employer && b.price > 0 && b.status), 'all populated');

console.log('\n--- TEARDOWN ---');
server.close();
await mongoose.disconnect();
await mongod.stop();

const failed = results.filter((x) => !x.ok);
console.log(`\n==== BOOKING FLOW SUMMARY: ${results.length - failed.length}/${results.length} passed, ${failed.length} failed ====`);
for (const f of failed) console.log('  FAILED: ' + f.name + (f.detail ? ' -> ' + f.detail : ''));
process.exit(failed.length ? 1 : 0);
