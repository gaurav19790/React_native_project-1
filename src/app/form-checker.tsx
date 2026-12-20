import { Redirect } from 'expo-router';
import FormCoachScreen from '../components/form-coach-screen';
import { RELEASE_FEATURES } from '../lib/release-features';
export default function FormCheckerRoute() {
  return RELEASE_FEATURES.formGuidance ? <FormCoachScreen /> : <Redirect href="/" />;
}
