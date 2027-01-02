import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, getNutritionTargets } from '../../src/data/default-profile';
import { FITNESS_GOALS, goalLabel, goalNutritionGuide } from '../../src/features/profile/fitness-goals';
import { EXERCISE_MAP } from '../../src/features/workouts/exercises';
import { ageFromBirthDate, coachingContext, profileSchema } from '../../src/features/profile/profile';
import { restoreWeeklyFocus, suggestFocus } from '../../src/features/workouts/weekly-focus';
import type { TrainingLog } from '../../src/features/workouts/training-log';
import { restoreState } from '../../src/state/state-recovery';
import { buildPlan, muscleExercises } from '../../src/features/workouts/planner';

const validProfile = () => ({
  ...DEFAULT_PROFILE,
  fitnessGoal: 'cutting' as const,
  targetWeightKg: 70,
  name: 'Alex',
  dateOfBirth: '1996-06-15',
  age: ageFromBirthDate('1996-06-15'),
  city: 'Pune',
});
test('birth date handles birthdays, invalid dates and leap days', () => {
  assert.equal(ageFromBirthDate('2000-11-20', new Date(2026, 10, 19)), 25);
  assert.equal(ageFromBirthDate('2000-11-19', new Date(2026, 10, 19)), 26);
  assert.ok(Number.isNaN(ageFromBirthDate('2024-02-31')));
  assert.ok(Number.isNaN(ageFromBirthDate('2023-02-29')));
  assert.equal(ageFromBirthDate('2000-02-29', new Date(2026, 2, 1)), 26);
});
test('profile rejects minors, non-finite measurements and conflicting weight goals', () => {
  assert.ok(profileSchema.safeParse(validProfile()).success);
  for (const patch of [
    { dateOfBirth: '2020-01-01', age: 6 },
    { weightKg: NaN },
    { heightCm: Infinity },
    { targetWeightKg: 80 },
    { workoutDaysPerWeek: 8 },
    { name: ' ' },
    { age: 18 },
  ])
    assert.equal(profileSchema.safeParse({ ...validProfile(), ...patch }).success, false);
  assert.ok(
    profileSchema.safeParse({ ...validProfile(), fitnessGoal: 'bulking', targetWeightKg: 80 })
      .success,
  );
});
test('mixed locations alternate gym and bodyweight sessions and the avatar respects equipment', () => {
  const profile = { ...validProfile(), workoutLocation: 'both' as const };
  const days = buildPlan(profile).workout.split;
  assert.deepEqual(days.map(day => day.location), ['gym', 'home', 'gym']);
  assert.ok(days[1].exercises.every(e => {
    const item = EXERCISE_MAP.get(e.exerciseId!);
    return item?.equipment === 'body only' || item?.id === 'Bodyweight_Walking_Lunge';
  }));
  const curls = muscleExercises('biceps', { ...profile, availableEquipment: ['dumbbells'] });
  assert.ok(curls.length > 0);
  assert.ok(curls.every(e => e.primaryMuscles.includes('biceps') && e.level === 'beginner' &&
    ['dumbbell', 'body only'].includes(e.equipment!)));
});

