import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addFormHistory,
  compareFormHistory,
  compareMeasurements,
  measurementRecord,
  frameCoverage,
  restoreFormHistory,
  type FormHistoryRecord,
} from '../../src/features/form-tracking/form-history';
import { FORM_GUIDES, formReferences } from '../../src/features/form-tracking/form-catalog';
import { restoreState } from '../../src/state/state-recovery';

const record = (id = 'one'): FormHistoryRecord => ({
  id,
  exerciseId: 'Pushups',
  createdAt: '2026-12-24T12:00:00.000Z',
  source: 'on-device',
  trackedReps: 4,
  reviewedReps: 5,
  independentlyCounted: true,
  receivedFrames: 20,
  clearFrames: 15,
  durationSeconds: 12,
  formScore: null,
});
test('photo and clip summaries survive a round trip without saving media or mixing incompatible measurements', () => {
  const photo = { kind: 'photo' as const, side: 'left' as const, angle: 90 };
  const clip = { kind: 'video' as const, side: 'left' as const, reps: 4, clear: 38, expected: 40, seconds: 5 };
  const rows = restoreFormHistory([
    { ...measurementRecord('photo', 'Pushups', photo), uri: 'file:///private.jpg' },
    measurementRecord('clip', 'Pushups', clip),
  ]);
  assert.equal(rows.length, 2);
  assert.equal(JSON.stringify(rows).includes('private.jpg'), false);
  assert.deepEqual(compareMeasurements(photo, { ...photo, angle: 100 }), { delta: 10, unit: '°' });
  assert.equal(compareMeasurements(photo, clip), null);
  assert.equal(compareMeasurements(photo, { ...photo, side: 'right' }), null);
  assert.throws(() => measurementRecord('bad', 'Pushups', { ...clip, clear: 41 }));
});
test('history restores valid records without inventing AI scores and rejects impossible metrics', () => {
  const rows = restoreFormHistory([
    record(),
    { ...record('fake-score'), formScore: 95 },
    { ...record('bad-frames'), clearFrames: 21 },
    { ...record('fake-camera'), source: 'manual' },
    { ...record('bad-date'), createdAt: 'yesterday' },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].formScore, null);
  assert.equal(frameCoverage(rows[0]), 75);
  assert.deepEqual(restoreState({}).formHistory, []);
  assert.equal(restoreState({ formHistory: [record()] }).formHistory?.length, 1);
});
test('history writes are idempotent, bounded and compare only the same exercise', () => {
  let rows: FormHistoryRecord[] = [];
  for (let i = 0; i < 70; i++)
    rows = addFormHistory(rows, {
      ...record(String(i)),
      createdAt: new Date(Date.UTC(2026, 0, 1, 0, i)).toISOString(),
    });
  assert.equal(rows.length, 60);
  assert.equal(rows[0].id, '69');
  rows = addFormHistory(rows, { ...rows[0], reviewedReps: 8 });
  assert.equal(rows.length, 60);
  assert.equal(rows[0].reviewedReps, 8);
  const newer = {
    ...record('two'),
    receivedFrames: 20,
    clearFrames: 20,
    reviewedReps: 6,
    trackedReps: 6,
  };
  assert.deepEqual(compareFormHistory(record(), newer), {
    reviewedRepsChange: 1,
    coverageChange: 25,
    olderCountDifference: -1,
    newerCountDifference: 0,
  });
  assert.throws(
    () => compareFormHistory(record(), { ...newer, exerciseId: 'Plank' }),
    /same exercise/,
  );
  assert.equal(
    compareFormHistory(record(), { ...newer, independentlyCounted: false }).newerCountDifference,
    null,
  );
});
test('all 25 catalog entries resolve licensed references, with explicit supported live scope', () => {
  assert.equal(FORM_GUIDES.length, 25);
  assert.equal(new Set(FORM_GUIDES.map((g) => g.id)).size, 25);
  assert.equal(FORM_GUIDES.filter((g) => g.live).length, 3);
  for (const guide of FORM_GUIDES) {
    assert.equal(formReferences(guide).length, guide.referenceIds.length, guide.title);
    for (const ref of formReferences(guide)) assert.ok(ref.images.length >= 2);
  }
  assert.match(FORM_GUIDES.find((g) => g.id === 'Burpee')!.note!, /not illustrated/);
});
