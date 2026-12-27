import { RELEASE_FEATURES } from '../lib/release-features';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { AppState } from '../data/default-profile';
import { canUseInsightRange } from '../lib/feature-access';
import { useMembership } from './membership-provider';
import { useTheme } from './ui';
import { trainingTotals } from '../lib/training-log';
export default function ProgressInsights({
  state,
  today,
  onUpgrade,
}: {
  state: AppState;
  today: string;
  onUpgrade: () => void;
}) {
  const { ui } = useTheme();
  const { status } = useMembership();
  const [requestedDays, setDays] = useState(7);
  const days = canUseInsightRange(status, requestedDays) ? requestedDays : 7;
  const [year, month, day] = today.split('-').map(Number);
  const start = new Date(Date.UTC(year, month - 1, day - days + 1)).toISOString().slice(0, 10);
  const meals = state.meals.filter((meal) => meal.date >= start && meal.date <= today);
  const logs = state.trainingLogs.filter((log) => log.date >= start && log.date <= today);
  const foodDays = new Set(meals.map((meal) => meal.date)).size;
  const totals = trainingTotals(logs);
  return (
    <View style={ui.card}>
      <Text style={ui.title}>Your activity summary</Text>
      <View style={ui.row}>
        {(RELEASE_FEATURES.newPurchases ? [7, 30, 90] : [7]).map((range) => {
          const unlocked = canUseInsightRange(status, range);
          return (
            <Pressable
              key={range}
              accessibilityRole="button"
              accessibilityLabel={`${range}-day summary${unlocked ? '' : ' · Coach Plus'}`}
              aria-pressed={days === range}
              style={[ui.chip, days === range && ui.chipActive]}
              onPress={() => (unlocked ? setDays(range) : onUpgrade())}
            >
              <Text style={[ui.chipText, days === range && ui.chipTextActive]}>
                {range} days {!unlocked && <Feather name="lock" size={11} />}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={ui.caption}>
        {start} – {today}. Includes only recorded entries.
      </Text>
      <View style={[ui.row, { gap: 14 }]}>
        {[
          [String(new Set(logs.map((log) => log.date)).size), 'Training days'],
          [String(totals.workingSets), 'Working sets'],
          [String(totals.reps), 'Reps'],
          [String(totals.seconds), 'Timed work · sec'],
          [String(totals.volumeKg), 'Added weight × reps · kg'],
          [String(totals.warmupSets), 'Warm-up sets'],
          [String(foodDays), 'Food days'],
          [
            foodDays
              ? String(Math.round(meals.reduce((sum, meal) => sum + meal.calories, 0) / foodDays))
              : '—',
            'Avg kcal / logged day',
          ],
        ].map(([value, label]) => (
          <View key={label} style={{ width: '45%', gap: 4, paddingVertical: 8 }}>
            <Text style={[ui.title, { fontSize: 25 }]}>{value}</Text>
            <Text style={ui.caption}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={ui.caption}>
        Missing days are excluded from the calorie average. This is a log summary, not an intake
        recommendation.
      </Text>
    </View>
  );
}
