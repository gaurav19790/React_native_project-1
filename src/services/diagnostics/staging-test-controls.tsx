import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { setTestDatabaseOffline, stagingTestControlsAvailable, testDatabaseOffline } from '../../config/staging-test-controls';
import { useTheme } from '../../shared/ui/theme';

export default function StagingTestControls() {
  const { ui } = useTheme();
  const [offline, setOffline] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  useEffect(() => {
    let alive = true;
    void testDatabaseOffline().then(value => { if (alive) setOffline(value); }).catch(() => {});
    return () => { alive = false; };
  }, []);
  if (!stagingTestControlsAvailable) return null;
  return <View style={ui.card}>
    <Text style={ui.label}>Staging test controls</Text>
    <Text style={ui.caption}>Database: {offline ? 'simulated offline' : 'online'}. This only changes this test app’s Firestore connection. Authentication, images and other apps can remain online. The setting survives a test-app restart.</Text>
    <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={async () => {
      if (busy) return;
      setBusy(true); setMessage('');
      try { await setTestDatabaseOffline(!offline); setOffline(!offline); }
      catch { setMessage('Could not change the test connection. Try again.'); }
      finally { setBusy(false); }
    }}><Text style={ui.secondaryText}>{offline ? 'Restore test database connection' : 'Simulate database offline'}</Text></Pressable>
    {message ? <Text accessibilityRole="alert" style={ui.message}>{message}</Text> : null}
  </View>;
}
