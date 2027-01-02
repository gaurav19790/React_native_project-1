import assert from 'node:assert/strict';
import test from 'node:test';
import { remainingRestSeconds, suggestedRestSeconds } from '../../src/features/workouts/rest-timer';

test('rest clock uses elapsed wall time, including suspension, rather than counting ticks', () => {
  assert.equal(remainingRestSeconds(120000, 1000), 119);
  assert.equal(remainingRestSeconds(120000, 119999), 1);
  assert.equal(remainingRestSeconds(120000, 120000), 0);
  assert.equal(remainingRestSeconds(120000, 300000), 0);
  assert.equal(suggestedRestSeconds('90–120 sec'), 120);
  assert.equal(suggestedRestSeconds('As needed'), 90);
  assert.equal(suggestedRestSeconds('99999 sec'), 300);
});
