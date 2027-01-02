import assert from 'node:assert/strict';
import test from 'node:test';
import {
  describeTrainingSet,
  restoreTrainingLogs,
  saveTrainingLog,
  trainingLogSchema,
  summarizeTraining,
  displayLoad, parseLoad, trainingTotals, exerciseBests,
  type TrainingLog,
} from '../../src/features/workouts/training-log';

const entry = (date = '2026-11-20'): TrainingLog => ({
  exerciseId: 'Pushups',
  exerciseName: 'Pushups',
  date,
  mode: 'reps',
  sets: [{ weightKg: 0, amount: 10, rir: 3 }],
  updatedAt: `${date}T10:00:00.000Z`,
});

test('mixed sessions use kilograms for totals and compare only the same movement and mode', () => {
  const lb = parseLoad('22,5', 'lb');
  assert.equal(displayLoad(lb, 'lb'), 22.5);
  assert.equal(displayLoad(lb), 10.206);
  for (const input of ['0x30', '1e2', '-1', '2.3.4', 'Infinity']) assert.ok(Number.isNaN(parseLoad(input, 'kg')));
  const logs: TrainingLog[] = [
    { ...entry(), sets: [
      { weightKg: 100, amount: 2, kind: 'warmup', rir: null },
      { weightKg: lb, amount: 10, rir: 1 },
    ] },
    { ...entry('2026-11-18'), mode: 'seconds', sets: [{ weightKg: 15, amount: 45, rir: null }] },
    { ...entry(), exerciseId: 'Other', sets: [{ weightKg: 90, amount: 8, rir: null }] },
    entry('2026-11-17'),
  ];
  assert.deepEqual(trainingTotals(logs), { workingSets: 4, warmupSets: 1, reps: 28, seconds: 45, volumeKg: 822.06 });
  assert.equal(exerciseBests(logs, 'Pushups', 'reps')?.heaviest.weightKg, lb);
  assert.equal(exerciseBests(logs, 'Other', 'seconds'), null);
});

test('warm-up sets and notes survive restoration; working volume excludes warm-up, body mass and timed loads', () => {
  const log = trainingLogSchema.parse({ ...entry(), notes: '  Pause at bottom  ', sets: [
    { weightKg: 10, amount: 10, rir: null, kind: 'warmup' },
    { weightKg: 20, amount: 8, rir: 2, kind: 'working' },
    { weightKg: 0, amount: 5, rir: null },
  ] });
  const restored = restoreTrainingLogs(JSON.parse(JSON.stringify([log])))[0];
  assert.equal(restored.notes, 'Pause at bottom');
  assert.deepEqual(summarizeTraining(restored), { workingSets: 2, warmupSets: 1, totalAmount: 13, externalVolumeKg: 160 });
  assert.equal(summarizeTraining({ ...restored, mode: 'seconds' }).externalVolumeKg, null);
  assert.equal(trainingLogSchema.safeParse({ ...log, notes: 'x'.repeat(501) }).success, false);
  assert.equal(trainingLogSchema.safeParse({ ...log, sets: [{ ...log.sets[0], kind: 'drop' }] }).success, false);
  assert.equal(summarizeTraining(entry()).workingSets, 1);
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
