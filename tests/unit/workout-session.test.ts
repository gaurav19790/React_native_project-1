import { test } from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_STATE, getLocalDateKey } from '../../src/data/default-profile';
import { startWorkout, finishWorkout, progressionHint, checkLogVersion, nextRepTarget } from '../../src/features/workouts/workout-session';
import { restoreState } from '../../src/state/state-recovery';
import { appendCounterSet } from '../../src/features/form-tracking/rep-counter';
import { trainingTotals } from '../../src/features/workouts/training-log';

test('a quick log and two sessions on one date survive reload independently', () => {
  const now = new Date('2026-11-20T10:00:00Z');
  const date = getLocalDateKey(now);
  const draft = { exercise: 'Push-up' as const, reps: '8', weight: '10', date };
  let state = { ...INITIAL_STATE, trainingLogs: appendCounterSet([], draft, now) };
  for (const id of ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222']) {
    state = startWorkout(state, id, now);
    state.trainingLogs = appendCounterSet(state.trainingLogs, { ...draft, workoutSessionId: id }, now);
    state = finishWorkout(state, id, 'Hard', new Date(now.getTime() + 60000));
  }
  const restored = restoreState(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.workoutSessions.length, 2);
  assert.equal(restored.trainingLogs.length, 3);
  assert.equal(trainingTotals(restored.trainingLogs).reps, 24);
  const sessions = restored.trainingLogs.filter(log => log.workoutSessionId);
  assert.equal(nextRepTarget(sessions, restored.workoutSessions, 'Pushups', date)?.reps, 7);
  assert.equal(nextRepTarget(sessions, restored.workoutSessions, 'Squat', date), null);
  assert.equal(nextRepTarget(sessions, restored.workoutSessions.map(s => ({ ...s, effort: 'Easy' })), 'Pushups', date), null);
  const easy = sessions.map(log => ({ ...log, sets: log.sets.map(set => ({ ...set, rir: 3 })) }));
  assert.equal(nextRepTarget(easy, restored.workoutSessions.map(s => ({ ...s, effort: 'Easy' })), 'Pushups', date)?.reps, 9);
  assert.equal(nextRepTarget(easy.slice(0, 1), restored.workoutSessions, 'Pushups', date), null);
  assert.match(progressionHint(restored.trainingLogs[0], 'Hard')!, /lighter load/);
  assert.equal(progressionHint(restored.trainingLogs[0], 'Easy'), null);
  assert.throws(() => checkLogVersion(restored, restored.trainingLogs[0]), /changed/);
});