test('all schedules respect requested days, equipment, session budget and recovery', () => {
  for (const days of [2, 3, 4, 5, 6, 7]) {
    const p = {
      ...validProfile(),
      workoutLocation: 'home' as const,
      availableEquipment: [],
      workoutDaysPerWeek: days,
      sessionDurationMinutes: 30,
    };
    const plan = buildPlan(p);
    assert.equal(plan.workout.split.length, days);
    assert.equal(new Set(plan.workout.split.map((d) => d.day)).size, days);
    for (const day of plan.workout.split)
      for (const e of day.exercises) assert.doesNotMatch(e.name, /barbell|dumbbell|bench|cable/i);
    assert.equal(
      plan.workout.split.filter((d) => d.focus === 'Active recovery').length,
      Math.max(0, days - 3),
    );
  }
  const short = buildPlan({ ...validProfile(), sessionDurationMinutes: 15 });
  const long = buildPlan({ ...validProfile(), sessionDurationMinutes: 90 });
  assert.equal(short.workout.split[0].exercises.length, 6);
  assert.equal(long.workout.split[0].exercises.length, 6);
  assert.ok(short.workout.split[0].exercises[0].sets < long.workout.split[0].exercises[0].sets);
});
test('allergies hide meals with unverified ingredient lists', () => {
  const plan = buildPlan({ ...validProfile(), foodAllergies: ['milk'] });
  assert.equal(plan.diet.meals.flatMap((m) => m.options).length, 0);
  const vegetarian = buildPlan(validProfile());
  assert.ok(vegetarian.diet.meals.flatMap((m) => m.options).length > 0);
  assert.doesNotMatch(
    vegetarian.diet.meals.flatMap((m) => m.options).join(' '),
    /chicken|fish|egg|mutton/i,
  );
});
test('AI context excludes name, exact birth date and location', () => {
  const context = coachingContext(validProfile());
  for (const field of ['name', 'dateOfBirth', 'city', 'country'])
    assert.equal(field in context, false);
});

test('lean muscle is a distinct validated goal with a maintenance or smaller-surplus estimate', () => {
  const p = { ...validProfile(), fitnessGoal: 'lean_muscle' as const, targetWeightKg: 75 };
  assert.ok(profileSchema.safeParse(p).success);
  assert.equal(getNutritionTargets(p).calories, getNutritionTargets(p).maintenance);
  assert.equal(
    getNutritionTargets({ ...p, targetWeightKg: 77 }).calories,
    getNutritionTargets(p).maintenance + 100,
  );
  assert.ok(
    getNutritionTargets({ ...p, targetWeightKg: 77 }).calories <
      getNutritionTargets({ ...p, fitnessGoal: 'bulking', targetWeightKg: 80 }).calories,
  );
  assert.equal(buildPlan(p).goal, 'Build lean muscle');
  assert.equal(coachingContext(p).fitnessGoal, 'lean_muscle');
});

test('lean muscle with a lower target preserves both weights and uses the fat-loss plan', () => {
  const p = profileSchema.parse({ ...validProfile(), fitnessGoal: 'lean_muscle', weightKg: 83, targetWeightKg: 70 });
  const plan = buildPlan(p);
  const targets = getNutritionTargets(p);
  assert.equal(p.weightKg, 83);
  assert.equal(p.targetWeightKg, 70);
  assert.equal(plan.goal, 'Build lean muscle');
  assert.equal(plan.calorieStrategy, 'calorie_deficit');
  assert.equal(targets.calories, getNutritionTargets({ ...p, fitnessGoal: 'cutting' }).calories);
  assert.ok(targets.calories < targets.maintenance);
  assert.match(goalNutritionGuide(p), /fat loss with strength training/);
  assert.equal(buildPlan({ ...p, weightKg: 70 }).calorieStrategy, 'maintenance');
});

test('every goal and experience produces a usable plan with beginner recovery and catalog references', () => {
  const limits = { beginner: 3, intermediate: 4, advanced: 5 };
  for (const { value: fitnessGoal } of FITNESS_GOALS) {
    for (const experienceLevel of ['beginner', 'intermediate', 'advanced'] as const) {
      for (let days = 2; days <= 7; days++) {
        const p = {
          ...validProfile(),
          fitnessGoal,
          experienceLevel,
          workoutDaysPerWeek: days,
          sessionDurationMinutes: 30,
        };
        const plan = buildPlan(p);
        assert.equal(plan.goal, goalLabel(fitnessGoal));
        assert.equal(plan.workout.split.length, days);
        const strength = plan.workout.split.filter((d) => d.focus !== 'Active recovery');
        assert.ok(strength.length >= 2 && strength.length <= limits[experienceLevel]);
        for (const day of plan.workout.split) {
          assert.ok(day.exercises.length >= 2);
          assert.equal(new Set(day.exercises.map((e) => e.exerciseId)).size, day.exercises.length);
          for (const e of day.exercises) assert.ok(EXERCISE_MAP.has(e.exerciseId!));
          if (day.focus !== 'Active recovery')
            assert.ok(day.exercises.length >= 6 && day.exercises.length <= 7);
          if (experienceLevel === 'beginner' && day.focus !== 'Active recovery') {
            for (const e of day.exercises)
              assert.equal(EXERCISE_MAP.get(e.exerciseId!)!.level, 'beginner');
          }
        }
        if (experienceLevel === 'beginner') {
          const weekdays = [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday',
          ];
          const indices = strength.map((d) => weekdays.indexOf(d.day));
          for (const a of indices)
            for (const b of indices) {
              if (a !== b) assert.ok(Math.min(Math.abs(a - b), 7 - Math.abs(a - b)) >= 2);
            }
        }
      }
    }
  }
});

