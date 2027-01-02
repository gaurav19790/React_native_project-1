export function suggestedRestSeconds(guidance?: string) {
  if (!guidance || !/sec/i.test(guidance)) return 90;
  const seconds = Number(guidance.match(/\d+/g)?.at(-1));
  return Number.isFinite(seconds) ? Math.max(15, Math.min(300, seconds)) : 90;
}
export function remainingRestSeconds(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}
