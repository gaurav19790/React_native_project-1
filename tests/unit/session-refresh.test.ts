import assert from 'node:assert/strict';
import test from 'node:test';
import { createSessionRefreshGate, refreshObservedAccount } from '../../src/features/account/session-refresh';
test('foreground activation waits for the first restored auth observation', async () => {
  const gate = createSessionRefreshGate();
  let reads = 0;
  let user = 'saved-user';
  await refreshObservedAccount(
    gate,
    async () => {
      reads++;
      return null;
    },
    (value) => {
      user = value ?? 'signed-out';
    },
    async () => {
      user = 'signed-out';
    },
  );
  assert.equal(reads, 0);
  assert.equal(user, 'saved-user');
  gate.observe();
  await refreshObservedAccount(
    gate,
    async () => 'saved-user',
    (value) => {
      user = value;
    },
    async () => {},
  );
  assert.equal(user, 'saved-user');
});
test('a delayed old-account refresh cannot replace a newer account or sign it out', async () => {
  const gate = createSessionRefreshGate();
  gate.observe();
  let resolve!: (value: string | null) => void;
  let user = 'old';
  let invalidations = 0;
  const pending = refreshObservedAccount(
    gate,
    () =>
      new Promise<string | null>((r) => {
        resolve = r;
      }),
    (value) => {
      user = value ?? 'signed-out';
    },
    async () => {
      invalidations++;
    },
  );
  gate.observe();
  user = 'new';
  resolve(null);
  await pending;
  assert.equal(user, 'new');
  assert.equal(invalidations, 0);
});
test('temporary connectivity errors keep the observed account; revoked credentials invalidate it', async () => {
  const gate = createSessionRefreshGate();
  gate.observe();
  let invalidations = 0;
  await assert.rejects(
    refreshObservedAccount(
      gate,
      async () => {
        throw { code: 'auth/network-request-failed' };
      },
      () => assert.fail('Unexpected state update'),
      async () => {
        invalidations++;
      },
    ),
  );
  assert.equal(invalidations, 0);
  await refreshObservedAccount(
    gate,
    async () => {
      throw { code: 'auth/id-token-revoked' };
    },
    () => assert.fail('Unexpected state update'),
    async () => {
      invalidations++;
    },
  );
  assert.equal(invalidations, 1);
});
test('an unmounted session ignores a late invalid-token response', async () => {
  const gate = createSessionRefreshGate();
  gate.observe();
  let reject!: (error: unknown) => void;
  let invalidations = 0;
  const pending = refreshObservedAccount(
    gate,
    () =>
      new Promise<null>((_, r) => {
        reject = r;
      }),
    () => assert.fail('Unmounted update'),
    async () => {
      invalidations++;
    },
  );
  gate.reset();
  reject({ code: 'auth/id-token-revoked' });
  await pending;
  assert.equal(invalidations, 0);
});