test('training days rotate through distinct splits and exercises, even with no equipment', () => {
  for (const experienceLevel of ['beginner', 'intermediate', 'advanced'] as const) {
    for (const workoutDaysPerWeek of [2, 3, 4, 5, 6, 7]) {
      for (const availableEquipment of [[], DEFAULT_PROFILE.availableEquipment]) {
        const week = buildPlan({ ...validProfile(), experienceLevel, workoutDaysPerWeek, availableEquipment });
        const days = week.workout.split.filter(day => day.selectedFocus);
        assert.equal(new Set(days.map(d => d.focus)).size, days.length);
        const movements = days.map(day => day.exercises.map(e => e.exerciseId).sort().join(','));
        assert.equal(new Set(movements).size, days.length);
      }
    }
  }
});

test('weekday preferences survive restore, respect equipment and can override recommended recovery', () => {
  const raw = { Monday: 'arms', Tuesday: 'legs', Wednesday: 'shoulders', Friday: 'unknown', retired: 'chest' };
  const preferences = restoreWeeklyFocus(raw);
  assert.deepEqual(preferences, { Monday: 'arms', Tuesday: 'legs', Wednesday: 'shoulders' });
  assert.deepEqual(restoreState({ weeklyFocus: raw }).weeklyFocus, preferences);
  const profile = { ...validProfile(), workoutDaysPerWeek: 7, workoutLocation: 'both' as const };
  const days = buildPlan(profile, preferences).workout.split;
  assert.equal(days[0].selectedFocus, 'arms');
  assert.equal(days[0].exercises[0].exerciseId, 'Dumbbell_Bicep_Curl');
  assert.equal(days[1].focus, 'Legs');
  assert.ok(days[1].choices.includes('legs'));
  assert.equal(days[2].selectedFocus, 'upper');
  assert.equal(days[2].choices.includes('shoulders'), false);
  const gym = buildPlan({ ...profile, workoutLocation: 'gym' }, preferences).workout.split;
  assert.equal(gym[2].selectedFocus, 'shoulders');
  assert.equal(gym[2].exercises[0].exerciseId, 'Standing_Dumbbell_Press');
  assert.equal(gym[4].focus, 'Legs');
});

test('only eligible working sets on earlier matching weekdays influence the focus suggestion', () => {
  const mon = buildPlan(validProfile()).workout.split[0];
  const entry = (date: string, kind: 'working' | 'warmup' = 'working'): TrainingLog => ({
    exerciseId: 'Dumbbell_Bicep_Curl', exerciseName: 'Dumbbell Bicep Curl', date,
    mode: 'reps', updatedAt: date + 'T12:00:00Z',
    sets: [{ kind, weightKg: 5, amount: 8, rir: 2 }],
  });
  const history = [entry('2026-12-21'), entry('2026-12-14', 'warmup'),
    entry('2026-12-22'), entry('2026-12-28'), entry('2027-01-04'), entry('2026-01-05')];
  const recommend = () => suggestFocus(mon.day, mon.defaultFocus, mon.choices, history, '2026-12-28');
  assert.deepEqual(recommend(), { focus: 'full', days: 1 });
  history.push(entry('2026-12-14'));
  assert.deepEqual(recommend(), { focus: 'arms', days: 2 });
  assert.equal(suggestFocus('Monday', 'full', ['full', 'legs'], history, '2026-12-28').focus, 'full');
  assert.equal(suggestFocus('Monday', 'full', mon.choices, [], '2026-12-28').focus, 'full');
});

