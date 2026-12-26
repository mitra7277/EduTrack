import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import generateToken from '../src/utils/generateToken.js';

test('requires explicit configuration and preserves the student role', () => {
  const previous = process.env.JWT_SECRET;
  const expires = process.env.JWT_EXPIRES_IN;
  try {
    delete process.env.JWT_SECRET;
    assert.throws(() => generateToken('demo'), /JWT_SECRET/);
    process.env.JWT_SECRET = randomBytes(32).toString('hex');
    process.env.JWT_EXPIRES_IN = '15m';
    const token = generateToken({ id: 'demo', role: 'student', studentId: 'test-id' });
    const claims = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(claims.role, 'student');
    assert.equal(claims.studentId, 'test-id');
    assert.equal(claims.exp - claims.iat, 900);
  } finally {
    for (const [key, value] of [['JWT_SECRET', previous], ['JWT_EXPIRES_IN', expires]]) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});
