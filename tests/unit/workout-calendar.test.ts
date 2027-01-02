import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE } from '../../src/data/default-profile';
import { buildPlan } from '../../src/features/workouts/planner';
import { EXERCISE_MAP } from '../../src/features/workouts/exercises';

test('all seven days remain selectable even when the recommended schedule contains only three', () => {
  const plan = buildPlan(DEFAULT_PROFILE);
  assert.equal(plan.workout.daysPerWeek,3);
  assert.equal(plan.workout.calendar.length,7);
  for(const name of ['Saturday','Sunday']) {
    const day=plan.workout.calendar.find(day=>day.day===name)!;
    assert.equal(day.focus,'Active recovery');
    assert.ok(day.choices.includes('chest'));
  }
});

test('a recurring weekend selection overrides recovery guidance without changing weekdays or history keys', () => {
  const before=buildPlan(DEFAULT_PROFILE);
  const after=buildPlan(DEFAULT_PROFILE,{Saturday:'chest',Sunday:'back'});
  const saturday=after.workout.calendar.find(day=>day.day==='Saturday')!;
  const sunday=after.workout.calendar.find(day=>day.day==='Sunday')!;
  assert.equal(saturday.selectedFocus,'chest');
  assert.equal(sunday.selectedFocus,'back');
  assert.equal(saturday.defaultRecovery,true);
  assert.ok(saturday.exercises.every(e=>EXERCISE_MAP.get(e.exerciseId!)!.primaryMuscles.includes('chest')));
  assert.deepEqual(after.workout.split,before.workout.split);
  assert.equal(after.workout.calendar.find(day=>day.day==='Wednesday')!.planKey,'1');
  assert.equal(before.workout.calendar.find(day=>day.day==='Saturday')!.focus,'Active recovery');
});
