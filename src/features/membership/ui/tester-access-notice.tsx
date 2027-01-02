import { Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../../shared/ui/theme';

export default function TesterAccessNotice({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { ui } = useTheme();
  return <Modal visible={visible} onRequestClose={onClose} animationType="slide">
    <SafeAreaView style={ui.safe}><View style={{ padding: 24, gap: 18 }}>
      <Text style={ui.title}>Tester access</Text>
      <Text style={ui.body}>Premium tools and ad-free testing are active for this Firebase account. No subscription purchase is required.</Text>
      <Text style={ui.caption}>AI availability, spending controls and account security still apply.</Text>
      <Pressable accessibilityRole="button" style={ui.button} onPress={onClose}><Text style={ui.buttonText}>Continue testing</Text></Pressable>
    </View></SafeAreaView>
  </Modal>;
}
