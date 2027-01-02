export function testerRoleActive(claims, now = Date.now()) {
  if (claims.gymcoachTester !== true) return false;
  const until = claims.gymcoachTesterUntil;
  return until === undefined || (typeof until === 'number' && Number.isSafeInteger(until) && until * 1000 > now);
}
