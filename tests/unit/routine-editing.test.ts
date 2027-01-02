import assert from 'node:assert/strict';
import test from 'node:test';
import { writeRoutine } from '../../src/features/workouts/routine-editing';
import type { SavedWorkout } from '../../src/features/workouts/exercises';
import { restoreState } from '../../src/state/state-recovery';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';
import { buildPlan } from '../../src/features/workouts/planner';

const routine = (id: string): SavedWorkout => ({ id, title: 'Pull routine', source: 'manual', createdAt: '2026-11-18T09:00:00Z', entries: [{ exerciseId: 'Dumbbell_Bicep_Curl', sets: 3, reps: 10, restSeconds: 90 }] });

test('editing a routine at the free limit updates it in place without mutating the original', () => {
  const original = routine('one');
  const items = [original, routine('two'), routine('three')];
  const changed = { ...original, title: 'Back and biceps', entries: [{ ...original.entries[0], sets: 2 }] };
  const next = writeRoutine(items, changed, 3, original);
  assert.equal(next.length, 3);
  assert.equal(next[0].id, original.id);
  assert.equal(next[0].createdAt, original.createdAt);
  assert.equal(next[0].title, changed.title);
  assert.equal(items[0].entries[0].sets, 3);
  assert.equal(next[1], items[1]);
  changed.entries[0].sets = 7;
  assert.equal(next[0].entries[0].sets, 2);
});

test('new copies obey limits, and stale or deleted routine edits do not overwrite a newer version', () => {
  const original = routine('one');
  assert.throws(() => writeRoutine([original], routine('two'), 1), /limit/);
  assert.throws(() => writeRoutine([original], original, 3), /already exists/);
  assert.throws(() => writeRoutine([], original, 3, original), /changed or was deleted/);
  assert.throws(() => writeRoutine([{ ...original, title: 'Newer version' }], original, 3, original), /changed or was deleted/);
  assert.throws(() => writeRoutine([original], { ...original, entries: [] }, 3, original), /targets/);
});

test('routine updates and new muscle preferences survive restoration without rewriting earlier logs', () => {
  const original = routine('one');
  const log = { exerciseId: 'Dumbbell_Bicep_Curl', exerciseName: 'Dumbbell Bicep Curl', date: '2026-11-17', mode: 'reps' as const, sets: [{ weightKg: 10, amount: 8, rir: null }], updatedAt: '2026-11-17T09:00:00Z' };
  const state = restoreState({ ...INITIAL_STATE, savedWorkouts: writeRoutine([original], { ...original, title: 'Updated' }, 3, original), trainingLogs: [log], weeklyFocus: { Wednesday: 'biceps', Friday: 'triceps' } });
  assert.equal(state.savedWorkouts[0].title, 'Updated');
  assert.equal(state.weeklyFocus?.Wednesday, 'biceps');
  assert.equal(state.weeklyFocus?.Friday, 'triceps');
  assert.equal(state.trainingLogs[0].sets[0].weightKg, 10);
  const plan = buildPlan(DEFAULT_PROFILE, state.weeklyFocus);
  assert.equal(plan.workout.split[1].focus, 'Biceps');
  assert.equal(plan.workout.split[2].focus, 'Triceps');
  assert.equal(new Set(plan.workout.split[1].exercises.map(e => e.exerciseId)).size, plan.workout.split[1].exercises.length);
});
