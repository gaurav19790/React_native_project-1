import AsyncStorage from '../services/storage/device-storage';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, INITIAL_STATE } from '../data/default-profile';
import { LOCAL_PREVIEW_ALLOWED } from '../config/local-preview';
import { accountCloudConfigured, loadCloudFitness, saveCloudFitness } from './cloud-fitness';
import { accountIsDeleting, markAccountDeleting } from '../features/account/account-deletion';
import { restoreState } from './state-recovery';
import { reconcileFitnessSnapshot } from './fitness-sync';
import { FitnessHistoryLimitError } from '../services/firebase/firebase-fitness-model';

type Snapshot = { state: AppState; revision: number; dirty: boolean };
export { restoreState } from './state-recovery';
export function useFitnessStore(userId?: string) {
  const key = userId ? `gymcoach:user:${userId}:v2`
    : LOCAL_PREVIEW_ALLOWED ? 'fitform:mvp-state:v1' : null;
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [ready, setReady] = useState(false);
  const [cloudReady, setCloudReady] = useState(!userId);
  const [status, setStatus] = useState('Loading your data…');
  const [conflict, setConflict] = useState(false);
  const snapshot = useRef<Snapshot>({ state: INITIAL_STATE, revision: 0, dirty: false });
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const storageQueue = useRef(Promise.resolve());
  const persist = useCallback(
    (value: Snapshot) => {
      if (!key) return;
      const raw = JSON.stringify(userId ? value : value.state);
      storageQueue.current = storageQueue.current
        .catch(() => {})
        .then(() => accountIsDeleting(userId) ? undefined : AsyncStorage.setItem(key, raw));
      storageQueue.current.catch(() => {
        if (mounted.current) setStatus('Device storage unavailable. Keep this app open.');
      });
    },
    [key, userId],
  );

  const sync = useCallback(async (pull = false) => {
    if (!userId || !cloudReady || !accountCloudConfigured || accountIsDeleting(userId) || inFlight.current || (!snapshot.current.dirty && !pull) || conflict) return;
    inFlight.current = true;
    setStatus('Syncing…');
    const sent = snapshot.current;
    try {
      if (!sent.dirty) {
        const remote = await loadCloudFitness(userId);
        if (!mounted.current) return;
        const result = reconcileFitnessSnapshot(snapshot.current, remote);
        snapshot.current = result.snapshot;
        setConflict(result.conflict);
        setState(result.snapshot.state);
        persist(result.snapshot);
        setStatus(result.conflict ? 'Another device has changes. Choose which copy to keep.'
          : result.snapshot.dirty ? 'Changes waiting to sync' : 'Cloud refresh complete');
        return;
      }
      let data: number;
      try {
        data = await saveCloudFitness(userId, sent.state, sent.revision);
      } catch (error) {
        if (String((error as { message?: string }).message).includes('SYNC_CONFLICT')) {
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
    } catch (error) {
      if (mounted.current) setStatus(error instanceof FitnessHistoryLimitError
        ? error.message : 'Saved on this device. Cloud sync will retry.');
    } finally {
      inFlight.current = false;
    }
  }, [userId, conflict, persist, cloudReady]);

  useEffect(() => {
    // Customer builds mount this provider before authentication. Leave shared demo data untouched.
    if (!key) return;
    mounted.current = true;
    const load = async () => {
      let local: Snapshot = { state: INITIAL_STATE, revision: 0, dirty: false };
      let cached = false;
      try {
        const raw = await AsyncStorage.getItem(key);
        if (raw) {
          cached = true;
          const parsed = JSON.parse(raw);
          local = userId
            ? {
                state: restoreState(parsed.state),
                revision: Number.isSafeInteger(Number(parsed.revision)) && Number(parsed.revision) >= 0 ? Number(parsed.revision) : 0,
                dirty: parsed.dirty === true,
              }
            : { state: restoreState(parsed), revision: 0, dirty: false };
        }
      } catch {
        /* A corrupt local cache must not prevent account recovery. */
      }
      snapshot.current = local;
      if (mounted.current && (cached || !userId)) {
        setState(local.state);
        setReady(true);
        if (userId) setStatus('Device copy ready · checking cloud…');
      }
      if (userId && accountCloudConfigured) {
        try {
          const data = await loadCloudFitness(userId);
          if (!mounted.current) return;
          const result = reconcileFitnessSnapshot(snapshot.current, data);
          local = result.snapshot;
          if (result.conflict) {
            setConflict(true);
            setStatus('Another device has changes. Choose which copy to keep.');
          } else if (data && !local.dirty) {
            setStatus('All changes saved to your account');
          } else setStatus(local.dirty ? 'Changes waiting to sync' : 'Your account is ready');
        } catch (error) {
          local = snapshot.current;
          if (String((error as { message?: string }).message).includes('ACCOUNT_DELETION_PENDING')) {
            markAccountDeleting(userId);
            if (mounted.current) setStatus('Account deletion is pending. Open account settings to finish.');
          } else
          if (mounted.current)
            setStatus('Offline. Changes stay on this device until sync reconnects.');
        }
      } else setStatus('Local demo · saved on this device');
      if (mounted.current) {
        snapshot.current = local;
        setState(local.state);
        persist(local);
        setReady(true);
        setCloudReady(true);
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
    if (accountIsDeleting(userId)) { setStatus('Account deletion is in progress. Retry from Profile or contact support.'); return; }
    const next = typeof update === 'function' ? update(snapshot.current.state) : update;
    snapshot.current = { ...snapshot.current, state: next, dirty: Boolean(userId) };
    setState(next);
    persist(snapshot.current);
    if (userId && !conflict) setStatus('Changes waiting to sync');
    return storageQueue.current;
  };
  const resolveConflict = async (keep: 'local' | 'cloud') => {
    if (!userId || !accountCloudConfigured || accountIsDeleting(userId) || inFlight.current) return;
    try {
      const data = await loadCloudFitness(userId);
      const next = {
        state: keep === 'cloud' ? restoreState(data?.state) : snapshot.current.state,
        revision: Number(data?.revision ?? 0),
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
