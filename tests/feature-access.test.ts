import assert from 'node:assert/strict';
import test from 'node:test';
import { savedRoutineLimit, canUseInsightRange } from '../src/lib/feature-access';
test('only verified paid membership unlocks expanded limits and summary ranges', () => {
  for (const status of ['free', 'unknown'] as const) {
    assert.equal(savedRoutineLimit(status), 3);
    assert.equal(canUseInsightRange(status, 7), true);
    assert.equal(canUseInsightRange(status, 30), false);
    assert.equal(canUseInsightRange(status, 90), false);
  }
  assert.equal(savedRoutineLimit('paid'), 50);
  assert.equal(canUseInsightRange('paid', 30), true);
  assert.equal(canUseInsightRange('paid', 90), true);
  assert.equal(canUseInsightRange('paid', 365), false);
});
