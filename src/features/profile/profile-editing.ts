import type { AppState, UserProfile } from '../../data/default-profile';
import { getLocalDateKey } from '../../data/default-profile';
import { ageFromBirthDate, profileSchema } from './profile';

export function validateProfileDraft(draft: UserProfile) {
  return profileSchema.safeParse({ ...draft, age: ageFromBirthDate(draft.dateOfBirth) });
}

// Apply a complete valid draft to the latest snapshot, never a stale screen copy.
export function applyProfileDraft(current: AppState, draft: UserProfile, at = new Date()): AppState {
  const result = validateProfileDraft(draft);
  if (!result.success) throw new Error(result.error.issues[0].message);
  const profile = result.data;
  const date = getLocalDateKey(at);
  const weighIns = profile.weightKg === current.profile.weightKg ? current.weighIns : [
    ...current.weighIns.filter(entry => entry.date !== date),
    { id: `profile-${at.getTime()}`, weightKg: profile.weightKg, date, createdAt: at.toISOString() },
  ].sort((a,b) => a.date.localeCompare(b.date));
  return { ...current, profile, weighIns };
}
