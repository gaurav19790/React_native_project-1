import source from '../../data/exercises.json';
import metadata from '../../data/exercise-source.json';
import { UserProfile } from '../../data/default-profile';

export type CatalogExercise = {
  id: string;
  name: string;
  force: string | null;
  level: string;
  mechanic: string | null;
  equipment: string | null;
  primaryMuscles: string[];
  secondaryMuscles: string[];
  instructions: string[];
  category: string;
  images: string[];
};
// `reps` is the legacy stored amount; mode supplies its unit. Old entries remain repetitions.
export type WorkoutEntry = { exerciseId: string; sets: number; reps: number; restSeconds: number; mode?: 'reps' | 'seconds' };
export function workoutAmount(entry: WorkoutEntry) {
  return `${entry.reps} ${entry.mode === 'seconds' ? 'sec' : 'reps'}`;
}
export function prescriptionLabel(amount: string) {
  return /sec|hold|min|\breps?\b/i.test(amount) ? amount : `${amount} reps`;
}
export type SavedWorkout = {
  id: string;
  title: string;
  entries: WorkoutEntry[];
  createdAt: string;
  source: 'manual' | 'ai';
};
export const EXERCISES = (source as CatalogExercise[])
  .filter((e) => e.images.length >= 2 && e.instructions.length > 0)
  .sort((a, b) => a.name.localeCompare(b.name));
export const EXERCISE_MAP = new Map(EXERCISES.map((e) => [e.id, e]));
export const MUSCLES = [...new Set(EXERCISES.flatMap((e) => e.primaryMuscles))].sort();
export const EQUIPMENT = [...new Set(EXERCISES.map((e) => e.equipment ?? 'unspecified'))].sort();
export const exerciseImage = (path: string) =>
  metadata.imageBase + path.split('/').map(encodeURIComponent).join('/');

export function searchExercises(
  list: CatalogExercise[],
  query: string,
  muscle = 'All',
  equipment = 'All',
) {
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return list.filter(
    (e) =>
      (muscle === 'All' || e.primaryMuscles.includes(muscle)) &&
      (equipment === 'All' || (e.equipment ?? 'unspecified') === equipment) &&
      words.every((word) =>
        `${e.name} ${e.primaryMuscles.join(' ')} ${e.secondaryMuscles.join(' ')} ${e.equipment ?? ''} ${e.category}`
          .toLowerCase()
          .includes(word),
      ),
  );
}
export function equipmentForProfile(p: UserProfile) {
  const aliases: Record<string, string> = {
    dumbbells: 'dumbbell',
    cable_machine: 'cable',
    barbell: 'barbell',
    kettlebells: 'kettlebells',
    bands: 'bands',
  };
  return ['body only', ...p.availableEquipment.map((e) => aliases[e] ?? e)];
}
export function validateWorkoutEntries(entries: unknown): entries is WorkoutEntry[] {
  return (
    Array.isArray(entries) &&
    entries.length > 0 &&
    entries.length <= 12 &&
    new Set(entries.map((e) => e?.exerciseId)).size === entries.length &&
    entries.every(
      (e) =>
        e &&
        EXERCISE_MAP.has(e.exerciseId) &&
        Number.isInteger(e.sets) &&
        e.sets >= 1 &&
        e.sets <= 8 &&
        (e.mode === undefined || e.mode === 'reps' || e.mode === 'seconds') &&
        Number.isInteger(e.reps) &&
        e.reps >= 1 &&
        e.reps <= (e.mode === 'seconds' ? 3600 : 50) &&
        Number.isInteger(e.restSeconds) &&
        e.restSeconds >= 15 &&
        e.restSeconds <= 300,
    )
  );
}
export function restoreWorkouts(value: unknown): SavedWorkout[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (w) =>
        w &&
        typeof w.id === 'string' &&
        typeof w.title === 'string' &&
        w.title.length <= 80 &&
        typeof w.createdAt === 'string' &&
        ['manual', 'ai'].includes(w.source) &&
        validateWorkoutEntries(w.entries),
    )
    .slice(0, 50);
}
