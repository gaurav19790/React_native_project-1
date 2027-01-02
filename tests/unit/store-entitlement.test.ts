import assert from 'node:assert/strict';
import test from 'node:test';
import { verifiedStoreMembership } from '../../src/features/membership/store-entitlement';
const now = Date.parse('2026-12-10T12:00:00Z');
test('only verified recurring store entitlements grant ad-free membership', () => {
  const entitlement = { isActive: true, expirationDate: '2027-01-10T12:00:00Z', willRenew: false, verification: 'VERIFIED' };
  const info = { entitlements: { verification: 'VERIFIED', active: { coach_plus: entitlement } } };
  assert.equal(verifiedStoreMembership(info, now).active, true);
  assert.equal(verifiedStoreMembership(info, now).will_renew, false);
  for (const verification of ['FAILED', 'NOT_REQUESTED', undefined])
    assert.throws(() => verifiedStoreMembership({ entitlements: { ...info.entitlements, verification } }, now));
  assert.throws(() => verifiedStoreMembership({ entitlements: { ...info.entitlements, active: { coach_plus: { ...entitlement, expirationDate: '2026-12-01' } } } }, now));
  assert.equal(verifiedStoreMembership({ entitlements: { verification: 'VERIFIED', active: {} } }, now).active, false);
});
