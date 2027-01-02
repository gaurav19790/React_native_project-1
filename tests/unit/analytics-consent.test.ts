import assert from 'node:assert/strict';
import test from 'node:test';
import { createAnalyticsConsentController } from '../../src/services/analytics/analytics-consent';

test('fresh or unreadable preferences leave collection off without persisting a false user decision', async () => {
  for (const raw of [null, '', 'TRUE', '1', 'invalid']) {
    const calls: unknown[] = [];
    const controller = createAnalyticsConsentController({ read: async () => raw, configure: async (...args) => { calls.push(args); return args[0]; } });
    assert.deepEqual(await controller.restore(), { enabled: false, choice: null });
    assert.deepEqual(calls, [[false, false]]);
  }
});
test('existing allow and deny choices are restored without startup resets or preference rewrites', async () => {
  for (const [raw, expected] of [['true', true], ['false', false]] as const) {
    const calls: unknown[] = [];
    const controller = createAnalyticsConsentController({ read: async () => raw, configure: async (...args) => { calls.push(args); return args[0]; } });
    assert.deepEqual(await controller.restore(), { enabled: expected, choice: expected });
    assert.deepEqual(calls, [[expected, false]]);
  }
});
test('only an explicit valid choice asks the SDK layer to persist consent', async () => {
  const calls: unknown[] = [];
  const controller = createAnalyticsConsentController({ read: async () => null, configure: async (...args) => { calls.push(args); return args[0]; } });
  assert.equal(await controller.choose(true), true);
  assert.equal(await controller.choose(false), false);
  await assert.rejects(controller.choose('true' as unknown as boolean));
  assert.deepEqual(calls, [[true, true], [false, true]]);
});
test('storage failure does not accidentally enable analytics', async () => {
  let configured: unknown;
  const controller = createAnalyticsConsentController({ read: async () => { throw new Error('Unavailable'); }, configure: async (...args) => { configured = args; return args[0]; } });
  assert.deepEqual(await controller.restore(), { enabled: false, choice: null });
  assert.deepEqual(configured, [false, false]);
});
test('SDK failure is not reported as successful consent', async () => {
  const controller = createAnalyticsConsentController({ read: async () => 'true', configure: async () => { throw new Error('SDK unavailable'); } });
  await assert.rejects(controller.restore(), /SDK unavailable/);
  await assert.rejects(controller.choose(true), /SDK unavailable/);
});
