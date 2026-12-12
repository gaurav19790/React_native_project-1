import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { ui } from './ui';

export default function WelcomeScreen({
  onStart,
  onSignIn,
}: {
  onStart: () => void;
  onSignIn: () => void;
}) {
  const wide = useWindowDimensions().width >= 850;
  return (
    <SafeAreaView style={ui.safe}>
      <ScrollView contentContainerStyle={s.container}>
        <View style={s.top}>
          <View style={s.brand}>
            <View style={ui.logo}>
              <Text style={ui.logoText}>g.</Text>
            </View>
            <Text style={s.wordmark}>gymcoach.</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onSignIn}>
            <Text style={ui.link}>Sign in</Text>
          </Pressable>
        </View>
        <View style={[s.main, { flexDirection: wide ? 'row' : 'column' }]}>
          <View style={{ flex: 1, gap: 20 }}>
            <Text style={ui.eyebrow}>A LITTLE MORE YOU. EVERY DAY.</Text>
            <Text style={[s.headline, { fontSize: wide ? 62 : 44, lineHeight: wide ? 68 : 49 }]}>
              Your goals.{'\n'}A clearer path.
            </Text>
            <Text style={[ui.subtitle, { maxWidth: 430 }]}>
              Training, food, and progress — brought together in a plan that fits your life.
            </Text>
            <View style={{ gap: 18, marginVertical: 8 }}>
              {[
                ['01', 'Tell us about you', 'Your goals, your routine, your starting point.'],
                ['02', 'Meet your personal plan', 'A weekly routine, plus clear daily targets.'],
                ['03', 'Make it your own', 'Choose exercises yourself or ask your AI coach.'],
              ].map(([n, title, body]) => (
                <View key={n} style={{ flexDirection: 'row', gap: 16 }}>
                  <Text style={s.number}>{n}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={s.stepTitle}>{title}</Text>
                    <Text style={ui.caption}>{body}</Text>
                  </View>
                </View>
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onStart}
              style={[ui.button, { minHeight: 58 }]}
            >
              <Text style={ui.buttonText}>Build my plan →</Text>
            </Pressable>
            <Text style={ui.caption}>
              No payment needed for your starter plan. AI assistance is optional.
            </Text>
          </View>
          <View style={[s.preview, { flex: wide ? 1 : undefined }]}>
            <Text style={[ui.eyebrow, { color: '#bacf98' }]}>YOUR EVERYDAY, WITH A PLAN</Text>
            <Svg
              width="100%"
              height={wide ? 250 : 200}
              viewBox="0 0 300 230"
              accessibilityLabel="Training and progress illustration"
            >
              <Circle cx="150" cy="115" r="94" fill="#26352a" />
              <Circle cx="150" cy="115" r="83" stroke="#40513b" strokeWidth="12" fill="none" />
              <Circle
                cx="150"
                cy="115"
                r="83"
                stroke="#d9f36a"
                strokeWidth="12"
                fill="none"
                strokeDasharray="390 522"
                strokeLinecap="round"
                transform="rotate(-90 150 115)"
              />
              <Rect x="108" y="94" width="12" height="42" rx="4" fill="#d9f36a" />
              <Rect x="180" y="94" width="12" height="42" rx="4" fill="#d9f36a" />
              <Line x1="119" y1="115" x2="181" y2="115" stroke="#d9f36a" strokeWidth="9" />
              <Path
                d="M135 163l11 10 21-23"
                fill="none"
                stroke="#a8bd92"
                strokeWidth="4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
            <View style={s.previewCard}>
              <Text style={s.previewLabel}>TRAIN YOUR WAY</Text>
              <Text style={s.previewTitle}>A routine that works for you.</Text>
              <Text style={s.previewBody}>
                868 exercises · visual instructions · your own workouts
              </Text>
            </View>
            <View style={s.previewCard}>
              <Text style={s.previewLabel}>SEE THE BIGGER PICTURE</Text>
              <Text style={s.previewTitle}>One place to keep showing up.</Text>
              <Text style={s.previewBody}>Meals, movement, weight, and consistency.</Text>
            </View>
            <Text style={[ui.caption, { color: '#a8b59e', marginTop: 8 }]}>
              A plan preview, not a promise of results. Progress looks different for everyone.
            </Text>
          </View>
        </View>
        <Text style={[ui.caption, { textAlign: 'center', paddingTop: 26 }]}>
          YOUR BODY. YOUR GOALS. YOUR COACH.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  container: { flexGrow: 1, padding: 26, maxWidth: 1150, width: '100%', alignSelf: 'center' },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
  },
  brand: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  wordmark: { color: '#19251c', fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  main: { gap: 40, flex: 1, alignItems: 'stretch', justifyContent: 'center' },
  headline: { color: '#19251c', fontWeight: '800', letterSpacing: -2.5 },
  number: {
    backgroundColor: '#e9f0df',
    color: '#58733d',
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 12,
    width: 38,
    height: 38,
    textAlign: 'center',
    paddingTop: 12,
    overflow: 'hidden',
  },
  stepTitle: { color: '#19251c', fontSize: 15, fontWeight: '800', marginBottom: 5 },
  preview: {
    borderRadius: 28,
    backgroundColor: '#19251c',
    padding: 27,
    gap: 12,
    justifyContent: 'center',
  },
  previewCard: { backgroundColor: '#27372b', borderRadius: 18, padding: 20, gap: 8 },
  previewLabel: { color: '#b9d18f', fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  previewTitle: { color: '#fff', fontSize: 19, fontWeight: '700' },
  previewBody: { color: '#b7c2ae', fontSize: 12, lineHeight: 19 },
});
