import { restoreState } from '../../state/state-recovery';
import type { AppState } from '../../data/default-profile';
export const MAX_FITNESS_PAYLOAD = 200000;
export class FitnessHistoryLimitError extends Error {}
export function encodeFitnessState(state: AppState) {
  const payload = JSON.stringify(restoreState(state));
  if (payload.length > MAX_FITNESS_PAYLOAD)
    throw new FitnessHistoryLimitError('Cloud history is full. This device keeps your changes. Export your data before removing older records.');
  return payload;
}
export function decodeFitnessState(data: Record<string, unknown> | null) {
  if (!data) return null;
  if (typeof data.payload !== 'string' || data.payload.length > MAX_FITNESS_PAYLOAD ||
    !Number.isSafeInteger(data.revision) || Number(data.revision) < 1)
    throw new Error('Cloud snapshot is invalid. Your device copy is kept. Contact support.');
  return { state: restoreState(JSON.parse(data.payload)), revision: Number(data.revision) };
}
