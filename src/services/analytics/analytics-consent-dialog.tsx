import { ActivityIndicator, Modal, Pressable, Text, View } from 'react-native';
import { useTheme } from '../../shared/ui/theme';

export function AnalyticsConsentDialog({ visible, enabled, busy, error, onChoose, onClose }: {
  visible: boolean; enabled: boolean; busy: boolean; error: string;
  onChoose: (enabled: boolean) => void; onClose: () => void;
}) {
  const { ui, colors } = useTheme();
  return <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={{ flex: 1, backgroundColor: '#00000088', justifyContent: 'center', padding: 24 }}>
      <View style={[ui.card, { width: '100%', maxWidth: 480, alignSelf: 'center', gap: 18 }]}>
        <Text accessibilityRole="header" style={ui.title}>Privacy choices</Text>
        <Text style={ui.body}>Help improve GymCoach by sharing screen visits and app activity with Google Analytics.</Text>
        <Text style={ui.caption}>We do not attach your email, workout records, food entries, photos or AI prompts. Google still receives technical app and device information. This choice applies to this device and is separate from ad consent.</Text>
        <Text style={[ui.body, { color: colors.green }]}>Usage analytics is {enabled ? 'on' : 'off'}.</Text>
        <Text style={ui.caption}>Both choices keep your fitness tools available. You can change this later in Profile → Account & privacy → Help & legal → Privacy choices.</Text>
        {error ? <Text accessibilityRole="alert" style={ui.message}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={busy} style={[ui.button, { opacity: busy ? 0.5 : 1 }]} onPress={() => onChoose(true)}>
          <Text style={ui.buttonText}>{enabled ? 'Keep analytics on' : 'Allow usage analytics'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={busy} style={[ui.secondary, { opacity: busy ? 0.5 : 1 }]} onPress={() => onChoose(false)}>
          <Text style={ui.secondaryText}>{enabled ? 'Turn analytics off' : 'Keep analytics off'}</Text>
        </Pressable>
        {busy ? <ActivityIndicator color={colors.green} /> : <Pressable accessibilityRole="button" onPress={onClose} style={{ alignSelf: 'center', padding: 6 }}><Text style={ui.link}>Close</Text></Pressable>}
      </View>
    </View>
  </Modal>;
}
