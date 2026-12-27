import source from '../data/fitness-plans.json';
import { UserProfile } from '../data/default-profile';
import { EXERCISE_MAP, EXERCISES } from './exercises';
import { goalLabel } from './fitness-goals';

export type Exercise = {
  exerciseId?: string;
  name: string;
  sets: number;
  reps: string;
  rest?: string;
};
// Curated alternatives preserve movement order; unknown catalog items are never invented.
const squat = ['Barbell_Squat', 'Leg_Press', 'Dumbbell_Squat', 'Bodyweight_Squat'];
const hinge = ['Romanian_Deadlift', 'Stiff-Legged_Dumbbell_Deadlift', 'Butt_Lift_Bridge'];
const singleLeg = ['Dumbbell_Lunges', 'Bodyweight_Walking_Lunge'];
const press = ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press', 'Pushups'];
const row = ['Seated_Cable_Rows', 'One-Arm_Dumbbell_Row', 'Bent_Over_Barbell_Row', 'Superman'];
const bodyFallback = [
  'Bodyweight_Squat',
  'Pushups',
  'Butt_Lift_Bridge',
  'Superman',
  'Bodyweight_Walking_Lunge',
  'Dead_Bug',
  'Plank',
  'Single_Leg_Glute_Bridge',
  'Side_Bridge',
];
function available(id: string, p: UserProfile) {
  const e = EXERCISE_MAP.get(id);
  if (!e || (p.experienceLevel === 'beginner' && e.level !== 'beginner')) return false;
  if (
    ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press'].includes(id) &&
    p.workoutLocation !== 'gym'
  )
    return false;
  const equipment = e.equipment;
  if (!equipment || equipment === 'body only') return true;
  return p.availableEquipment.includes(
    (
      {
        dumbbell: 'dumbbells',
        barbell: 'barbell',
        cable: 'cable_machine',
        machine: 'machines',
      } as Record<string, string>
    )[equipment] ?? equipment,
  );
}
export function exerciseAlternatives(exercise: Exercise, plan: Exercise[], profile: UserProfile) {
  const original = EXERCISE_MAP.get(exercise.exerciseId ?? '');
  if (!original || /sec|hold|min/i.test(exercise.reps)) return [];
  const used = new Set(plan.map(item => item.exerciseId));
  return EXERCISES.filter(item =>
    !used.has(item.id) && item.category === original.category &&
    item.force === original.force && item.mechanic === original.mechanic &&
    item.primaryMuscles.some(muscle => original.primaryMuscles.includes(muscle)) &&
    !/plank|hold|wall sit/i.test(item.name) && available(item.id, profile)
  ).slice(0, 12);
}

