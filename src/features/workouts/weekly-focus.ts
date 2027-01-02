import { EXERCISE_MAP } from './exercises';
import type { TrainingLog } from './training-log';

export const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export type Weekday = typeof weekdays[number];
export const focusLabels = {
  full: 'Full body',
  upper: 'Upper body',
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  arms: 'Arms & biceps',
  biceps: 'Biceps',
  triceps: 'Triceps',
  legs: 'Legs',
  core: 'Core',
};
export type TrainingFocus = keyof typeof focusLabels;
export type WeeklyFocus = Partial<Record<Weekday, TrainingFocus>>;
export const focusOptions = Object.keys(focusLabels) as TrainingFocus[];

export function restoreWeeklyFocus(input: unknown): WeeklyFocus {
  const result: WeeklyFocus = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) return result;
  for (const day of weekdays) {
    const choice = (input as Record<string, unknown>)[day];
    if (focusOptions.some(focus => focus === choice)) result[day] = choice as TrainingFocus;
  }
  return result;
}

const muscleFocus: Record<string, TrainingFocus> = {
  abdominals: 'core', chest: 'chest', shoulders: 'shoulders', biceps: 'arms', triceps: 'arms',
  lats: 'back', 'middle back': 'back', 'lower back': 'back', traps: 'back',
  hamstrings: 'legs', quadriceps: 'legs', glutes: 'legs', calves: 'legs',
};

// Dirichlet prior with one extra vote for the scheduled split. Each previous
// occurrence of this weekday supplies one vote, divided by its working-set mix.
// Recompute on device so edits, deletions and switching accounts take effect.
export function suggestFocus(
  weekday: Weekday,
  planned: TrainingFocus,
  choices: TrainingFocus[],
  logs: TrainingLog[],
  today: string,
) {
  const byDate = new Map<string, Map<TrainingFocus, number>>();
  const dayIndex = (weekdays.indexOf(weekday) + 1) % 7;
  const cutoff = Date.parse(today + 'T00:00:00Z') - 84 * 86_400_000;
  for (const log of logs) {
    const date = new Date(log.date + 'T00:00:00Z');
    if (log.date >= today || date.getTime() < cutoff || date.getUTCDay() !== dayIndex) continue;
    const muscle = EXERCISE_MAP.get(log.exerciseId)?.primaryMuscles[0];
    const group = muscle && muscleFocus[muscle];
    const sets = log.sets.filter(set => set.kind !== 'warmup').length;
    if (!sets || !group || !choices.includes(group)) continue;
    const counts = byDate.get(log.date) ?? new Map<TrainingFocus, number>();
    counts.set(group, (counts.get(group) ?? 0) + sets);
    byDate.set(log.date, counts);
  }
  const score = (focus: TrainingFocus) => {
    let votes = focus === planned ? 2 : 1;
    for (const counts of byDate.values()) {
      const total = Array.from(counts.values()).reduce((sum, n) => sum + n, 0);
      votes += (counts.get(focus) ?? 0) / total;
    }
    return votes;
  };
  const focus = choices.reduce((best, option) => score(option) > score(best) ? option : best, planned);
  return { focus, days: byDate.size };
}
