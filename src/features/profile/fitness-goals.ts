import type { FitnessGoal, UserProfile } from '../../data/default-profile';

export const FITNESS_GOALS = [
  {
    value: 'lean_muscle',
    label: 'Build lean muscle',
    detail: 'Build strength while losing, maintaining or gaining weight',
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
export function goalStrategy(profile: UserProfile) {
  const { fitnessGoal, targetWeightKg, weightKg } = profile;
  if (fitnessGoal === 'cutting' || (fitnessGoal === 'lean_muscle' && targetWeightKg < weightKg))
    return { template: 'cutting', strategy: 'calorie_deficit', adjustment: -400 } as const;
  if (fitnessGoal === 'bulking')
    return { template: 'bulking', strategy: 'calorie_surplus', adjustment: 250 } as const;
  if (fitnessGoal === 'lean_muscle' && targetWeightKg > weightKg)
    return { template: 'bulking', strategy: 'small_surplus', adjustment: 100 } as const;
  return { template: 'normal', strategy: 'maintenance', adjustment: 0 } as const;
}

export function goalNutritionGuide(profile: UserProfile) {
  if (profile.fitnessGoal === 'lean_muscle') {
    const { strategy } = goalStrategy(profile);
    if (strategy === 'calorie_deficit')
      return 'Your target is below your current weight. Your plan combines fat loss with strength training to help preserve muscle.';
    if (strategy === 'small_surplus')
      return 'Your target is higher. Your plan uses a small estimated calorie surplus alongside strength training.';
    return 'Your target matches your current weight. Your plan starts near estimated maintenance with strength training.';
  }
  if (profile.fitnessGoal === 'bulking')
    return 'A modest estimated surplus supports gradual weight gain alongside resistance training. Monitor your weight trend, strength, appetite, and recovery rather than forcing rapid gain.';
  if (profile.fitnessGoal === 'cutting')
    return 'An estimated calorie deficit supports weight loss. Keep resistance training and recovery in your routine. Food logs and calorie targets are estimates, not precise measurements.';
  return 'Start around estimated maintenance and build consistent movement, meals, and sleep. Review your energy and weight trend over several weeks.';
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
