import type { TrainingFocus } from './weekly-focus';

// These buttons describe the primary training target, not secondary involvement.
// Full-body and upper-body plans intentionally combine muscle groups.
export const focusTargets: Partial<Record<TrainingFocus, readonly string[]>> = {
  chest: ['chest'],
  back: ['lats', 'middle back', 'lower back', 'traps'],
  shoulders: ['shoulders'],
  biceps: ['biceps'],
  triceps: ['triceps'],
  arms: ['biceps', 'triceps'],
  legs: ['quadriceps', 'hamstrings', 'glutes', 'calves', 'adductors', 'abductors'],
  core: ['abdominals'],
};

export function matchesTrainingFocus(primaryMuscles: readonly string[], focus: TrainingFocus) {
  const targets = focusTargets[focus];
  return !targets || primaryMuscles.some(muscle => targets.includes(muscle));
}
