import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { logoutAccount, observeAccount, reloadAccountUser } from '../lib/account-auth';
import { createSessionRefreshGate, refreshObservedAccount } from '../lib/session-refresh';
import type { AccountSession, AccountUser } from '../lib/account-types';
import { firebaseErrorMessage } from '../lib/firebase-errors';
import { disconnectStore, initializeStore } from '../lib/store-billing';
import { SessionContext } from './account-context';
import { prepareAppIntegrity } from '../lib/app-integrity';
import { prepareStagingTestNetwork } from '../lib/staging-test-controls';

export default function FirebaseSessionProvider({ children }: { children: React.ReactNode }) {
  const refreshGate = useRef(createSessionRefreshGate());
  const [session, setSession] = useState<AccountSession | null>(null);
  const [loading, setLoading] = useState(true);
  const [demo, setDemo] = useState(false);
  const [authError, setAuthError] = useState('');
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);
  const update = useCallback((user: AccountUser | null) => {
    setVerificationEmail(user && !user.emailVerified ? user.email : null);
    setSession(
      user?.emailVerified
        ? {
            user: {
              id: user.id,
              email: user.email ?? undefined,
              displayName: user.displayName ?? undefined,
            },
          }
        : null,
    );
    setLoading(false);
    setAuthError('');
    if (user?.emailVerified) setDemo(false);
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
