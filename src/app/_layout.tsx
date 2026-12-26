import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from '../components/session-provider';
import { MembershipProvider } from '../components/membership-provider';
import { AdsProvider } from '../components/ads';
import { FirebaseFoundationProbe } from '../components/firebase-foundation-probe';
import { DiagnosticsInitializer } from '../components/diagnostics-initializer';
import FitnessDataProvider from '../components/fitness-data-provider';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <FirebaseFoundationProbe />
      <DiagnosticsInitializer />
      <SessionProvider>
        <MembershipProvider>
          <AdsProvider>
            <FitnessDataProvider><Stack screenOptions={{ headerShown: false }} /></FitnessDataProvider>
          </AdsProvider>
        </MembershipProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
