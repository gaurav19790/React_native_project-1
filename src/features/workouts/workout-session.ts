import { z } from 'zod';
import { getLocalDateKey, type AppState } from '../../data/default-profile';
import { trainingKey, type TrainingLog } from './training-log';

const sessionSchema = z.object({
  id: z.string().uuid(),
  date: z.string().refine(value => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    getLocalDateKey(new Date(value + 'T12:00:00')) === value),
  startedAt: z.string().datetime(),
  finishedAt: z.string().datetime().optional(),
  effort: z.enum(['Easy', 'Moderate', 'Hard']).optional(),
}).refine(s => !s.finishedAt || Date.parse(s.finishedAt) >= Date.parse(s.startedAt));

export type WorkoutSession = z.infer<typeof sessionSchema>;

export function restoreWorkoutSessions(raw: unknown): WorkoutSession[] {
  if (!Array.isArray(raw)) return [];
  const records = new Map<string, WorkoutSession>();
  for (const item of raw) {
    const parsed = sessionSchema.safeParse(item);
    if (parsed.success) records.set(parsed.data.id, parsed.data);
  }
  return [...records.values()].sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function activeSession(sessions: WorkoutSession[], date: string) {
  return sessions.find(s => s.date === date && !s.finishedAt);
}

export function startWorkout(state: AppState, id: string, now: Date): AppState {
  const date = getLocalDateKey(now);
  if (activeSession(state.workoutSessions, date)) throw new Error('Finish your current session first.');
  const session = sessionSchema.parse({ id, date, startedAt: now.toISOString() });
  return { ...state, workoutSessions: [session, ...state.workoutSessions] };
}

export function finishWorkout(state: AppState, id: string, effort: WorkoutSession['effort'], now: Date): AppState {
  const current = state.workoutSessions.find(s => s.id === id);
  if (!current || current.finishedAt) throw new Error('This session has already ended.');
  const hasSets = state.trainingLogs.some(l => l.workoutSessionId === id && l.date === current.date);
  const workoutSessions = hasSets
    ? state.workoutSessions.map(s => s.id === id
      ? sessionSchema.parse({ ...s, effort, finishedAt: now.toISOString() }) : s)
    : state.workoutSessions.filter(s => s.id !== id);
  return { ...state, workoutSessions };
}

export function checkLogVersion(state: AppState, log: TrainingLog, original?: string) {
  const existing = state.trainingLogs.find(row => trainingKey(row) === trainingKey(log));
  if (existing?.updatedAt !== original) throw new Error('This log changed. Reopen it to see the latest sets.');
  if (log.workoutSessionId && !state.workoutSessions.some(s => s.id === log.workoutSessionId && s.date === log.date)) {
    throw new Error('This workout is no longer available. Reopen the diary.');
  }
}

// Compare only completed working sets of the same movement, with a consistent load.
export function progressionHint(previous: TrainingLog, effort?: WorkoutSession['effort']) {
  const sets = previous.sets.filter(s => s.kind !== 'warmup');
  if (!sets.length || previous.mode !== 'reps') return null;
  if (effort === 'Hard' || sets.some(s => s.rir === 0)) return 'Last time was demanding. Consider fewer reps or a lighter load.';
  if (effort !== 'Easy' || sets.some(s => s.rir === null || s.rir < 2)) return null;
  if (!sets.every(s => s.weightKg === sets[0].weightKg && s.amount === sets[0].amount)) return null;
  return sets[0].amount < 100 ? 'Last time felt easy. If comfortable, try one extra rep at the same load.' : null;
}

// Two comparable sessions are needed before offering a new target.
export function nextRepTarget(logs: TrainingLog[], sessions: WorkoutSession[], exerciseId: string, date: string) {
  const past = logs.filter(log => log.exerciseId === exerciseId && log.mode === 'reps' &&
    log.date <= date && log.sets.some(set => set.kind !== 'warmup')).slice(0, 2);
  if (past.length < 2) return null;
  const efforts = past.map(log => sessions.find(s => s.id === log.workoutSessionId && s.finishedAt)?.effort);
  const sets = past.map(log => log.sets.filter(set => set.kind !== 'warmup'));
  const first = sets[0][0];
  if (sets[0].length !== sets[1].length ||
    !sets.flat().every(set => set.weightKg === first.weightKg && set.amount === first.amount)) return null;
  if (efforts.every(e => e === 'Hard') && first.amount > 1)
    return { reps: first.amount - 1, kg: first.weightKg, reason: 'Both sessions felt hard' };
  if (efforts.every(e => e === 'Easy') && sets.flat().every(s => s.rir !== null && s.rir >= 2) && first.amount < 100)
    return { reps: first.amount + 1, kg: first.weightKg, reason: 'Both sessions felt easy with reps left' };
  return null;
}
