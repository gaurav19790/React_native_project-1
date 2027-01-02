import type { StoreMembership } from './store-billing-types';

export const checkoutPolicyUnavailable =
  'Purchases are temporarily unavailable because GymCoach’s Privacy Policy or Terms could not be loaded. No payment has been started. Please try again later or contact support.';

// The dashboard controls presentation; the app still owns account checks,
// verified access and the rule that restoring never requires new checkout.
export function createPaywallActions(deps: {
  legalReady: () => boolean;
  purchase: (packageId: string) => Promise<StoreMembership | null>;
  restore: () => Promise<StoreMembership>;
  refresh: () => Promise<void>;
  resolved: (membership: StoreMembership) => void;
}) {
  let pending = false;
  async function run<T>(action: () => Promise<T>) {
    if (pending) throw new Error('A store request is already in progress. Please wait.');
    pending = true;
    try { return await action(); }
    finally { pending = false; }
  }
  async function resolved(membership: StoreMembership) {
    // A UI refresh failure must not turn an already verified payment into a
    // purchase failure and encourage a second payment.
    await deps.refresh().catch(() => {});
    deps.resolved(membership);
  }
  return {
    purchase: (packageId: string) => run(async () => {
      if (!deps.legalReady()) throw new Error(checkoutPolicyUnavailable);
      const membership = await deps.purchase(packageId);
      if (!membership) return null; // User cancelled the store sheet.
      if (!membership.active)
        throw new Error('Purchase verification is pending. Use Restore purchases; do not buy again.');
      await resolved(membership);
      return membership;
    }),
    restore: () => run(async () => {
      const membership = await deps.restore();
      await resolved(membership);
      return membership;
    }),
  };
}
