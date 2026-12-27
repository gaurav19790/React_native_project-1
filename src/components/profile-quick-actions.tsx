import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { logoutAccount } from '../lib/account-auth';
import { FIREBASE_ACCOUNTS } from '../lib/account-mode';
import { supabase } from '../lib/supabase';
import { useSession } from './session-provider';
import { useTheme } from './ui';
export default function ProfileQuickActions({ onPreview }: { onPreview: () => void }) {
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
      setDemo(false);
    } catch {
      setMessage('Could not sign out. Please try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 8, marginBottom: 16 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View onboarding"
          style={[ui.secondary, { flex: 1, flexDirection: 'row', gap: 8 }]}
          onPress={onPreview}
        >
          <Feather name="book-open" size={16} color={colors.green} />
          <Text style={ui.secondaryText}>View onboarding</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={session ? 'Sign out / switch account' : 'Go to sign in'}
          disabled={busy}
          style={[ui.secondary, { flex: 1, flexDirection: 'row', gap: 8 }]}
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
