import { useEffect } from 'react';
import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { isRunningInExpoGo } from 'expo';
import { isFoundationProbe } from '../../config/foundation-mode';

let started = false;
export function FirebaseFoundationProbe() {
  useEffect(() => {
    const config = Constants.expoConfig?.extra?.firebaseFoundation;
    if (!isFoundationProbe || started || Platform.OS !== 'android' || isRunningInExpoGo()) return;
    started = true;
    void import('../firebase/firebase-foundation').then(({ runFirebaseFoundationProbe }) =>
      runFirebaseFoundationProbe(config.projectId),
    ).then((result) => {
      console.info('GYMCOACH_FIREBASE_FOUNDATION_PASS', JSON.stringify(result));
    }).catch((error) => {
      console.error('GYMCOACH_FIREBASE_FOUNDATION_FAIL', String(error?.code ?? error?.message ?? 'Unknown probe error'));
    });
  }, []);
  return null;
}
