import assert from 'node:assert/strict';
import test from 'node:test';
import { validateAIResponse } from '../../src/services/ai-response';

test('coach responses require the expected shape and strip unrelated fields', () => {
  assert.deepEqual(validateAIResponse('ai-coach', { action: 'explain' }, { explanation: 'Review your plan.', weightKg: 200 }), { explanation: 'Review your plan.' });
  assert.throws(() => validateAIResponse('ai-coach', { action: 'explain' }, { explanation: null }), /could not be verified/);
  assert.throws(() => validateAIResponse('ai-coach', { action: 'interpret' }, { fitnessGoal: 'extreme', explanation: 'No.' }), /could not be verified/);
});

test('food estimates reject invalid nutrients and inconsistent usable flags before logging', () => {
  const item = { name: 'Banana', portion: '120 g', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 };
  const data = { usable: true, summary: 'Estimate', assumptions: ['Portion supplied'], items: [item] };
  assert.deepEqual(validateAIResponse('vision-assistant', {}, data), data);
  for (const invalid of [{ ...data, items: [] }, { ...data, usable: false }, { ...data, items: [{ ...item, calories: -1 }] }, { ...data, items: [{ ...item, protein: NaN }] }])
    assert.throws(() => validateAIResponse('vision-assistant', {}, invalid), /could not be verified/);
  assert.deepEqual(validateAIResponse('vision-assistant', {}, { ...data, usable: false, items: [] }), { ...data, usable: false, items: [] });
});

test('AI workout responses obey catalog eligibility, uniqueness and the duration budget', () => {
  const input = { equipment: ['dumbbell'], muscle: 'All', experience: 'beginner', duration: 45 };
  const entry = { exerciseId: 'Dumbbell_Bicep_Curl', sets: 2, reps: 10, restSeconds: 60 };
  const response = { title: 'Upper body', explanation: 'Review before training.', entries: [entry] };
  assert.deepEqual(validateAIResponse('workout-assistant', input, response), response);
  for (const entries of [[{ ...entry, exerciseId: 'invented' }], [entry, entry], [{ ...entry, sets: 5, reps: 30, restSeconds: 180 }]])
    assert.throws(() => validateAIResponse('workout-assistant', { ...input, duration: 15 }, { ...response, entries }), /could not be verified/);
  assert.throws(() => validateAIResponse('workout-assistant', { ...input, equipment: [] }, response), /could not be verified/);
});

test('meal plans require structured bounded meals instead of unverified prose', () => {
  assert.throws(() => validateAIResponse('meal-plan', {}, { summary: 'Text only', meals: [] }), /could not be verified/);
  assert.throws(() => validateAIResponse('other', {}, {}), /not supported/);
});
