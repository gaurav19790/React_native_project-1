import type { AnalyticsScreenName, UsageEvent } from './analytics-policy';
// Web analytics requires a separately configured GA web stream and consent flow.
export const analyticsAvailable = false;
export const initializeUsageAnalytics = async (): Promise<{ enabled: boolean; choice: boolean | null }> => ({ enabled: false, choice: null });
export const setUsageAnalytics = async (_enabled: boolean) => false;
export const recordUsage = async (_name: UsageEvent, _params: Record<string, unknown> = {}) => {};
export const recordScreen = async (_screen: AnalyticsScreenName) => {};
export const setAnalyticsAccountType = async (_value: 'unknown' | 'user' | 'tester') => {};
