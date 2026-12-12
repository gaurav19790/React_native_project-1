const deleting = new Set<string>();
export const markAccountDeleting = (uid: string) => { deleting.add(uid); };
export const accountIsDeleting = (uid?: string) => Boolean(uid && deleting.has(uid));
