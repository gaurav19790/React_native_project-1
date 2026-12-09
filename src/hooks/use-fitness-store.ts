import AsyncStorage from '../lib/device-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, INITIAL_STATE } from '../data/default-profile';
import { supabase } from '../lib/supabase';
import { restoreWorkouts } from '../lib/exercises';
import { restoreTrainingLogs } from '../lib/training-log';

type Snapshot = { state: AppState; revision: number; dirty: boolean };
export function restoreState(raw: Partial<AppState>): AppState {
  const array = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    ...INITIAL_STATE,
    ...raw,
    savedWorkouts: restoreWorkouts(raw.savedWorkouts),
    trainingLogs: restoreTrainingLogs(raw.trainingLogs),
    activeWorkoutId: typeof raw.activeWorkoutId === 'string' ? raw.activeWorkoutId : null,
    profile: { ...INITIAL_STATE.profile, ...raw.profile },
    completedExercises: array(raw.completedExercises),
    completedWorkoutDays: array(raw.completedWorkoutDays),
    meals: array(raw.meals),
    weighIns:
      Array.isArray(raw.weighIns) && raw.weighIns.length ? raw.weighIns : INITIAL_STATE.weighIns,
    challengeCheckIns: array(raw.challengeCheckIns),
    onboardingComplete:
      raw.onboardingComplete === true &&
      Boolean(raw.profile?.name && raw.profile?.dateOfBirth && raw.profile?.city),
  };
}
export function useFitnessStore(userId?: string) {
  const key = userId ? `gymcoach:user:${userId}:v2` : 'fitform:mvp-state:v1';
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [ready, setReady] = useState(false);
  const [status, setStatus] = useState('Loading your data…');
  const [conflict, setConflict] = useState(false);
  const snapshot = useRef<Snapshot>({ state: INITIAL_STATE, revision: 0, dirty: false });
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const storageQueue = useRef(Promise.resolve());
  const persist = useCallback(
    (value: Snapshot) => {
      const raw = JSON.stringify(userId ? value : value.state);
      storageQueue.current = storageQueue.current
        .catch(() => {})
        .then(() => AsyncStorage.setItem(key, raw));
      storageQueue.current.catch(() => {
        if (mounted.current) setStatus('Device storage unavailable. Keep this app open.');
      });
    },
    [key, userId],
  );

  const sync = useCallback(async () => {
    if (!userId || !supabase || inFlight.current || !snapshot.current.dirty || conflict) return;
    inFlight.current = true;
    setStatus('Syncing…');
    const sent = snapshot.current;
    try {
      const { data, error } = await supabase.rpc('save_fitness_state', {
        payload: sent.state,
        expected_revision: sent.revision,
      });
      if (error) {
        if (error.message.includes('SYNC_CONFLICT')) {
          setConflict(true);
          setStatus('Another device has changes. Choose which copy to keep.');
          return;
        }
        throw error;
      }
      if (!mounted.current) return;
      snapshot.current = {
        ...snapshot.current,
        revision: Number(data),
        dirty: snapshot.current.state !== sent.state,
      };
      persist(snapshot.current);
      setStatus(
        snapshot.current.dirty ? 'Changes waiting to sync' : 'All changes saved to your account',
      );
    } catch {
      if (mounted.current) setStatus('Saved on this device. Cloud sync will retry.');
    } finally {
      inFlight.current = false;
    }
  }, [userId, conflict, persist]);

  useEffect(() => {
    mounted.current = true;
    const load = async () => {
      let local: Snapshot = { state: INITIAL_STATE, revision: 0, dirty: false };
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          const parsed = JSON.parse(raw);
          local = userId
            ? {
                state: restoreState(parsed.state),
                revision: Number(parsed.revision) || 0,
                dirty: parsed.dirty === true,
              }
            : { state: restoreState(parsed), revision: 0, dirty: false };
        }
      } catch {
        /* A corrupt local cache must not prevent account recovery. */
      }
      if (userId && supabase) {
        try {
          const { data, error } = await supabase
            .from('fitness_states')
            .select('state, revision')
            .eq('user_id', userId)
            .maybeSingle();
          if (error) throw error;
          if (!mounted.current) return;
          if (data && local.dirty && Number(data.revision) !== local.revision) {
            setConflict(true);
            setStatus('Another device has changes. Choose which copy to keep.');
          } else if (data && !local.dirty) {
            local = {
              state: restoreState(data.state),
              revision: Number(data.revision),
              dirty: false,
            };
            setStatus('All changes saved to your account');
          } else setStatus(local.dirty ? 'Changes waiting to sync' : 'Your account is ready');
        } catch {
          if (mounted.current)
            setStatus('Offline. Changes stay on this device until sync reconnects.');
        }
      } else setStatus('Local demo · saved on this device');
      if (mounted.current) {
        snapshot.current = local;
        setState(local.state);
        persist(local);
        setReady(true);
      }
    };
    void load();
    return () => {
      mounted.current = false;
    };
  }, [key, userId, persist]);
  useEffect(() => {
    if (!ready) return;
    const delay = setTimeout(() => void sync(), 1000);
    const retry = setInterval(() => void sync(), 30_000);
    return () => {
      clearTimeout(delay);
      clearInterval(retry);
    };
  }, [state, ready, sync]);
  const save = (update: AppState | ((current: AppState) => AppState)) => {
    const next = typeof update === 'function' ? update(snapshot.current.state) : update;
    snapshot.current = { ...snapshot.current, state: next, dirty: Boolean(userId) };
    setState(next);
    persist(snapshot.current);
    if (userId && !conflict) setStatus('Changes waiting to sync');
  };
  const resolveConflict = async (keep: 'local' | 'cloud') => {
    if (!userId || !supabase || inFlight.current) return;
    try {
      const { data, error } = await supabase
        .from('fitness_states')
        .select('state, revision')
        .eq('user_id', userId)
        .single();
      if (error) throw error;
      const next = {
        state: keep === 'cloud' ? restoreState(data.state) : snapshot.current.state,
        revision: Number(data.revision),
        dirty: keep === 'local',
      };
      snapshot.current = next;
      setState(next.state);
      persist(next);
      setConflict(false);
      setStatus(keep === 'local' ? 'Changes waiting to sync' : 'Cloud copy restored');
    } catch {
      setStatus('Could not resolve sync. Check your connection and try again.');
    }
  };
  return { state, ready, save, status, conflict, resolveConflict, sync };
}
