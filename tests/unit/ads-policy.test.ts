import assert from 'node:assert/strict';
import test from 'node:test';
import {
  membershipStatus,
  membershipChanged,
  onMembershipChanged,
  hasPendingMembership,
  clearPendingMembership,
} from '../../src/features/membership/membership';
import {
  mayRequestAds,
  shouldUseTestAds,
  emptyAdLedger,
  recordAdCompletion,
  recordAdShown,
  canShowWorkoutAd,
  restoreAdLedger,
} from '../../src/features/ads/ads-policy';

const now = Date.parse('2026-11-28T12:00:00Z');
test('either verified paid provider removes ads, including canceled memberships before expiry', () => {
  const active = { status: 'active', current_period_end: '2026-12-28T12:00:00Z' };
  assert.equal(membershipStatus(active, null, now), 'paid');
  assert.equal(membershipStatus({ ...active, status: 'trialing' }, null, now), 'paid');
  assert.equal(
    membershipStatus(null, { active: true, expires_at: active.current_period_end }, now),
    'paid',
  );
  assert.equal(membershipStatus({ ...active, status: 'canceled' }, null, now), 'free');
  assert.equal(membershipStatus({ ...active, current_period_end: 'invalid' }, null, now), 'free');
  assert.equal(
    membershipStatus(null, { active: true, expires_at: '2026-11-27T12:00:00Z' }, now),
    'free',
  );
});
test('ads require known free membership, current consent eligibility, and an active safe screen', () => {
  for (const status of ['unknown', 'paid'] as const)
    assert.equal(mayRequestAds(status, true, true), false);
  assert.equal(mayRequestAds('free', false, true), false);
  assert.equal(mayRequestAds('free', true, false), false);
  assert.equal(mayRequestAds('free', true, true), true);
  assert.equal(shouldUseTestAds(true, 'false'), true);
  assert.equal(shouldUseTestAds(false), true);
  assert.equal(shouldUseTestAds(false, 'false'), false);
});
test('pending purchases suppress ads and notify once without recursive refresh loops', () => {
  let notifications = 0;
  const stop = onMembershipChanged((id) => {
    if (id === 'buyer') notifications++;
  });
  membershipChanged('buyer', true);
  membershipChanged('buyer', true);
  assert.equal(hasPendingMembership('buyer'), true);
  assert.equal(hasPendingMembership('different-account'), false);
  assert.equal(notifications, 1);
  clearPendingMembership('buyer');
  assert.equal(hasPendingMembership('buyer'), false);
  stop();
  membershipChanged('buyer');
  assert.equal(notifications, 1);
});
test('interstitials require distinct completed days, a ten-minute session, and a persisted daily cap', () => {
  let ledger = recordAdCompletion({ ...emptyAdLedger }, '2026-11-27');
  assert.equal(recordAdCompletion(ledger, '2026-11-27'), ledger);
  assert.equal(canShowWorkoutAd(ledger, '2026-11-28', now, now - 700000), false);
  ledger = recordAdCompletion(ledger, '2026-11-28');
  assert.equal(canShowWorkoutAd(ledger, '2026-11-28', now, now), false);
  assert.equal(canShowWorkoutAd(ledger, '2026-11-28', now, now - 700000), true);
  ledger = recordAdShown(ledger, '2026-11-28', now);
  ledger = restoreAdLedger(JSON.parse(JSON.stringify(ledger)));
  assert.equal(canShowWorkoutAd(ledger, '2026-11-28', now + 700000, now - 700000), false);
  assert.equal(canShowWorkoutAd(ledger, '2026-11-29', now + 86400000, now), true);
  assert.equal(canShowWorkoutAd(ledger, '2026-11-29', now - 1, now - 700000), false);
  assert.deepEqual(restoreAdLedger({ completions: NaN }), emptyAdLedger);
});
