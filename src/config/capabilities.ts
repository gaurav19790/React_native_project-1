import { aiFeatureEnabled } from '../../supabase/functions/_shared/ai-policy';
export { AI_DISABLED_MESSAGE } from '../../supabase/functions/_shared/ai-policy';
export const AI_ENABLED = aiFeatureEnabled(process.env.EXPO_PUBLIC_AI_ENABLED);
export const AI_PROVIDER_LABEL = process.env.EXPO_PUBLIC_ACCOUNT_BACKEND === 'firebase' ? 'Google Gemini' : 'OpenAI';
