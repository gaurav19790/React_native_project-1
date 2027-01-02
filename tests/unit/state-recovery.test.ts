import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, getLocalDateKey, getNutritionTargets } from '../../src/data/default-profile';
import { buildPlan } from '../../src/features/workouts/planner';
import { mealTotals } from '../../src/features/nutrition/nutrition';
import { restoreState } from '../../src/state/state-recovery';

test('broken snapshot fields cannot crash plans or produce nonfinite nutrition totals', () => {
  for (const value of [null, [], false, 42, 'broken', { profile: { availableEquipment: null,
    fitnessGoal: 'old-goal', weightKg: -3, foodAllergies: 'milk' }, meals: [null, {}],
    completedExercises: [null, 1], completedWorkoutDays: {}, challengeCheckIns: null }]) {
    const recovered = restoreState(value);
    assert.ok(buildPlan(recovered.profile).workout.split.length);
    assert.ok(Object.values(getNutritionTargets(recovered.profile)).every(Number.isFinite));
    assert.deepEqual(mealTotals(recovered.meals, getLocalDateKey()), { calories: 0, protein: 0, carbs: 0, fat: 0 });
    assert.ok(recovered.completedExercises.every((id) => typeof id === 'string'));
  }
});

test('recovery preserves valid diary records and repairs only malformed fields', () => {
  const valid = { id: 'lunch', name: 'Lunch', calories: 450, protein: 25, date: '2026-12-01' };
  const state = restoreState({ profile: { ...DEFAULT_PROFILE, name: 'Jamie', weightKg: 82,
    availableEquipment: null }, meals: [valid, { ...valid, id: 'bad', calories: -50 }, null],
    weighIns: [{ id: 'latest', date: '2026-12-02', weightKg: 82 },
      { id: 'earlier', date: '2026-12-01', weightKg: 83 }],
    activeWorkoutId: 'deleted-workout', completedWorkoutDays: ['2026-02-30', '2026-12-01', '2026-12-01'] });
  assert.equal(state.profile.name, 'Jamie');
  assert.equal(state.profile.weightKg, 82);
  assert.ok(Array.isArray(state.profile.availableEquipment));
  assert.deepEqual(state.meals, [valid]);
  assert.equal(state.activeWorkoutId, null);
  assert.deepEqual(state.completedWorkoutDays, ['2026-12-01']);
  assert.deepEqual(state.weighIns.map((entry) => entry.weightKg), [83, 82]);
});

test('birthday refresh updates age without losing completed onboarding or inventing a 75kg baseline', () => {
  const profile = { ...DEFAULT_PROFILE, name: 'Jamie', city: 'Pune', dateOfBirth: '1990-01-01', age: 25, weightKg: 82 };
  const state = restoreState({ profile, onboardingComplete: true, weighIns: [] });
  assert.equal(state.profile.age, new Date().getFullYear() - 1990);
  assert.equal(state.onboardingComplete, true);
  assert.equal(state.weighIns[0].weightKg, 82);
});
