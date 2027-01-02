import { Text, View } from 'react-native';
import { LivePoseProps } from '../live-pose-types';
import { useTheme } from '../../../shared/ui/theme';
export default function LivePosePanel({ compact }: LivePoseProps) {
  const { ui, colors } = useTheme();
  return (
    <View
      style={[
        ui.card,
        { backgroundColor: colors.hero },
        compact && { padding: 14, gap: 8, marginBottom: 0 },
      ]}
    >
      <Text style={[ui.title, { color: colors.onHero, fontSize: compact ? 20 : 22 }]}>
        Live camera guidance on mobile
      </Text>
      <Text style={[ui.body, { color: colors.heroMuted }]}>
        Open GymCoach on your phone for live tracking. Here, you can review and log reps manually.
      </Text>
      <Text style={[ui.caption, { color: colors.heroMuted }]}>
        No camera recording or upload is running here.
      </Text>
    </View>
  );
}
