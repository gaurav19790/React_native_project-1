import { z } from 'zod';
import { getLocalDateKey } from '../../data/default-profile';

export const trainingLogSchema = z
  .object({
    exerciseId: z.string().min(1).max(240),
    exerciseName: z.string().min(1).max(160),
    workoutSessionId: z.string().uuid().optional(),
    date: z
      .string()
      .refine(
        (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && getLocalDateKey(new Date(`${s}T12:00:00`)) === s,
        'Choose a valid training date.',
      ),
    mode: z.enum(['reps', 'seconds']),
    notes: z.string().trim().max(500).optional(),
    unit: z.enum(['kg', 'lb']).optional(),
    sets: z
      .array(
        z.object({
          weightKg: z.number().finite().min(0).max(1000),
          amount: z.number().int().min(1).max(3600),
          rir: z.number().int().min(0).max(5).nullable(),
          kind: z.enum(['working', 'warmup']).optional(),
          completedAt: z.string().datetime().optional(),
        }),
      )
      .min(1)
      .max(10),
    updatedAt: z.string().datetime(),
  })
  .superRefine((log, ctx) => {
    if (log.mode === 'reps' && log.sets.some((s) => s.amount > 100))
      ctx.addIssue({ code: 'custom', path: ['sets'], message: 'Enter 1–100 repetitions per set.' });
  });
export type TrainingLog = z.infer<typeof trainingLogSchema>;

export function trainingKey(log: Pick<TrainingLog, 'date' | 'exerciseId' | 'workoutSessionId'>) {
  return JSON.stringify([log.date, log.workoutSessionId ?? null, log.exerciseId]);
}

export function restoreTrainingLogs(raw: unknown): TrainingLog[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Map<string, TrainingLog>();
  for (const value of raw.slice(0, 10000)) {
    const result = trainingLogSchema.safeParse(value);
    if (!result.success) continue;
    const log = result.data;
    const key = trainingKey(log);
    if (!unique.has(key) || unique.get(key)!.updatedAt < log.updatedAt) unique.set(key, log);
  }
  return [...unique.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
  ).slice(0, 2000);
}
export function saveTrainingLog(logs: TrainingLog[], input: unknown) {
  const log = trainingLogSchema.parse(input);
  const remaining = logs.filter(
    (item) => trainingKey(item) !== trainingKey(log),
  );
  if (remaining.length >= 2000) throw new Error('Your diary is full. Export it before removing older entries.');
  return restoreTrainingLogs([...remaining, log]);
}
export type WeightUnit = 'kg' | 'lb';
export const KG_PER_LB = 0.45359237;

export function displayLoad(kg: number, unit: WeightUnit = 'kg') {
  return Number((unit === 'lb' ? kg / KG_PER_LB : kg).toFixed(3));
}
export function parseLoad(value: string, unit: WeightUnit) {
  const text = value.trim().replace(',', '.');
  if (!text) return 0;
  if (!/^(?:\d+(?:\.\d{0,3})?|\.\d{1,3})$/.test(text)) return NaN;
  return Number(text) * (unit === 'lb' ? KG_PER_LB : 1);
}
export function describeTrainingSet(set: TrainingLog['sets'][number], mode: TrainingLog['mode'], unit: WeightUnit = 'kg') {
  return `${set.kind === 'warmup' ? 'Warm-up · ' : ''}${set.weightKg ? `${displayLoad(set.weightKg, unit)} ${unit}` : 'Bodyweight / unloaded'} × ${set.amount} ${mode === 'seconds' ? 'sec' : 'reps'}${set.rir === null ? '' : ` · ${set.rir} reps in reserve`}`;
}

/** External-load volume only; no body mass or timed-set load estimate. */
export function summarizeTraining(log: Pick<TrainingLog, 'mode' | 'sets'>) {
  const working = log.sets.filter((set) => set.kind !== 'warmup');
  return {
    workingSets: working.length,
    warmupSets: log.sets.length - working.length,
    totalAmount: working.reduce((sum, set) => sum + set.amount, 0),
    externalVolumeKg: log.mode === 'reps'
      ? Math.round(working.reduce((sum, set) => sum + set.weightKg * set.amount, 0) * 100) / 100
      : null,
  };
}

export function trainingTotals(logs: TrainingLog[]) {
  let workingSets = 0, warmupSets = 0, reps = 0, seconds = 0, volume = 0;
  for (const log of logs) {
    for (const set of log.sets) {
      if (set.kind === 'warmup') { warmupSets++; continue; }
      workingSets++;
      if (log.mode === 'seconds') seconds += set.amount;
      else {
        reps += set.amount;
        volume += set.amount * set.weightKg;
      }
    }
  }
  return { workingSets, warmupSets, reps, seconds, volumeKg: Math.round(volume * 100) / 100 };
}

// Records compare only the same exercise and unit of effort. Exclude warm-ups.
export function exerciseBests(logs: TrainingLog[], id: string, mode: TrainingLog['mode']) {
  const sets = logs.filter(log => log.exerciseId === id && log.mode === mode)
    .flatMap(log => log.sets.filter(set => set.kind !== 'warmup'));
  if (!sets.length) return null;
  const heaviest = sets.reduce((best, set) =>
    set.weightKg > best.weightKg || (set.weightKg === best.weightKg && set.amount > best.amount) ? set : best);
  return { heaviest, longest: Math.max(...sets.map(set => set.amount)) };
}
