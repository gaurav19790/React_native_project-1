// A failed network call must not permanently lock an active account.
// A confirmed cloud deletion stays locked even if deleting the identity needs a retry.
const confirmed = new Set<string>();
const inProgress = new Set<string>();

export const markAccountDeleting = (uid: string) => { confirmed.add(uid); };
export const accountIsDeleting = (uid?: string) =>
  Boolean(uid && (confirmed.has(uid) || inProgress.has(uid)));

export async function removeAccountFitness(uid: string, remove: () => Promise<void>) {
  if (inProgress.has(uid)) throw new Error('ACCOUNT_DELETION_PENDING');
  inProgress.add(uid);
  try {
    await remove();
    markAccountDeleting(uid);
  } finally {
    inProgress.delete(uid);
  }
}
