import type { WeeklyFocus } from '../features/workouts/weekly-focus';
import type { SavedWorkout } from '../features/workouts/exercises';
import type { TrainingLog } from '../features/workouts/training-log';
import type { WorkoutSession } from '../features/workouts/workout-session';
import type { SavedMeal } from '../features/nutrition/nutrition';
import type { FormHistoryRecord } from '../features/form-tracking/form-history';
import { goalStrategy } from '../features/profile/fitness-goals';

export type FitnessGoal = 'cutting' | 'bulking' | 'lean_muscle' | 'normal';
export type DietPreference = 'vegetarian' | 'omnivore';

export type UserProfile = {
  name: string;
  dateOfBirth: string;
  city: string;
  goalDescription: string;
  healthNotes: string;
  aiConsent: boolean;
  age: number;
  gender: 'male' | 'female';
  heightCm: number;
  weightKg: number;
  targetWeightKg: number;
  fitnessGoal: FitnessGoal;
  experienceLevel: 'beginner' | 'intermediate' | 'advanced';
  workoutLocation: 'gym' | 'home' | 'both';
  workoutDaysPerWeek: number;
  sessionDurationMinutes: number;
  dietPreference: DietPreference;
  foodAllergies: string[];
  activityLevel: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  country: string;
  availableEquipment: string[];
};

export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DEFAULT_PROFILE: UserProfile = {
  name: '',
  dateOfBirth: '',
  city: '',
  goalDescription: '',
  healthNotes: '',
  aiConsent: false,
  age: 25,
  gender: 'male',
  heightCm: 175,
  weightKg: 75,
  targetWeightKg: 75,
  fitnessGoal: 'normal',
  experienceLevel: 'beginner',
  workoutLocation: 'gym',
  workoutDaysPerWeek: 3,
  sessionDurationMinutes: 30,
  dietPreference: 'vegetarian',
  foodAllergies: [],
  activityLevel: 'moderately_active',
  country: 'India',
  availableEquipment: ['dumbbells', 'barbell', 'cable_machine', 'treadmill'],
};

export type LoggedMeal = {
  mealGroup?: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  servings?: number;
  portion?: string;
  source?: 'manual' | 'database' | 'ai';
  id: string;
  name: string;
  calories: number;
  protein?: number;
  carbs?: number;
  fat?: number;
  date: string;
  createdAt?: string;
};
export type WeighIn = { id: string; weightKg: number; date: string; createdAt?: string };
export type AppState = {
  formHistory?: FormHistoryRecord[];
  trainingLogs: TrainingLog[];
  workoutSessions: WorkoutSession[];
  savedWorkouts: SavedWorkout[];
  activeWorkoutId: string | null;
  weeklyFocus?: WeeklyFocus;
  coachSummary?: { text: string; profileKey: string; createdAt: string };
  profile: UserProfile;
  completedExercises: string[];
  completedWorkoutDays: string[];
  meals: LoggedMeal[];
  savedMeals: SavedMeal[];
  weighIns: WeighIn[];
  onboardingComplete: boolean;
  challengeStartDate: string | null;
  challengeCheckIns: string[];
};

export const INITIAL_STATE: AppState = {
  formHistory: [],
  trainingLogs: [],
  workoutSessions: [],
  savedWorkouts: [],
  activeWorkoutId: null,
  weeklyFocus: {},
  profile: DEFAULT_PROFILE,
  completedExercises: [],
  completedWorkoutDays: [],
  meals: [],
  savedMeals: [],
  weighIns: [
    {
      id: 'baseline',
      weightKg: DEFAULT_PROFILE.weightKg,
      date: getLocalDateKey(),
      createdAt: new Date().toISOString(),
    },
  ],
  onboardingComplete: false,
  challengeStartDate: null,
  challengeCheckIns: [],
};

const activityMultiplier: Record<UserProfile['activityLevel'], number> = {
  sedentary: 1.2,
  lightly_active: 1.375,
  moderately_active: 1.55,
  very_active: 1.725,
};

export function getNutritionTargets(profile: UserProfile) {
  const bmr =
    profile.gender === 'male'
      ? 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + 5
      : 10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age - 161;
  const maintenance = Math.round(bmr * activityMultiplier[profile.activityLevel]);
  const calories = Math.max(1200, maintenance + goalStrategy(profile).adjustment);
  const protein = Math.round(profile.weightKg * (profile.fitnessGoal === 'normal' ? 1.6 : 1.8));
  const fat = Math.round((calories * 0.25) / 9);
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4));
  return { calories, protein, carbs, fat, maintenance };
}
