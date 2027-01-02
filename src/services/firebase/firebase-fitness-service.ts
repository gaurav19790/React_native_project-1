import type { AppState } from '../../data/default-profile';
import type { AccountUser } from '../../features/account/account-types';
import { encodeFitnessState, decodeFitnessState } from './firebase-fitness-model';
type Data = Record<string, unknown>;
export type DocumentTransaction = {
  get: (path: string) => Promise<Data | null>;
  set: (path: string, data: Data) => void;
  delete: (path: string) => void;
};
export type FitnessDatabase = {
  read: (path: string) => Promise<Data | null>;
  transaction: <T>(action: (tx: DocumentTransaction) => Promise<T>) => Promise<T>;
  timestamp: () => unknown;
};
export function createFirebaseFitnessService(db: FitnessDatabase, currentUser: () => Promise<AccountUser | null>) {
  const paths = (uid: string) => ({ account: `accounts/${uid}`, fitness: `accounts/${uid}/fitness/current` });
  const assertOwner = async (uid: string) => {
    const user = await currentUser();
    if (!user || user.id !== uid || !user.emailVerified) throw new Error('Confirm your account before syncing.');
  };
  const ensureAccount = async (uid: string, allowDeleting = false) => {
    await assertOwner(uid);
    const p = paths(uid);
    await db.transaction(async (tx) => {
      const account = await tx.get(p.account);
      if (!account) tx.set(p.account, { ownerUid: uid, status: 'active', createdAt: db.timestamp() });
      else if (account.status === 'deleting' && !allowDeleting) throw new Error('ACCOUNT_DELETION_PENDING');
    });
  };
  return {
    async load(uid: string) {
      await ensureAccount(uid);
      return decodeFitnessState(await db.read(paths(uid).fitness));
    },
    async save(uid: string, state: AppState, expectedRevision: number) {
      await assertOwner(uid);
      const payload = encodeFitnessState(state);
      const p = paths(uid);
      return db.transaction(async (tx) => {
        const account = await tx.get(p.account);
        const current = await tx.get(p.fitness);
        if (account?.status !== 'active') throw new Error('ACCOUNT_DELETION_PENDING');
        const revision = current ? Number(current.revision) : 0;
        if (revision !== expectedRevision) throw new Error('SYNC_CONFLICT');
        const next = revision + 1;
        tx.set(p.fitness, { ownerUid: uid, payload, schemaVersion: 1, revision: next, updatedAt: db.timestamp() });
        return next;
      });
    },
    async remove(uid: string) {
      await ensureAccount(uid, true);
      const p = paths(uid);
      await db.transaction(async (tx) => {
        const account = await tx.get(p.account);
        if (!account) throw new Error('Account metadata is missing.');
        if (account.status === 'active') tx.set(p.account, { ...account, status: 'deleting', deletionAt: db.timestamp() });
        tx.delete(p.fitness);
      });
    },
  };
}
