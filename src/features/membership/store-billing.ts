import type { StoreMembership, StorePlan } from './store-billing-types';
import type { PurchasesOffering } from 'react-native-purchases';
export const isStoreTestMode = false;
export async function initializeStore(): Promise<void> {}
export async function loadStoreOffering(_userId: string): Promise<PurchasesOffering> {
  throw new Error('Store purchases require an Android or iOS build.');
}

export async function loadStorePlans(_userId: string): Promise<StorePlan[]> {
  throw new Error('Store purchases require an Android or iOS build.');
}
export async function purchaseStorePlan(
  _userId: string,
  _packageId: string,
): Promise<StoreMembership | null> {
  throw new Error('Store purchases require an Android or iOS build.');
}
export async function restoreStorePurchases(_userId: string): Promise<StoreMembership> {
  throw new Error('Store purchases require an Android or iOS build.');
}
export async function syncStoreMembership(_userId: string): Promise<StoreMembership | null> {
  return null;
}
export async function manageStoreSubscription(_userId: string): Promise<void> {
  throw new Error('Manage this subscription on the device where it was purchased.');
}
export async function disconnectStore(): Promise<void> {}
