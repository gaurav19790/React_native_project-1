import { Redirect } from 'expo-router';
import FormCoachScreen from '../components/form-coach-screen';
import { RELEASE_FEATURES } from '../lib/release-features';
import { useSession } from '../components/session-provider';
import { LOCAL_PREVIEW_ALLOWED } from '../lib/local-preview';
import { useFitnessData } from '../lib/fitness-context';
export default function FormCheckerRoute() {
  const { session, demo, loading } = useSession();
  const { ready } = useFitnessData();
  if (loading) return null;
  if (!session && !(LOCAL_PREVIEW_ALLOWED && demo)) return <Redirect href="/" />;
  if (!ready) return null;
  return RELEASE_FEATURES.formGuidance ? <FormCoachScreen /> : <Redirect href="/" />;
}
