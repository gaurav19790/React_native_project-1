import { isRunningInExpoGo } from 'expo';
import storage from '../storage/device-storage';
import { firebaseApp } from '../firebase/firebase-client.native';
import { isFoundationProbe, isSandboxUI, isStagingApp } from '../../config/foundation-mode';
import { analyticsPayload, analyticsScreens, type AnalyticsScreenName, type UsageEvent } from './analytics-policy';
import { createAnalyticsConsentController } from './analytics-consent';
export const analyticsAvailable = !isRunningInExpoGo() && !isFoundationProbe && !isSandboxUI;
const key = 'gymcoach:usage-analytics-consent:v1';
let allowed = false;
let accountType: 'unknown' | 'user' | 'tester' = 'unknown';
let queue: Promise<unknown> = Promise.resolve();
const sdk = () => import('@react-native-firebase/analytics');
function serial<T>(action: () => Promise<T>): Promise<T> {
  const next = queue.then(action, action); queue = next.catch(() => {}); return next;
}
function configureUsageAnalytics(enabled: boolean, persistChoice: boolean) {
  // Immediately stop JS events while a change is pending, including opt-out.
  allowed = false;
  return serial(async () => {
    if (!analyticsAvailable) return false;
    const api = await sdk(); const client = api.getAnalytics(firebaseApp());
    await api.setAnalyticsCollectionEnabled(client, false);
    if (!enabled) {
      await api.setConsent(client, { analytics_storage: false, ad_storage: false, ad_user_data: false, ad_personalization: false });
      if (persistChoice) {
        await api.resetAnalyticsData(client);
        await storage.setItem(key, 'false');
      }
      return false;
    }
    try {
      if (persistChoice) await storage.setItem(key, 'true');
      await api.setConsent(client, { analytics_storage: true, ad_storage: false, ad_user_data: false, ad_personalization: false });
      await api.setUserId(client, null);
      await api.setSessionTimeoutDuration(client, 30 * 60 * 1000);
      await api.setAnalyticsCollectionEnabled(client, true);
      await api.setUserId(client, null);
      await api.setUserProperty(client, 'app_environment', isStagingApp ? 'staging' : 'production');
      await api.setUserProperty(client, 'account_type', accountType);
      allowed = true;
      return true;
    } catch (e) {
      await api.setAnalyticsCollectionEnabled(client, false).catch(() => {});
      throw e;
    }
  });
}
const consentController = createAnalyticsConsentController({
  read: () => storage.getItem(key),
  configure: configureUsageAnalytics,
});
export const setUsageAnalytics = (enabled: boolean) => consentController.choose(enabled);
export const initializeUsageAnalytics = () => analyticsAvailable
  ? consentController.restore()
  : Promise.resolve({ enabled: false, choice: null });
export function setAnalyticsAccountType(value: 'unknown' | 'user' | 'tester') {
  accountType = value;
  if (!allowed) return Promise.resolve();
  return serial(async () => {
    if (!allowed) return;
    const api = await sdk();
    await api.setUserProperty(api.getAnalytics(firebaseApp()), 'account_type', value);
  }).catch(() => {});
}
export function recordUsage(name: UsageEvent, params: Record<string, unknown> = {}) {
  if (!allowed) return Promise.resolve();
  const payload = analyticsPayload(name, params);
  if (!payload) return Promise.resolve();
  return serial(async () => {
    if (!allowed) return;
    const api = await sdk(); const client = api.getAnalytics(firebaseApp());
    if (payload.name === 'login') await api.logLogin(client, { method: String(payload.params.method ?? 'password') });
    else if (payload.name === 'sign_up') await api.logSignUp(client, { method: String(payload.params.method ?? 'password') });
    else await api.logEvent(client, payload.name, payload.params);
  }).catch(() => {}); // Analytics never blocks login, saving or navigation.
}
export function recordScreen(screen: AnalyticsScreenName) {
  if (!allowed || !analyticsScreens.includes(screen)) return Promise.resolve();
  return serial(async () => {
    if (!allowed) return;
    const api = await sdk(); await api.logScreenView(api.getAnalytics(firebaseApp()), { screen_name: screen, screen_class: 'GymCoachScreen' });
  }).catch(() => {});
}
