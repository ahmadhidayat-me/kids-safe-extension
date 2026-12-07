import { test } from 'node:test';
import assert from 'node:assert/strict';
import { hashPassword, verifyPassword, validateNewPassword } from '../extension/src/shared/crypto.js';

test('hash & verifikasi password', async () => {
  const rec = await hashPassword('rahasia123');
  assert.notEqual(rec.hash, 'rahasia123');
  assert.equal(rec.salt.length, 32);
  assert.equal(await verifyPassword('rahasia123', rec), true);
  assert.equal(await verifyPassword('rahasia124', rec), false);
  assert.equal(await verifyPassword('x', null), false);
  const rec2 = await hashPassword('rahasia123');
  assert.notEqual(rec.hash, rec2.hash, 'salt berbeda');
});

test('validasi password baru', () => {
  assert.ok(validateNewPassword('12345'));
  assert.equal(validateNewPassword('123456'), '');
});
