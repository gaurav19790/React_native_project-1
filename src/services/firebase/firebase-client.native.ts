import Constants from 'expo-constants';
import { getApp } from '@react-native-firebase/app';
export function firebaseApp() {
  const app = getApp();
  const expected = Constants.expoConfig?.extra?.firebaseAccount?.projectId;
  if (!expected || app.options.projectId !== expected) throw new Error('Firebase project mismatch.');
  return app;
}
