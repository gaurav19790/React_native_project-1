import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AutomaticCounter } from '../../src/features/form-tracking/automatic-counter';

const point = { x: 0.5, y: 0.5, visibility: 0.95 };
const joints = {
  shoulder: point,
  elbow: point,
  wrist: point,
  knee: point,
  ankle: point,
  hip: point,
};
const cycle = [170, 170, 170, 150, 125, 100, 90, 90, 120, 140, 165, 170, 170, 170];
function feed(counter: AutomaticCounter, angles: number[], start = 0) {
  angles.forEach((angle, index) =>
    counter.update({
      timestamp: start + index * 150,
      joints: [],
      recognition: joints,
      motionAngles: { elbow: angle, shoulder: angle, knee: 170, hip: 170 },
    }),
  );
}
test('simultaneous joint motion counts once per full cycle and stillness adds nothing', () => {
  const counter = new AutomaticCounter();
  feed(counter, [...cycle, ...cycle, ...Array(20).fill(170)]);
  assert.equal(counter.reps, 2);
});
test('a steady start is required and the counter recovers after a pause without losing completed reps', () => {
  const counter = new AutomaticCounter();
  const sample = (timestamp: number, angle: number) =>
    counter.update({
      timestamp,
      joints: [],
      recognition: joints,
      motionAngles: { elbow: angle, shoulder: angle },
    });
  assert.equal(sample(0, 170).status, 'calibrating');
  assert.equal(sample(150, 168).status, 'calibrating');
  assert.equal(sample(300, 169).title, 'Ready to start');
  feed(counter, cycle, 450);
  assert.equal(counter.reps, 1);
  counter.resetTracking();
  assert.equal(sample(5000, 165).status, 'calibrating');
  assert.equal(counter.reps, 1);
});
test('a partial cycle cannot finish after an interruption or a hidden joint', () => {
  const counter = new AutomaticCounter();
  feed(counter, cycle.slice(0, 8));
  feed(counter, cycle.slice(8), 4000);
  assert.equal(counter.reps, 0);
  feed(counter, cycle.slice(0, 8), 6000);
  counter.update({
    timestamp: 7200,
    joints: [],
    recognition: { ...joints, elbow: { ...point, visibility: 0.2 } },
    motionAngles: { elbow: 90 },
  });
  feed(counter, cycle.slice(8), 7350);
  assert.equal(counter.reps, 0);
});

function feedSides(
  counter: AutomaticCounter,
  left: (number | null)[],
  right: (number | null)[],
  start = 0,
) {
  const side = (angle: number | null) => ({
    recognition: angle === null ? undefined : joints,
    motionAngles: { elbow: angle ?? 0 },
  });
  left.forEach((angle, i) =>
    counter.update({
      timestamp: start + 150 * i,
      joints: [],
      ...side(angle),
      otherSide: side(right[i]),
    }),
  );
}
test('either visible arm can drive a set without a side selection', () => {
  const counter = new AutomaticCounter();
  feedSides(
    counter,
    cycle.map(() => 170),
    cycle,
  );
  assert.equal(counter.reps, 1);
  feedSides(
    counter,
    cycle,
    cycle.map(() => null),
    2100,
  );
  assert.equal(counter.reps, 2);
});
test('two sides completing together or one frame apart only count once', () => {
  for (const delay of [0, 1, 2]) {
    const counter = new AutomaticCounter();
    const both = [...cycle, ...cycle, 170, 170, 170];
    feedSides(counter, both, [...Array(delay).fill(170), ...both]);
    assert.equal(counter.reps, 2);
  }
});
test('a missing arm cannot borrow the other arm to complete a partial rep', () => {
  const counter = new AutomaticCounter();
  feedSides(
    counter,
    cycle.map((a, i) => (i < 8 ? a : null)),
    cycle.map((a, i) => (i < 8 ? null : a)),
  );
  assert.equal(counter.reps, 0);
  feedSides(
    counter,
    cycle.map(() => null),
    cycle,
    2100,
  );
  assert.equal(counter.reps, 1);
});
