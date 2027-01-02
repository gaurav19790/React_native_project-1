import AsyncStorage from '../../../services/storage/device-storage';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppState } from '../../../data/default-profile';
import { restoreState } from '../../../state/use-fitness-store';
import { useTheme } from '../../../shared/ui/theme';

export default function NewAccountImport({
  onImport,
  children,
}: {
  onImport: (state: AppState) => void;
  children: React.ReactNode;
}) {
  const { ui, colors } = useTheme();
  const [candidate, setCandidate] = useState<AppState | null>(null);
  const [ready, setReady] = useState(false);
  const [fresh, setFresh] = useState(false);
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem('fitform:mvp-state:v1')
      .then((raw) => {
        if (!active || !raw) return;
        try {
          const data = restoreState(JSON.parse(raw));
          if (data.onboardingComplete) setCandidate(data);
        } catch {}
      })
      .catch(() => {})
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);
  if (!ready)
    return (
      <SafeAreaView style={ui.safe}>
        <ActivityIndicator style={{ flex: 1 }} color={colors.muted} />
      </SafeAreaView>
    );
  if (!candidate || fresh) return children;
  return (
    <SafeAreaView style={ui.safe}>
      <View style={ui.authContainer}>
        <View style={ui.logo}>
          <Text style={ui.logoText}>g.</Text>
        </View>
        <Text style={ui.eyebrow}>YOUR PLAN, NOW WITH AN ACCOUNT</Text>
        <Text style={ui.largeTitle}>Pick up where{'\n'}you left off.</Text>
        <Text style={ui.body}>
          There’s a starter plan for {candidate.profile.name} on this device. Bring that profile,
          saved workouts, and tracking into your new account, or start fresh.
        </Text>
        <Text style={ui.caption}>
          Only import this plan if it belongs to you. Your local demo copy stays on this device.
        </Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => onImport(candidate)}>
          <Text style={ui.buttonText}>Bring my plan into this account →</Text>
        </Pressable>
        <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => setFresh(true)}>
          <Text style={ui.secondaryText}>Start with a new plan</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
