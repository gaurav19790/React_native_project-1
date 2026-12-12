import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import {
  clearPendingMembership,
  hasPendingMembership,
  membershipStatus,
  onMembershipChanged,
  type MembershipStatus,
} from '../lib/membership';
import { syncStoreMembership } from '../lib/store-billing';
import { supabase } from '../lib/supabase';
import { useSession } from './session-provider';
import { FIREBASE_ACCOUNTS } from '../lib/account-mode';
import { isStagingApp } from '../lib/foundation-mode';

const Context = createContext<{ status: MembershipStatus; refresh: () => Promise<void> }>({
  status: 'unknown',
  refresh: async () => {},
});
export const useMembership = () => useContext(Context);
export function MembershipProvider({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession();
  const owner = loading ? 'loading' : (session?.user.id ?? 'guest');
  const [snapshot, setSnapshot] = useState<{ owner: string; status: MembershipStatus }>({
    owner: '',
    status: 'unknown',
  });
  const generation = useRef(0);
  const cancelRequests = useCallback(() => {
    generation.current++;
  }, []);
  const refresh = useCallback(
    async (verifyStore = true) => {
      const request = ++generation.current;
      setSnapshot({ owner, status: 'unknown' });
      if (loading) return;
      if (!session) {
        setSnapshot({ owner, status: 'free' });
        return;
      }
      try {
        if (FIREBASE_ACCOUNTS) {
          if (isStagingApp) { setSnapshot({ owner, status: 'free' }); return; } // Test package: no real purchases exist.
          const store = Platform.OS === 'web' ? null : await syncStoreMembership(session.user.id);
          if (request !== generation.current) return;
          const next = Platform.OS === 'web' ? 'free' : store ? membershipStatus(null, store) : 'unknown';
          if (next === 'paid') clearPendingMembership(session.user.id);
          setSnapshot({ owner, status: next === 'free' && hasPendingMembership(session.user.id) ? 'unknown' : next });
          return;
        }
        if (!supabase) return;
        if (Platform.OS !== 'web' && verifyStore) await syncStoreMembership(session.user.id);
        const [stripe, store] = await Promise.all([
          supabase
            .from('subscriptions')
            .select('status,current_period_end')
            .eq('user_id', session.user.id)
            .maybeSingle(),
          supabase
            .from('store_memberships')
            .select('active,expires_at')
            .eq('user_id', session.user.id)
            .maybeSingle(),
        ]);
        if (stripe.error || store.error) return;
        if (request === generation.current) {
          const status = membershipStatus(stripe.data, store.data);
          if (status === 'paid') clearPendingMembership(session.user.id);
          setSnapshot({
            owner,
            status: status === 'free' && hasPendingMembership(session.user.id) ? 'unknown' : status,
          });
        }
      } catch {
        /* Unverified membership must not receive ads. */
      }
    },
    [owner, loading, session],
  );
  useEffect(() => {
    void Promise.resolve().then(() => refresh());
    const events = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });
    const unsubscribe = onMembershipChanged((id) => {
      if (id === session?.user.id) void refresh();
    });
    const timer = setInterval(() => {
      if (AppState.currentState === 'active') void refresh(hasPendingMembership(session?.user.id));
    }, 60000);
    return () => {
      cancelRequests();
      events.remove();
      unsubscribe();
      clearInterval(timer);
    };
  }, [refresh, session?.user.id, cancelRequests]);
  return (
    <Context.Provider
      value={{ status: snapshot.owner === owner ? snapshot.status : 'unknown', refresh }}
    >
      {children}
    </Context.Provider>
  );
}
