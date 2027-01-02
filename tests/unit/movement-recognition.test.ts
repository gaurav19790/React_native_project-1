import { AutomaticCounter } from '../../src/features/form-tracking/automatic-counter';
import test from 'node:test';
import assert from 'node:assert/strict';
import { MovementRecognizer } from '../../src/features/form-tracking/movement-recognition';
import type {
  FormSample,
  Point,
  SupportedMovement,
} from '../../src/features/form-tracking/form-analysis';
const point = (x: number, y: number): Point => ({ x, y, visibility: 1 });
function frame(kind: SupportedMovement, index: number): FormSample {
  const f = (1 - Math.cos((index * Math.PI) / 6)) / 2;
  let p: NonNullable<FormSample['recognition']>;
  if (kind === 'Squat')
    p = {
      shoulder: point(0.5, 0.2 + 0.12 * f),
      hip: point(0.5, 0.45 + 0.14 * f),
      knee: point(0.5 + 0.17 * f, 0.68),
      ankle: point(0.5, 0.9),
      elbow: point(0.6, 0.35),
      wrist: point(0.65, 0.5),
    };
  else if (kind === 'Biceps curl') {
    const angle = (2 * Math.PI * f) / 3;
    p = {
      shoulder: point(0.5, 0.2),
      hip: point(0.5, 0.55),
      knee: point(0.5, 0.72),
      ankle: point(0.5, 0.92),
      elbow: point(0.5, 0.45),
      wrist: point(0.5 + 0.23 * Math.sin(angle), 0.45 + 0.23 * Math.cos(angle)),
    };
  } else {
    const angle = ((20 + 90 * f) * Math.PI) / 180;
    p = {
      shoulder: point(0.25, 0.45),
      hip: point(0.55, 0.48),
      knee: point(0.7, 0.49),
      ankle: point(0.85, 0.5),
      elbow: point(0.4, 0.45),
      wrist: point(0.4 + 0.15 * Math.cos(angle), 0.45 + 0.15 * Math.sin(angle)),
    };
  }
  return { timestamp: index * 150 + 1000, joints: [], recognition: p };
}
test('temporal heuristic suggests the three supported movement patterns, not from a still pose', () => {
  for (const kind of ['Squat', 'Push-up', 'Biceps curl'] as const) {
    const detector = new MovementRecognizer();
    let detected: SupportedMovement | null = null;
    for (let i = 0; i < 20; i++) detected = detector.update(frame(kind, i)) ?? detected;
    assert.equal(detected, kind, kind);
    detector.reset();
    for (let i = 0; i < 20; i++)
      assert.equal(detector.update({ ...frame(kind, 0), timestamp: 1000 + i * 150 }), null);
  }
});
test('recognition abstains for occlusion, stale timestamps and a bench-press-like orientation', () => {
  const detector = new MovementRecognizer();
  for (let i = 0; i < 20; i++) {
    const f = frame('Push-up', i);
    f.recognition!.wrist.y = 0.45 - Math.abs(f.recognition!.wrist.y - 0.45);
    assert.equal(detector.update(f), null);
  }
  for (let i = 0; i < 20; i++) detector.update(frame('Squat', i + 20));
  const hidden = frame('Squat', 41);
  hidden.recognition!.wrist.visibility = 0.1;
  assert.equal(detector.update(hidden), null);
  assert.equal(detector.update(frame('Squat', 0)), null);
  assert.equal(detector.update(frame('Squat', 0)), null);
});

test('automatic naming can arrive after a first rep, even when only the right side is visible', () => {
  const counter = new AutomaticCounter();
  const angles = [170, 170, 170, 135, 75, 75, 135, 170, 170, 170];
  for (let i = 0; i < 20; i++) {
    if (i === 10) {
      assert.equal(counter.reps, 1);
      assert.equal(counter.suggestion, null);
    }
    const sample = frame('Biceps curl', i);
    // The elbow is trackable before the whole body is in view.
    if (i < 3) sample.recognition!.ankle.visibility = 0.2;
    counter.update({
      timestamp: sample.timestamp,
      joints: [],
      otherSide: {
        recognition: sample.recognition,
        motionAngles: { elbow: angles[i] ?? 170 },
      },
    });
  }
  assert.equal(counter.suggestion, 'Biceps curl');
  counter.resetTracking();
  assert.equal(counter.reps, 1);
  assert.equal(counter.suggestion, 'Biceps curl');
});
