import { LOCAL_PREVIEW_ALLOWED } from '../config/local-preview';
import { Text, View } from 'react-native';
import AuthScreen from '../features/account/ui/auth-screen';
import { useSession } from '../features/account/session-provider';
import { useStyles } from '../shared/ui/tab-styles';
import MainTabs from '../navigation/main-tabs';
import { AnalyticsScreen } from '../services/analytics/analytics-provider';

export default function IndexRoute() {
  const styles = useStyles();
  const { session, loading, demo } = useSession();
  if (loading)
    return (
      <View style={styles.loading}>
        <Text style={styles.brand}>gymcoach.</Text>
        <Text style={styles.cardHint}>Opening your account…</Text>
      </View>
    );
  if (!session && !(LOCAL_PREVIEW_ALLOWED && demo)) return <><AnalyticsScreen screen="SignIn" /><AuthScreen /></>;
  return <MainTabs key={session?.user.id ?? 'demo'} userId={session?.user.id} />;
}
