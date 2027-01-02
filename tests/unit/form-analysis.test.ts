import assert from 'node:assert/strict';
import test from 'node:test';
import { bodyLineRatio, FormSample, FormSession, Point } from '../../src/features/form-tracking/form-analysis';
const p = (x: number, y: number, z = 0): Point => ({ x, y, z, visibility: 0.95 });
const sample = (angle: number, timestamp: number): FormSample => ({
  angle,
  timestamp,
  joints: [p(0.2, 0.2), p(0.3, 0.4), p(0.4, 0.6), p(0.6, 0.8), p(0.7, 0.7)],
  shoulder: p(0, 0),
  hip: p(0.5, 0),
  ankle: p(1, 0),
});
test('standing squat is a starting position, not a depth error', () => {
  const engine = new FormSession('Squat');
  let f;
  for (let i = 0; i < 8; i++) f = engine.update(sample(170, i * 150));
  assert.equal(f!.status, 'tracking');
  assert.equal(f!.reps, 0);
  assert.equal(f!.phase, 'Ready');
  assert.doesNotMatch(f!.title, /shallow|wrong|deep/i);
});
test('complete cycles count once and stationary/partial cycles do not', () => {
  const engine = new FormSession('Squat');
  let time = 0;
  for (const angle of [170, 170, 170, 140, 130, 120, 100, 100, 100, 130, 140, 160, 170, 170, 170]) {
    engine.update(sample(angle, time));
    time += 150;
  }
  assert.equal(engine.reps, 1);
  for (const angle of [140, 140, 140, 170, 170, 170, 170]) {
    engine.update(sample(angle, time));
    time += 150;
  }
  assert.equal(engine.reps, 1);
});
test('occlusion clears positives and invalidates an unfinished repetition', () => {
  const engine = new FormSession('Squat');
  let time = 0;
  for (const angle of [170, 170, 170, 130, 100, 100, 100]) {
    engine.update(sample(angle, time));
    time += 150;
  }
  const f = sample(100, time);
  f.joints[0] = { ...f.joints[0], visibility: 0.2 };
  const result = engine.update(f);
  time += 150;
  assert.equal(result.status, 'untracked');
  assert.deepEqual(result.positives, []);
  for (let i = 0; i < 5; i++) {
    engine.update(sample(170, time));
    time += 150;
  }
  assert.equal(engine.reps, 0);
});
test('body-line distance is scale/rotation independent and rejects degenerate geometry', () => {
  assert.equal(bodyLineRatio(p(0, 0), p(0.5, 0), p(1, 0)), 0);
  assert.equal(bodyLineRatio(p(0, 0), p(0, 1), p(0, 2)), 0);
  assert.ok(Math.abs(bodyLineRatio(p(0, 0), p(0.5, 0.2), p(1, 0))! - 0.2) < 1e-10);
  assert.equal(bodyLineRatio(p(0, 0), p(0.5, 0), p(0, 0)), null);
});
test('push-up correction requires persistent drift and absent world geometry is unknown', () => {
  const engine = new FormSession('Push-up');
  let f;
  for (let i = 0; i < 4; i++) f = engine.update(sample(170, i * 150));
  assert.ok(f!.positives.some((p) => p.includes('approximately aligned')));
  for (let i = 4; i < 7; i++) {
    const s = sample(160, i * 150);
    s.hip = p(0.5, 0.3);
    f = engine.update(s);
  }
  assert.equal(f!.status, 'adjust');
  assert.equal(f!.reps, 0);
  const unknown = new FormSession('Push-up');
  for (let i = 0; i < 3; i++) {
    const s = sample(170, i * 150);
    delete s.hip;
    f = unknown.update(s);
  }
  assert.equal(f!.status, 'untracked');
  assert.deepEqual(f!.positives, []);
});
test('long frame gaps, non-finite angles and duplicate timestamps do not produce good cues', () => {
  const e = new FormSession('Squat');
  for (let i = 0; i < 4; i++) e.update(sample(170, i * 150));
  assert.equal(e.update(sample(170, 5000)).status, 'calibrating');
  assert.equal(e.update(sample(NaN, 5150)).status, 'untracked');
  assert.equal(e.update(sample(170, 5150)).status, 'untracked');
});

const cycle = [170, 170, 170, 140, 130, 100, 90, 90, 90, 130, 150, 170, 170, 170];
test('push-up and curl count full cycles, not stationary or shallow movements', () => {
  for (const movement of ['Push-up', 'Biceps curl'] as const) {
    const e = new FormSession(movement);
    let t = 0;
    const angles = movement === 'Biceps curl'
      ? [170, 170, 170, 135, 100, 70, 45, 45, 45, 90, 125, 160, 170, 170, 170]
      : cycle;
    for (const angle of angles) { e.update(sample(angle, t)); t += 150; }
    assert.equal(e.reps, 1, movement);
    for (const angle of [140, 140, 140, 170, 170, 170, 170]) { e.update(sample(angle, t)); t += 150; }
    for (let i = 0; i < 20; i++) { e.update(sample(170, t)); t += 150; }
    assert.equal(e.reps, 1, movement);
  }
});
test('push-up world coordinates require visible, finite geometry', () => {
  for (const invalid of [{ visibility: 0.2 }, { z: NaN }]) {
    const e = new FormSession('Push-up');
    let result;
    for (let i = 0; i < 5; i++) {
      const s = sample(170, i * 150);
      s.hip = { ...s.hip!, ...invalid };
      result = e.update(s);
    }
    assert.equal(result!.status, 'untracked');
    assert.deepEqual(result!.positives, []);
    assert.equal(e.reps, 0);
  }
});
test('a paused partial cycle never counts after restart; completed count is retained', () => {
  const e = new FormSession('Push-up');
  let t = 0;
  for (const angle of cycle) { e.update(sample(angle, t)); t += 150; }
  assert.equal(e.reps, 1);
  for (const angle of [140, 100, 90, 90]) { e.update(sample(angle, t)); t += 150; }
  e.restartTracking();
  for (let i = 0; i < 6; i++) { e.update(sample(170, t)); t += 150; }
  assert.equal(e.reps, 1);
});
test('too-fast and stale-frame cycles cannot inflate the counter', () => {
  for (const step of [10, 1500]) {
    const e = new FormSession('Squat');
    cycle.forEach((angle, index) => e.update(sample(angle, index * step)));
    assert.equal(e.reps, 0);
  }
});
