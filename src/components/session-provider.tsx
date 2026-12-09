import { Session } from '@supabase/supabase-js';
import { createContext, useContext, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Linking from 'expo-linking';
import { finishAuthCallback } from '../lib/auth-service';
import { cloudConfigured, supabase } from '../lib/supabase';
import { disconnectStore, initializeStore } from '../lib/store-billing';

const SessionContext = createContext<{
  session: Session | null;
  loading: boolean;
  demo: boolean;
  authError: string;
  setDemo: (value: boolean) => void;
}>({ session: null, loading: true, demo: false, authError: '', setDemo: () => {} });
export const useSession = () => useContext(SessionContext);
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(cloudConfigured);
  const [demo, setDemo] = useState(false);
  const [authError, setAuthError] = useState('');
  useEffect(() => {
    const update = () => {
      const action = session ? initializeStore() : disconnectStore().then(initializeStore);
      void action.catch(() => {}); // Account and paywall expose actionable sync errors.
    };
    update();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') update();
    });
    return () => subscription.remove();
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!supabase) return;
    let alive = true;
    const handleLink = async (url: string) => {
      setAuthError('');
      try { await finishAuthCallback(url); }
      catch (error) { if (alive) setAuthError(error instanceof Error ? error.message : 'Sign-in could not be completed.'); }
    };
    void (async () => {
      const initialUrl = await Linking.getInitialURL();
      if (initialUrl) await handleLink(initialUrl);
      return supabase!.auth.getSession();
    })()
      .then(({ data }) => {
        if (alive) {
          setSession(data.session);
          setLoading(false);
        }
      })
      .catch(() => {
        if (alive) setLoading(false);
      });
    const deepLinks = Linking.addEventListener('url', ({ url }) => { void handleLink(url); });
    const { data } = supabase.auth.onAuthStateChange((_, next) => {
      setSession(next);
      setLoading(false);
      if (next) setDemo(false);
    });
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') supabase?.auth.startAutoRefresh();
      else supabase?.auth.stopAutoRefresh();
    });
    return () => {
      alive = false;
      data.subscription.unsubscribe();
      listener.remove();
      deepLinks.remove();
    };
  }, []);
  return (
    <SessionContext.Provider value={{ session, loading, demo, setDemo, authError }}>
      {children}
    </SessionContext.Provider>
  );
}
