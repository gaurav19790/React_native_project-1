import { useTheme } from '../../shared/ui/theme';
import ProgressInsights from './ui/progress-insights';
import WorkoutProgressDashboard from './ui/workout-progress-dashboard';
import ExerciseTrends from './ui/exercise-trends';
import Feather from '@expo/vector-icons/Feather';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Button, Card, ProgressBar, Metric, Header } from '../../shared/ui/tab-elements';
import { todayKey, localTime } from '../../shared/format';
import { useStyles } from '../../shared/ui/tab-styles';
import type { MainTabProps } from '../../navigation/use-main-tabs';
import { useHistoryAccess } from './use-history-access';

export default function ProgressScreen({
  state,
  profile,
  latestWeight,
  setDiaryOpen,
  currentSession,
  today,
  setOfferOpen,
  bmi,
  weightEntry,
  setWeightEntry,
  logWeight,
  now,
}: MainTabProps['progress']) {
  const styles = useStyles();
  const { colors: COLORS } = useTheme();
  const access=useHistoryAccess(today,[...state.trainingLogs.map(log=>log.date),...state.workoutSessions.map(session=>session.date),...state.weighIns.map(entry=>entry.date),...state.meals.map(meal=>meal.date)]);
  const visibleState={...state,trainingLogs:state.trainingLogs.filter(log=>access.contains(log.date)),workoutSessions:state.workoutSessions.filter(session=>access.contains(session.date)),weighIns:state.weighIns.filter(entry=>access.contains(entry.date)),meals:state.meals.filter(meal=>access.contains(meal.date))};
  const firstWeight = state.weighIns[0]?.weightKg ?? profile.weightKg;
  const direction = profile.targetWeightKg >= firstWeight ? 1 : -1;
  const diff = Math.max(0, (profile.targetWeightKg - latestWeight) * direction);
  const ordered = [...visibleState.weighIns].slice(-7);
  return (
    <>
      <Header eyebrow="YOUR JOURNEY" title="Progress" />
      <WorkoutProgressDashboard state={visibleState} today={today} access={access} onUpgrade={()=>setOfferOpen(true)} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Open workout diary"
        onPress={() => setDiaryOpen(true)}
        style={({ pressed }) => [
          styles.rowBetween,
          {
            minHeight: 46,
            paddingHorizontal: 14,
            borderRadius: 14,
            backgroundColor: COLORS.hero,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Feather name="book-open" color={COLORS.lime} size={18} />
        <Text
          style={{ flex: 1, marginLeft: 10, color: COLORS.onHero, fontSize: 14, fontWeight: '700' }}
        >
          Workout diary
        </Text>
        <Text style={{ color: COLORS.lime, fontWeight: '700', fontSize: 12 }}>
          {currentSession
            ? 'Resume session'
            : state.trainingLogs.some((log) => log.date === today)
              ? 'Review today'
              : '+ Log exercise'}
        </Text>
        <Feather name="chevron-right" color={COLORS.lime} size={16} />
      </Pressable>
      <ExerciseTrends logs={visibleState.trainingLogs} />
      <ProgressInsights state={visibleState} today={today} historyStart={access.start} onUpgrade={() => setOfferOpen(true)} />
      <Card style={styles.progressHero}>
        <Text style={styles.eyebrow}>CURRENT WEIGHT</Text>
        <View style={styles.rowBetween}>
          <Text style={styles.weightLarge}>
            {latestWeight.toFixed(1)} <Text style={styles.weightUnit}>kg</Text>
          </Text>
          <View style={styles.goalBadge}>
            <Text style={styles.goalBadgeText}>
              {diff > 0 ? `${diff.toFixed(1)} kg to goal` : 'Goal reached'}
            </Text>
          </View>
        </View>
        <Text style={styles.cardHint}>
          Starting {firstWeight} kg · Target {profile.targetWeightKg} kg
        </Text>
        <ProgressBar
          value={Math.max(0, (latestWeight - firstWeight) * direction)}
          max={Math.max(1, Math.abs(profile.targetWeightKg - firstWeight))}
          color={COLORS.green}
        />
      </Card>
      <View style={styles.metricGrid}>
        <Card style={styles.metricCard}>
          <Metric label="BMI estimate" value={bmi} />
        </Card>
        <Card style={styles.metricCard}>
          <Metric label="Exercises in history" value={new Set(visibleState.trainingLogs.map(log=>log.exerciseId)).size} />
        </Card>
      </View>
      <Text style={styles.sectionTitle}>Log today’s weight</Text>
      <Card>
        <View style={styles.row}>
          <TextInput
            accessibilityLabel="Weight in kilograms"
            keyboardType="decimal-pad"
            placeholder={`${latestWeight} kg`}
            placeholderTextColor={COLORS.muted}
            value={weightEntry}
            onChangeText={setWeightEntry}
            style={[styles.input, styles.weightInput]}
          />
          <Button label="Save weight" onPress={logWeight} />
        </View>
      </Card>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Recent weigh-ins</Text>
        <Text style={styles.cardHint}>{visibleState.weighIns.length} entries</Text>
      </View>
      <Card>
        {ordered
          .slice()
          .reverse()
          .map((entry) => (
            <View key={entry.id} style={styles.historyRow}>
              <Text style={[styles.flexOne, styles.cardTitle]}>
                {entry.date === todayKey(now)
                  ? 'Today'
                  : new Date(`${entry.date}T12:00:00`).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                    })}
                {entry.createdAt ? ` · ${localTime(entry.createdAt)}` : ''}
              </Text>
              <Text style={styles.cardTitle}>{entry.weightKg.toFixed(1)} kg</Text>
            </View>
          ))}
      </Card>
      <Card style={styles.weeklyCard}>
        <Text style={styles.cardTitle}>Your weekly rhythm</Text>
        <Text style={styles.cardHint}>
          Your plan has {profile.workoutDaysPerWeek} training days, with recovery days between
          sessions. Aim for 7–9 hours of sleep.
        </Text>
      </Card>
    </>
  );
}
