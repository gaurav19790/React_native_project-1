import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';

let started = false;
export function FirebaseFoundationProbe() {
  useEffect(() => {
    const config = Constants.expoConfig?.extra?.firebaseFoundation;
    if (!config?.probe || started || config.environment !== 'staging' || Platform.OS !== 'android' || isRunningInExpoGo()) return;
    started = true;
    void import('../lib/firebase-foundation').then(({ runFirebaseFoundationProbe }) =>
      runFirebaseFoundationProbe(config.projectId),
    ).then((result) => {
      console.info('GYMCOACH_FIREBASE_FOUNDATION_PASS', JSON.stringify(result));
    }).catch((error) => {
      console.error('GYMCOACH_FIREBASE_FOUNDATION_FAIL', String(error?.code ?? error?.message ?? 'Unknown probe error'));
    });
  }, []);
  return null;
}
