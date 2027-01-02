import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE } from '../../src/data/default-profile';
import { reconcileFitnessSnapshot } from '../../src/state/fitness-sync';
test('typing while initial cloud data loads cannot silently erase device changes', () => {
  const edited = { ...INITIAL_STATE, profile: { ...INITIAL_STATE.profile, name: 'Recent edit' } };
  const local = { state: edited, revision: 2, dirty: true };
  const same = reconcileFitnessSnapshot(local, { state: INITIAL_STATE, revision: 2 });
  assert.equal(same.snapshot.state.profile.name, 'Recent edit'); assert.equal(same.conflict, false);
  const newer = reconcileFitnessSnapshot(local, { state: INITIAL_STATE, revision: 3 });
  assert.equal(newer.snapshot.state.profile.name, 'Recent edit'); assert.equal(newer.conflict, true);
});
test('manual refresh pulls newer clean data and rejects stale or invalid revisions', () => {
  const local = { state: INITIAL_STATE, revision: 2, dirty: false };
  const remote = { ...INITIAL_STATE, profile: { ...INITIAL_STATE.profile, name: 'Other device' } };
  assert.equal(reconcileFitnessSnapshot(local, { state: remote, revision: 3 }).snapshot.state.profile.name, 'Other device');
  assert.equal(reconcileFitnessSnapshot(local, { state: remote, revision: 1 }).conflict, true);
  assert.throws(() => reconcileFitnessSnapshot(local, { state: remote, revision: NaN }));
});
