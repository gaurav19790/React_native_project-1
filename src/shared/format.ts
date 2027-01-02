import { getLocalDateKey } from '../data/default-profile';

export function todayKey(date = new Date()) {
  return getLocalDateKey(date);
}
export function prettyDate(date: Date) {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
export function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split('-').map(Number);
  return getLocalDateKey(new Date(year, month - 1, day + days));
}
export function dateDistance(from: string, to: string) {
  const parse = (key: string) => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}
export function localTime(value?: string, fallback?: Date) {
  const date = value ? new Date(value) : fallback;
  return date ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
}
export function moneylessNumber(value: string) {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}
