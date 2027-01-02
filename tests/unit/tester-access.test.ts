import assert from 'node:assert/strict';
import test from 'node:test';
import { testerRoleActive } from '../../src/features/account/tester-policy';
import { hasPremiumAccess, savedRoutineLimit, canUseInsightRange } from '../../src/features/membership/feature-access';
import { mayRequestAds } from '../../src/features/ads/ads-policy';

test('only explicit Firebase tester claims grant test access; profile/email/admin strings do not', () => {
  assert.equal(testerRoleActive({}), false);
  assert.equal(testerRoleActive({ gymcoachTester: 'true' }), false);
  assert.equal(testerRoleActive({ admin: true, email: 'tester@example.com', role: 'tester' }), false);
  assert.equal(testerRoleActive({ gymcoachTester: true }), true);
  const now = 1800000000000;
  assert.equal(testerRoleActive({ gymcoachTester: true, gymcoachTesterUntil: now / 1000 + 1 }, now), true);
  for (const until of [now / 1000, now / 1000 - 1, 'future', NaN])
    assert.equal(testerRoleActive({ gymcoachTester: true, gymcoachTesterUntil: until }, now), false);
});

test('test access unlocks premium tools and suppresses ads without treating a free user as a tester', () => {
  assert.equal(hasPremiumAccess('tester'), true);
  assert.equal(savedRoutineLimit('tester'), 50);
  assert.equal(canUseInsightRange('tester',90), true);
  assert.equal(mayRequestAds('tester',true,true), false);
  assert.equal(hasPremiumAccess('free'), false);
  assert.equal(savedRoutineLimit('free'), 3);
  assert.equal(mayRequestAds('free',true,true), true);
});
