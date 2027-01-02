import { getLocalDateKey } from '../../data/default-profile';
import type { SupportedMovement } from './form-analysis';
import { saveTrainingLog, type TrainingLog } from '../workouts/training-log';
import { EXERCISE_MAP } from '../workouts/exercises';

export const COUNTER_MOVEMENTS: Record<
  SupportedMovement,
  { id: string; name: string; setup: string }
> = {
  'Push-up': {
    id: 'Pushups',
    name: 'Pushups',
    setup:
      'Standard push-up: phone side-on on stable support. Keep shoulder, elbow, wrist, hip and ankle visible. Start with arms comfortably extended. Modified push-ups may not count reliably.',
  },
  Squat: {
    id: 'Bodyweight_Squat',
    name: 'Bodyweight Squat',
    setup:
      'Bodyweight squat: phone side-on on stable support. Keep shoulder, hip, knee and ankle visible. Start upright. Use a comfortable range; never force depth to satisfy the counter.',
  },
  'Biceps curl': {
    id: 'Dumbbell_Bicep_Curl',
    name: 'Dumbbell Bicep Curl',
    setup:
      'Experimental single-side curl: show shoulder, elbow, wrist and hip. Start with the arm comfortably extended, curl, then return. Only the selected arm counts. Use an unloaded rehearsal first; the camera does not assess load or shoulder movement.',
  },
};
export type CounterSet = {
  sessionId?: string;
  workoutSessionId?: string;
  trackedReps?: number;
  independentlyCounted?: boolean;
  receivedFrames?: number;
  clearFrames?: number;
  durationSeconds?: number;
  exercise: SupportedMovement;
  catalogId?: string;
  reps: string;
  weight: string;
  date: string;
};
export function counterMovement(draft: CounterSet) {
  return draft.catalogId ? EXERCISE_MAP.get(draft.catalogId) : COUNTER_MOVEMENTS[draft.exercise];
}
export function appendCounterSet(logs: TrainingLog[], draft: CounterSet, now = new Date()) {
  const movement = counterMovement(draft);
  if (!movement) throw new Error('Choose a supported counter exercise.');
  if (!/^\d{1,3}$/.test(draft.reps.trim()) || +draft.reps < 1 || +draft.reps > 100)
    throw new Error('Review the count: enter 1–100 reps per set.');
  const weight = draft.weight.trim() ? Number(draft.weight.replace(',', '.')) : 0;
  if (!Number.isFinite(weight) || weight < 0 || weight > 1000)
    throw new Error('Enter actual external load from 0–1000 kg, or leave blank for unloaded.');
  if (draft.date !== getLocalDateKey(now))
    throw new Error('The date changed. Start a new set for today.');
  const existing = logs.find((log) => log.exerciseId === movement.id && log.date === draft.date &&
    log.workoutSessionId === draft.workoutSessionId);
  if (existing && existing.mode !== 'reps')
    throw new Error('Today already has a timed log. Review it in the set logger first.');
  if (existing && existing.sets.length >= 10)
    throw new Error('Today already has 10 sets. Review them in the set logger.');
  return saveTrainingLog(logs, {
    ...existing,
    exerciseId: movement.id,
    exerciseName: movement.name,
    date: draft.date,
    workoutSessionId: draft.workoutSessionId,
    mode: 'reps',
    updatedAt: now.toISOString(),
    sets: [...(existing?.sets ?? []), { amount: +draft.reps, weightKg: weight, rir: null, completedAt: now.toISOString() }],
  });
}
