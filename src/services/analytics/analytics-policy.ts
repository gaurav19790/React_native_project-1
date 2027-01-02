export const analyticsScreens = ['Welcome', 'SignIn', 'Onboarding', 'Today', 'Workout', 'Food', 'Progress', 'Profile', 'WorkoutBuilder', 'ExerciseGuide', 'WorkoutLog', 'WorkoutDiary', 'RepCounter', 'Membership', 'FormStudio', 'FormChecker', 'Account'] as const;
export type AnalyticsScreenName = typeof analyticsScreens[number];
export type UsageEvent = 'login' | 'logout' | 'sign_up' | 'app_foreground' | 'usage_background' | 'workout_completed' | 'onboarding_complete';
const events = new Set<UsageEvent>(['login', 'logout', 'sign_up', 'app_foreground', 'usage_background', 'workout_completed', 'onboarding_complete']);
// Deliberately reject all free text, identifiers and fitness measurements.
export function analyticsPayload(name: string, params: Record<string, unknown> = {}) {
  if (!events.has(name as UsageEvent)) return null;
  const safe: Record<string, string | number> = {};
  if (['login', 'sign_up'].includes(name) && ['google', 'password'].includes(String(params.method))) safe.method = String(params.method);
  if (name === 'usage_background' && typeof params.active_ms === 'number' && Number.isFinite(params.active_ms) && params.active_ms >= 0)
    safe.active_ms = Math.min(Math.round(params.active_ms), 86400000);
  return { name: name as UsageEvent, params: safe };
}
