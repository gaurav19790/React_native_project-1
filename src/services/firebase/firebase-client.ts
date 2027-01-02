import Constants from 'expo-constants';
import { getApps, initializeApp } from 'firebase/app';
export function firebaseApp() {
  const settings = Constants.expoConfig?.extra?.firebaseAccount;
  const config = settings?.web;
  if (!config?.apiKey || config.projectId !== settings.projectId) throw new Error('Firebase account configuration is unavailable.');
  const app = getApps().find((item) => item.name === '[DEFAULT]') ?? initializeApp(config);
  if (app.options.projectId !== config.projectId) throw new Error('Firebase project mismatch.');
  return app;
}
