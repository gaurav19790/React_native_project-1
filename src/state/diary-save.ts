import type { AppState } from '../data/default-profile';
import { restoreFormHistory } from '../features/form-tracking/form-history';
import { restoreTrainingLogs, trainingKey } from '../features/workouts/training-log';
import { restoreWorkoutSessions } from '../features/workouts/workout-session';
import { savedMealSchema } from '../features/nutrition/nutrition';

type Update = (current: AppState) => AppState;
type Save = (update: Update) => Promise<void> | undefined;

export class DiaryUnavailableError extends Error {
  constructor() {
    super('Saving is unavailable while account deletion is in progress. Check your account settings.');
  }
}

// Restoring the whole previous array also recovers entries evicted at the history limit.
// If other writes intervened, undo only records still matching this failed write.
function undoRecords<T>(
  before: T[],
  written: T[],
  current: T[],
  key: (row: T) => string,
  restore: (rows: T[]) => T[],
) {
  if (current === written) return before;
  if (before === written) return current;
  const index = (rows: T[]) => new Map(rows.map((row) => [key(row), row]));
  const original = index(before);
  const attempted = index(written);
  const latest = index(current);
  for (const id of new Set([...original.keys(), ...attempted.keys()])) {
    // Validation rebuilds objects, so identity alone cannot distinguish later edits.
    if (JSON.stringify(latest.get(id)) !== JSON.stringify(attempted.get(id))) continue;
    if (original.has(id)) latest.set(id, original.get(id)!);
    else latest.delete(id);
  }
  return restore([...latest.values()]);
}

/** A single optimistic update for training logs and/or form history. */
export async function saveDiaryChange(save: Save, update: Update): Promise<void> {
  let undo: Update | undefined;
  const write = save((before) => {
    const written = update(before);
    if (written !== before) {
      undo = (current) => ({
        ...current,
        trainingLogs: undoRecords(
          before.trainingLogs, written.trainingLogs, current.trainingLogs,
          trainingKey, restoreTrainingLogs,
        ),
        workoutSessions: undoRecords(
          before.workoutSessions, written.workoutSessions, current.workoutSessions,
          (row) => row.id, restoreWorkoutSessions,
        ),
        savedMeals: undoRecords(
          before.savedMeals, written.savedMeals, current.savedMeals,
          row => row.id, rows => rows.filter(row => savedMealSchema.safeParse(row).success),
        ),
        formHistory: undoRecords(
          before.formHistory ?? [], written.formHistory ?? [], current.formHistory ?? [],
          (row) => row.id, restoreFormHistory,
        ),
      });
    }
    return written;
  });
  if (!write) throw new DiaryUnavailableError();
  try {
    await write;
  } catch (error) {
    if (undo) await save(undo)?.catch(() => {});
    throw error;
  }
}
