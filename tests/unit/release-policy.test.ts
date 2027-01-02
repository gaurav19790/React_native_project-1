import assert from 'node:assert/strict';
import test from 'node:test';
import { releasePolicy } from '../../src/config/release-policy';
test('core and malformed release modes disable unverified features', () => {
  for (const mode of ['core', '', 'FULL', 'invalid', null, true]) {
    assert.deepEqual(releasePolicy(mode), { ads: false, newPurchases: false, formGuidance: false });
  }
});
test('full and existing development previews retain feature access', () => {
  for (const mode of ['full', undefined]) {
    assert.deepEqual(releasePolicy(mode), { ads: true, newPurchases: true, formGuidance: true });
  }
});

test('ad and subscription releases progress independently of camera guidance', () => {
  assert.deepEqual(releasePolicy('ads'), { ads: true, newPurchases: false, formGuidance: false });
  assert.deepEqual(releasePolicy('monetized'), { ads: true, newPurchases: true, formGuidance: false });
});
