import type { FitnessGoal, UserProfile } from '../data/default-profile';

export const FITNESS_GOALS = [
  {
    value: 'lean_muscle',
    label: 'Build lean muscle',
    detail: 'Build strength with gradual muscle growth',
    symbol: '↗',
  },
  { value: 'bulking', label: 'Build muscle', detail: 'Get stronger and gain weight', symbol: '+' },
  {
    value: 'cutting',
    label: 'Lose body fat',
    detail: 'Lean down while building consistency',
    symbol: '↘',
  },
  {
    value: 'normal',
    label: 'Stay fit & maintain',
    detail: 'Move more, feel better, stay consistent',
    symbol: '≈',
  },
] as const;
export function goalLabel(goal: FitnessGoal) {
  return FITNESS_GOALS.find((g) => g.value === goal)?.label ?? 'Stay fit & maintain';
}
export function goalNutritionGuide(goal: FitnessGoal) {
  if (goal === 'lean_muscle')
    return 'Start near estimated maintenance if keeping your weight, or with a small estimated surplus if gaining. Lean muscle is a gradual training goal; no plan can guarantee muscle gain without fat gain.';
  if (goal === 'bulking')
    return 'A modest estimated surplus supports gradual weight gain alongside resistance training. Monitor your weight trend, strength, appetite, and recovery rather than forcing rapid gain.';
  if (goal === 'cutting')
    return 'An estimated calorie deficit supports weight loss. Keep resistance training and recovery in your routine. Food logs and calorie targets are estimates, not precise measurements.';
  return 'Start around estimated maintenance and build consistent movement, meals, and sleep. Review your energy and weight trend over several weeks.';
}
// Lean muscle can be pursued at the current weight; it does not require a bulk.
export function selectFitnessGoal(
  profile: UserProfile,
  fitnessGoal: FitnessGoal,
): Partial<UserProfile> {
  const patch: Partial<UserProfile> = { fitnessGoal };
  if (fitnessGoal === 'lean_muscle' && profile.targetWeightKg < profile.weightKg)
    patch.targetWeightKg = profile.weightKg;
  return patch;
}
export function trainingGuide(profile: UserProfile) {
  const level = profile.experienceLevel;
  return {
    title:
      level === 'beginner'
        ? 'Your first weeks, made simple'
        : level === 'advanced'
          ? 'Train with intent. Track what changes.'
          : 'Build on your foundation',
    preparation:
      'Warm up for about 5 minutes, then rehearse each new movement with an easy load. Open Learn for reference photos and instructions.',
    effort:
      level === 'beginner'
        ? 'Choose a load you can control, finishing with about 3 good repetitions left. Learn the movement before adding weight.'
        : 'Log your working weight, reps, and repetitions in reserve. Keep a controlled range you can repeat; adjust effort when recovery is poor.',
    progression:
      'When you can complete every working set at the top of its rep range with controlled technique and about 2 repetitions left, consider the smallest available load increase next time. Otherwise repeat or reduce the load.',
    recovery:
      level === 'beginner'
        ? 'The starter week includes up to 3 strength sessions on separate days. Extra chosen days are easy recovery sessions.'
        : level === 'advanced'
          ? 'The starter week includes up to 5 strength sessions. Use the workout builder to adjust volume and exercise selection; sport-specific or competition programming needs an individual plan.'
          : 'The starter week includes up to 4 strength sessions. Use recovery days and adjust your routine when sleep, fatigue, or performance changes.',
  };
}
