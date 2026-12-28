import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from './ui';

// Locations refer to the original 1536 × 1024 front/back illustration.
const regions = {
  Front: [
    ['shoulders', 320, 218], ['shoulders', 548, 218],
    ['biceps', 304, 307], ['biceps', 564, 307],
    ['forearms', 252, 391], ['forearms', 616, 391],
    ['chest', 434, 221], ['abdominals', 434, 339],
    ['quadriceps', 369, 592], ['quadriceps', 499, 592],
    ['calves', 348, 770], ['calves', 520, 770],
  ],
  Back: [
    ['traps', 1102, 179], ['middle back', 1102, 285],
    ['lats', 1020, 309], ['lats', 1184, 309],
    ['triceps', 965, 300], ['triceps', 1239, 300],
    ['lower back', 1102, 382], ['glutes', 1102, 476],
    ['hamstrings', 1036, 601], ['hamstrings', 1168, 601],
    ['calves', 1008, 774], ['calves', 1196, 774],
  ],
} as const;

export default function MusclePicker({ onSelect }: { onSelect: (muscle: string) => void }) {
  const { colors, ui } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [side, setSide] = useState<keyof typeof regions>('Front');
  const [width, setWidth] = useState(0);
  const scale = width / 640;
  const offset = side === 'Front' ? 114 : 782;
  return (
    <View style={[ui.card, { padding: 14, marginTop: 12 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="Choose a muscle"
        accessibilityState={{ expanded }} onPress={() => setExpanded(!expanded)}
        style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 12 }}>
        <Feather name="target" size={22} color={colors.green} />
        <View style={{ flex: 1 }}>
          <Text style={[ui.body, { color: colors.ink, fontSize: 16, fontWeight: '800' }]}>Choose a muscle</Text>
          <Text style={ui.caption}>Tap the avatar to build a workout</Text>
        </View>
        <Feather name={expanded ? 'chevron-up' : 'chevron-down'} color={colors.green} size={20} />
      </Pressable>
      {expanded && <>
        <View style={[ui.row, { justifyContent: 'center' }]}>
          {(['Front', 'Back'] as const).map(view => (
            <Pressable key={view} accessibilityRole="button" accessibilityState={{ selected: view === side }}
              aria-pressed={view === side} style={[ui.chip, view === side && ui.chipActive]} onPress={() => setSide(view)}>
              <Text style={[ui.chipText, view === side && ui.chipTextActive]}>{view}</Text>
            </Pressable>
          ))}
        </View>
        <View onLayout={event => setWidth(event.nativeEvent.layout.width)}
          style={{ width: '100%', maxWidth: 280, alignSelf: 'center', aspectRatio: 640 / 1024, overflow: 'hidden' }}>
          <Image source={require('../../assets/muscle-guide.png')} accessible={false}
            style={{ position: 'absolute', width: 1536 * scale, height: 1024 * scale, left: -offset * scale }} />
          {width > 0 && regions[side].map(([muscle, x, y]) => (
            <Pressable key={x + '-' + y} accessibilityRole="button"
              accessibilityLabel={`Avatar ${muscle}${x === offset + 320 ? '' : x < offset + 320 ? ', left side of screen' : ', right side of screen'}`}
              onPress={() => onSelect(muscle)} style={({ pressed }) => ({
                position: 'absolute', left: (x - offset) * scale - 20, top: y * scale - 20,
                width: 40, height: 40, alignItems: 'center', justifyContent: 'center',
                borderRadius: 20, backgroundColor: pressed ? colors.lime : 'transparent',
              })}>
              <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: colors.lime,
                borderColor: colors.onLime, borderWidth: 2 }} />
            </Pressable>
          ))}
        </View>
        <View style={[ui.row, { justifyContent: 'center' }]}>
          {[...new Set(regions[side].map(([muscle]) => muscle))].map(muscle => (
            <Pressable key={muscle} accessibilityRole="button" onPress={() => onSelect(muscle)} style={ui.chip}>
              <Text style={[ui.chipText, { textTransform: 'capitalize' }]}>{muscle}</Text>
            </Pressable>
          ))}
        </View>
      </>}
    </View>
  );
}
