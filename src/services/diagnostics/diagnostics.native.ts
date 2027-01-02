import { isRunningInExpoGo } from 'expo';
import AsyncStorage from '../storage/device-storage';
import { isStagingApp } from '../../config/foundation-mode';
export const diagnosticsAvailable = !isRunningInExpoGo();
const key = 'gymcoach:diagnostics:consent:v1';
const sdk = () => import('@react-native-firebase/crashlytics');
export async function diagnosticsEnabled() { return (await AsyncStorage.getItem(key)) === 'true'; }
export async function initializeDiagnostics() {
  if (!diagnosticsAvailable || !(await diagnosticsEnabled())) return false;
  const api = await sdk();
  await api.setCrashlyticsCollectionEnabled(api.getCrashlytics(), true);
  return true;
}
export async function setDiagnosticsEnabled(enabled: boolean) {
  if (!diagnosticsAvailable) return;
  const api = await sdk();
  const client = api.getCrashlytics();
  if (enabled) {
    await api.deleteUnsentReports(client); // Do not upload reports cached before opt-in.
    await api.setCrashlyticsCollectionEnabled(client, true);
    try { await AsyncStorage.setItem(key, 'true'); }
    catch (error) { await api.setCrashlyticsCollectionEnabled(client, false); throw error; }
  } else {
    await api.setCrashlyticsCollectionEnabled(client, false);
    await api.deleteUnsentReports(client);
    await AsyncStorage.setItem(key, 'false');
  }
}
export async function runDiagnosticCrash() {
  if (!isStagingApp || !(await diagnosticsEnabled())) throw new Error('Diagnostic crash is only available in the opted-in test app.');
  const api = await sdk();
  api.crash(api.getCrashlytics());
}
