import type { UserProfile } from '../../data/default-profile';

// Account identity can seed a blank name, never replace saved fitness details.
export function prefillAccountName(profile: UserProfile, displayName?: string | null): UserProfile {
  if (profile.name.trim() || !displayName?.trim()) return profile;
  return { ...profile, name: displayName.trim().slice(0, 80) };
}
