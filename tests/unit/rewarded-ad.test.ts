import assert from 'node:assert/strict';
import test from 'node:test';
import { watchRewardedAd, type RewardedAdPort } from '../../src/features/ads/rewarded-ad';
import { earnedAdFreeUntil, restoreAdFreeUntil, REWARDED_AD_FREE_MS } from '../../src/features/ads/ads-policy';

function fixture() {
  const events = new Map<string, Set<() => void>>();
  let shows = 0;
  let destroyed = 0;
  const ad: RewardedAdPort = {
    listen: (name, handler) => {
      const handlers = events.get(name) ?? new Set();
      handlers.add(handler); events.set(name, handlers);
      return () => { handlers.delete(handler); };
    },
    load: () => {}, show: async () => { shows++; }, destroy: () => { destroyed++; },
  };
  return { ad, emit: (name: string) => [...(events.get(name) ?? [])].forEach((fn) => fn()),
    shows: () => shows, destroyed: () => destroyed };
}
test('reward requires actual SDK earn event, is granted once, and closing early grants nothing', () => {
  for (const completed of [false, true]) {
    const f = fixture(); let earned = 0; let result = '';
    watchRewardedAd({ ad: f.ad, mayShow: () => true, onEarn: () => { earned++; }, onFinish: (v) => { result = v; } });
    f.emit('earned'); // Ignore out-of-order callbacks before a presentation.
    f.emit('loaded'); f.emit('loaded');
    if (completed) { f.emit('earned'); f.emit('earned'); }
    f.emit('closed'); f.emit('earned');
    assert.equal(f.shows(), 1);
    assert.equal(earned, completed ? 1 : 0);
    assert.equal(result, completed ? 'earned' : 'closed');
    assert.equal(f.destroyed(), 1);
  }
});
test('paid/unknown users and another account cannot receive rewards; expiry survives a normal restart only', () => {
  const now = 10000000;
  for (const status of ['paid', 'unknown'] as const) assert.equal(earnedAdFreeUntil(status, 'a', 'a', now), 0);
  assert.equal(earnedAdFreeUntil('free', 'a', 'b', now), 0);
  const until = earnedAdFreeUntil('free', 'a', 'a', now);
  assert.equal(until, now + REWARDED_AD_FREE_MS);
  assert.equal(restoreAdFreeUntil(String(until), now + 1000), until);
  assert.equal(restoreAdFreeUntil(String(until), until), 0);
  assert.equal(restoreAdFreeUntil('Infinity', now), 0);
  assert.equal(restoreAdFreeUntil(String(until), now - 1000), 0);
});
test('membership/consent changes before loading prevent presentation; cancellation disposes listeners', () => {
  const f = fixture(); let earned = 0;
  const cancel = watchRewardedAd({ ad: f.ad, mayShow: () => false, onEarn: () => { earned++; }, onFinish: () => {} });
  f.emit('loaded'); f.emit('earned'); cancel();
  assert.equal(f.shows(), 0); assert.equal(earned, 0); assert.equal(f.destroyed(), 1);
});