test('starter time estimates account for working sets, rest and warm-up at every experience level', () => {
  for (const experienceLevel of ['beginner', 'intermediate', 'advanced'] as const)
    for (const sessionDurationMinutes of [15, 20, 30, 45, 60, 75, 90]) {
      const plan = buildPlan({
        ...validProfile(),
        experienceLevel,
        workoutDaysPerWeek: 7,
        sessionDurationMinutes,
      });
      for (const day of plan.workout.split)
        assert.ok(
          day.estimatedMinutes <= sessionDurationMinutes,
          `${experienceLevel}: ${day.estimatedMinutes} > ${sessionDurationMinutes}`,
        );
    }
});

test('equipped leg sessions sequence compounds before accessories with six or seven references', () => {
  const p = {
    ...validProfile(),
    workoutDaysPerWeek: 4,
    workoutLocation: 'gym' as const,
    availableEquipment: ['dumbbells', 'barbell', 'cable_machine', 'machines'],
    sessionDurationMinutes: 60,
  };
  const intermediate = buildPlan({ ...p, experienceLevel: 'intermediate' }).workout.split.find(
    (day) => day.focus === 'Legs',
  )!;
  assert.deepEqual(
    intermediate.exercises.map((e) => e.exerciseId),
    [
      'Barbell_Squat',
      'Romanian_Deadlift',
      'Dumbbell_Lunges',
      'Leg_Extensions',
      'Lying_Leg_Curls',
      'Standing_Calf_Raises',
    ],
  );
  const advanced = buildPlan({ ...p, experienceLevel: 'advanced' }).workout.split.find(
    (day) => day.focus === 'Legs',
  )!;
  assert.equal(advanced.exercises.length, 7);
  assert.deepEqual(
    advanced.exercises.slice(0, 4).map((e) => e.exerciseId),
    ['Barbell_Squat', 'Romanian_Deadlift', 'Dumbbell_Lunges', 'Leg_Press'],
  );
});
test('targeted templates remain unique, equipment-compatible and within selected time without unrelated padding', () => {
  const aliases: Record<string, string> = {
    dumbbell: 'dumbbells',
    barbell: 'barbell',
    cable: 'cable_machine',
    machine: 'machines',
  };
  for (const experienceLevel of ['beginner', 'intermediate', 'advanced'] as const)
    for (const workoutLocation of ['home', 'gym'] as const)
      for (const availableEquipment of [
        [],
        ['dumbbells'],
        ['barbell'],
        ['cable_machine'],
        ['machines'],
        ['dumbbells', 'barbell', 'cable_machine', 'machines'],
      ])
        for (const sessionDurationMinutes of [15, 30, 45, 75, 90]) {
          const plan = buildPlan({
            ...validProfile(),
            experienceLevel,
            workoutLocation,
            availableEquipment,
            sessionDurationMinutes,
            workoutDaysPerWeek: 4,
          });
          for (const day of plan.workout.split.filter((day) => day.focus !== 'Active recovery')) {
            const focused = day.selectedFocus !== 'full' && day.selectedFocus !== 'upper';
            assert.ok(day.exercises.length >= (focused ? 1 : 6) && day.exercises.length <= 7);
            assert.equal(
              new Set(day.exercises.map((e) => e.exerciseId)).size,
              day.exercises.length,
            );
            assert.ok(day.estimatedMinutes <= sessionDurationMinutes);
            for (const move of day.exercises) {
              const catalog = EXERCISE_MAP.get(move.exerciseId!)!;
              assert.ok(catalog);
              if (catalog.equipment && catalog.equipment !== 'body only')
                assert.ok(
                  availableEquipment.includes(aliases[catalog.equipment] ?? catalog.equipment),
                );
              if (experienceLevel === 'beginner') assert.equal(catalog.level, 'beginner');
            }
          }
        }
});
