import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { usePathname } from 'expo-router';
import { analyticsAvailable, initializeUsageAnalytics, recordScreen, recordUsage, setUsageAnalytics } from './analytics';
import type { AnalyticsScreenName } from './analytics-policy';
import { AnalyticsConsentDialog } from './analytics-consent-dialog';
const Context = createContext({ enabled: false, ready: false, update: async (_next: boolean) => {}, openChoices: () => {} });
export const useUsageAnalytics = () => useContext(Context);
export function AnalyticsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabled] = useState(false);
  const [ready, setReady] = useState(false);
  const [choicesOpen, setChoicesOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const changing = useRef(false);
  useEffect(() => {
    let alive = true;
    void initializeUsageAnalytics().then(value => {
      if (alive) {
        setEnabled(value.enabled);
        setChoicesOpen(analyticsAvailable && value.choice === null);
      }
    }).catch(() => {}).finally(() => { if (alive) setReady(true); });
    return () => { alive = false; };
  }, []);
  useEffect(() => {
    if (!enabled) return;
    let started = AppState.currentState === 'active' ? Date.now() : 0;
    if (started) void recordUsage('app_foreground');
    const listener = AppState.addEventListener('change', next => {
      if (next === 'active' && !started) { started = Date.now(); void recordUsage('app_foreground'); }
      else if (next !== 'active' && started) { void recordUsage('usage_background', { active_ms: Math.max(0, Date.now() - started) }); started = 0; }
    });
    return () => listener.remove();
  }, [enabled]);
  const update = async (next: boolean) => { setEnabled(false); const value = await setUsageAnalytics(next); setEnabled(value); };
  const choose = async (next: boolean) => {
    if (changing.current) return;
    changing.current = true; setBusy(true); setError('');
    try { await update(next); setChoicesOpen(false); }
    catch { setError('Could not save this choice. Please try again. You can close this screen and keep using GymCoach.'); }
    finally { changing.current = false; setBusy(false); }
  };
  return <Context.Provider value={{ enabled, ready, update, openChoices: () => { setError(''); setChoicesOpen(true); } }}>
    {children}<RouteAnalytics />
    {analyticsAvailable && <AnalyticsConsentDialog visible={ready && choicesOpen} enabled={enabled} busy={busy} error={error} onChoose={next => void choose(next)} onClose={() => { if (!changing.current) setChoicesOpen(false); }} />}
  </Context.Provider>;
}
function RouteAnalytics() {
  const path = usePathname();
  const screen: AnalyticsScreenName | undefined = path === '/form-studio' ? 'FormStudio' : path === '/form-checker' ? 'FormChecker' : undefined;
  return screen ? <AnalyticsScreen screen={screen} /> : null;
}
export function AnalyticsScreen({ screen, active = true }: { screen: AnalyticsScreenName; active?: boolean }) {
  const { enabled } = useUsageAnalytics();
  const pathname = usePathname();
  const last = useRef('');
  useEffect(() => {
    if (!enabled || !active) { last.current = ''; return; }
    if (last.current !== screen) { last.current = screen; void recordScreen(screen); }
  }, [enabled, active, screen, pathname]);
  return null;
}
