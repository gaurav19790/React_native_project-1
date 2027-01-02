import assert from 'node:assert/strict';
import test from 'node:test';
import { analyticsPayload, analyticsScreens } from '../../src/services/analytics/analytics-policy';
test('analytics rejects unknown events and strips free text and personal/fitness data', () => {
  assert.equal(analyticsPayload('private_prompt'), null);
  assert.equal(analyticsPayload('app_background'), null); // Reserved by Firebase.
  assert.deepEqual(analyticsPayload('login', { method: 'google', email: 'private@example.com', weight: 83, prompt: 'private' }), { name: 'login', params: { method: 'google' } });
  assert.deepEqual(analyticsPayload('sign_up', { method: 'private@example.com' }), { name: 'sign_up', params: {} });
  assert.equal(analyticsScreens.includes('Workout'), true);
});
test('foreground duration is bounded and rejects invalid values', () => {
  for (const active_ms of [NaN, Infinity, -1, '100']) assert.deepEqual(analyticsPayload('usage_background', { active_ms })?.params, {});
  assert.equal(analyticsPayload('usage_background', { active_ms: 9e10 })?.params.active_ms, 86400000);
});
