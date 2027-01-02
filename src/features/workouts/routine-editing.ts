import { validateWorkoutEntries, type SavedWorkout } from './exercises';

// Updating a routine keeps its identity. Diary entries are separate records.
export function writeRoutine(
  routines: SavedWorkout[], next: SavedWorkout, limit: number, original?: SavedWorkout,
) {
  if (!next.id || !next.title.trim() || next.title.length > 80 || !validateWorkoutEntries(next.entries))
    throw new Error('Check the routine name and exercise targets before saving.');
  const existing = routines.find(item => item.id === next.id);
  if (original) {
    if (!existing || original.id !== next.id || JSON.stringify(existing) !== JSON.stringify(original))
      throw new Error('This routine changed or was deleted. Reopen it before editing again.');
  } else if (existing) {
    throw new Error('This routine already exists. Reopen it to edit.');
  } else if (routines.length >= limit) {
    throw new Error('Your saved routine limit is reached. Edit an existing routine or remove one first.');
  }
  const copy = { ...next, title: next.title.trim(), entries: next.entries.map(entry => ({ ...entry })) };
  return original ? routines.map(item => item.id === next.id ? copy : item) : [...routines, copy];
}
