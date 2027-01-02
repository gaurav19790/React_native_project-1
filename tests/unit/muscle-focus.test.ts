import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../../src/data/default-profile';
import { EXERCISE_MAP } from '../../src/features/workouts/exercises';
import { buildPlan, exerciseAlternatives } from '../../src/features/workouts/planner';
import type { TrainingFocus } from '../../src/features/workouts/weekly-focus';

const expected: Partial<Record<TrainingFocus, string[]>> = {
  chest: ['chest'], back: ['lats', 'middle back', 'lower back', 'traps'], shoulders: ['shoulders'],
  biceps: ['biceps'], triceps: ['triceps'], arms: ['biceps', 'triceps'],
  legs: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'], core: ['abdominals'],
};

test('each muscle button selects only matching primary targets across goals, experience and equipment', () => {
  for (const fitnessGoal of ['normal', 'cutting', 'bulking', 'lean_muscle'] as const)
    for (const experienceLevel of ['beginner', 'intermediate', 'advanced'] as const)
      for (const availableEquipment of [[], ['dumbbells'], ['dumbbells', 'barbell', 'cable_machine', 'machines']])
        for (const [focus, muscles] of Object.entries(expected) as [TrainingFocus, string[]][]) {
          const profile = { ...DEFAULT_PROFILE, fitnessGoal, experienceLevel, availableEquipment, workoutLocation: availableEquipment.length ? 'gym' as const : 'home' as const, sessionDurationMinutes: 60 };
          const monday = buildPlan(profile, { Monday: focus }).workout.split[0];
          if (!monday.choices.includes(focus)) {
            assert.notEqual(monday.selectedFocus, focus);
            continue;
          }
          assert.equal(monday.selectedFocus, focus);
          assert.ok(monday.exercises.length > 0);
          assert.equal(new Set(monday.exercises.map(e => e.exerciseId)).size, monday.exercises.length);
          for (const exercise of monday.exercises) {
            const item = EXERCISE_MAP.get(exercise.exerciseId!)!;
            assert.ok(item.primaryMuscles.some(muscle => muscles.includes(muscle)), `${focus} included ${item.name} (${item.primaryMuscles.join(', ')})`);
            if (experienceLevel === 'beginner') assert.equal(item.level, 'beginner');
            else if (experienceLevel === 'intermediate') assert.notEqual(item.level, 'expert');
          }
        }
});

test('a limited home back session is not padded with curls, push-ups, core or shoulder exercises', () => {
  const monday = buildPlan({ ...DEFAULT_PROFILE, availableEquipment: [], workoutLocation: 'home' }, { Monday: 'back' }).workout.split[0];
  assert.equal(monday.selectedFocus, 'back');
  assert.ok(monday.exercises.length > 0 && monday.exercises.length < 6);
  for (const exercise of monday.exercises)
    assert.ok(EXERCISE_MAP.get(exercise.exerciseId!)!.primaryMuscles.some(muscle => expected.back!.includes(muscle)));
});

test('substitutions keep the selected primary target, while full-body sessions retain mixed movements', () => {
  const profile = { ...DEFAULT_PROFILE, experienceLevel: 'advanced' as const, availableEquipment: ['dumbbells', 'barbell', 'cable_machine', 'machines'] };
  for (const focus of ['chest', 'back', 'shoulders', 'biceps', 'triceps'] as const) {
    const monday = buildPlan(profile, { Monday: focus }).workout.split[0];
    for (const exercise of monday.exercises)
      for (const alternative of exerciseAlternatives(exercise, monday.exercises, profile, focus))
        assert.ok(alternative.primaryMuscles.some(muscle => expected[focus]!.includes(muscle)));
  }
  const full = buildPlan(profile, { Monday: 'full' }).workout.split[0];
  const muscles = new Set(full.exercises.flatMap(e => EXERCISE_MAP.get(e.exerciseId!)!.primaryMuscles));
  assert.ok(muscles.size > 1);
});
