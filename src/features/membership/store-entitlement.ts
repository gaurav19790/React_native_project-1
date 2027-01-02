import type { StoreMembership } from './store-billing-types';
type Info = { entitlements?: { verification?: string; active?: Record<string, {
  isActive?: boolean; expirationDate?: string | null; willRenew?: boolean; verification?: string;
}> } };
const verified = (value?: string) => value === 'VERIFIED' || value === 'VERIFIED_ON_DEVICE';
export function verifiedStoreMembership(raw: unknown, now = Date.now()): StoreMembership {
  const info = raw as Info | null;
  if (!info?.entitlements?.active || !verified(info.entitlements.verification))
    throw new Error('Store response is not verified yet. Ads stay paused; try refreshing membership.');
  const entitlement = info.entitlements.active.coach_plus;
  if (!entitlement) return { active: false, expires_at: null, will_renew: false, provider: 'store' };
  if (!verified(entitlement.verification) || entitlement.isActive !== true ||
    !entitlement.expirationDate || !Number.isFinite(Date.parse(entitlement.expirationDate)) ||
    Date.parse(entitlement.expirationDate) <= now)
    throw new Error('Store entitlement needs verification. Ads stay paused; do not buy again.');
  return { active: true, expires_at: entitlement.expirationDate,
    will_renew: entitlement.willRenew === true, provider: 'store' };
}
