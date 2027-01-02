export type MembershipStatus = 'unknown' | 'free' | 'paid' | 'tester';
export function membershipStatus(
  stripe: { status: string; current_period_end: string } | null,
  store: { active: boolean; expires_at: string | null } | null,
  now = Date.now(),
): MembershipStatus {
  const webPaid =
    stripe &&
    ['active', 'trialing'].includes(stripe.status) &&
    Date.parse(stripe.current_period_end) > now;
  const storePaid = store?.active && store.expires_at && Date.parse(store.expires_at) > now;
  return webPaid || storePaid ? 'paid' : 'free';
}
type Listener = (userId: string) => void;
const listeners = new Set<Listener>();
const pending = new Set<string>();
export function hasPendingMembership(userId?: string) {
  return Boolean(userId && pending.has(userId));
}
export function clearPendingMembership(userId: string) {
  pending.delete(userId);
}
export function membershipChanged(userId: string, purchasePending = false) {
  if (purchasePending) {
    if (pending.has(userId)) return;
    pending.add(userId);
  }
  listeners.forEach((listener) => listener(userId));
}
export function onMembershipChanged(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
