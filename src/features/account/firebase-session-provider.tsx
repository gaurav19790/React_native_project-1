import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { logoutAccount, observeAccount, reloadAccountUser } from './account-auth';
import { createSessionRefreshGate, refreshObservedAccount } from './session-refresh';
import type { AccountSession, AccountUser } from './account-types';
import { firebaseErrorMessage } from '../../services/firebase/firebase-errors';
import { disconnectStore, initializeStore } from '../membership/store-billing';
import { SessionContext } from './account-context';
import { prepareAppIntegrity } from '../../services/firebase/app-integrity';
import { prepareStagingTestNetwork } from '../../config/staging-test-controls';
import { watchDeviceSession } from './device-session';
import { DEVICE_SESSION_ENDED } from './device-session-policy';

export default function FirebaseSessionProvider({ children }: { children: React.ReactNode }) {
  const refreshGate = useRef(createSessionRefreshGate());
  const [session, setSession] = useState<AccountSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const deviceGate = useRef({ version: 0, uid: '', stop: undefined as undefined | (() => void) });
  const update = useCallback((user: AccountUser | null) => {
    setVerificationEmail(user && !user.emailVerified ? user.email : null);
    const gate = deviceGate.current;
    if (user?.emailVerified && gate.uid === user.id && gate.stop) return;
    const version = ++gate.version;
    gate.stop?.(); gate.stop = undefined; gate.uid = '';
    setSession(null);
    if (!user?.emailVerified) { setLoading(false); setAuthError(''); return; }
    setLoading(true); setDemo(false); setAuthError('');
    const ended = () => {
      if (version !== gate.version) return;
      gate.version++;
      gate.stop?.(); gate.stop = undefined; gate.uid = '';
      setSession(null);
      void logoutAccount().catch(() => {}).finally(() => {
        setLoading(false); setAuthError(DEVICE_SESSION_ENDED);
      });
    };
    const failed = (error: unknown) => {
      if (version !== gate.version) return;
      if (error instanceof Error && error.message === DEVICE_SESSION_ENDED) { ended(); return; }
      gate.version++;
      gate.stop?.(); gate.stop = undefined; gate.uid = '';
      setSession(null); setLoading(false);
      setAuthError('Connect to the internet to verify your active device, then sign in again.');
    };
    void watchDeviceSession(user.id, ended, failed).then(stop => {
      if (version !== gate.version) { stop(); return; }
      gate.stop = stop; gate.uid = user.id;
      setSession({ user: { id: user.id, email: user.email ?? undefined, displayName: user.displayName ?? undefined, createdAt: user.createdAt } });
      setLoading(false);
    }).catch(failed);
  }, []);
  const reloadAccount = useCallback(
    () =>
      refreshObservedAccount(refreshGate.current, reloadAccountUser, update, async () => {
        try {
          await logoutAccount();
        } finally {
          update(null);
          setDemo(false);
          setAuthError('Your session has ended. Sign in again to continue.');
        }
      }),
    [update],
  );
  useEffect(() => {
    const gate = refreshGate.current;
    const device = deviceGate.current;
    let alive = true;
    let stop: (() => void) | undefined;
    void prepareAppIntegrity()
      .then(prepareStagingTestNetwork)
      .then(() =>
        observeAccount((user) => {
          if (alive) {
            gate.observe();
            update(user);
          }
        }),
      )
      .then((unsubscribe) => {
        if (alive) stop = unsubscribe;
        else unsubscribe();
      })
      .catch((error) => {
        if (alive) {
          setLoading(false);
          setAuthError(firebaseErrorMessage(error));
        }
      });
    const event = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reloadAccount().catch(() => {});
    });
    return () => {
      alive = false;
      device.version++;
      device.stop?.();
      device.stop = undefined;
      device.uid = '';
      gate.reset();
      stop?.();
      event.remove();
    };
  }, [update, reloadAccount]);
  useEffect(() => {
    const action = session ? initializeStore() : disconnectStore().then(initializeStore);
    void action.catch(() => {});
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <SessionContext.Provider
      value={{ session, loading, demo, setDemo, authError, verificationEmail, reloadAccount }}
    >
      {children}
    </SessionContext.Provider>
  );
}
