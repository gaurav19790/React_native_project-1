import assert from 'node:assert/strict';
import test from 'node:test';
import { getLocalDateKey } from '../../src/data/default-profile';
import { appendCounterSet, type CounterSet } from '../../src/features/form-tracking/rep-counter';
const now = new Date('2026-12-20T12:00:00Z');
const draft: CounterSet = {
  exercise: 'Push-up',
  reps: '12',
  weight: '',
  date: getLocalDateKey(now),
};
test('reviewed counter sets append without replacing earlier work or other movements', () => {
  const first = appendCounterSet([], draft, now);
  const second = appendCounterSet(first, { ...draft, reps: '8' }, now);
  assert.equal(second.length, 1);
  const annotated = [{ ...first[0], notes: 'Use the same stance', sets: first[0].sets.map((set) => ({ ...set, kind: 'warmup' as const })) }];
  const appended = appendCounterSet(annotated, draft, now)[0];
  assert.equal(appended.notes, 'Use the same stance');
  assert.equal(appended.sets[0].kind, 'warmup');
  assert.deepEqual(
    second[0].sets.map((s) => s.amount),
    [12, 8],
  );
  const third = appendCounterSet(second, { ...draft, exercise: 'Biceps curl', weight: '7,5' }, now);
  assert.equal(third.length, 2);
  assert.equal(third.find((l) => l.exerciseId === 'Dumbbell_Bicep_Curl')!.sets[0].weightKg, 7.5);
  assert.deepEqual(
    third.find((l) => l.exerciseId === 'Pushups')!.sets.map((s) => s.amount),
    [12, 8],
  );
});
test('counter rejects invalid counts, weights, dates and unknown movements', () => {
  for (const reps of ['', '0', '-1', '101', '2.5', '1e1', 'NaN'])
    assert.throws(() => appendCounterSet([], { ...draft, reps }, now));
  for (const weight of ['-2', 'NaN', 'Infinity', '1001'])
    assert.throws(() => appendCounterSet([], { ...draft, weight }, now));
  assert.throws(() => appendCounterSet([], { ...draft, date: '2026-12-19' }, now), /date changed/);
  assert.throws(
    () => appendCounterSet([], { ...draft, exercise: 'Pull-up' as CounterSet['exercise'] }, now),
    /supported/,
  );
});
test('counter preserves history at limits and refuses to replace timed logs', () => {
  let logs = appendCounterSet([], draft, now);
  for (let i = 1; i < 10; i++) logs = appendCounterSet(logs, draft, now);
  const original = JSON.stringify(logs);
  assert.throws(() => appendCounterSet(logs, draft, now), /10 sets/);
  assert.equal(JSON.stringify(logs), original);
  assert.throws(() => appendCounterSet([{ ...logs[0], mode: 'seconds' }], draft, now), /timed log/);
});
