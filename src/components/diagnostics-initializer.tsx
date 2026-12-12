import { useEffect } from 'react';
import { initializeDiagnostics } from '../lib/diagnostics';
export function DiagnosticsInitializer() {
  useEffect(() => { void initializeDiagnostics().catch(() => {}); }, []);
  return null;
}
