import 'react-native-url-polyfill/auto';
import AsyncStorage from './device-storage';
import { createClient } from '@supabase/supabase-js';
import { isFoundationProbe } from './foundation-mode';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
export const cloudConfigured = !isFoundationProbe && Boolean(url && key);
export const supabase = cloudConfigured
  ? createClient(url!, key!, {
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
  if (!supabase) throw new Error('Connect your account to use this feature.');
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const response = 'context' in error ? error.context : null;
    const detail = response instanceof Response ? await response.json().catch(() => null) : null;
    throw new Error(detail?.error ?? 'The service is unavailable. Please try again.');
  }
  return data as T;
}
