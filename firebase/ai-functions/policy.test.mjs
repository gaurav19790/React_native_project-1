import test from 'node:test';
import assert from 'node:assert/strict';
import { reserveAllowance, validateWorkout } from './policy.mjs';
test('daily user/global limits and cooldown reserve before provider use', () => {
  assert.equal(reserveAllowance({ count: 0, lastAt: 0 }, { count: 0 }, 20000).user.count, 1);
  for (const [user, global] of [[{ count: 2, lastAt: 0 }, { count: 0 }], [{ count: 0, lastAt: 0 }, { count: 20 }], [{ count: 0, lastAt: 19000 }, { count: 0 }]])
    assert.throws(() => reserveAllowance(user, global, 20000));
});
test('workout output cannot introduce unavailable movements, duplicates or excess duration', () => {
  const entry = { exerciseId: 'squat', sets: 2, reps: 10, restSeconds: 60 };
  assert.equal(validateWorkout([entry], [{ id: 'squat' }], 15), true);
  assert.equal(validateWorkout([entry], [], 15), false);
  assert.equal(validateWorkout([entry, entry], [{ id: 'squat' }], 15), false);
  assert.equal(validateWorkout([{ ...entry, sets: 5, reps: 30, restSeconds: 180 }], [{ id: 'squat' }], 15), false);
});
