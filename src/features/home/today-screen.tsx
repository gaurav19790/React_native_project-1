import { useTheme } from '../../shared/ui/theme';
import { Pressable, Text, View } from 'react-native';
import CoachPanel from './ui/coach-panel';
import MusclePicker from './ui/muscle-picker';
import { goalLabel } from '../profile/fitness-goals';
import { Card, ProgressBar, Header } from '../../shared/ui/tab-elements';
import { prettyDate, localTime } from '../../shared/format';
import { useStyles } from '../../shared/ui/tab-styles';
import type { MainTabProps } from '../../navigation/use-main-tabs';

export default function TodayScreen({
  now,
  profile,
  targets,
  caloriesConsumed,
  proteinConsumed,
  carbsConsumed,
  fatConsumed,
  setMuscleFocus,
  setBuilderOpen,
  setTab,
  activeWorkout,
  scheduledDay,
  openScheduledWorkout,
  todayMeals,
  workoutDaysThisWeek,
  plan,
  weighInsThisWeek,
  state,
  persistState,
  challengeProgressDay,
  challengeCheckIns,
  challengeStreak,
}: MainTabProps['today']) {
  const styles = useStyles();
  const { colors: COLORS } = useTheme();
  return (
    <>
      <Header
        eyebrow={prettyDate(now)}
        title={profile.name ? `Hey, ${profile.name.split(' ')[0]}` : 'Hey, welcome back'}
        right={localTime(undefined, now)}
      />
      <Card style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.heroEyebrow}>YOUR DAILY TARGET</Text>
            <Text style={styles.heroNumber}>
              {targets.calories.toLocaleString()} <Text style={styles.heroUnit}>kcal</Text>
            </Text>
            <Text style={styles.heroSub}>
              About {Math.max(0, targets.calories - caloriesConsumed)} kcal left today
            </Text>
          </View>
          <View style={styles.calorieRing}>
            <Text style={styles.ringNumber}>
              {Math.min(100, Math.round((caloriesConsumed / targets.calories) * 100))}%
            </Text>
            <Text style={styles.ringLabel}>logged</Text>
          </View>
        </View>
        <ProgressBar value={caloriesConsumed} max={targets.calories} color={COLORS.lime} />
        <View style={[styles.rowBetween, { marginTop: 18 }]}>
          <Text style={styles.lightSmall}>
            Protein {proteinConsumed}/{targets.protein}g
          </Text>
          <Text style={styles.lightSmall}>
            Carbs {carbsConsumed}/{targets.carbs}g
          </Text>
          <Text style={styles.lightSmall}>
            Fat {fatConsumed}/{targets.fat}g
          </Text>
        </View>
      </Card>
      <MusclePicker
        onSelect={(muscle) => {
          setMuscleFocus(muscle);
          setBuilderOpen(true);
        }}
      />
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Your plan today</Text>
        <Pressable onPress={() => setTab('Profile')}>
          <Text style={styles.textLink}>Edit plan</Text>
        </Pressable>
      </View>
      <Card>
        <View style={styles.rowBetween}>
          <View>
            <Text style={styles.cardTitle}>{goalLabel(profile.fitnessGoal)}</Text>
            <Text style={styles.cardHint}>
              {profile.workoutDaysPerWeek} sessions / week · {profile.sessionDurationMinutes} min
            </Text>
          </View>
          <View style={styles.goalBadge}>
            <Text style={styles.goalBadgeText}>
              {profile.weightKg} → {profile.targetWeightKg} kg
            </Text>
          </View>
        </View>
      </Card>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>
          {activeWorkout
            ? 'Your active workout'
            : scheduledDay.day === now.toLocaleDateString('en-US', { weekday: 'long' })
              ? 'Today’s workout'
              : 'Next workout · rest day today'}
        </Text>
        <Pressable accessibilityRole="button" onPress={openScheduledWorkout}>
          <Text style={styles.textLink}>See plan</Text>
        </Pressable>
      </View>
      <Pressable
        onPress={openScheduledWorkout}
        style={({ pressed }) => [styles.workoutCard, pressed && styles.pressed]}
      >
        <View style={styles.workoutIcon}>
          <Text style={styles.workoutIconText}>↗</Text>
        </View>
        <View style={styles.flexOne}>
          <Text style={styles.cardTitle}>{activeWorkout?.title ?? scheduledDay.focus}</Text>
          <Text style={styles.cardHint}>
            {activeWorkout
              ? `${activeWorkout.entries.length} ${activeWorkout.entries.length === 1 ? 'exercise' : 'exercises'}`
              : `${scheduledDay.day} · ${scheduledDay.exercises.length} exercises · ${scheduledDay.estimatedMinutes} min`}
          </Text>
        </View>
        <Text style={styles.arrow}>›</Text>
      </Pressable>
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>Meals today</Text>
        <Pressable onPress={() => setTab('Food')}>
          <Text style={styles.textLink}>Add a meal</Text>
        </Pressable>
      </View>
      {todayMeals.length ? (
        todayMeals.map((meal) => (
          <View style={styles.mealLogRow} key={meal.id}>
            <View style={styles.bullet} />
            <Text style={[styles.flexOne, styles.cardTitle]}>{meal.name}</Text>
            <Text style={styles.mutedText}>
              {localTime(meal.createdAt)} · {meal.calories} kcal
            </Text>
          </View>
        ))
      ) : (
        <Text style={styles.emptyHint}>No meals logged yet. Open Food to add your first meal.</Text>
      )}
      <View style={styles.sectionHeading}>
        <Text style={styles.sectionTitle}>This week</Text>
      </View>
      <Card>
        <Text style={styles.cardTitle}>
          {workoutDaysThisWeek} / {plan.workout.split.length} workout days completed
        </Text>
        <ProgressBar
          value={workoutDaysThisWeek}
          max={plan.workout.split.length}
          color={COLORS.green}
        />
        <Text style={styles.cardHint}>
          {weighInsThisWeek} {weighInsThisWeek === 1 ? 'weigh-in' : 'weigh-ins'} since Monday
        </Text>
      </Card>
      <CoachPanel
        profile={profile}
        summary={state.coachSummary}
        onSummary={(coachSummary) => persistState((current) => ({ ...current, coachSummary }))}
      />
      <Pressable
        onPress={() => setTab('Challenge')}
        style={({ pressed }) => [styles.challengeHomeCard, pressed && styles.pressed]}
      >
        <View style={styles.rowBetween}>
          <View style={styles.flexOne}>
            <Text style={styles.challengeEyebrow}>GYMCOACH CHALLENGE</Text>
            <Text style={styles.challengeHomeTitle}>
              {state.challengeStartDate
                ? `Day ${challengeProgressDay} of 30`
                : 'Start your 30-day challenge'}
            </Text>
            <Text style={styles.challengeHomeHint}>
              {state.challengeStartDate
                ? `${challengeCheckIns.length} daily check-ins · ${challengeStreak} day streak`
                : 'Build consistency, one day at a time.'}
            </Text>
          </View>
          <Text style={styles.challengeArrow}>›</Text>
        </View>
      </Pressable>
    </>
  );
}