function strengthMovements(p: UserProfile, kind: 'full' | 'upper' | 'legs', variant: number) {
  const core = variant % 2 ? ['Plank', 'Dead_Bug'] : ['Dead_Bug', 'Plank'];
  const slots =
    kind === 'full'
      ? [
          p.experienceLevel === 'beginner'
            ? ['Dumbbell_Squat', 'Leg_Press', 'Bodyweight_Squat']
            : squat,
          press,
          hinge,
          row,
          ['Standing_Dumbbell_Press', 'Dumbbell_Lunges', 'Bodyweight_Walking_Lunge'],
          core,
        ]
      : kind === 'upper'
        ? [
            press,
            row,
            ['Standing_Dumbbell_Press', 'Pushups_Close_and_Wide_Hand_Positions'],
            ['Wide-Grip_Lat_Pulldown', 'Pushups_Close_and_Wide_Hand_Positions', 'Dead_Bug'],
            ['Dumbbell_Bicep_Curl', 'Side_Bridge'],
            ['Triceps_Pushdown', 'Pushups_Close_and_Wide_Hand_Positions', 'Plank'],
          ]
        : [
            squat,
            hinge,
            singleLeg,
            ['Leg_Extensions', 'Dumbbell_Step_Ups', 'Single_Leg_Glute_Bridge'],
            ['Lying_Leg_Curls', 'Seated_Leg_Curl', 'Butt_Lift_Bridge', 'Side_Bridge'],
            ['Standing_Calf_Raises', 'Dumbbell_Seated_One-Leg_Calf_Raise', 'Plank', 'Dead_Bug'],
          ];
  if (p.experienceLevel === 'advanced' && p.sessionDurationMinutes >= 45) {
    slots.splice(
      kind === 'legs' ? 3 : 4,
      0,
      kind === 'legs'
        ? ['Leg_Press', 'Leg_Extensions', 'Dead_Bug']
        : ['Side_Lateral_Raise', 'Side_Bridge'],
    );
  }
  const chosen: string[] = [];
  const fallback =
    kind === 'upper'
      ? [
          'Pushups',
          'Superman',
          'Pushups_Close_and_Wide_Hand_Positions',
          'Crunches',
          'Dead_Bug',
          'Side_Bridge',
          'Plank',
        ]
      : bodyFallback;
  for (const options of slots) {
    const id = [...options, ...fallback].find((id) => !chosen.includes(id) && available(id, p));
    if (id) chosen.push(id);
  }
  return chosen;
}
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
  const restSeconds =
    p.sessionDurationMinutes <= 20
      ? 45
      : p.sessionDurationMinutes <= 30
        ? 75
        : p.experienceLevel === 'beginner'
          ? 90
          : p.experienceLevel === 'advanced' && p.sessionDurationMinutes >= 75
            ? 150
            : 120;
  const preferredSets =
    p.sessionDurationMinutes <= 20
      ? 1
      : p.experienceLevel === 'beginner'
        ? 2
        : p.experienceLevel === 'advanced' && p.sessionDurationMinutes >= 75
          ? 4
          : 3;
  const estimate = (count: number, sets: number) =>
    Math.ceil(7 + count * sets * 0.6 + (Math.max(0, count * sets - 1) * restSeconds) / 60);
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
  const split = days.map((day) => {
    const recovery = !strengthDays.includes(day);
    const strengthIndex = strengthDays.indexOf(day);
    const kind =
      p.experienceLevel === 'beginner' || p.workoutDaysPerWeek <= 3
        ? 'full'
        : strengthIndex % 2 === 0
          ? 'upper'
          : 'legs';
    const chosen = recovery ? [] : strengthMovements(p, kind, strengthIndex);
    let sets = preferredSets;
    while (sets > 1 && estimate(chosen.length, sets) > p.sessionDurationMinutes) sets--;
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
      : chosen.map((id) => ({
          exerciseId: id,
          name: EXERCISE_MAP.get(id)!.name,
          sets,
          reps: ['Plank', 'Side_Bridge'].includes(id) ? '15–30 sec hold' : '8–12',
          rest: `${Math.max(30, restSeconds - 30)}–${restSeconds} sec`,
        }));
    return {
      day: weekdays[day],
      estimatedMinutes: recovery
        ? Math.min(20, Math.max(5, p.sessionDurationMinutes - 5)) + 5
        : estimate(exercises.length, sets),
      focus: recovery
        ? 'Active recovery'
        : kind === 'full'
          ? 'Full body'
          : kind === 'upper'
            ? 'Upper body'
            : 'Legs and core',
      warmup: recovery
        ? 'Start at an easy pace and keep the whole session comfortable.'
        : kind === 'legs'
          ? 'Start with 5 minutes of easy movement. Rehearse an unloaded squat and hip hinge, then use a light practice set before your working load.'
          : 'Start with 5 minutes of easy movement. Rehearse the first press, pull and lower-body movement with a light or unloaded practice set.',
      cooldown:
        'Finish with about 2 minutes of easy movement. Stop if painful or unwell; stretch only within a comfortable range.',
      trainingNote: recovery
        ? 'Recovery is part of the plan; this is not another lifting day.'
        : sets === 1
          ? 'Express practice: one comfortable set per movement, light load, several reps in reserve. Rest longer if needed; the time is an estimate.'
          : `${sets} working sets per movement. Start with a manageable load and stop before technique deteriorates. Rest longer if needed. Equipment choices control substitutions.`,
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
