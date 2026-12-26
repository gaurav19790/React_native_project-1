import assert from 'node:assert/strict';
import test from 'node:test';
import { createMeal, editMealDraft, mealDraftSchema, mealTotals } from '../src/lib/nutrition';
const draft = {
  name: 'Rice',
  calories: 130,
  protein: 2.69,
  carbs: 28.17,
  fat: 0.28,
  portion: '100g',
  servings: 2,
  mealGroup: 'Lunch' as const,
};
test('portions scale once and edit round-trip does not double calories', () => {
  const original = createMeal(draft, '2026-11-19', 'database', 'rice');
  assert.equal(original.calories, 260);
  const edited = createMeal(editMealDraft(original), original.date, original.source, original.id);
  assert.equal(edited.calories, 260);
  assert.equal(edited.servings, 2);
  assert.equal(edited.id, original.id);
});
test('daily totals isolate dates and tolerate legacy missing macros', () => {
  const a = createMeal(draft, '2026-11-19');
  const b = createMeal({ ...draft, servings: 1 }, '2026-11-18');
  assert.equal(mealTotals([a, b], '2026-11-19').calories, 260);
  assert.equal(mealTotals([a, b], '2026-11-18').calories, 130);
  assert.equal(
    mealTotals([{ id: 'old', name: 'Old', date: '2026-11-19', calories: 100 }], '2026-11-19')
      .protein,
    0,
  );
});
test('invalid portions, blank/non-finite calories and negative macros cannot be logged', () => {
  for (const patch of [
    { name: '' },
    { servings: 0 },
    { servings: NaN },
    { servings: 30 },
    { calories: Infinity },
    { protein: -1 },
    { fat: 600 },
    { mealGroup: 'Unknown' },
  ])
    assert.equal(mealDraftSchema.safeParse({ ...draft, ...patch }).success, false);
});
