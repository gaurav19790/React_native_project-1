import { useEffect } from 'react';
import { initializeDiagnostics } from './diagnostics';
export function DiagnosticsInitializer() {
  useEffect(() => { void initializeDiagnostics().catch(() => {}); }, []);
  return null;
}
