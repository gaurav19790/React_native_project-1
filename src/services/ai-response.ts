import { z } from 'zod';
import { EXERCISE_MAP } from '../features/workouts/exercises';

const text = z.string().trim().min(1).max(3000);
const nutrition = { calories: z.number().finite().min(0).max(10000), protein: z.number().finite().min(0).max(500), carbs: z.number().finite().min(0).max(1500), fat: z.number().finite().min(0).max(500) };
const food = z.object({ usable: z.boolean(), summary: text, assumptions: z.array(text).max(8), items: z.array(z.object({ name: text, portion: text, ...nutrition })).max(10) });
const meals = z.object({ summary: text, cautions: z.array(text).max(8), meals: z.array(z.object({ name: text, ingredients: z.array(text).max(15), preparation: text, ...nutrition })).min(1).max(6) });
const workout = z.object({ title: z.string().trim().min(1).max(80), explanation: text, entries: z.array(z.object({ exerciseId: text, sets: z.number().int().min(1).max(5), reps: z.number().int().min(1).max(30), restSeconds: z.number().int().min(30).max(180) })).min(1).max(8) });

// Validate at the mobile boundary too: invalid content must not enter app state.
export function validateAIResponse(service: string, input: Record<string, unknown>, data: unknown): unknown {
  try {
    if (service === 'scan-allowance') return z.object({ limit: z.number().int().positive().max(10), used: z.number().int().nonnegative(), remaining: z.number().int().min(0).max(10), period: z.enum(['day','month']), resetsAt: z.string().datetime(), timeZone: z.literal('Asia/Kolkata') }).parse(data);
    if (service === 'ai-coach') {
      if (input.action === 'interpret') return z.object({ fitnessGoal: z.enum(['cutting', 'bulking', 'lean_muscle', 'normal']), explanation: text }).parse(data);
      if (input.action === 'explain') return z.object({ explanation: text }).parse(data);
    }
    if (service === 'meal-plan') return meals.parse(data);
    if (service === 'vision-assistant') {
      const result = food.parse(data);
      if (result.usable !== (result.items.length > 0)) throw new Error('Invalid food assessment');
      return result;
    }
    if (service === 'workout-assistant') {
      const result = workout.parse(data);
      const allowed = Array.isArray(input.equipment) ? input.equipment : [];
      const valid = new Set(result.entries.map(entry => entry.exerciseId)).size === result.entries.length &&
        result.entries.every(entry => {
          const exercise = EXERCISE_MAP.get(entry.exerciseId);
          return exercise && exercise.category === 'strength' && allowed.includes(exercise.equipment) &&
            (input.muscle === 'All' || exercise.primaryMuscles.includes(String(input.muscle))) &&
            (input.experience !== 'beginner' || exercise.level === 'beginner') &&
            (input.experience === 'advanced' || exercise.level !== 'expert');
        });
      const seconds = result.entries.reduce((total, entry) => total + entry.sets * (entry.reps * 3 + entry.restSeconds), 300);
      if (!valid || typeof input.duration !== 'number' || seconds > input.duration * 60) throw new Error('Invalid workout');
      return result;
    }
  } catch {
    throw new Error('The AI response could not be verified. Nothing was saved. Please retry or use manual tools.');
  }
  throw new Error('This AI response type is not supported.');
}
