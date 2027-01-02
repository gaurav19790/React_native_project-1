import { useEffect, useState } from 'react';
import { Alert, Pressable, Text, View } from 'react-native';
import { diagnosticsAvailable, diagnosticsEnabled, runDiagnosticCrash, setDiagnosticsEnabled } from './diagnostics';
import { isStagingApp } from '../../config/foundation-mode';
import { useTheme } from '../../shared/ui/theme';
export default function DiagnosticsControl() {
  const { ui } = useTheme();
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => { void diagnosticsEnabled().then(setEnabled).catch(() => {}); }, []);
  if (!diagnosticsAvailable) return null;
  return <View style={ui.card}>
    <Text style={ui.label}>Optional crash diagnostics</Text>
    <Text style={ui.caption}>Share app crash reports and device details with Firebase to help fix errors. We do not add fitness data or account identifiers to crash logs. Setting applies to this device.</Text>
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: enabled, disabled: busy }} disabled={busy}
      style={ui.secondary} onPress={async () => {
        if (busy) return;
        setBusy(true); setMessage('');
        try { await setDiagnosticsEnabled(!enabled); setEnabled(!enabled); }
        catch { setMessage('Could not update diagnostics. Reporting stays paused if disabled; try again or contact support.'); }
        finally { setBusy(false); }
      }}><Text style={ui.secondaryText}>{enabled ? 'Crash diagnostics on' : 'Crash diagnostics off'}</Text></Pressable>
    {isStagingApp && enabled && <Pressable accessibilityRole="button" onPress={() => Alert.alert('Test crash',
      'This closes only the test app. Reopen it afterward so its test crash can be reported.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Run test crash', style: 'destructive', onPress: () => {
        void runDiagnosticCrash().catch(() => setMessage('Test crash unavailable in this build.'));
      } }])}><Text style={ui.link}>Run staging diagnostic crash</Text></Pressable>}
    {message ? <Text accessibilityRole="alert" style={ui.message}>{message}</Text> : null}
  </View>;
}
