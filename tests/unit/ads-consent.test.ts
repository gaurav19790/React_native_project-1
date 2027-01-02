import assert from 'node:assert/strict';
import test from 'node:test';
import { gatherAdsConsent } from '../../src/features/ads/gather-consent';

test('fresh UMP consent, including denial, is authoritative and never replaced with cached eligibility', async () => {
  for (const canRequestAds of [false, true]) {
    const fresh = { canRequestAds };
    assert.equal(await gatherAdsConsent(async () => fresh, async () => {
      throw new Error('Must not query fallback after a successful update');
    }), fresh);
  }
});
test('an update failure permits ads only if UMP itself still allows requests', async () => {
  const info = { canRequestAds: true, status: 'OBTAINED' };
  assert.equal(await gatherAdsConsent(async () => { throw new Error('Network error'); }, async () => info), info);
});
test('missing publisher form or denied consent cannot be bypassed after an update failure', async () => {
  const error = new Error('No forms configured');
  await assert.rejects(gatherAdsConsent(async () => { throw error; }, async () => ({ canRequestAds: false })), error);
});
test('unavailable UMP eligibility fails closed and preserves the original diagnostic', async () => {
  const error = new Error('Consent update failed');
  await assert.rejects(gatherAdsConsent(async () => { throw error; }, async () => { throw new Error('SDK info unavailable'); }), error);
});
