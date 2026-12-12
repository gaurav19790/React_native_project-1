import { z } from 'zod';
import type { LoggedMeal } from '../data/default-profile';

export const mealGroups = ['Breakfast', 'Lunch', 'Dinner', 'Snack'] as const;
export type MealGroup = (typeof mealGroups)[number];
export const mealDraftSchema = z
  .object({
    name: z.string().trim().min(1, 'Enter a food or meal name.').max(160),
    calories: z.number().finite().min(0).max(10000),
    protein: z.number().finite().min(0).max(500),
    carbs: z.number().finite().min(0).max(1500),
    fat: z.number().finite().min(0).max(500),
    servings: z.number().finite().min(0.1).max(20),
    portion: z.string().max(200),
    mealGroup: z.enum(mealGroups),
  })
  .refine((m) => m.calories * m.servings <= 20000, 'Check the total calories and portion count.');
export type MealDraft = z.infer<typeof mealDraftSchema>;
export function mealTotals(meals: LoggedMeal[], date: string) {
  return meals
    .filter((m) => m.date === date)
    .reduce(
      (sum, m) => ({
        calories: sum.calories + m.calories,
        protein: sum.protein + (m.protein ?? 0),
        carbs: sum.carbs + (m.carbs ?? 0),
        fat: sum.fat + (m.fat ?? 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 },
    );
}
export function createMeal(
  draft: MealDraft,
  date: string,
  source: LoggedMeal['source'] = 'manual',
  id?: string,
): LoggedMeal {
  const p = mealDraftSchema.parse(draft);
  const round = (v: number) => Math.round(v * p.servings * 10) / 10;
  return {
    id: id ?? `meal-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: p.name,
    date,
    createdAt: new Date().toISOString(),
    calories: round(p.calories),
    protein: round(p.protein),
    carbs: round(p.carbs),
    fat: round(p.fat),
    servings: p.servings,
    portion: p.portion,
    mealGroup: p.mealGroup,
    source,
  };
}
export function editMealDraft(meal: LoggedMeal): MealDraft {
  const servings = meal.servings && meal.servings > 0 ? meal.servings : 1;
  return {
    name: meal.name,
    servings,
    portion: meal.portion ?? '',
    mealGroup: meal.mealGroup ?? 'Snack',
    calories: meal.calories / servings,
    protein: (meal.protein ?? 0) / servings,
    carbs: (meal.carbs ?? 0) / servings,
    fat: (meal.fat ?? 0) / servings,
  };
}
