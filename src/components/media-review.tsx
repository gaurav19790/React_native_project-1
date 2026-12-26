import { Text } from 'react-native';
import type { SupportedMovement } from '../lib/form-analysis';
import { ui } from './ui';

export default function MediaReview({ exercise }: { exercise: SupportedMovement }) {
  return (
    <Text style={ui.body}>
      Open {exercise} in the mobile app to measure a photo or count reps in a short video on your device.
    </Text>
  );
}
