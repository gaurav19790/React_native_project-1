import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { logoutAccount } from '../../account/account-auth';
import { FIREBASE_ACCOUNTS } from '../../account/account-mode';
import { supabase } from '../../../services/supabase';
import { useSession } from '../../account/session-provider';
import { useTheme } from '../../../shared/ui/theme';
import { recordUsage } from '../../../services/analytics/analytics';
export default function ProfileQuickActions() {
  const { ui, colors } = useTheme();
  const { session, setDemo } = useSession();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const signOut = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      if (session) {
        if (FIREBASE_ACCOUNTS) await logoutAccount();
        else {
          const result = await supabase?.auth.signOut();
          if (result?.error) throw result.error;
        }
      }
      if (session) void recordUsage('logout');
      setDemo(false);
    } catch {
      setMessage('Could not sign out. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={[ui.card, { gap: 12, marginTop: 24, marginBottom: 20 }]}>
      <Text style={ui.label}>Account session</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={session ? 'Sign out / switch account' : 'Go to sign in'}
          disabled={busy}
          style={[ui.secondary, { flex: 1, flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'center', minHeight: 52 }]}
          onPress={() => void signOut()}
        >
          <Feather name="log-out" size={16} color={colors.green} />
          <Text style={ui.secondaryText}>
            {busy ? 'Signing out…' : session ? 'Sign out / switch account' : 'Go to sign in'}
          </Text>
        </Pressable>
      </View>
      {message ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
