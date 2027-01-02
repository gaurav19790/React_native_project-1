import { isRunningInExpoGo } from 'expo';
import { getApp } from '@react-native-firebase/app';
import { isStagingApp } from '../../config/foundation-mode';
let initialization: Promise<void> | undefined;
export function prepareAppIntegrity() {
  if (process.env.EXPO_PUBLIC_APPCHECK_ENABLED !== 'true' || isRunningInExpoGo()) return Promise.resolve();
  return initialization ??= (async () => {
    const { ReactNativeFirebaseAppCheckProvider, initializeAppCheck } = await import('@react-native-firebase/app-check');
    const provider = new ReactNativeFirebaseAppCheckProvider();
    provider.configure({ android: { provider: isStagingApp ? 'debug' : 'playIntegrity' },
      apple: { provider: isStagingApp ? 'debug' : 'appAttestWithDeviceCheckFallback' } });
    await initializeAppCheck(getApp(), { provider, isTokenAutoRefreshEnabled: true });
  })();
}
