import { Text } from 'react-native';
import type { SupportedMovement } from '../lib/form-analysis';
import { useTheme } from './ui';
import type { Measurement } from '../lib/form-history';

export default function MediaReview({ exercise }: {
  exercise: SupportedMovement;
  onSave: (measurement: Measurement) => Promise<void>;
  saving: boolean;
}) {
  const { ui } = useTheme();
  return (
    <Text style={ui.body}>
      Open {exercise} in the mobile app to measure a photo or count reps in a short video on your device.
    </Text>
  );
}
