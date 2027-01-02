import type { MembershipStatus } from '../membership/membership';

export function mayRequestAds(status: MembershipStatus, consent: boolean, active: boolean) {
  return status === 'free' && consent && active;
}
export function shouldUseTestAds(development: boolean, setting?: string) {
  return development || setting !== 'false';
}
export const REWARDED_AD_FREE_MS = 30 * 60 * 1000;
export function earnedAdFreeUntil(status: MembershipStatus, owner: string, currentOwner: string, now: number) {
  return status === 'free' && owner === currentOwner && Number.isFinite(now)
    ? now + REWARDED_AD_FREE_MS : 0;
}
export function restoreAdFreeUntil(raw: string | null, now: number) {
  const until = Number(raw);
  return Number.isFinite(until) && until > now && until <= now + REWARDED_AD_FREE_MS ? until : 0;
}
export type AdLedger = {
  completions: number;
  lastCompletedDay: string;
  lastShownAt: number;
  day: string;
  shown: number;
};
export const emptyAdLedger: AdLedger = {
  completions: 0,
  lastCompletedDay: '',
  lastShownAt: 0,
  day: '',
  shown: 0,
};
export function restoreAdLedger(value: unknown): AdLedger {
  const v = value as Partial<AdLedger> | null;
  if (
    !v ||
    !Number.isSafeInteger(v.completions) ||
    v.completions! < 0 ||
    !Number.isFinite(v.lastShownAt) ||
    v.lastShownAt! < 0 ||
    !Number.isSafeInteger(v.shown) ||
    v.shown! < 0 ||
    typeof v.day !== 'string' ||
    typeof v.lastCompletedDay !== 'string'
  )
    return { ...emptyAdLedger };
  return v as AdLedger;
}
export function recordAdCompletion(ledger: AdLedger, day: string): AdLedger {
  if (ledger.lastCompletedDay === day) return ledger;
  return { ...ledger, completions: ledger.completions + 1, lastCompletedDay: day };
}
export function canShowWorkoutAd(
  ledger: AdLedger,
  day: string,
  now: number,
  sessionStartedAt: number,
) {
  return (
    ledger.completions >= 2 &&
    now >= sessionStartedAt + 600000 &&
    now >= ledger.lastShownAt + 600000 &&
    (ledger.day !== day || ledger.shown < 1)
  );
}
export function recordAdShown(ledger: AdLedger, day: string, now: number): AdLedger {
  return { ...ledger, lastShownAt: now, day, shown: ledger.day === day ? ledger.shown + 1 : 1 };
}
