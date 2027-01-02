import assert from 'node:assert/strict';
import test from 'node:test';
import type { FormSample } from '../../src/features/form-tracking/form-analysis';
import { measureClip, measurePhoto, VIDEO_LIMIT_MS } from '../../src/features/form-tracking/media-review';

function pose(angle: number, timestamp: number): FormSample {
  return {
    timestamp, angle,
    joints: Array.from({ length: 4 }, () => ({ x: 0.4, y: 0.5, visibility: 0.9 })),
  };
}

test('a photo only yields an angle when all required joints are visible', () => {
  const frame = pose(119.8, 0);
  assert.equal(measurePhoto('Squat', frame).angle, 120);
  assert.equal(measurePhoto('Push-up', frame).angle, null);
  assert.equal(measurePhoto('Biceps curl', { ...frame, angle: NaN }).angle, null);
  frame.joints[2].x = 0.01;
  const result = measurePhoto('Squat', frame);
  assert.deepEqual(result.visible, ['Shoulder', 'Hip', 'Ankle']);
  assert.equal(result.angle, null);
});

test('video review skips duplicate timestamps, incomplete cycles and samples outside the clip', () => {
  const frames = [170, 170, 170, 140, 130, 120, 100, 100, 100, 130, 140, 160, 170, 170, 170, 170]
    .map((angle, i) => pose(angle, i * 125));
  assert.deepEqual(measureClip('Squat', frames, 2000), { reps: 1, clear: 16, expected: 16 });
  assert.equal(measureClip('Squat', frames.slice(0, 7), 2000).reps, null);
  assert.equal(measureClip('Squat', frames, 1250).reps, 0);
  assert.equal(measureClip('Squat', [...frames, ...frames], 2000).reps, 1);
  const shifted = frames.map(f => ({ ...f, timestamp: f.timestamp + VIDEO_LIMIT_MS }));
  assert.equal(measureClip('Squat', shifted, 32000).reps, null);
  // Decoder drops the obscured sample at the bottom of the rep.
  frames.splice(7, 1);
  assert.deepEqual(measureClip('Squat', frames, 2000), { reps: 0, clear: 15, expected: 16 });
});
