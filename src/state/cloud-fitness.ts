import type { AppState } from '../data/default-profile';
import type { CloudFitnessState } from '../features/account/account-types';
import { FIREBASE_ACCOUNTS } from '../features/account/account-mode';
import { supabase } from '../services/supabase';
export const accountCloudConfigured = FIREBASE_ACCOUNTS || Boolean(supabase);
export async function loadCloudFitness(uid: string): Promise<CloudFitnessState | null> {
  if (FIREBASE_ACCOUNTS) return (await import('../services/firebase/firebase-fitness')).firebaseFitness().load(uid);
  if (!supabase) throw new Error('Cloud accounts unavailable.');
  const { data, error } = await supabase.from('fitness_states').select('state,revision').eq('user_id', uid).maybeSingle();
  if (error) throw error;
  return data;
}
export async function saveCloudFitness(uid: string, state: AppState, revision: number) {
  if (FIREBASE_ACCOUNTS) return (await import('../services/firebase/firebase-fitness')).firebaseFitness().save(uid, state, revision);
  if (!supabase) throw new Error('Cloud accounts unavailable.');
  const { data, error } = await supabase.rpc('save_fitness_state', { payload: state, expected_revision: revision });
  if (error) throw error;
  return Number(data);
}
