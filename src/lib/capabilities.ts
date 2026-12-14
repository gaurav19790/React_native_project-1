import { aiFeatureEnabled } from '../../supabase/functions/_shared/ai-policy';
export { AI_DISABLED_MESSAGE } from '../../supabase/functions/_shared/ai-policy';
export const AI_ENABLED = aiFeatureEnabled(process.env.EXPO_PUBLIC_AI_ENABLED);
