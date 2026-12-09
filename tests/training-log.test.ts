import assert from 'node:assert/strict';
import test from 'node:test';
import {
  describeTrainingSet,
  restoreTrainingLogs,
  saveTrainingLog,
  trainingLogSchema,
  type TrainingLog,
} from '../src/lib/training-log';

const entry = (date = '2026-11-20'): TrainingLog => ({
  exerciseId: 'Pushups',
  exerciseName: 'Pushups',
  date,
  mode: 'reps',
  sets: [{ weightKg: 0, amount: 10, rir: 3 }],
  updatedAt: `${date}T10:00:00.000Z`,
});
test('working set validation rejects empty, nonfinite, impossible and malformed training entries', () => {
  assert.ok(trainingLogSchema.safeParse(entry()).success);
  for (const patch of [
    { sets: [] },
    { date: '2026-02-30' },
    { sets: [{ weightKg: NaN, amount: 10, rir: null }] },
    { sets: [{ weightKg: -1, amount: 10, rir: null }] },
    { sets: [{ weightKg: 20, amount: 0, rir: null }] },
    { sets: [{ weightKg: 20, amount: 101, rir: null }] },
    { sets: [{ weightKg: 20, amount: 10, rir: 6 }] },
  ])
    assert.equal(trainingLogSchema.safeParse({ ...entry(), ...patch }).success, false);
  assert.ok(
    trainingLogSchema.safeParse({
      ...entry(),
      mode: 'seconds',
      sets: [{ weightKg: 0, amount: 120, rir: null }],
    }).success,
  );
});
test('set history updates one day without duplicating sessions or erasing earlier days', () => {
  const first = saveTrainingLog([], entry('2026-11-19'));
  const second = saveTrainingLog(first, entry());
  const updated = saveTrainingLog(second, {
    ...entry(),
    sets: [{ weightKg: 5, amount: 12, rir: 2 }],
  });
  assert.equal(updated.length, 2);
  assert.equal(updated[0].sets[0].weightKg, 5);
  assert.equal(updated[1].sets[0].weightKg, 0);
  assert.equal(restoreTrainingLogs(undefined).length, 0);
  assert.equal(restoreTrainingLogs([{}, ...updated]).length, 2);
  assert.equal(restoreTrainingLogs(JSON.parse(JSON.stringify(updated)))[0].sets[0].amount, 12);
  assert.match(describeTrainingSet(updated[0].sets[0], 'reps'), /5 kg × 12 reps/);
});
