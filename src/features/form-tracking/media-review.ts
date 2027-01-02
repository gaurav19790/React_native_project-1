import { FormSession, type FormSample, type SupportedMovement } from './form-analysis';

export const VIDEO_LIMIT_MS = 30_000;
export const REVIEW_FPS = 8;
export const reviewJoints = {
  Squat: ['Shoulder', 'Hip', 'Knee', 'Ankle'],
  'Push-up': ['Shoulder', 'Elbow', 'Wrist', 'Hip', 'Ankle'],
  'Biceps curl': ['Shoulder', 'Elbow', 'Wrist', 'Hip'],
} as const;

export function measurePhoto(exercise: SupportedMovement, sample: FormSample) {
  const names = reviewJoints[exercise];
  const visible = names.filter((_, i) => {
    const p = sample.joints[i];
    return p && p.visibility >= 0.7 && p.visibility <= 1 &&
      p.x >= 0.02 && p.x <= 0.98 && p.y >= 0.02 && p.y <= 0.98;
  });
  const angle = sample.angle;
  return {
    visible,
    angle: visible.length === names.length && angle != null && angle >= 0 && angle <= 180
      ? Math.round(angle) : null,
  };
}

export function measureClip(exercise: SupportedMovement, samples: FormSample[], durationMs: number) {
  const session = new FormSession(exercise);
  let last = -1;
  let received = 0;
  let clear = 0;
  let currentRun = 0;
  let longestRun = 0;
  const end = Number.isFinite(durationMs) ? Math.max(0, Math.min(VIDEO_LIMIT_MS, durationMs)) : 0;
  for (const sample of samples) {
    const time = sample.timestamp;
    if (!Number.isFinite(time) || time <= last || time < 0 || time >= end) continue;
    // The decoder omits samples without a pose. Do not count across these gaps.
    if (time - last > 1.5 * (1000 / REVIEW_FPS)) {
      session.restartTracking();
      currentRun = 0;
    }
    last = time;
    received++;
    const feedback = session.update(sample);
    if (feedback.status === 'untracked') {
      currentRun = 0;
      continue;
    }
    clear++;
    longestRun = Math.max(longestRun, ++currentRun);
  }
  const expected = Math.max(received, Math.ceil(end * REVIEW_FPS / 1000));
  return {
    clear,
    expected,
    reps: longestRun >= REVIEW_FPS ? session.reps : null,
  };
}
