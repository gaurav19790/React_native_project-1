import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { analyticsAvailable } from './analytics';
import { useUsageAnalytics } from './analytics-provider';
import { useTheme } from '../../shared/ui/theme';
export default function AnalyticsControl() {
  const { ui } = useTheme();
  const { enabled, ready, update } = useUsageAnalytics();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!analyticsAvailable) return null;
  return <View style={ui.card}>
    <Text style={ui.label}>Optional usage analytics</Text>
    <Text style={ui.caption}>Share screen visits, sign-in events, app activity, and device/app information with Google Analytics for Firebase to help improve GymCoach. We do not send your email, fitness measurements, food entries, photos or AI prompts. This setting applies to this device.</Text>
    <Pressable accessibilityRole="switch" accessibilityState={{ checked: enabled, disabled: busy || !ready }} disabled={busy || !ready} style={ui.secondary} onPress={async () => {
      setBusy(true); setError('');
      try { await update(!enabled); }
      catch { setError('Could not update analytics. Install the latest native app and try again.'); }
      finally { setBusy(false); }
    }}><Text style={ui.secondaryText}>{busy ? 'Updating…' : enabled ? 'Usage analytics on' : 'Usage analytics off'}</Text></Pressable>
    {error ? <Text accessibilityRole="alert" style={ui.message}>{error}</Text> : null}
  </View>;
}
