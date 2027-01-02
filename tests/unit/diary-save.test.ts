import assert from 'node:assert/strict';
import test from 'node:test';
import { INITIAL_STATE, type AppState } from '../../src/data/default-profile';
import { DiaryUnavailableError, saveDiaryChange } from '../../src/state/diary-save';
import { addFormHistory, FORM_HISTORY_LIMIT, type FormHistoryRecord } from '../../src/features/form-tracking/form-history';
import { saveTrainingLog, type TrainingLog } from '../../src/features/workouts/training-log';

function practice(i: number): FormHistoryRecord {
  return {
    id: String(i), createdAt: new Date(2026, 1, i + 1).toISOString(),
    exerciseId: 'Pushups', source: 'manual', reviewedReps: 10, trackedReps: 0,
    independentlyCounted: false, receivedFrames: 0, clearFrames: 0, durationSeconds: 0,
    formScore: null,
  };
}
const sets: TrainingLog = {
  exerciseId: 'Pushups', exerciseName: 'Pushups', date: '2026-07-10', mode: 'reps',
  updatedAt: '2026-07-10T10:00:00.000Z', sets: [{ weightKg: 0, amount: 8, rir: null }],
};

test('device failure restores the history evicted by adding a set and leaves other diary edits intact', async () => {
  const history = Array.from({ length: FORM_HISTORY_LIMIT }, (_, i) => practice(i)).reverse();
  let state: AppState = { ...INITIAL_STATE, formHistory: history };
  let writes = 0;
  const change = saveDiaryChange((update) => {
    state = update(state);
    return ++writes === 1 ? Promise.reject(new Error('disk full')) : Promise.resolve();
  }, (current) => ({
    ...current,
    trainingLogs: saveTrainingLog(current.trainingLogs, sets),
    formHistory: addFormHistory(current.formHistory, practice(FORM_HISTORY_LIMIT)),
  }));
  assert.ok(!state.formHistory?.some((record) => record.id === '0'));
  state = { ...state, completedWorkoutDays: [sets.date] };
  await assert.rejects(change, /disk full/);
  assert.deepEqual(state.formHistory, history);
  assert.deepEqual(state.trainingLogs, []);
  assert.deepEqual(state.completedWorkoutDays, [sets.date]);
});

test('a failed edit cannot erase later changes to the same exercise or unrelated sets', async () => {
  let state: AppState = { ...INITIAL_STATE, trainingLogs: [sets] };
  let writes = 0;
  const change = saveDiaryChange((update) => {
    state = update(state);
    return ++writes === 1 ? Promise.reject(new Error('disk full')) : Promise.resolve();
  }, (current) => ({
    ...current,
    trainingLogs: saveTrainingLog(current.trainingLogs, { ...sets, notes: 'First edit' }),
  }));
  state = { ...state, trainingLogs: saveTrainingLog(state.trainingLogs, { ...sets, notes: 'Later edit' }) };
  state = { ...state, trainingLogs: saveTrainingLog(state.trainingLogs, { ...sets, exerciseId: 'Squat' }) };
  await assert.rejects(change, /disk full/);
  assert.equal(state.trainingLogs.length, 2);
  assert.equal(state.trainingLogs.find((row) => row.exerciseId === 'Pushups')?.notes, 'Later edit');
});

test('an account refusing updates cannot report a successful diary save', async () => {
  await assert.rejects(saveDiaryChange(() => undefined, (state) => state), DiaryUnavailableError);
});
