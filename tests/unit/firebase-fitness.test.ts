import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';
import { createFirebaseFitnessService, type FitnessDatabase } from '../../src/services/firebase/firebase-fitness-service';
import { decodeFitnessState, encodeFitnessState, MAX_FITNESS_PAYLOAD } from '../../src/services/firebase/firebase-fitness-model';

function fixture() {
  let records = new Map<string, Record<string, unknown>>();
  const user = { id: 'owner', email: 'owner@example.invalid', emailVerified: true, providers: ['password'] };
  const db: FitnessDatabase = {
    read: async (path) => records.get(path) ?? null,
    timestamp: () => 'server-time',
    transaction: async (action) => {
      const staged = new Map(records);
      const result = await action({ get: async (path) => staged.get(path) ?? null,
        set: (path, data) => { staged.set(path, data); }, delete: (path) => { staged.delete(path); } });
      records = staged;
      return result;
    },
  };
  return { service: createFirebaseFitnessService(db, async () => user), user, db };
}
test('separate device revisions cannot silently overwrite a newer cloud fitness history', async () => {
  const { service } = fixture();
  assert.equal(await service.load('owner'), null);
  const state = { ...INITIAL_STATE, profile: { ...DEFAULT_PROFILE, weightKg: 82 } };
  assert.equal(await service.save('owner', state, 0), 1);
  await assert.rejects(service.save('owner', { ...state, meals: [] }, 0), /SYNC_CONFLICT/);
  const loaded = await service.load('owner');
  assert.equal(loaded?.revision, 1);
  assert.equal((loaded?.state as typeof state).profile.weightKg, 82);
});
test('identity changes, unverified accounts and deletion markers stop cloud writes', async () => {
  const { service, user, db } = fixture();
  await service.load('owner');
  await assert.rejects(service.save('other-user', INITIAL_STATE, 0));
  user.emailVerified = false;
  await assert.rejects(service.load('owner'));
  user.emailVerified = true;
  await service.save('owner', INITIAL_STATE, 0);
  await service.remove('owner');
  assert.equal(await db.read('accounts/owner/fitness/current'), null);
  assert.equal((await db.read('accounts/owner'))?.status, 'deleting');
  await assert.rejects(service.save('owner', INITIAL_STATE, 0), /ACCOUNT_DELETION_PENDING/);
  await assert.rejects(service.load('owner'), /ACCOUNT_DELETION_PENDING/);
  await service.remove('owner'); // Retry after a partial identity deletion is safe.
});
test('invalid or oversized cloud snapshots are rejected while valid records round-trip', () => {
  const payload = encodeFitnessState(INITIAL_STATE);
  assert.ok(decodeFitnessState({ payload, revision: 1 }));
  assert.throws(() => decodeFitnessState({ payload: 'broken JSON', revision: 1 }));
  assert.throws(() => decodeFitnessState({ payload, revision: -1 }));
  assert.throws(() => decodeFitnessState({ payload: 'x'.repeat(MAX_FITNESS_PAYLOAD + 1), revision: 1 }));
});
