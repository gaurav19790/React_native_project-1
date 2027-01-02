import { z } from 'zod';
import { DEFAULT_PROFILE, INITIAL_STATE, getLocalDateKey, type AppState, type UserProfile } from '../data/default-profile';
import { ageFromBirthDate, profileSchema } from '../features/profile/profile';
import { restoreWeeklyFocus } from '../features/workouts/weekly-focus';
import { restoreWorkouts } from '../features/workouts/exercises';
import { restoreTrainingLogs } from '../features/workouts/training-log';
import { restoreWorkoutSessions } from '../features/workouts/workout-session';
import { savedMealSchema } from '../features/nutrition/nutrition';
import { restoreFormHistory } from '../features/form-tracking/form-history';

const date = z.string().refine((value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && getLocalDateKey(new Date(`${value}T12:00:00`)) === value);
const id = z.string().min(1).max(400);
const meal = z.object({
  id, name: z.string().trim().min(1).max(160), date,
  calories: z.number().finite().min(0).max(20000),
  protein: z.number().finite().min(0).max(10000).optional(),
  carbs: z.number().finite().min(0).max(30000).optional(),
  fat: z.number().finite().min(0).max(10000).optional(),
  mealGroup: z.enum(['Breakfast', 'Lunch', 'Dinner', 'Snack']).optional(),
  servings: z.number().finite().min(0.1).max(20).optional(),
  portion: z.string().max(200).optional(),
  source: z.enum(['manual', 'database', 'ai']).optional(),
  createdAt: z.string().datetime().optional(),
});
const weighIn = z.object({
  id, date, weightKg: z.number().finite().min(25).max(350),
  createdAt: z.string().datetime().optional(),
});
const summary = z.object({
  text: z.string().max(20000), profileKey: z.string().max(10000), createdAt: z.string().datetime(),
});
function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}
function rows<T>(value: unknown, schema: z.ZodType<T>): T[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}
function distinct<T extends { id: string }>(items: T[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

// Storage and older cloud snapshots are untrusted, even after JSON parsing.
// Recover valid fields/records individually rather than discarding an entire diary.
export function restoreState(raw: unknown): AppState {
  const source = record(raw);
  const savedProfile = record(source.profile);
  const profile = { ...DEFAULT_PROFILE };
  for (const key of Object.keys(profileSchema.shape) as (keyof UserProfile)[]) {
    const parsed = profileSchema.shape[key].safeParse(savedProfile[key]);
    if (parsed.success) (profile as unknown as Record<string, unknown>)[key] = parsed.data;
  }
  const age = ageFromBirthDate(profile.dateOfBirth);
  if (Number.isFinite(age) && age >= 18 && age <= 100) profile.age = age;
  const workouts = restoreWorkouts(source.savedWorkouts);
  const weights = distinct(rows(source.weighIns, weighIn)).sort((a, b) => a.date.localeCompare(b.date));
  const coachSummary = summary.safeParse(source.coachSummary);
  return {
    ...INITIAL_STATE,
    profile,
    savedWorkouts: workouts,
    weeklyFocus: restoreWeeklyFocus(source.weeklyFocus),
    activeWorkoutId: workouts.some((workout) => workout.id === source.activeWorkoutId)
      ? source.activeWorkoutId as string : null,
    trainingLogs: restoreTrainingLogs(source.trainingLogs),
    workoutSessions: restoreWorkoutSessions(source.workoutSessions),
    formHistory: restoreFormHistory(source.formHistory),
    completedExercises: [...new Set(rows(source.completedExercises, id))],
    completedWorkoutDays: [...new Set(rows(source.completedWorkoutDays, date))].sort(),
    meals: distinct(rows(source.meals, meal)),
    savedMeals: distinct(rows(source.savedMeals, savedMealSchema)).slice(0, 100),
    weighIns: weights.length ? weights : [{
      id: 'baseline', weightKg: profile.weightKg, date: getLocalDateKey(), createdAt: new Date().toISOString(),
    }],
    onboardingComplete: source.onboardingComplete === true &&
      profileSchema.shape.name.safeParse(savedProfile.name).success &&
      profileSchema.shape.dateOfBirth.safeParse(savedProfile.dateOfBirth).success &&
      profileSchema.shape.city.safeParse(savedProfile.city).success,
    challengeStartDate: date.safeParse(source.challengeStartDate).success
      ? source.challengeStartDate as string : null,
    challengeCheckIns: [...new Set(rows(source.challengeCheckIns, date))].sort(),
    ...(coachSummary.success ? { coachSummary: coachSummary.data } : {}),
  };
}
