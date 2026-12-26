import { z } from 'zod';

export const FORM_HISTORY_LIMIT = 60;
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
  })
  .refine((r) => r.clearFrames <= r.receivedFrames, 'Invalid frame totals')
  .refine(
    (r) => r.source !== 'manual' || (r.receivedFrames === 0 && r.trackedReps === 0),
    'Manual data cannot pretend to be camera data',
  );
export type FormHistoryRecord = z.infer<typeof schema>;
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
