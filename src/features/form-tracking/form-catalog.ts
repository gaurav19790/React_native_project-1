import { EXERCISE_MAP, type CatalogExercise } from '../workouts/exercises';
import catalog from '../../data/exercises.json';
import type { SupportedMovement } from './form-analysis';

export type FormGuide = {
  id: string;
  title: string;
  referenceIds: string[];
  live?: SupportedMovement;
  note?: string;
};
export const FORM_GUIDES: FormGuide[] = [
  { id: 'Bodyweight_Squat', title: 'Squat', referenceIds: ['Bodyweight_Squat'], live: 'Squat' },
  { id: 'Barbell_Deadlift', title: 'Deadlift', referenceIds: ['Barbell_Deadlift'] },
  { id: 'Pushups', title: 'Push-up', referenceIds: ['Pushups'], live: 'Push-up' },
  {
    id: 'Barbell_Bench_Press_-_Medium_Grip',
    title: 'Bench press',
    referenceIds: ['Barbell_Bench_Press_-_Medium_Grip'],
  },
  { id: 'Plank', title: 'Plank', referenceIds: ['Plank'] },
  { id: 'Dumbbell_Lunges', title: 'Lunge', referenceIds: ['Dumbbell_Lunges'] },
  {
    id: 'Standing_Military_Press',
    title: 'Overhead press',
    referenceIds: ['Standing_Military_Press'],
  },
  {
    id: 'Dumbbell_Bicep_Curl',
    title: 'Biceps curl',
    referenceIds: ['Dumbbell_Bicep_Curl'],
    live: 'Biceps curl',
  },
  { id: 'Pullups', title: 'Pull-up', referenceIds: ['Pullups'] },
  {
    id: 'Burpee',
    title: 'Burpee',
    referenceIds: ['Bodyweight_Squat', 'Pushups'],
    note: 'Component-position references only: squat and plank/push-up. A complete burpee sequence is not illustrated. Learn the full sequence with a qualified coach; no live counter is provided.',
  },
  { id: 'Sit-Up', title: 'Sit-up', referenceIds: ['Sit-Up'] },
  { id: 'Bent_Over_Barbell_Row', title: 'Bent-over row', referenceIds: ['Bent_Over_Barbell_Row'] },
  { id: 'Romanian_Deadlift', title: 'Romanian deadlift', referenceIds: ['Romanian_Deadlift'] },
  { id: 'Barbell_Hip_Thrust', title: 'Hip thrust', referenceIds: ['Barbell_Hip_Thrust'] },
  {
    id: 'Split_Squat_with_Dumbbells',
    title: 'Bulgarian split squat',
    referenceIds: ['Split_Squat_with_Dumbbells'],
    note: 'Dumbbell split-squat reference. Follow the catalog setup for this variation; the camera does not assess rear-foot support.',
  },
  { id: 'Leg_Press', title: 'Leg press', referenceIds: ['Leg_Press'] },
  { id: 'Standing_Calf_Raises', title: 'Calf raise', referenceIds: ['Standing_Calf_Raises'] },
  { id: 'Wide-Grip_Lat_Pulldown', title: 'Lat pulldown', referenceIds: ['Wide-Grip_Lat_Pulldown'] },
  { id: 'Seated_Cable_Rows', title: 'Seated cable row', referenceIds: ['Seated_Cable_Rows'] },
  { id: 'Face_Pull', title: 'Face pull', referenceIds: ['Face_Pull'] },
  { id: 'Dips_-_Triceps_Version', title: 'Triceps dips', referenceIds: ['Dips_-_Triceps_Version'] },
  { id: 'Side_Lateral_Raise', title: 'Lateral raise', referenceIds: ['Side_Lateral_Raise'] },
  { id: 'Hanging_Leg_Raise', title: 'Hanging leg raise', referenceIds: ['Hanging_Leg_Raise'] },
  { id: 'Mountain_Climbers', title: 'Mountain climbers', referenceIds: ['Mountain_Climbers'] },
  {
    id: 'One-Arm_Kettlebell_Swings',
    title: 'Kettlebell swing',
    referenceIds: ['One-Arm_Kettlebell_Swings'],
    note: 'Single-arm illustration reference only, not a two-handed swing. Written instructions are missing from this catalog entry; this is not a complete technique guide.',
  },
];
export const FORM_GUIDE_MAP = new Map(FORM_GUIDES.map((g) => [g.id, g]));
export function formReferences(guide: FormGuide): CatalogExercise[] {
  return guide.referenceIds
    .map((id) => EXERCISE_MAP.get(id) ?? (catalog as CatalogExercise[]).find(e => e.id === id && e.images.length >= 2))
    .filter((r): r is CatalogExercise => Boolean(r));
}
