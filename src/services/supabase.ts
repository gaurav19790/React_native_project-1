import 'react-native-url-polyfill/auto';
import AsyncStorage from './storage/device-storage';
import { createClient } from '@supabase/supabase-js';
import { isFoundationProbe, isSandboxUI, isStagingApp } from '../config/foundation-mode';
import { createTimedFetch } from './network';
import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../config/capabilities';
import { FIREBASE_ACCOUNTS } from '../features/account/account-mode';
import { aiToken } from './ai-token';
import { validateAIResponse } from './ai-response';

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
  const aiService = ['ai-coach', 'workout-assistant', 'vision-assistant', 'meal-plan', 'scan-allowance'].includes(name);
  if (aiService && !AI_ENABLED)
    throw new Error(AI_DISABLED_MESSAGE);
  if (aiService && FIREBASE_ACCOUNTS) {
    const endpoint = process.env.EXPO_PUBLIC_AI_ENDPOINT;
    const usbTest = __DEV__ && isStagingApp && endpoint === 'http://127.0.0.1:8787/ai';
    if (!endpoint || (!endpoint.startsWith('https://') && !usbTest)) throw new Error('AI setup is pending. Manual tools remain available.');
    const response = await fetch(endpoint, {
      method: 'POST', headers: { Authorization: `Bearer ${await aiToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ service: name, input: body }), signal: AbortSignal.timeout(55000),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error ?? 'AI is temporarily unavailable.');
    return validateAIResponse(name, body, result) as T;
  }
  if (!supabase) throw new Error('Connect your account to use this feature.');
  const { data, error } = await supabase.functions.invoke(name, { body, timeout: 60000 });
  if (error) {
    const response = 'context' in error ? error.context : null;
    const detail = response instanceof Response ? await response.json().catch(() => null) : null;
    throw new Error(detail?.error ?? 'The service is unavailable. Please try again.');
  }
  return data as T;
}
