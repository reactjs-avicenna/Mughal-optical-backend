const assert = require('node:assert/strict');
const { test } = require('node:test');

process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
const { createAccessToken, verifyAccessToken } = require('../dist/src/services/access-token.js');
const { hashPassword, verifyPassword } = require('../dist/src/services/password.js');

test('admin access tokens verify, reject tampering, and expire', () => {
  const secret = 'test-only-secret-with-at-least-thirty-two-characters';
  const token = createAccessToken('admin-id', secret, 1_800_000_000_000);
  assert.equal(verifyAccessToken(token, secret, 1_800_000_000_000).sub, 'admin-id');
  assert.throws(() => verifyAccessToken(`${token}x`, secret, 1_800_000_000_000), {
    code: 'UNAUTHENTICATED',
  });
  assert.throws(() => verifyAccessToken(token, secret, 1_800_001_000_000), {
    code: 'UNAUTHENTICATED',
  });
});

test('admin passwords are scrypt-hashed and checked without storing the original', async () => {
  const password = 'test-only-strong-password';
  const hash = await hashPassword(password);
  assert.match(hash, /^scrypt\$/);
  assert.notEqual(hash, password);
  assert.equal(await verifyPassword(password, hash), true);
  assert.equal(await verifyPassword('wrong-password', hash), false);
});
