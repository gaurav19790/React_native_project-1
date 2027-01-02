import { useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSession } from '../../features/account/session-provider';
import { useTheme } from '../../shared/ui/theme';

export default function AuthCallbackScreen() {
  const { ui, colors } = useTheme();
  const { loading, authError } = useSession();
  useEffect(() => { if (!loading && !authError) router.replace('/'); }, [loading, authError]);
  return <SafeAreaView style={ui.safe}><View style={ui.authContainer}>
    <Text style={ui.title}>Returning to GymCoach</Text>
    {authError ? <>
      <Text accessibilityRole="alert" style={ui.body}>{authError}</Text>
      <Pressable accessibilityRole="button" style={ui.button} onPress={() => router.replace('/')}><Text style={ui.buttonText}>Return to sign in</Text></Pressable>
    </> : <ActivityIndicator color={colors.muted} />}
  </View></SafeAreaView>;
}
