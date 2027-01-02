export function reserveAllowance(user, global, now = Date.now(), userLimit = 2, globalLimit = 20) {
  if (user.count >= userLimit || global.count >= globalLimit || now - user.lastAt < 15000)
    throw new Error('AI_LIMIT');
  return { user: { count: user.count + 1, lastAt: now }, global: { count: global.count + 1 } };
}
export function validateWorkout(entries, candidates, duration) {
  const ids = new Set(candidates.map(e => e.id));
  return entries.length > 0 && entries.length <= 8 &&
    new Set(entries.map(e => e.exerciseId)).size === entries.length &&
    entries.every(e => ids.has(e.exerciseId)) &&
    entries.reduce((sum, e) => sum + e.sets * (e.reps * 3 + e.restSeconds), 300) <= duration * 60;
}
