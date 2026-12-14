import source from '../data/fitness-plans.json';
import { UserProfile } from '../data/default-profile';
import { EXERCISE_MAP } from './exercises';
import { goalLabel } from './fitness-goals';

export type Exercise = {
  exerciseId?: string;
  name: string;
  sets: number;
  reps: string;
  rest?: string;
};
const moves = [
  ['Pushups', 'Push', ''],
  ['Dumbbell_Floor_Press', 'Push', 'dumbbells'],
  ['Standing_Dumbbell_Press', 'Push', 'dumbbells'],
  ['Barbell_Bench_Press_-_Medium_Grip', 'Push', 'barbell'],
  ['Superman', 'Pull', ''],
  ['One-Arm_Dumbbell_Row', 'Pull', 'dumbbells'],
  ['Dumbbell_Bicep_Curl', 'Pull', 'dumbbells'],
  ['Seated_Cable_Rows', 'Pull', 'cable_machine'],
  ['Bodyweight_Squat', 'Legs', ''],
  ['Butt_Lift_Bridge', 'Legs', ''],
  ['Bodyweight_Walking_Lunge', 'Legs', ''],
  ['Goblet_Squat', 'Legs', 'dumbbells'],
  ['Dead_Bug', 'Core', ''],
  ['Plank', 'Core', ''],
].map(([exerciseId, group, equipment]) => ({
  exerciseId,
  group,
  equipment,
  name: EXERCISE_MAP.get(exerciseId)!.name,
}));
const schedules: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};
const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export function buildPlan(p: UserProfile) {
  const base = source.fitnessPlans[p.fitnessGoal === 'lean_muscle' ? 'bulking' : p.fitnessGoal];
  const days = schedules[p.workoutDaysPerWeek] ?? schedules[3];
  const eligible = moves.filter(
    (m) =>
      (!m.equipment || p.availableEquipment.includes(m.equipment)) &&
      (p.experienceLevel !== 'beginner' || EXERCISE_MAP.get(m.exerciseId)?.level === 'beginner'),
  );
  const sets =
    p.sessionDurationMinutes <= 20
      ? 1
      : p.experienceLevel === 'beginner' || p.sessionDurationMinutes <= 30
        ? 2
        : p.experienceLevel === 'advanced' && p.sessionDurationMinutes >= 75
          ? 4
          : 3;
  const restSeconds =
    p.sessionDurationMinutes <= 20
      ? 90
      : p.experienceLevel === 'beginner' || p.sessionDurationMinutes <= 30
        ? 120
        : 180;
  // Budget 12 controlled reps (3 seconds each) and the upper rest allowance per set.
  const minutesPerSet = (36 + restSeconds) / 60;
  const count = Math.max(
    3,
    Math.min(6, Math.floor((p.sessionDurationMinutes - 5) / (sets * minutesPerSet))),
  );
  const strengthLimit =
    p.experienceLevel === 'beginner' ? 3 : p.experienceLevel === 'advanced' ? 5 : 4;
  const strengthDays: number[] = [];
  for (const day of days) {
    if (strengthDays.length >= strengthLimit) break;
    if (
      p.experienceLevel === 'beginner' &&
      strengthDays.some((d) => Math.min(Math.abs(day - d), 7 - Math.abs(day - d)) < 2)
    )
      continue;
    strengthDays.push(day);
  }
  const split = days.map((day, i) => {
    const recovery = !strengthDays.includes(day);
    const groups =
      p.experienceLevel === 'beginner' || p.workoutDaysPerWeek <= 3
        ? ['Push', 'Pull', 'Legs', 'Core']
        : i % 2 === 0
          ? ['Push', 'Pull', 'Core']
          : ['Legs', 'Core'];
    const chosen = recovery
      ? []
      : [0, 1].flatMap((round) =>
          groups.flatMap((g, groupIndex) => {
            const candidates = eligible.filter((m) => m.group === g);
            if (!candidates.length) return [];
            const offset = (i + groupIndex) % candidates.length;
            return [candidates[(offset + round) % candidates.length]];
          }),
        );
    const unique = [...new Map(chosen.map((m) => [m.name, m])).values()];
    // Round-robin groups so a short full-body session still includes legs.
    const balanced = unique;
    const exercises: Exercise[] = recovery
      ? [
          {
            exerciseId: 'Trail_Running_Walking',
            name: 'Easy Walk',
            sets: 1,
            reps: `${Math.min(20, Math.max(5, p.sessionDurationMinutes - 5))} min`,
            rest: 'Comfortable pace',
          },
          {
            exerciseId: 'Cat_Stretch',
            name: 'Gentle Mobility',
            sets: 1,
            reps: '5 min',
            rest: 'As needed',
          },
        ]
      : balanced.slice(0, count).map((m) => ({
          exerciseId: m.exerciseId,
          name: m.name,
          sets,
          reps: m.name === 'Plank' ? '15–30 sec hold' : '8–12',
          rest:
            restSeconds === 90 ? '60–90 sec' : restSeconds === 120 ? '90–120 sec' : '120–180 sec',
        }));
    return {
      day: weekdays[day],
      estimatedMinutes: recovery
        ? Math.min(20, Math.max(5, p.sessionDurationMinutes - 5)) + 5
        : Math.ceil(5 + exercises.length * sets * minutesPerSet),
      focus: recovery
        ? 'Active recovery'
        : groups.length === 4
          ? 'Full body'
          : i % 2 === 0
            ? 'Upper body'
            : 'Legs and core',
      exercises,
    };
  });
  const meals = base.diet.meals.map((m) => ({
    ...m,
    options: m.options.filter((name) => {
      if (
        p.dietPreference === 'vegetarian' &&
        /chicken|fish|mutton|meat|egg|omelette|prawn|seafood/i.test(name)
      )
        return false;
      // Suggestions are hidden when allergies are present: the source has no verified ingredients.
      return p.foodAllergies.length === 0;
    }),
  }));
  return {
    ...base,
    goal: goalLabel(p.fitnessGoal),
    calorieStrategy:
      p.fitnessGoal === 'lean_muscle'
        ? p.targetWeightKg > p.weightKg
          ? 'small_surplus'
          : 'maintenance'
        : base.calorieStrategy,
    calorieAdjustment:
      p.fitnessGoal === 'lean_muscle'
        ? p.targetWeightKg > p.weightKg
          ? '+100 kcal estimated starting point'
          : '0 kcal estimated starting point'
        : base.calorieAdjustment,
    workout: { ...base.workout, daysPerWeek: days.length, split },
    diet: { ...base.diet, meals },
  };
}
