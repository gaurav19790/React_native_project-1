import { Redirect } from 'expo-router';
import FormStudio from '../features/form-tracking/ui/form-studio';
import { RELEASE_FEATURES } from '../config/release-features';
export default function FormStudioRoute() {
  return RELEASE_FEATURES.formGuidance ? <FormStudio /> : <Redirect href="/" />;
}
