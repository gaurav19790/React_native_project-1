import assert from 'node:assert/strict';
import test from 'node:test';
import { checkoutPolicyUnavailable, createPaywallActions } from '../../src/features/membership/paywall-actions';
import type { StoreMembership } from '../../src/features/membership/store-billing-types';
const paid: StoreMembership = { active: true, expires_at: '2030-01-01', will_renew: true, provider: 'store' };
const free: StoreMembership = { active: false, expires_at: null, will_renew: false, provider: 'store' };

function setup() {
  const calls: string[] = [];
  let legal = false;
  const deps = {
    legalReady: () => legal,
    purchase: async (id: string): Promise<StoreMembership | null> => { calls.push(id); return paid; },
    restore: async (): Promise<StoreMembership> => { calls.push('restore'); return free; },
    refresh: async () => { calls.push('refresh'); },
    resolved: (result: StoreMembership) => { calls.push(result.active ? 'paid' : 'free'); },
  };
  return { deps, calls, allow: () => { legal = true; } };
}
test('unpublished legal pages prevent any purchase call; retry uses current policy state', async () => {
  const s = setup(); const actions = createPaywallActions(s.deps);
  await assert.rejects(actions.purchase('$rc_monthly'), { message: checkoutPolicyUnavailable });
  assert.deepEqual(s.calls, []);
  s.allow(); await actions.purchase('$rc_annual');
  assert.deepEqual(s.calls, ['$rc_annual', 'refresh', 'paid']);
});
test('restore remains available with unavailable legal pages and does not invent paid access', async () => {
  const s = setup(); await createPaywallActions(s.deps).restore();
  assert.deepEqual(s.calls, ['restore', 'refresh', 'free']);
});
test('cancellation does not activate membership or refresh as a completed purchase', async () => {
  const s = setup(); s.allow(); s.deps.purchase = async () => null;
  assert.equal(await createPaywallActions(s.deps).purchase('$rc_monthly'), null);
  assert.deepEqual(s.calls, []);
});
test('unverified and failed purchases do not resolve membership or encourage repayment', async () => {
  const s = setup(); s.allow(); s.deps.purchase = async () => free;
  await assert.rejects(createPaywallActions(s.deps).purchase('$rc_monthly'), /do not buy again/);
  s.deps.purchase = async () => { throw new Error('Store membership verification is pending.'); };
  await assert.rejects(createPaywallActions(s.deps).purchase('$rc_monthly'), /verification is pending/);
  assert.deepEqual(s.calls, []);
});
test('verified purchase remains successful if UI refresh fails', async () => {
  const s = setup(); s.allow(); s.deps.refresh = async () => { throw new Error('Offline'); };
  assert.equal((await createPaywallActions(s.deps).purchase('$rc_monthly'))?.active, true);
  assert.deepEqual(s.calls, ['$rc_monthly', 'paid']);
});
test('duplicate purchase and restore actions are rejected until the current action completes', async () => {
  const s = setup(); s.allow();
  let finish!: (value: StoreMembership) => void;
  s.deps.purchase = () => new Promise(resolve => { finish = resolve; });
  const actions = createPaywallActions(s.deps);
  const first = actions.purchase('$rc_monthly');
  await assert.rejects(actions.purchase('$rc_annual'), /already in progress/);
  await assert.rejects(actions.restore(), /already in progress/);
  finish(paid); await first;
  await actions.restore();
});
test('a failed restore does not grant access and releases the action lock for retry', async () => {
  const s = setup();
  s.deps.restore = async () => { throw new Error('Store unavailable'); };
  const actions = createPaywallActions(s.deps);
  await assert.rejects(actions.restore(), /Store unavailable/);
  assert.deepEqual(s.calls, []);
  s.deps.restore = async () => paid;
  assert.equal((await actions.restore()).active, true);
  assert.deepEqual(s.calls, ['refresh', 'paid']);
});
