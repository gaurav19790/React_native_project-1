import 'react-native-url-polyfill/auto';
import AsyncStorage from './device-storage';
import { createClient } from '@supabase/supabase-js';
import { isFoundationProbe, isSandboxUI } from './foundation-mode';
import { createTimedFetch } from './network';
import { AI_ENABLED, AI_DISABLED_MESSAGE } from './capabilities';
import { FIREBASE_ACCOUNTS } from './account-mode';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const cloudConfigured = !FIREBASE_ACCOUNTS && !isFoundationProbe && !isSandboxUI && Boolean(url && key);
export const supabase = cloudConfigured
  ? createClient(url!, key!, {
      global: { fetch: createTimedFetch() },
      db: { timeout: 15000 },
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        flowType: 'pkce',
        detectSessionInUrl: false,
      },
    })
  : null;

export async function callService<T>(name: string, body: Record<string, unknown>): Promise<T> {
  if (['ai-coach', 'workout-assistant', 'vision-assistant'].includes(name) && !AI_ENABLED)
    throw new Error(AI_DISABLED_MESSAGE);
  if (!supabase) throw new Error('Connect your account to use this feature.');
  const { data, error } = await supabase.functions.invoke(name, { body, timeout: 60000 });
  if (error) {
    const response = 'context' in error ? error.context : null;
    const detail = response instanceof Response ? await response.json().catch(() => null) : null;
    throw new Error(detail?.error ?? 'The service is unavailable. Please try again.');
  }
  return data as T;
}
