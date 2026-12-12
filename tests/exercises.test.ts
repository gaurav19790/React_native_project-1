import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../src/data/default-profile';
import {
  EXERCISES,
  EXERCISE_MAP,
  equipmentForProfile,
  exerciseImage,
  restoreWorkouts,
  searchExercises,
  validateWorkoutEntries,
} from '../src/lib/exercises';
import { buildPlan } from '../src/lib/planner';

test('published catalog has unique identities, instructions, and at least two reference photos', () => {
  assert.equal(EXERCISES.length, 868);
  assert.equal(EXERCISE_MAP.size, EXERCISES.length);
  for (const e of EXERCISES) {
    assert.ok(e.instructions.length > 0, e.id);
    assert.ok(e.images.length >= 2, e.id);
    for (const path of e.images)
      assert.ok(
        exerciseImage(path).startsWith(
          'https://raw.githubusercontent.com/yuhonas/free-exercise-db/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/exercises/',
        ),
      );
  }
});
test('search combines text, primary muscle and equipment filters', () => {
  const results = searchExercises(EXERCISES, 'bench press', 'chest', 'barbell');
  assert.ok(results.length > 0);
  assert.ok(results.every((e) => e.equipment === 'barbell' && e.primaryMuscles.includes('chest')));
  assert.equal(searchExercises(EXERCISES, 'zzzz unknown').length, 0);
  assert.ok(equipmentForProfile(DEFAULT_PROFILE).includes('dumbbell'));
});
test('saved workouts reject unknown IDs, duplicates and invalid set prescriptions', () => {
  const good = [{ exerciseId: EXERCISES[0].id, sets: 3, reps: 10, restSeconds: 60 }];
  assert.ok(validateWorkoutEntries(good));
  for (const entries of [
    [],
    [good[0], good[0]],
    [{ ...good[0], exerciseId: 'made-up' }],
    [{ ...good[0], sets: 0 }],
    [{ ...good[0], reps: NaN }],
    [{ ...good[0], restSeconds: 900 }],
  ])
    assert.equal(validateWorkoutEntries(entries), false);
  assert.equal(
    restoreWorkouts([
      {
        id: '1',
        title: 'Custom',
        createdAt: new Date().toISOString(),
        source: 'manual',
        entries: good,
      },
    ]).length,
    1,
  );
  assert.deepEqual(restoreWorkouts(undefined), []);
});
test('every starter-plan movement resolves to catalog photos and instructions', () => {
  for (const days of [2, 3, 4, 5, 6, 7])
    for (const day of buildPlan({ ...DEFAULT_PROFILE, workoutDaysPerWeek: days }).workout.split)
      for (const exercise of day.exercises)
        assert.ok(EXERCISE_MAP.has(exercise.exerciseId!), exercise.name);
});
