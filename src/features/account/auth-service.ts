import { isRunningInExpoGo } from 'expo';
import { Platform } from 'react-native';
import { authRedirect, readAuthCallback } from './auth-callback';
import { supabase } from '../../services/supabase';

export function getAuthRedirect() {
  return authRedirect(Platform.OS, Platform.OS === 'web' ? window.location.origin : undefined);
}
const exchanges = new Map<string, Promise<void>>();
export async function finishAuthCallback(url: string): Promise<boolean> {
  const callback = readAuthCallback(url, getAuthRedirect());
  if (!callback) return false;
  try {
    if ('error' in callback) throw new Error(callback.error);
    if (!supabase) throw new Error('Account services are not configured.');
    let exchange = exchanges.get(callback.code);
    if (!exchange) {
      if (exchanges.size >= 32) exchanges.delete(exchanges.keys().next().value!);
      exchange = (async () => {
        const { error } = await supabase!.auth.exchangeCodeForSession(callback.code);
        if (error) throw new Error('This sign-in link expired or was opened on a different device. Sign in again or enter the code from your email.');
      })();
      exchanges.set(callback.code, exchange);
    }
    await exchange;
    return true;
  } finally {
    if (Platform.OS === 'web') {
      const clean = new URL(window.location.href);
      for (const name of ['code', 'error', 'error_code', 'error_description', 'auth_callback']) clean.searchParams.delete(name);
      clean.hash = '';
      window.history.replaceState(null, '', clean.pathname + clean.search);
    }
  }
}

export async function signInWithGoogle() {
  if (!supabase) throw new Error('Account services are not configured.');
  if (Platform.OS !== 'web' && isRunningInExpoGo())
    throw new Error('Google sign-in needs the installed GymCoach app. You can use email or the local demo in Expo Go.');
  const settings = await fetch(`${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
    headers: { apikey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY! },
    signal: AbortSignal.timeout(12000),
  });
  if (!settings.ok) throw new Error('Could not check Google sign-in. Try again or use email.');
  const availability = await settings.json();
  if (availability.external?.google !== true)
    throw new Error('Google sign-in is still being configured. You can sign in or create an account with email.');
  const redirectTo = getAuthRedirect();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google', options: { redirectTo, skipBrowserRedirect: true, queryParams: { prompt: 'select_account' } },
  });
  if (error) throw error;
  if (!data.url) throw new Error('Could not start Google sign-in.');
  if (Platform.OS === 'web') {
    window.location.assign(data.url);
    return;
  }
  const browser = await import('expo-web-browser');
  const result = await browser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type === 'success') {
    if (!(await finishAuthCallback(result.url))) throw new Error('The sign-in callback was invalid. Try again.');
  } else if (result.type === 'cancel' || result.type === 'dismiss') {
    throw new Error('Google sign-in canceled.');
  }
}
