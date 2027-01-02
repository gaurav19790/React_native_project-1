import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_PROFILE, INITIAL_STATE } from '../../src/data/default-profile';
import { applyProfileDraft, validateProfileDraft } from '../../src/features/profile/profile-editing';
import { ageFromBirthDate } from '../../src/features/profile/profile';

const profile = () => ({ ...DEFAULT_PROFILE, name: 'Profile QA', city: 'Pune', dateOfBirth: '1996-06-15', age: ageFromBirthDate('1996-06-15'), weightKg: 83, targetWeightKg: 70, fitnessGoal: 'lean_muscle' as const });

test('goal and target are validated together before changing any saved data', () => {
  const original = { ...INITIAL_STATE, profile: profile() };
  const snapshot = JSON.stringify(original);
  const draft = { ...original.profile, fitnessGoal: 'bulking' as const };
  assert.equal(validateProfileDraft(draft).success, false);
  assert.throws(() => applyProfileDraft(original, draft), /target above/);
  assert.equal(JSON.stringify(original), snapshot);
  const next = applyProfileDraft(original, { ...draft, targetWeightKg: 90 });
  assert.equal(next.profile.fitnessGoal, 'bulking');
  assert.equal(next.profile.targetWeightKg, 90);
  assert.equal(next.weighIns, original.weighIns);
});

test('applying a goal/target draft preserves newer diary and routine data from the latest snapshot', () => {
  const original = { ...INITIAL_STATE, profile: profile() };
  const draft = { ...original.profile, targetWeightKg: 72 };
  const latest = { ...original, meals: [{ id: 'new-meal', name: 'Lunch', calories: 500, date: '2026-11-18' }] };
  const next = applyProfileDraft(latest, draft);
  assert.equal(next.meals, latest.meals);
  assert.equal(next.workoutSessions, latest.workoutSessions);
  assert.equal(next.trainingLogs, latest.trainingLogs);
  assert.equal(next.savedWorkouts, latest.savedWorkouts);
  assert.equal(next.profile.targetWeightKg, 72);
  assert.equal(original.profile.targetWeightKg, 70);
});

test('only an actual current-weight change adds a weigh-in, not goal or target edits', () => {
  const original = { ...INITIAL_STATE, profile: profile(), weighIns: [{ id: 'past', date: '2026-11-17', weightKg: 83 }] };
  const next = applyProfileDraft(original, { ...original.profile, weightKg: 82 }, new Date(2026,10,18,12));
  assert.equal(next.weighIns.length, 2);
  assert.equal(next.weighIns[1].weightKg, 82);
  const targetOnly = applyProfileDraft(next, { ...next.profile, targetWeightKg: 71 }, new Date(2026,10,18,13));
  assert.equal(targetOnly.weighIns, next.weighIns);
});

test('birthday-derived age does not block valid preference edits; incomplete measurements never persist', () => {
  const current = { ...INITIAL_STATE, profile: profile() };
  const next = applyProfileDraft(current, { ...current.profile, age: 20 });
  assert.equal(next.profile.age, ageFromBirthDate(current.profile.dateOfBirth));
  for (const targetWeightKg of [0, NaN, Infinity])
    assert.throws(() => applyProfileDraft(current, { ...current.profile, targetWeightKg }));
  assert.equal(current.profile.targetWeightKg, 70);
});
