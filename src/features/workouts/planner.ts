import { focusLabels, focusOptions, weekdays, type WeeklyFocus, type TrainingFocus } from './weekly-focus';
import source from '../../data/fitness-plans.json';
import { UserProfile } from '../../data/default-profile';
import { EXERCISE_MAP, EXERCISES } from './exercises';
import { goalLabel, goalStrategy } from '../profile/fitness-goals';
import { focusTargets, matchesTrainingFocus } from './muscle-focus';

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
export function available(id: string, p: UserProfile) {
  const e = EXERCISE_MAP.get(id);
  if (!e || (p.experienceLevel === 'beginner' && e.level !== 'beginner') ||
      (p.experienceLevel === 'intermediate' && e.level === 'expert')) return false;
  if (
    ['Barbell_Bench_Press_-_Medium_Grip', 'Dumbbell_Bench_Press'].includes(id) &&
    p.workoutLocation === 'home'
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
export function muscleExercises(muscle: string, profile: UserProfile) {
  const preferCompound = goalStrategy(profile).template !== 'bulking';
  const rank = (exercise: (typeof EXERCISES)[number]) =>
    (exercise.mechanic === (preferCompound ? 'compound' : 'isolation') ? 0 : 1) +
    (exercise.level === 'beginner' ? 0 : 2);
  return EXERCISES.filter(item =>
    item.primaryMuscles.includes(muscle) && item.category === 'strength' &&
    item.equipment !== null && available(item.id, profile)
  ).sort((a, b) => rank(a) - rank(b));
}
export function exerciseAlternatives(exercise: Exercise, plan: Exercise[], profile: UserProfile, focus?: TrainingFocus) {
  const original = EXERCISE_MAP.get(exercise.exerciseId ?? '');
  if (!original || /sec|hold|min/i.test(exercise.reps)) return [];
  const used = new Set(plan.map(item => item.exerciseId));
  return EXERCISES.filter(item =>
    !used.has(item.id) && item.category === original.category &&
    item.force === original.force && item.mechanic === original.mechanic &&
    item.primaryMuscles.some(muscle => original.primaryMuscles.includes(muscle)) &&
    (!focus || matchesTrainingFocus(item.primaryMuscles, focus)) &&
    !/plank|hold|wall sit/i.test(item.name) && available(item.id, profile)
  ).slice(0, 12);
}

const verticalPress = ['Standing_Dumbbell_Press', 'Cable_Shoulder_Press', 'Leverage_Shoulder_Press', 'Standing_Military_Press'];
const curl = ['Dumbbell_Bicep_Curl', 'Standing_Biceps_Cable_Curl', 'Barbell_Curl', 'Machine_Bicep_Curl'];
const triceps = ['Triceps_Pushdown', 'Tricep_Dumbbell_Kickback', 'Machine_Triceps_Extension'];
const rearDelts = ['Reverse_Flyes', 'Cable_Rear_Delt_Fly', 'Reverse_Machine_Flyes', 'Barbell_Rear_Delt_Row'];
const lateral = ['Side_Lateral_Raise', 'Standing_Low-Pulley_Deltoid_Raise'];
const pulldown = ['Wide-Grip_Lat_Pulldown', 'Leverage_Iso_Row'];
const pressOptions = [...press.slice(0, 2), 'Cable_Chest_Press', 'Machine_Bench_Press', 'Pushups'];
const upperFallback = ['Pushups', 'Superman', 'Pushups_Close_and_Wide_Hand_Positions',
  'Crunches', 'Dead_Bug', 'Side_Bridge', 'Plank'];

function strengthMovements(p: UserProfile, kind: TrainingFocus) {
  const fullSquat = p.experienceLevel === 'beginner'
    ? ['Dumbbell_Squat', 'Leg_Press', 'Bodyweight_Squat'] : squat;
  // Preserve curated movement order, but every choice in a muscle-specific
  // session must match that primary target, including replacements/fallbacks.
  const templates: Record<TrainingFocus, string[][]> = {
    full: [fullSquat, pressOptions, hinge, row, [...verticalPress, ...singleLeg], ['Dead_Bug']],
    upper: [pressOptions, row, verticalPress, pulldown, curl, triceps],
    legs: [squat, hinge, singleLeg,
      ['Leg_Extensions', 'Single_Leg_Glute_Bridge'],
      ['Lying_Leg_Curls', 'Seated_Leg_Curl', 'Butt_Lift_Bridge', 'Glute_Kickback'],
      ['Standing_Calf_Raises', 'Dumbbell_Seated_One-Leg_Calf_Raise', 'Standing_Barbell_Calf_Raise', 'Plank']],
    chest: [pressOptions, ['Incline_Dumbbell_Press', 'Barbell_Incline_Bench_Press_-_Medium_Grip',
      'Incline_Cable_Chest_Press', 'Leverage_Incline_Chest_Press', 'Push-Up_Wide'],
      row, ['Cable_Crossover', 'Dumbbell_Flyes', 'Butterfly', 'Pushups'], triceps, ['Plank']],
    back: [pulldown, row, ['Bent_Over_Two-Dumbbell_Row', 'Bent_Over_Barbell_Row', 'Leverage_High_Row',
      'Straight-Arm_Pulldown', 'Superman'], rearDelts, curl, ['Dead_Bug']],
    shoulders: [verticalPress, row, lateral, rearDelts, ['Dumbbell_Scaption', 'External_Rotation_with_Cable'], ['Side_Bridge']],
    arms: [curl, triceps, row, ['Hammer_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment',
      'Reverse_Barbell_Curl', 'Machine_Preacher_Curls'], ['Pushups_Close_and_Wide_Hand_Positions'], ['Plank']],
    biceps: [curl, row, ['Hammer_Curls', 'Cable_Hammer_Curls_-_Rope_Attachment', 'Reverse_Barbell_Curl'],
      rearDelts, pressOptions, ['Dead_Bug']],
    triceps: [pressOptions, triceps, verticalPress, row,
      ['Pushups_Close_and_Wide_Hand_Positions', 'Tricep_Dumbbell_Kickback'], ['Plank']],
    core: [['Dead_Bug'], ['Butt_Lift_Bridge'], ['Reverse_Crunch'], ['Side_Bridge'],
      ['Alternate_Heel_Touchers'], ['Plank']],
  };
  const slots = templates[kind];
  if (p.experienceLevel === 'advanced' && p.sessionDurationMinutes >= 45) {
    if (kind === 'legs') slots.splice(3, 0, ['Leg_Press', 'Leg_Extensions', 'Dead_Bug']);
    else slots.push([kind === 'core' ? 'Superman' : 'Side_Bridge', 'Dead_Bug', 'Crunches']);
  }
  const eligible = (id: string) => {
    const exercise = EXERCISE_MAP.get(id);
    return Boolean(exercise && available(id, p) && (!focusTargets[kind] ||
      (exercise.category === 'strength' && matchesTrainingFocus(exercise.primaryMuscles, kind))));
  };
  const fallback = focusTargets[kind]
    ? EXERCISES.filter(item => eligible(item.id))
      .sort((a, b) => Number(b.mechanic === 'compound') - Number(a.mechanic === 'compound'))
      .map(item => item.id)
    : kind === 'full' ? bodyFallback : upperFallback;
  const chosen: string[] = [];
  const pick = (options: string[]) => options.find(id => !chosen.includes(id) && eligible(id));
  for (const options of slots) {
    const id = pick(options);
    if (id) chosen.push(id);
  }
  while (chosen.length < slots.length) {
    const id = pick(fallback);
    if (!id) break; // A smaller matching session is better than unrelated padding.
    chosen.push(id);
  }
  return chosen;
}

function availableFocuses(profile: UserProfile) {
  return focusOptions.filter(kind => !focusTargets[kind] || EXERCISES.some(item =>
    item.category === 'strength' && available(item.id, profile) && matchesTrainingFocus(item.primaryMuscles, kind),
  ));
}

const rotations: Record<number, TrainingFocus[]> = {
  2: ['upper', 'legs'],
  3: ['full', 'upper', 'legs'],
  4: ['upper', 'legs', 'chest', 'back'],
  5: ['upper', 'legs', 'chest', 'back', 'full'],
};
const schedules: Record<number, number[]> = {
  2: [0, 3],
  3: [0, 2, 4],
  4: [0, 1, 3, 5],
  5: [0, 1, 2, 4, 5],
  6: [0, 1, 2, 3, 4, 5],
  7: [0, 1, 2, 3, 4, 5, 6],
};
export function buildPlan(p: UserProfile, preferences: WeeklyFocus = {}) {
  const strategy = goalStrategy(p);
  const base = source.fitnessPlans[strategy.template];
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
  const calendar = schedules[7].map((day) => {
    const defaultRecovery = !strengthDays.includes(day);
    const strengthIndex = strengthDays.indexOf(day);
    const location = p.workoutLocation === 'both'
      ? (strengthIndex < 0 || strengthIndex % 2 === 0 ? 'gym' : 'home')
      : p.workoutLocation;
    const sessionProfile = p.workoutLocation === 'both' && location === 'home'
      ? { ...p, workoutLocation: location, availableEquipment: [] }
      : p;
    const weekday = weekdays[day];
    const choices = availableFocuses(sessionProfile);
    const preferred = preferences[weekday];
    const scheduled = rotations[strengthDays.length][strengthIndex];
    const defaultFocus: TrainingFocus = defaultRecovery ? 'full' : choices.includes(scheduled) ? scheduled : 'core';
    const override = preferred && choices.includes(preferred) ? preferred : null;
    const recovery = defaultRecovery && !override;
    const kind = override ?? defaultFocus;
    const chosen = recovery ? [] : strengthMovements(sessionProfile, kind);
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
      day: weekday,
      planKey: days.includes(day) ? String(days.indexOf(day)) : `weekday:${weekday}`,
      defaultRecovery,
      choices,
      defaultFocus,
      selectedFocus: recovery ? null : kind,
      location: recovery ? 'home' : location,
      estimatedMinutes: recovery
        ? Math.min(20, Math.max(5, p.sessionDurationMinutes - 5)) + 5
        : estimate(exercises.length, sets),
      focus: recovery ? 'Active recovery' : focusLabels[kind],
      warmup: recovery
        ? 'Start at an easy pace and keep the whole session comfortable.'
        : kind === 'legs'
          ? 'Start with 5 minutes of easy movement. Rehearse an unloaded squat and hip hinge, then use a light practice set before your working load.'
          : 'Start with 5 minutes of easy movement. Rehearse the first movements with a light or unloaded practice set.',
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
    calorieStrategy: strategy.strategy,
    calorieAdjustment: p.fitnessGoal === 'lean_muscle'
      ? `${strategy.adjustment > 0 ? '+' : ''}${strategy.adjustment} kcal estimated starting point`
      : base.calorieAdjustment,
    workout: { ...base.workout, daysPerWeek: days.length, split: calendar.filter(day => days.includes(weekdays.indexOf(day.day))), calendar },
    diet: { ...base.diet, meals },
  };
}
