import assert from 'node:assert/strict';
import test from 'node:test';
import type { FitnessDatabase } from '../../src/services/firebase/firebase-fitness-service';
import { guardFitnessConnection } from '../../src/state/fitness-connection';

test('simulated outage blocks server operations and reconnect restores the same database', async () => {
  let enabled = false;
  let requests = 0;
  const database: FitnessDatabase = {
    timestamp: () => 1,
    read: async () => { requests++; return { revision: 4 }; },
    transaction: async action => { requests++; return action({ get: async () => null, set: () => {}, delete: () => {} }); },
  };
  const guarded = guardFitnessConnection(database, () => enabled);
  await assert.rejects(guarded.read('test'), /FITNESS_CONNECTION_OFFLINE/);
  await assert.rejects(guarded.transaction(async () => 5), /FITNESS_CONNECTION_OFFLINE/);
  assert.equal(requests, 0);
  enabled = true;
  assert.deepEqual(await guarded.read('test'), { revision: 4 });
  assert.equal(await guarded.transaction(async () => 5), 5);
  assert.equal(requests, 2);
});

test('an outage during a transaction prevents staging writes and deletes', async () => {
  let enabled = true;
  let writes = 0;
  const database: FitnessDatabase = {
    timestamp: () => 1, read: async () => null,
    transaction: async action => action({
      get: async () => { enabled = false; return null; },
      set: () => { writes++; }, delete: () => { writes++; },
    }),
  };
  const guarded = guardFitnessConnection(database, () => enabled);
  for (const operation of ['set', 'delete'] as const) {
    enabled = true;
    await assert.rejects(guarded.transaction(async tx => {
      await tx.get('test');
      if (operation === 'set') tx.set('test', {}); else tx.delete('test');
    }), /FITNESS_CONNECTION_OFFLINE/);
  }
  assert.equal(writes, 0);
});
