import { RELEASE_FEATURES } from '../../config/release-features';
import { isRunningInExpoGo } from 'expo';
import { Linking, Platform } from 'react-native';
import type { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';
import { callService, supabase } from '../../services/supabase';
import type { StoreMembership, StorePlan } from './store-billing-types';
import { revenueCatApiKey } from './revenuecat-config';
import { clearPendingMembership, membershipChanged } from './membership';
import { isFoundationProbe, isSandboxUI, isStagingApp } from '../../config/foundation-mode';
import { FIREBASE_ACCOUNTS } from '../account/account-mode';
import { currentAccount } from '../account/account-auth';
import { verifiedStoreMembership } from './store-entitlement';

const useTestStore = process.env.EXPO_PUBLIC_REVENUECAT_USE_TEST_STORE === 'true';
export const isStoreTestMode = __DEV__ && useTestStore;
const configuration = {
  platform: Platform.OS,
  development: __DEV__,
  useTestStore,
  testApiKey: __DEV__ ? process.env.EXPO_PUBLIC_REVENUECAT_TEST_API_KEY : undefined,
  androidApiKey: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY,
  iosApiKey: process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY,
};
let configured = false;
let queue: Promise<unknown> = Promise.resolve();
let packages: PurchasesPackage[] = [];

// Serialize identity changes and store sheets, including sign-out during a purchase.
function exclusive<T>(action: () => Promise<T>): Promise<T> {
  const next = queue.then(action, action);
  queue = next.catch(() => {});
  return next;
}
async function assertUser(userId: string) {
  if (FIREBASE_ACCOUNTS) {
    const user = await currentAccount();
    if (!user?.emailVerified || user.id !== userId) throw new Error('Your account changed. Sign in and try again.');
    return;
  }
  const session = await supabase?.auth.getSession();
  if (!session?.data.session || session.data.session.user.id !== userId)
    throw new Error('Your account changed. Sign in and try again.');
}
async function configuredSdk(userId?: string) {
  if (isFoundationProbe || isSandboxUI || isStagingApp) throw new Error('Purchases are disabled in the isolated Android test app.');
  if (isRunningInExpoGo())
    throw new Error('Purchases require an installed development or release build, not Expo Go.');
  const apiKey = revenueCatApiKey(configuration);
  if (!apiKey) throw new Error('Store payments are not configured yet.');
  const { default: sdk, LOG_LEVEL } = await import('react-native-purchases');
  if (!configured) {
    await sdk.setLogLevel(__DEV__ ? LOG_LEVEL.VERBOSE : LOG_LEVEL.WARN);
    sdk.configure({ apiKey, appUserID: userId,
      entitlementVerificationMode: sdk.ENTITLEMENT_VERIFICATION_MODE.INFORMATIONAL });
    configured = true;
  } else if (userId && (await sdk.getAppUserID()) !== userId) {
    packages = [];
    await sdk.logIn(userId);
  }
  return sdk;
}
async function sdkFor(userId: string) {
  await assertUser(userId);
  const sdk = await configuredSdk(userId);
  await assertUser(userId);
  return sdk;
}
export function initializeStore(): Promise<void> {
  if (isFoundationProbe || isSandboxUI || isStagingApp) return Promise.resolve();
  // Initialization can register the SDK before account setup. Purchases still
  // require a verified app account and verified membership before granting access.
  if (!configuration.testApiKey && !configuration.androidApiKey && !configuration.iosApiKey)
    return Promise.resolve();
  if (isRunningInExpoGo()) return Promise.resolve();
  return exclusive(async () => {
    await configuredSdk();
  });
}
async function verify(userId: string) {
  await assertUser(userId);
  if (FIREBASE_ACCOUNTS) {
    const sdk = await sdkFor(userId);
    const result = verifiedStoreMembership(await sdk.getCustomerInfo());
    await assertUser(userId);
    if (result.active) clearPendingMembership(userId);
    return result;
  }
  // The backend retrieves RevenueCat directly; client entitlement flags never grant AI quota.
  const result = await callService<StoreMembership>('revenuecat-sync', {});
  await assertUser(userId);
  if (result.active) clearPendingMembership(userId);
  return result;
}
export function loadStoreOffering(userId: string): Promise<PurchasesOffering> {
  if (!RELEASE_FEATURES.newPurchases) return Promise.reject(new Error('New subscriptions are not available in this release.'));
  return exclusive(async () => {
    const sdk = await sdkFor(userId);
    const offering = (await sdk.getOfferings()).current;
    if (!offering || (!offering.monthly && !offering.annual))
      throw new Error('No monthly or annual store plans are available yet.');
    packages = offering?.availablePackages ?? [];
    await assertUser(userId);
    return offering;
  });
}
export async function loadStorePlans(userId: string): Promise<StorePlan[]> {
  if (!RELEASE_FEATURES.newPurchases) return [];
  const offering = await loadStoreOffering(userId);
  const plans: StorePlan[] = [];
  for (const [plan, pkg] of [['monthly', offering.monthly], ['annual', offering.annual]] as const)
    if (pkg) plans.push({ plan, packageId: pkg.identifier, price: pkg.product.priceString });
  return plans;
}
export function purchaseStorePlan(
  userId: string,
  packageId: string,
): Promise<StoreMembership | null> {
  if (!RELEASE_FEATURES.newPurchases) return Promise.reject(new Error('New subscriptions are not available in this release.'));
  return exclusive(async () => {
    const sdk = await sdkFor(userId);
    const existing = await verify(userId);
    if (existing.active)
      throw new Error('Coach Plus is already active. Manage your subscription instead.');
    const pkg = packages.find((p) => p.identifier === packageId);
    if (!pkg) throw new Error('Reload membership options and try again.');
    try {
      await sdk.purchasePackage(pkg);
      membershipChanged(userId, true);
    } catch (e) {
      if (e && typeof e === 'object' && 'userCancelled' in e && e.userCancelled) return null;
      throw e;
    }
    try {
      const result = await verify(userId);
      if (!result.active) throw new Error('Entitlement not active yet.');
      return result;
    } catch {
      throw new Error(
        'The store completed your purchase, but membership verification is pending. Use Restore purchases or Sync & refresh; do not buy again.',
      );
    }
  });
}
export function restoreStorePurchases(userId: string): Promise<StoreMembership> {
  return exclusive(async () => {
    const sdk = await sdkFor(userId);
    await sdk.restorePurchases();
    membershipChanged(userId);
    return verify(userId);
  });
}
export function syncStoreMembership(userId: string): Promise<StoreMembership | null> {
  if (isFoundationProbe || isSandboxUI || isStagingApp) return Promise.resolve(null);
  if (isRunningInExpoGo())
    return Promise.resolve(null);
  if (!useTestStore && !configuration.androidApiKey && !configuration.iosApiKey)
    return Promise.resolve(null);
  return exclusive(async () => {
    const sdk = await sdkFor(userId);
    const info = await sdk.getCustomerInfo();
    const result = await verify(userId);
    if (info.entitlements.active.coach_plus && !result.active) {
      membershipChanged(userId, true);
      throw new Error('Store membership verification is pending. Ads remain paused.');
    }
    if (!info.entitlements.active.coach_plus && !result.active) clearPendingMembership(userId);
    return result;
  });
}
export function manageStoreSubscription(userId: string): Promise<void> {
  return exclusive(async () => {
    await assertUser(userId);
    if (isStoreTestMode)
      throw new Error(
        'Test Store purchases are simulated. Manage test subscriptions in your RevenueCat dashboard.',
      );
    const membership = await verify(userId).catch(() => null);
    if (membership?.provider === 'stripe') {
      const portal = await callService<{ url: string }>('billing', { action: 'portal' });
      await Linking.openURL(portal.url);
      return;
    }
    // Cancellation must remain reachable when RevenueCat or our backend is down.
    const info = await sdkFor(userId)
      .then((sdk) => sdk.getCustomerInfo())
      .catch(() => null);
    await assertUser(userId);
    await Linking.openURL(
      info?.managementURL ??
        (Platform.OS === 'android'
          ? 'https://play.google.com/store/account/subscriptions'
          : 'https://apps.apple.com/account/subscriptions'),
    );
  });
}
export function disconnectStore(): Promise<void> {
  return exclusive(async () => {
    packages = [];
    // A newer sign-in may already have happened while a store sheet was open.
    if (FIREBASE_ACCOUNTS) {
      if (await currentAccount() || !configured) return;
    } else {
      const session = await supabase?.auth.getSession();
      if (session?.data.session || !configured) return;
    }
    const { default: sdk } = await import('react-native-purchases');
    if (!(await sdk.isAnonymous())) await sdk.logOut();
  });
}
