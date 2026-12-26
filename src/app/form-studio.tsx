import { Redirect } from 'expo-router';
import FormStudio from '../components/form-studio';
import { RELEASE_FEATURES } from '../lib/release-features';
export default function FormStudioRoute() {
  return RELEASE_FEATURES.formGuidance ? <FormStudio /> : <Redirect href="/" />;
}
