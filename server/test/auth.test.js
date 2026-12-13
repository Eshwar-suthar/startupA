import assert from 'node:assert/strict';
import test from 'node:test';
import User from '../src/models/User.js';
import { login } from '../src/controllers/authController.js';

const invokeLogin = async () => {
  let response;
  let error;
  await login(
    { body: { email: ' person@example.com ', password: 'bad-password' } },
    { json: (body) => (response = body) },
    (err) => {
      error = err;
    },
  );
  return { response, error };
};

test('login returns the same unauthorized response for unknown users and wrong passwords', async () => {
  const originalFindOne = User.findOne;

  try {
    User.findOne = () => ({ select: async () => null });
    const unknownUser = await invokeLogin();

    User.findOne = () => ({
      select: async () => ({ matchPassword: async () => false }),
    });
    const wrongPassword = await invokeLogin();

    assert.equal(unknownUser.error.statusCode, 401);
    assert.equal(wrongPassword.error.statusCode, 401);
    assert.equal(unknownUser.error.message, wrongPassword.error.message);
  } finally {
    User.findOne = originalFindOne;
  }
});
