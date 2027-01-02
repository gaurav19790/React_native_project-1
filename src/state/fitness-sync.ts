import type { AppState } from '../data/default-profile';
import type { CloudFitnessState } from '../features/account/account-types';
import { restoreState } from './state-recovery';
export type FitnessSnapshot = { state: AppState; revision: number; dirty: boolean };
export function reconcileFitnessSnapshot(local: FitnessSnapshot, remote: CloudFitnessState | null) {
  if (!remote) return { snapshot: local, conflict: false };
  if (!Number.isSafeInteger(remote.revision) || remote.revision < 1) throw new Error('Invalid cloud revision.');
  if (local.dirty || local.revision > remote.revision)
    return { snapshot: local, conflict: local.revision !== remote.revision };
  return { snapshot: { state: restoreState(remote.state), revision: remote.revision, dirty: false }, conflict: false };
}
