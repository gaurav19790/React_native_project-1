import { test } from 'node:test';
import assert from 'node:assert/strict';
import { platePlan, plateSizes } from '../../src/features/workouts/plate-calculator';

test('barbell loading uses symmetric plates in kg and lb and never rounds the target up', () => {
  assert.deepEqual(platePlan(60, 20, 'kg', plateSizes.kg), { total: 60, plates: [{ size: 20, count: 1 }], exact: true });
  assert.deepEqual(platePlan(135, 45, 'lb', plateSizes.lb), { total: 135, plates: [{ size: 45, count: 1 }], exact: true });
  assert.deepEqual(platePlan(80, 20, 'kg', [20, 15]), { total: 80, plates: [{ size: 15, count: 2 }], exact: true });
  assert.equal(platePlan(64, 20, 'kg', [20, 5])?.total, 60);
  assert.equal(platePlan(25, 20, 'kg', [])?.total, 20);
  assert.equal(platePlan(10, 20, 'kg', [5]), null);
  assert.equal(platePlan(NaN, 20, 'kg', [5]), null);
});
