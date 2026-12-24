import type { MembershipStatus } from './membership';
export const FREE_ROUTINE_LIMIT = 3;
export const PLUS_ROUTINE_LIMIT = 50;
export const savedRoutineLimit = (status: MembershipStatus) =>
  status === 'paid' ? PLUS_ROUTINE_LIMIT : FREE_ROUTINE_LIMIT;
export const canUseInsightRange = (status: MembershipStatus, days: number) =>
  days === 7 || (status === 'paid' && (days === 30 || days === 90));
