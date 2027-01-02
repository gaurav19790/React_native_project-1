import { Redirect } from 'expo-router';
import FormCoachScreen from '../features/form-tracking/ui/form-coach-screen';
import { RELEASE_FEATURES } from '../config/release-features';
import { useSession } from '../features/account/session-provider';
import { LOCAL_PREVIEW_ALLOWED } from '../config/local-preview';
import { useFitnessData } from '../state/fitness-context';
export default function FormCheckerRoute() {
  const { session, demo, loading } = useSession();
  const { ready } = useFitnessData();
  if (loading) return null;
  if (!session && !(LOCAL_PREVIEW_ALLOWED && demo)) return <Redirect href="/" />;
  if (!ready) return null;
  return RELEASE_FEATURES.formGuidance ? <FormCoachScreen /> : <Redirect href="/" />;
}
