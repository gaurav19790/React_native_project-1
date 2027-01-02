import type { MembershipStatus } from './membership';
export const FREE_ROUTINE_LIMIT = 3;
export const PLUS_ROUTINE_LIMIT = 50;
export const hasPremiumAccess = (status: MembershipStatus) => status === 'paid' || status === 'tester';
export const canUseNutritionTracking = hasPremiumAccess;
export const savedRoutineLimit = (status: MembershipStatus) =>
  hasPremiumAccess(status) ? PLUS_ROUTINE_LIMIT : FREE_ROUTINE_LIMIT;
export const canUseInsightRange = (status: MembershipStatus, days: number) =>
  days === 7 || (hasPremiumAccess(status) && (days === 30 || days === 90));
