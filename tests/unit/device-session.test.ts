import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deviceSessionDecision } from '../../src/features/account/device-session-policy';
const phone = { authTime: 100, installationId: 'first-phone' };
test('first login claims; restarting or refreshing the same session resumes', () => {
  assert.equal(deviceSessionDecision(null, phone), 'claim');
  assert.equal(deviceSessionDecision(phone, phone), 'resume');
});
test('new login wins and the previous phone cannot reclaim by restarting', () => {
  const second = { authTime: 101, installationId: 'second-phone' };
  assert.equal(deviceSessionDecision(phone, second), 'claim');
  assert.equal(deviceSessionDecision(second, phone), 'replaced');
  assert.equal(deviceSessionDecision(second, { ...phone, authTime: 102 }), 'claim');
});
test('same-second login on a different installation must sign in again', () => {
  assert.equal(deviceSessionDecision(phone, { ...phone, installationId: 'second-phone' }), 'replaced');
});
test('invalid tokens cannot claim a session', () => {
  for (const authTime of [NaN, 0, -1, 1.5]) assert.throws(() => deviceSessionDecision(null, { ...phone, authTime }));
});
