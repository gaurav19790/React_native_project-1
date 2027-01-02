import { Stack } from 'expo-router';
import { AnalyticsProvider } from '../services/analytics/analytics-provider';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from '../features/account/session-provider';
import { MembershipProvider } from '../features/membership/membership-provider';
import { AdsProvider } from '../features/ads/ads.native';
import { FirebaseFoundationProbe } from '../services/diagnostics/firebase-foundation-probe';
import { DiagnosticsInitializer } from '../services/diagnostics/diagnostics-initializer';
import FitnessDataProvider from '../state/fitness-data-provider';
import { AppearanceProvider } from '../shared/ui/appearance';
import { useTheme } from '../shared/ui/theme';

export default function RootLayout() {
  return <AppearanceProvider><ThemedLayout /></AppearanceProvider>;
}

function ThemedLayout() {
  const { dark, colors } = useTheme();
  return (
    <SafeAreaProvider>
      <StatusBar style={dark ? 'light' : 'dark'} />
      <FirebaseFoundationProbe />
      <DiagnosticsInitializer />
      <AnalyticsProvider><SessionProvider>
        <MembershipProvider>
          <AdsProvider>
            <FitnessDataProvider>
              <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.paper } }} />
            </FitnessDataProvider>
          </AdsProvider>
        </MembershipProvider>
      </SessionProvider></AnalyticsProvider>
    </SafeAreaProvider>
  );
}
