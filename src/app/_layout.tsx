import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SessionProvider } from '../components/session-provider';
import { MembershipProvider } from '../components/membership-provider';
import { AdsProvider } from '../components/ads';
import { FirebaseFoundationProbe } from '../components/firebase-foundation-probe';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <FirebaseFoundationProbe />
      <SessionProvider>
        <MembershipProvider>
          <AdsProvider>
            <Stack screenOptions={{ headerShown: false }} />
          </AdsProvider>
        </MembershipProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
