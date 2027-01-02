import Constants from 'expo-constants';
import AsyncStorage from '../services/storage/device-storage';
import { stagingControlsEnabled } from './foundation-policy';
import { setFitnessNetworkEnabled } from '../services/firebase/firebase-fitness';

export const stagingTestControlsAvailable = stagingControlsEnabled(
  Constants.expoConfig?.extra?.firebaseFoundation, process.env.EXPO_PUBLIC_STAGING_TEST_CONTROLS);
const key = 'gymcoach:test:database-offline:v1';
export async function testDatabaseOffline() {
  return stagingTestControlsAvailable && (await AsyncStorage.getItem(key)) === 'true';
}
export async function prepareStagingTestNetwork() {
  if (stagingTestControlsAvailable) await setFitnessNetworkEnabled(!(await testDatabaseOffline()));
}
export async function setTestDatabaseOffline(offline: boolean) {
  if (!stagingTestControlsAvailable) throw new Error('Test controls are restricted to the isolated staging app.');
  await setFitnessNetworkEnabled(!offline);
  try { await AsyncStorage.setItem(key, String(offline)); }
  catch (error) { await setFitnessNetworkEnabled(true); throw error; }
}
