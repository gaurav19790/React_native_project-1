import { Text, View } from 'react-native';
import { LivePoseProps } from './live-pose-types';
import { ui } from './ui';
export default function LivePosePanel({ compact }: LivePoseProps) {
  return (
    <View
      style={[
        ui.card,
        { backgroundColor: '#19251c' },
        compact && { padding: 14, gap: 8, marginBottom: 0 },
      ]}
    >
      <Text style={[ui.title, { color: '#fff', fontSize: compact ? 20 : 22 }]}>
        Live camera guidance on mobile
      </Text>
      <Text style={[ui.body, { color: '#c3d0b8' }]}>
        Open GymCoach on your phone for live tracking. Here, you can review and log reps manually.
      </Text>
      <Text style={[ui.caption, { color: '#abbba0' }]}>
        No camera recording or upload is running here.
      </Text>
    </View>
  );
}
