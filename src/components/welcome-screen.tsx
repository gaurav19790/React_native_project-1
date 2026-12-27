import { useState } from 'react';
import { RELEASE_FEATURES } from '../lib/release-features';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import { useTheme, themed } from './ui';

export default function WelcomeScreen({
  onStart,
  onSignIn,
  startLabel = 'Create account →',
  showTour = true,
  secondaryLabel = 'Sign in',
}: {
  onStart: () => void;
  onSignIn: () => void;
  startLabel?: string;
  showTour?: boolean;
  secondaryLabel?: string;
}) {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const wide = useWindowDimensions().width >= 850;
  const [page, setPage] = useState(0);
  const pages = [
    {
      title: 'Know your next move.',
      subtitle: 'Ordered workouts that fit your level, available equipment and time.',
      features: [
        ['01', 'Prepare first', 'Warm-up guidance before your working sets.'],
        [
          '02',
          'Follow a balanced session',
          'Six movements on strength days, with recovery days between.',
        ],
        ['03', 'Learn as you train', 'Visual exercise references and your own set history.'],
      ],
    },
    {
      title: 'See your full day.',
      subtitle: 'Keep workouts, food and progress together in one account.',
      features: [
        ['01', 'Log your meals', 'Review portions, calories and macros before saving.'],
        ['02', 'Track your training', 'Record sets, reps, weights and timed exercises.'],
        ['03', 'Keep your progress', 'Saved account data and clear device/cloud sync status.'],
      ],
    },
    {
      title: 'Start free. Build consistency.',
      subtitle: 'Create an account, choose your goal and build a routine you can repeat.',
      features: [
        ['01', 'Core tools stay free', 'Workout plans, manual food tracking and basic progress.'],
        ['02', 'Choose your own exercises', 'Starter includes three saved custom routines.'],
        [
          '03',
          RELEASE_FEATURES.newPurchases ? 'More room with Coach Plus' : 'Your next step',
          RELEASE_FEATURES.newPurchases
            ? 'Ad-free use, up to 50 routines and longer activity summaries.'
            : 'Begin with your goal and adjust the plan as you learn.',
        ],
      ],
    },
  ];
  const current = pages[showTour ? page : 0];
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
            <Text style={ui.link}>{secondaryLabel}</Text>
          </Pressable>
        </View>
        <View style={[s.main, { flexDirection: wide ? 'row' : 'column' }]}>
          <View style={{ flex: 1, gap: 20 }}>
            <Text style={ui.eyebrow}>A LITTLE MORE YOU. EVERY DAY.</Text>
            <Text style={[s.headline, { fontSize: wide ? 62 : 44, lineHeight: wide ? 68 : 49 }]}>
              {current.title}
            </Text>
            <Text style={[ui.subtitle, { maxWidth: 430 }]}>{current.subtitle}</Text>
            <View style={{ gap: 18, marginVertical: 8 }}>
              {current.features.map(([n, title, body]) => (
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
              onPress={() => (showTour && page < pages.length - 1 ? setPage(page + 1) : onStart())}
              style={[ui.button, { minHeight: 58 }]}
            >
              <Text style={ui.buttonText}>
                {showTour && page < pages.length - 1 ? 'Continue tour →' : startLabel}
              </Text>
            </Pressable>
            {showTour && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <Text
                  accessibilityLabel={`Feature tour page ${page + 1} of ${pages.length}`}
                  style={ui.caption}
                >
                  {page + 1} / {pages.length}
                </Text>
                <Pressable accessibilityRole="button" onPress={onStart}>
                  <Text style={ui.link}>Skip intro</Text>
                </Pressable>
              </View>
            )}
            <Text style={ui.caption}>
              An account is required. Core tracking stays free. Cloud AI is off in this release.
            </Text>
          </View>
          <View style={[s.preview, { flex: wide ? 1 : undefined }]}>
            <Text style={[ui.eyebrow, { color: colors.heroMuted }]}>YOUR EVERYDAY, WITH A PLAN</Text>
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
            <Text style={[ui.caption, { color: colors.heroMuted, marginTop: 8 }]}>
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
const useStyles = themed(colors => StyleSheet.create({
  container: { flexGrow: 1, padding: 26, maxWidth: 1150, width: '100%', alignSelf: 'center' },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 40,
  },
  brand: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  wordmark: { color: colors.ink, fontSize: 22, fontWeight: '900', letterSpacing: -1 },
  main: { gap: 40, flex: 1, alignItems: 'stretch', justifyContent: 'center' },
  headline: { color: colors.ink, fontWeight: '800', letterSpacing: -2.5 },
  number: {
    backgroundColor: colors.softGreen,
    color: colors.green,
    fontSize: 11,
    fontWeight: '800',
    borderRadius: 12,
    width: 38,
    height: 38,
    textAlign: 'center',
    paddingTop: 12,
    overflow: 'hidden',
  },
  stepTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 5 },
  preview: {
    borderRadius: 28,
    backgroundColor: colors.hero,
    padding: 27,
    gap: 12,
    justifyContent: 'center',
  },
  previewCard: { backgroundColor: '#27372b', borderRadius: 18, padding: 20, gap: 8 },
  previewLabel: { color: colors.heroMuted, fontSize: 9, fontWeight: '800', letterSpacing: 1.3 },
  previewTitle: { color: colors.onHero, fontSize: 19, fontWeight: '700' },
  previewBody: { color: colors.heroMuted, fontSize: 12, lineHeight: 19 },
}));
