import { Text, View } from 'react-native';
import { LivePoseProps } from './live-pose-types';
import { ui } from './ui';
export default function LivePosePanel(_props: LivePoseProps) {
  return (
    <View style={[ui.card, { backgroundColor: '#19251c' }]}>
      <Text style={[ui.title, { color: '#fff', fontSize: 22 }]}>
        Live camera guidance on mobile
      </Text>
      <Text style={[ui.body, { color: '#c3d0b8' }]}>
        The Android/iOS development build can track supported movements on your device. On the web,
        use the technique guide or explicitly request a still-photo review below.
      </Text>
      <Text style={[ui.caption, { color: '#abbba0' }]}>
        No camera recording or automatic cloud upload is running here.
      </Text>
    </View>
  );
}
