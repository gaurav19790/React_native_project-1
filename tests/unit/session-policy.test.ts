import assert from 'node:assert/strict';
import test from 'node:test';
import { invalidAccountSession } from '../../src/features/account/session-policy';

test('disabled or revoked accounts end their session; network failures do not discard offline access', () => {
  assert.equal(invalidAccountSession({ code: 'auth/user-disabled' }), true);
  assert.equal(invalidAccountSession({ code: 'auth/user-token-expired' }), true);
  assert.equal(invalidAccountSession({ code: 'auth/id-token-revoked' }), true);
  assert.equal(invalidAccountSession({ code: 'auth/network-request-failed' }), false);
  assert.equal(invalidAccountSession(new Error('Temporary timeout')), false);
  assert.equal(invalidAccountSession(null), false);
});
