import assert from 'node:assert/strict';
import test from 'node:test';
import { revenueCatMembership } from '../../supabase/functions/_shared/revenuecat-model';
import { validRevenueCatAuthorization } from '../../supabase/functions/_shared/revenuecat-auth';

const now = Date.parse('2026-11-20T10:00:00Z');
const response = (sandbox = false) => ({
  request_date_ms: now,
  subscriber: {
    entitlements: {
      coach_plus: {
        product_identifier: 'plus_monthly',
        expires_date: '2026-12-20T10:00:00Z',
        grace_period_expires_date: null as string | null,
      },
    },
    subscriptions: {
      plus_monthly: {
        is_sandbox: sandbox,
        refunded_at: null as string | null,
        unsubscribe_detected_at: null as string | null,
      },
    },
  },
});
test('RevenueCat webhooks reject missing, wrong, truncated or unconfigured authorization', async () => {
  assert.equal(
    await validRevenueCatAuthorization('Bearer expected-secret', 'expected-secret'),
    true,
  );
  for (const value of [null, '', 'expected-secret', 'Bearer expected-secre', 'Bearer wrong-secret'])
    assert.equal(await validRevenueCatAuthorization(value, 'expected-secret'), false);
  assert.equal(await validRevenueCatAuthorization('Bearer ', ''), false);
});
test('RevenueCat only grants recognized, unexpired, environment-approved recurring entitlements', () => {
  assert.equal(revenueCatMembership(response(), 'coach_plus', false, now).active, true);
  assert.equal(revenueCatMembership(response(), 'other', false, now).active, false);
  assert.equal(revenueCatMembership(response(true), 'coach_plus', false, now).active, false);
  assert.equal(revenueCatMembership(response(true), 'coach_plus', true, now).active, true);
  assert.equal(
    revenueCatMembership(response(), 'coach_plus', false, now + 365 * 86400000).active,
    false,
  );
  const refunded = response();
  refunded.subscriber.subscriptions.plus_monthly.refunded_at = '2026-11-20T09:00:00Z';
  assert.equal(revenueCatMembership(refunded, 'coach_plus', false, now).active, false);
  const unknown = response();
  delete (unknown.subscriber.subscriptions.plus_monthly as { is_sandbox?: boolean }).is_sandbox;
  assert.equal(revenueCatMembership(unknown, 'coach_plus', true, now).active, false);
  assert.throws(() => revenueCatMembership({ active: true }, 'coach_plus', false, now));
});
test('cancellation preserves access until expiry and grace periods extend access', () => {
  const canceled = response();
  canceled.subscriber.subscriptions.plus_monthly.unsubscribe_detected_at = '2026-11-20T09:00:00Z';
  const result = revenueCatMembership(canceled, 'coach_plus', false, now);
  assert.equal(result.active, true);
  assert.equal(result.will_renew, false);
  const grace = response();
  grace.subscriber.entitlements.coach_plus.expires_date = '2026-11-19T10:00:00Z';
  grace.subscriber.entitlements.coach_plus.grace_period_expires_date = '2026-11-21T10:00:00Z';
  assert.equal(revenueCatMembership(grace, 'coach_plus', false, now).active, true);
});
