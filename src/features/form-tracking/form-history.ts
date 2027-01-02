import { z } from 'zod';

export const FORM_HISTORY_LIMIT = 60;
const measurementSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('photo'), side: z.enum(['left', 'right']), angle: z.number().int().min(0).max(180) }),
  z.object({ kind: z.literal('video'), side: z.enum(['left', 'right']), reps: z.number().int().min(0).max(100),
    seconds: z.number().int().min(1).max(30), clear: z.number().int().min(0).max(240),
    expected: z.number().int().min(1).max(240) }),
]);
export type Measurement = z.infer<typeof measurementSchema>;
const schema = z
  .object({
    id: z.string().min(1).max(100),
    exerciseId: z.string().min(1).max(160),
    createdAt: z.string().datetime(),
    source: z.enum(['on-device', 'manual']),
    trackedReps: z.number().int().min(0).max(1000),
    reviewedReps: z.number().int().min(0).max(1000),
    independentlyCounted: z.boolean(),
    receivedFrames: z.number().int().min(0).max(200000),
    clearFrames: z.number().int().min(0).max(200000),
    durationSeconds: z.number().int().min(0).max(28800),
    formScore: z.null(),
    measurement: measurementSchema.optional(),
  })
  .refine(r => !r.measurement || (r.source === 'on-device' && !r.independentlyCounted &&
    (r.measurement.kind === 'photo' ? r.receivedFrames === 0 && r.reviewedReps === 0 && r.trackedReps === 0 :
      r.measurement.clear <= r.measurement.expected && r.trackedReps === r.measurement.reps &&
      r.receivedFrames === r.measurement.expected && r.clearFrames === r.measurement.clear)))
  .refine((r) => r.clearFrames <= r.receivedFrames, 'Invalid frame totals')
  .refine(
    (r) => r.source !== 'manual' || (r.receivedFrames === 0 && r.trackedReps === 0),
    'Manual data cannot pretend to be camera data',
  );
export type FormHistoryRecord = z.infer<typeof schema>;
export function measurementRecord(id: string, exerciseId: string, measurement: Measurement): FormHistoryRecord {
  const clip = measurement.kind === 'video' ? measurement : undefined;
  return schema.parse({
    id, exerciseId, measurement, createdAt: new Date().toISOString(), source: 'on-device',
    trackedReps: clip?.reps ?? 0, reviewedReps: 0, independentlyCounted: false,
    receivedFrames: clip?.expected ?? 0, clearFrames: clip?.clear ?? 0,
    durationSeconds: clip?.seconds ?? 0, formScore: null,
  });
}

export function compareMeasurements(a: Measurement, b: Measurement) {
  if (a.side !== b.side || a.kind !== b.kind) return null;
  if (a.kind === 'photo' && b.kind === 'photo') return { delta: b.angle - a.angle, unit: '°' };
  if (a.kind === 'video' && b.kind === 'video') return { delta: b.reps - a.reps, unit: ' estimated reps' };
  return null;
}
export function restoreFormHistory(value: unknown): FormHistoryRecord[] {
  if (!Array.isArray(value)) return [];
  const records = value.flatMap((row) => {
    const r = schema.safeParse(row);
    return r.success ? [r.data] : [];
  });
  return [...new Map(records.map((r) => [r.id, r])).values()]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, FORM_HISTORY_LIMIT);
}
export function addFormHistory(
  records: FormHistoryRecord[] | undefined,
  record: FormHistoryRecord,
) {
  return restoreFormHistory([
    schema.parse(record),
    ...(records ?? []).filter((r) => r.id !== record.id),
  ]);
}
export function frameCoverage(record: FormHistoryRecord) {
  return record.receivedFrames
    ? Math.round((100 * record.clearFrames) / record.receivedFrames)
    : null;
}
export function compareFormHistory(older: FormHistoryRecord, newer: FormHistoryRecord) {
  if (older.exerciseId !== newer.exerciseId)
    throw new Error('Choose two sessions of the same exercise.');
  const before = frameCoverage(older),
    after = frameCoverage(newer);
  return {
    reviewedRepsChange: newer.reviewedReps - older.reviewedReps,
    coverageChange: before === null || after === null ? null : after - before,
    olderCountDifference:
      older.independentlyCounted && older.source === 'on-device'
        ? older.trackedReps - older.reviewedReps
        : null,
    newerCountDifference:
      newer.independentlyCounted && newer.source === 'on-device'
        ? newer.trackedReps - newer.reviewedReps
        : null,
  };
}
