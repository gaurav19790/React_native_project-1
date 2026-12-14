import { z } from 'zod';
import { getLocalDateKey } from '../data/default-profile';

export const trainingLogSchema = z
  .object({
    exerciseId: z.string().min(1).max(240),
    exerciseName: z.string().min(1).max(160),
    date: z
      .string()
      .refine(
        (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && getLocalDateKey(new Date(`${s}T12:00:00`)) === s,
        'Choose a valid training date.',
      ),
    mode: z.enum(['reps', 'seconds']),
    sets: z
      .array(
        z.object({
          weightKg: z.number().finite().min(0).max(1000),
          amount: z.number().int().min(1).max(3600),
          rir: z.number().int().min(0).max(5).nullable(),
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

export function restoreTrainingLogs(raw: unknown): TrainingLog[] {
  if (!Array.isArray(raw)) return [];
  const unique = new Map<string, TrainingLog>();
  for (const value of raw.slice(0, 10000)) {
    const result = trainingLogSchema.safeParse(value);
    if (!result.success) continue;
    const log = result.data;
    const key = `${log.date}:${log.exerciseId}`;
    if (!unique.has(key) || unique.get(key)!.updatedAt < log.updatedAt) unique.set(key, log);
  }
  return [...unique.values()].sort(
    (a, b) => b.date.localeCompare(a.date) || b.updatedAt.localeCompare(a.updatedAt),
  ).slice(0, 2000);
}
export function saveTrainingLog(logs: TrainingLog[], input: unknown) {
  const log = trainingLogSchema.parse(input);
  const remaining = logs.filter(
    (item) => !(item.date === log.date && item.exerciseId === log.exerciseId),
  );
  return restoreTrainingLogs([...remaining.slice(0, 1999), log]);
}
export function describeTrainingSet(set: TrainingLog['sets'][number], mode: TrainingLog['mode']) {
  return `${set.weightKg ? `${set.weightKg} kg` : 'Bodyweight / unloaded'} × ${set.amount} ${mode === 'seconds' ? 'sec' : 'reps'}${set.rir === null ? '' : ` · ${set.rir} reps in reserve`}`;
}
