import { useEffect, useState } from 'react';
import { AppState, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useTheme } from '../../../shared/ui/theme';

function DemoPlayer({ close }: { close: () => void }) {
  const { colors, ui } = useTheme();
  const [ended, setEnded] = useState(false);
  const player = useVideoPlayer(require('../../../../assets/videos/gymcoach-tour.mp4'), (instance) => {
    instance.muted = true;
    instance.loop = false;
  });
  const [failed, setFailed] = useState(() => player.status === 'error');
  useEffect(() => {
    const status = player.addListener('statusChange', ({ status }) => setFailed(status === 'error'));
    const finish = player.addListener('playToEnd', () => setEnded(true));
    const playing = player.addListener('playingChange', ({ isPlaying }) => {
      if (isPlaying) setEnded(false);
    });
    const app = AppState.addEventListener('change', (state) => {
      if (state !== 'active') player.pause();
    });
    if (player.status !== 'error') player.play();
    return () => {
      app.remove();
      status.remove();
      finish.remove();
      playing.remove();
    };
  }, [player]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.hero }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20 }}>
        <Text style={[ui.label, { color: colors.onHero }]}>GymCoach tour</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Close video" onPress={close}
          style={{ minHeight: 48, minWidth: 60, justifyContent: 'center', alignItems: 'flex-end' }}>
          <Text style={[ui.link, { color: colors.lime }]}>Done</Text>
        </Pressable>
      </View>
      {failed ? (
        <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
          <Text accessibilityRole="alert" style={{ color: colors.onHero }}>
            The video could not play. Tap Done to continue with setup.
          </Text>
        </View>
      ) : (
        <VideoView player={player} nativeControls playsInline contentFit="contain"
          style={{ flex: 1, width: '100%' }}
          accessibilityLabel="Choose a muscle, find exercises, record a set and track meals with GymCoach" />
      )}
      {ended && !failed && (
        <Pressable accessibilityRole="button" accessibilityLabel="Replay tour"
          onPress={() => { setEnded(false); player.replay(); player.play(); }}
          style={{ alignItems: 'center', padding: 16 }}>
          <Text style={[ui.link, { color: colors.lime }]}>Replay tour</Text>
        </Pressable>
      )}
    </SafeAreaView>
  );
}

export default function DemoVideo() {
  const { colors, ui } = useTheme();
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel="Watch GymCoach tour"
        accessibilityHint="Opens a silent 18-second video. Close it anytime to return here."
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          flexDirection: 'row', gap: 10, alignSelf: 'flex-start', alignItems: 'center',
          borderRadius: 24, paddingHorizontal: 16, minHeight: 46, backgroundColor: colors.softGreen,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Feather name="play-circle" size={21} color={colors.green} />
        <Text style={[ui.label, { color: colors.green }]}>Watch the tour · 18 sec</Text>
      </Pressable>
      {open && (
        <Modal visible animationType="fade" onRequestClose={close} onDismiss={close}>
          <DemoPlayer close={close} />
        </Modal>
      )}
    </>
  );
}
