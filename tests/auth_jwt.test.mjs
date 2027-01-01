import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

process.env.AUTH_SECRET = 'unit-test-secret-key-at-least-32-chars!!';
const { signToken, verifyToken } = await import('../services/api/src/middleware/auth.js');

function b64u(obj) {
  return Buffer.from(JSON.stringify(obj)).toString('base64url');
}

function forge(header, body) {
  const h = b64u(header);
  const b = b64u(body);
  const sig = crypto.createHmac('sha256', process.env.AUTH_SECRET).update(`${h}.${b}`).digest('base64url');
  return `${h}.${b}.${sig}`;
}

test('signToken and verifyToken round-trip valid HS256 token', () => {
  const tok = signToken({ id: 'u1', email: 'a@b.com' }, 60);
  const verified = verifyToken(tok);
  assert.equal(verified.id, 'u1');
  assert.equal(verified.email, 'a@b.com');
});

test('verifyToken rejects wrong alg header even with valid HMAC', () => {
  const tok = forge({ alg: 'none', typ: 'JWT' }, { id: 'u1', exp: Math.floor(Date.now() / 1000) + 60 });
  assert.equal(verifyToken(tok), null);
});

test('verifyToken rejects missing exp claim', () => {
  const tok = forge({ alg: 'HS256', typ: 'JWT' }, { id: 'u1' });
  assert.equal(verifyToken(tok), null);
});

test('verifyToken rejects expired token', () => {
  const tok = signToken({ id: 'u1' }, -10);
  assert.equal(verifyToken(tok), null);
});
