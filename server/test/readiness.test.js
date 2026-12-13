import assert from 'node:assert/strict';
import test from 'node:test';
import app from '../src/app.js';

test('health reports process liveness while readiness reports unavailable database', async () => {
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });

  try {
    const address = server.address();
    const base = `http://127.0.0.1:${address.port}/api`;
    const [health, readiness, api] = await Promise.all([
      fetch(`${base}/health`),
      fetch(`${base}/ready`),
      fetch(`${base}/auth/me`),
    ]);

    assert.equal(health.status, 200);
    assert.deepEqual(await health.json(), { status: 'ok' });
    assert.equal(readiness.status, 503);
    assert.deepEqual(await readiness.json(), {
      status: 'unavailable',
      database: 'disconnected',
    });
    assert.equal(api.status, 503);
    assert.equal((await api.json()).code, 'DB_UNAVAILABLE');
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => (error ? reject(error) : resolve()));
    });
  }
});
