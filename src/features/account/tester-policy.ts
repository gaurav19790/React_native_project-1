// Call only with claims supplied by Firebase Auth, never app-stored profile fields.
export function testerRoleActive(claims: Record<string, unknown>, now = Date.now()) {
  if (claims.gymcoachTester !== true) return false;
  const until = claims.gymcoachTesterUntil;
  return until === undefined || (typeof until === 'number' && Number.isSafeInteger(until) && until * 1000 > now);
}
