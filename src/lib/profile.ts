import { z } from 'zod';
import { UserProfile } from '../data/default-profile';

export function ageFromBirthDate(value: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== m - 1 || date.getDate() !== d) return NaN;
  return (
    now.getFullYear() -
    y -
    (now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d) ? 1 : 0)
  );
}

export const profileSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your name (at least 2 characters).').max(80),
    dateOfBirth: z.string().refine((v) => {
      const age = ageFromBirthDate(v);
      return age >= 18 && age <= 100;
    }, 'Enter a valid birth date. This version is for adults aged 18–100.'),
    city: z.string().trim().min(2, 'Enter your city.').max(100),
    country: z.string().trim().min(2).max(100),
    age: z.number().int().min(18).max(100),
    gender: z.enum(['male', 'female']),
    heightCm: z.number().min(100).max(250),
    weightKg: z.number().min(25).max(350),
    targetWeightKg: z.number().min(25).max(350),
    fitnessGoal: z.enum(['cutting', 'bulking', 'lean_muscle', 'normal']),
    experienceLevel: z.enum(['beginner', 'intermediate', 'advanced']),
    workoutLocation: z.enum(['gym', 'home']),
    workoutDaysPerWeek: z.number().int().min(2).max(7),
    sessionDurationMinutes: z.number().int().min(15).max(180),
    dietPreference: z.enum(['vegetarian', 'omnivore']),
    foodAllergies: z.array(z.string().max(80)).max(20),
    activityLevel: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active']),
    availableEquipment: z.array(z.string().max(60)).max(20),
    goalDescription: z.string().max(1000),
    healthNotes: z.string().max(1000),
    aiConsent: z.boolean(),
  })
  .superRefine((p, ctx) => {
    if (p.age !== ageFromBirthDate(p.dateOfBirth))
      ctx.addIssue({
        code: 'custom',
        path: ['dateOfBirth'],
        message: 'Age must match your birth date.',
      });
    if (p.fitnessGoal === 'cutting' && p.targetWeightKg >= p.weightKg)
      ctx.addIssue({
        code: 'custom',
        path: ['targetWeightKg'],
        message: 'For fat loss, choose a target below your current weight.',
      });
    if (p.fitnessGoal === 'bulking' && p.targetWeightKg <= p.weightKg)
      ctx.addIssue({
        code: 'custom',
        path: ['targetWeightKg'],
        message: 'For weight gain, choose a target above your current weight.',
      });
    if (p.fitnessGoal === 'lean_muscle' && p.targetWeightKg < p.weightKg)
      ctx.addIssue({
        code: 'custom',
        path: ['targetWeightKg'],
        message:
          'For lean muscle, keep your current weight or choose gradual gain. Choose fat loss if lowering your weight is the main goal.',
      });
  });

// Avoid including identifying details in AI payloads or cache keys.
export function coachingContext(p: UserProfile) {
  return {
    age: p.dateOfBirth ? ageFromBirthDate(p.dateOfBirth) : p.age,
    gender: p.gender,
    heightCm: p.heightCm,
    weightKg: p.weightKg,
    targetWeightKg: p.targetWeightKg,
    fitnessGoal: p.fitnessGoal,
    experienceLevel: p.experienceLevel,
    workoutLocation: p.workoutLocation,
    workoutDaysPerWeek: p.workoutDaysPerWeek,
    sessionDurationMinutes: p.sessionDurationMinutes,
    dietPreference: p.dietPreference,
    foodAllergies: p.foodAllergies,
    activityLevel: p.activityLevel,
    availableEquipment: p.availableEquipment,
    goalDescription: p.goalDescription,
    healthNotes: p.healthNotes,
  };
}
export const profileKey = (p: UserProfile) => JSON.stringify(coachingContext(p));
