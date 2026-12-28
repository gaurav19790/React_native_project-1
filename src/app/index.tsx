import { themed, useTheme } from '../components/ui';
import WelcomeScreen from '../components/welcome-screen';
import BirthDatePicker from '../components/birth-date-picker';
import ProfileQuickActions from '../components/profile-quick-actions';
import { AppearanceSettings } from '../components/appearance';
import ProgressInsights from '../components/progress-insights';
import ExerciseTrends from '../components/exercise-trends';
import { LOCAL_PREVIEW_ALLOWED } from '../lib/local-preview';
import { RELEASE_FEATURES } from '../lib/release-features';
import Feather from '@expo/vector-icons/Feather';
import { router, usePathname } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  AppState as NativeAppState,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  Share,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import OnboardingFlow from '../components/personal-onboarding';
import AuthScreen from '../components/auth-screen';
import { useSession } from '../components/session-provider';
import AccountPanel from '../components/account-panel';
import CoachPanel from '../components/coach-panel';
import NutritionTracker from '../components/nutrition-tracker';
import ProfileOverview, { type ProfileSection } from '../components/profile-overview';
import WorkoutBuilder from '../components/workout-builder';
import MusclePicker from '../components/muscle-picker';
import ExerciseDetail from '../components/exercise-detail';
import MembershipOffer from '../components/membership-offer';
import NewAccountImport from '../components/new-account-import';
import { CatalogExercise, EXERCISE_MAP, prescriptionLabel, workoutAmount } from '../lib/exercises';
import { useFitnessData } from '../lib/fitness-context';
import { buildPlan, exerciseAlternatives, type Exercise } from '../lib/planner';
import WorkingSetLog from '../components/working-set-log';
import WorkoutDiary from '../components/workout-diary';
import { saveDiaryChange } from '../lib/diary-save';
import RepCounter from '../components/rep-counter';
import { useCounterSave } from '../hooks/use-counter-save';
import { saveTrainingLog, trainingKey } from '../lib/training-log';
import { activeSession, checkLogVersion } from '../lib/workout-session';
import { AdScreenGate, FreeUserAdBanner } from '../components/ads';
import { useWorkoutAds } from '../components/ads-context';
import { ageFromBirthDate, profileSchema } from '../lib/profile';
import {
  FITNESS_GOALS,
  goalLabel,
  goalNutritionGuide,
  trainingGuide,
} from '../lib/fitness-goals';
import {
  AppState,
  DietPreference,
  UserProfile,
  getLocalDateKey,
  getNutritionTargets,
} from '../data/default-profile';

type TabKey = 'Today' | 'Workout' | 'Food' | 'Progress' | 'Challenge' | 'Profile';
type FocusFilter = 'All' | 'Push' | 'Pull' | 'Legs';

function todayKey(date = new Date()) {
  return getLocalDateKey(date);
}
function prettyDate(date: Date) {
  return date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}
function shiftDateKey(key: string, days: number) {
  const [year, month, day] = key.split('-').map(Number);
  return getLocalDateKey(new Date(year, month - 1, day + days));
}
function dateDistance(from: string, to: string) {
  const parse = (key: string) => {
    const [year, month, day] = key.split('-').map(Number);
    return Date.UTC(year, month - 1, day);
  };
  return Math.round((parse(to) - parse(from)) / 86_400_000);
}
function localTime(value?: string, fallback?: Date) {
  const date = value ? new Date(value) : fallback;
  return date ? date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
}
function moneylessNumber(value: string) {
  const n = Number(value.replace(',', '.'));
  return Number.isFinite(n) ? n : 0;
}

function Button({
  label,
  onPress,
  secondary = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  compact?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        compact && styles.buttonCompact,
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.buttonSecondaryText,
          compact && styles.buttonCompactText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Pill({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      onPress={onPress}
      style={[styles.pill, active && styles.pillActive]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

function ProgressBar({
  value,
  max,
  color,
}: {
  value: number;
  max: number;
  color?: string;
}) {
  const { colors: COLORS } = useTheme();
  const styles = useStyles();
  const width = `${Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0))}%` as `${number}%`;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width, backgroundColor: color ?? COLORS.green }]} />
    </View>
  );
}

function Metric({ label, value, unit }: { label: string; value: string | number; unit?: string }) {
  const styles = useStyles();
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>
        {value}
        <Text style={styles.metricUnit}>{unit ? ` ${unit}` : ''}</Text>
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function Header({ eyebrow, title, right, compact }: { eyebrow: string; title: string; right?: string; compact?: boolean }) {
  const styles = useStyles();
  return (
    <View style={[styles.header, compact && styles.compactHeader]}>
      <View>
        <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>
        <Text style={styles.pageTitle}>{title}</Text>
      </View>
      {right ? <Text style={styles.headerRight}>{right}</Text> : null}
    </View>
  );
}

export default function IndexRoute() {
  const styles = useStyles();
  const { session, loading, demo } = useSession();
  if (loading)
    return (
      <View style={styles.loading}>
        <Text style={styles.brand}>gymcoach.</Text>
        <Text style={styles.cardHint}>Opening your account…</Text>
      </View>
    );
  if (!session && !(LOCAL_PREVIEW_ALLOWED && demo)) return <AuthScreen />;
  return <FitnessApp key={session?.user.id ?? 'demo'} userId={session?.user.id} />;
}

function FitnessApp({ userId }: { userId?: string }) {
  const { colors: COLORS } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const saveCounter = useCounterSave();
  const pathname = usePathname();
  const { workoutCompleted } = useWorkoutAds();
  const { setDemo, session } = useSession();
  const {
    state,
    ready,
    save: persistState,
    status,
    conflict,
    resolveConflict,
    sync,
  } = useFitnessData();
  const [profileDraft, setProfileForm] = useState<UserProfile | null>(null);
  const profileForm = profileDraft ?? state.profile;
  const [now, setNow] = useState(() => new Date());
  const today = todayKey(now);
  const currentSession = activeSession(state.workoutSessions, today);
  const [tab, setTab] = useState<TabKey>('Today');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [muscleFocus, setMuscleFocus] = useState<string>();
  const [offerOpen, setOfferOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [exerciseDetail, setExerciseDetail] = useState<CatalogExercise | null>(null);
  const [counterExercise, setCounterExercise] = useState(false);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [swaps, setSwaps] = useState<Record<string, CatalogExercise>>({});
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [trainingTipsOpen, setTrainingTipsOpen] = useState(false);
  const [profileSection, setProfileSection] = useState<ProfileSection>('details');
  const [foodEntryOpen, setFoodEntryOpen] = useState(false);
  const [onboardingPreviewOpen, setOnboardingPreviewOpen] = useState(false);
  const [onboardingPreviewStage, setOnboardingPreviewStage] = useState<'tour' | 'setup'>('tour');
  const [warmupOpen, setWarmupOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [focus, setFocus] = useState<FocusFilter>('All');
  const [weightEntry, setWeightEntry] = useState('');

  useEffect(() => {
    const refresh = () => {
      const next = new Date();
      if (todayKey(next) !== today) {
        setSelectedDay(null);
        setFocus('All');
      }
      setNow(next);
    };
    const timer = setInterval(refresh, 30_000);
    const midnight = setTimeout(refresh, Math.max(0, new Date(`${shiftDateKey(today, 1)}T00:00:00`).getTime() - Date.now()));
    const foreground = NativeAppState.addEventListener('change', (status) => {
      if (status === 'active') refresh();
    });
    return () => {
      clearInterval(timer);
      clearTimeout(midnight);
      foreground.remove();
    };
  }, [today]);

  const save = (next: AppState) => {
    persistState(next);
    setProfileForm(next.profile);
  };
  const profileError = (candidate: UserProfile) => {
    const parsed = profileSchema.safeParse(candidate);
    if (!parsed.success) return parsed.error.issues[0].message;
    if (!Number.isInteger(candidate.age) || candidate.age < 18 || candidate.age > 100)
      return 'Enter an age from 18 to 100.';
    if (candidate.heightCm < 100 || candidate.heightCm > 250)
      return 'Enter a height from 100 to 250 cm.';
    if (
      candidate.weightKg < 25 ||
      candidate.weightKg > 350 ||
      candidate.targetWeightKg < 25 ||
      candidate.targetWeightKg > 350
    )
      return 'Current and target weight must be between 25 and 350 kg.';
    if (candidate.sessionDurationMinutes < 15 || candidate.sessionDurationMinutes > 180)
      return 'Choose a session length from 15 to 180 minutes.';
    if (candidate.workoutDaysPerWeek < 2 || candidate.workoutDaysPerWeek > 7)
      return 'Choose 2 to 7 workout days each week.';
    return null;
  };
  const patchProfileForm = (patch: Partial<UserProfile>) => {
    const nextProfile = { ...profileForm, ...patch };
    setProfileForm(nextProfile);
    if (profileError(nextProfile)) return;
    const weightChanged = nextProfile.weightKg !== state.profile.weightKg;
    const weighIns = weightChanged
      ? [
          ...state.weighIns.filter((item) => item.date !== todayKey(now)),
          {
            id: `${now.getTime()}`,
            weightKg: nextProfile.weightKg,
            date: todayKey(now),
            createdAt: now.toISOString(),
          },
        ].sort((a, b) => a.date.localeCompare(b.date))
      : state.weighIns;
    save({ ...state, profile: nextProfile, weighIns });
  };
  const completeOnboarding = (nextProfile: UserProfile) => {
    const baseline =
      state.weighIns.length === 1 && state.weighIns[0]?.id === 'baseline'
        ? [
            {
              ...state.weighIns[0],
              weightKg: nextProfile.weightKg,
              date: todayKey(now),
              createdAt: now.toISOString(),
            },
          ]
        : state.weighIns;
    save({ ...state, profile: nextProfile, weighIns: baseline, onboardingComplete: true });
  };
  const profile = useMemo(
    () => ({
      ...state.profile,
      age: state.profile.dateOfBirth
        ? ageFromBirthDate(state.profile.dateOfBirth)
        : state.profile.age,
    }),
    [state.profile],
  );
  const targets = useMemo(() => getNutritionTargets(profile), [profile]);
  const plan = useMemo(() => buildPlan(profile), [profile]);
  const todayMeals = state.meals.filter((meal) => meal.date === todayKey(now));
  const caloriesConsumed = todayMeals.reduce((sum, meal) => sum + meal.calories, 0);
  const proteinConsumed = todayMeals.reduce((sum, meal) => sum + (meal.protein ?? 0), 0);
  const carbsConsumed = todayMeals.reduce((sum, meal) => sum + (meal.carbs ?? 0), 0);
  const fatConsumed = todayMeals.reduce((sum, meal) => sum + (meal.fat ?? 0), 0);
  const scheduledDayIndex = (() => {
    const weekday = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();
    const todayIndex = plan.workout.split.findIndex((item) => item.day.toLowerCase() === weekday);
    if (todayIndex >= 0) return todayIndex;
    const week = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const weekdayIndex = week.indexOf(weekday);
    let nextIndex = 0;
    let shortestDistance = 8;
    plan.workout.split.forEach((item, index) => {
      const distance = (week.indexOf(item.day.toLowerCase()) - weekdayIndex + 7) % 7 || 7;
      if (distance < shortestDistance) {
        nextIndex = index;
        shortestDistance = distance;
      }
    });
    return nextIndex;
  })();
  const scheduledDay = plan.workout.split[scheduledDayIndex];
  const activeDayIndex = selectedDay === null || selectedDay < 0 || selectedDay >= plan.workout.split.length
    ? scheduledDayIndex
    : selectedDay;
  const activeWorkout = state.savedWorkouts.find((w) => w.id === state.activeWorkoutId);
  const usingCustom = activeWorkout && (selectedDay === null || selectedDay === -2);
  const workoutKey = usingCustom ? `custom:${activeWorkout.id}` : String(activeDayIndex);
  const baseDay = usingCustom
    ? {
        day: 'My workout',
        focus: activeWorkout.title,
        exercises: activeWorkout.entries.map((e) => ({
          exerciseId: e.exerciseId,
          name: EXERCISE_MAP.get(e.exerciseId)!.name,
          sets: e.sets,
          reps: workoutAmount(e),
          rest: `${e.restSeconds} sec`,
        })),
      }
    : plan.workout.split[activeDayIndex];
  const swapKey = (exercise: Exercise) => `${today}:${workoutKey}:${exercise.exerciseId}`;
  const currentDay = {
    ...baseDay,
    exercises: baseDay.exercises.map((exercise): Exercise => {
      const replacement = swaps[swapKey(exercise)];
      return replacement ? { ...exercise, name: replacement.name, exerciseId: replacement.id } : exercise;
    }),
  };
  const swapOriginal = swapIndex === null ? undefined : baseDay.exercises[swapIndex];
  const logIndex = currentDay.exercises.findIndex(item =>
    item.exerciseId === loggingExercise?.exerciseId && item.name === loggingExercise?.name);
  const canSwap = logIndex >= 0 && loggingExercise && !diaryOpen &&
    Boolean(loggingExercise.exerciseId) && !/sec|hold|min/i.test(loggingExercise.reps) &&
    !state.completedExercises.includes(`${today}:${workoutKey}:${logIndex}:${loggingExercise.name}`);
  const swapProfile = profile.workoutLocation === 'both' && !usingCustom &&
    plan.workout.split[activeDayIndex].location === 'home'
    ? { ...profile, workoutLocation: 'home' as const, availableEquipment: [] }
    : profile;
  const alternatives = swapOriginal ? exerciseAlternatives(swapOriginal, currentDay.exercises, swapProfile) : [];
  const doneCount = currentDay.exercises.filter((exercise, index) =>
    state.completedExercises.includes(`${today}:${workoutKey}:${index}:${exercise.name}`),
  ).length;
  const completedDays = new Set(state.completedWorkoutDays);
  for (const workout of state.workoutSessions) {
    if (workout.finishedAt) completedDays.add(workout.date);
  }
  const workoutDoneToday = completedDays.has(today);
  const hasFinishedSession = state.workoutSessions.some(workout => workout.date === today && workout.finishedAt);
  const challengeDay = state.challengeStartDate
    ? Math.max(1, dateDistance(state.challengeStartDate, today) + 1)
    : 0;
  const challengeProgressDay = Math.min(30, challengeDay);
  const challengeCheckIns = state.challengeStartDate
    ? state.challengeCheckIns.filter((date) => date >= state.challengeStartDate! && date <= today)
    : [];
  const checkedInToday = state.challengeCheckIns.includes(today);
  const challengeStreak = (() => {
    let cursor = checkedInToday ? today : shiftDateKey(today, -1);
    let streak = 0;
    while (state.challengeCheckIns.includes(cursor)) {
      streak += 1;
      cursor = shiftDateKey(cursor, -1);
    }
    return streak;
  })();
  const latestWeight = state.weighIns[state.weighIns.length - 1]?.weightKg ?? profile.weightKg;
  const bmi =
    profile.heightCm > 0 ? (latestWeight / (profile.heightCm / 100) ** 2).toFixed(1) : '—';

  const toggleExercise = (id: string) => {
    const completed = state.completedExercises.includes(id)
      ? state.completedExercises.filter((item) => item !== id)
      : [...state.completedExercises, id];
    save({ ...state, completedExercises: completed });
  };
  const toggleWorkoutDay = () => {
    const days = workoutDoneToday
      ? state.completedWorkoutDays.filter((date) => date !== today)
      : [...new Set([...state.completedWorkoutDays, today])].sort();
    save({ ...state, completedWorkoutDays: days });
    if (
      !workoutDoneToday &&
      currentDay.focus !== 'Active recovery' &&
      doneCount === currentDay.exercises.length
    )
      void workoutCompleted();
  };
  const beginChallenge = () => save({ ...state, challengeStartDate: today, challengeCheckIns: [] });
  const checkInChallenge = () => {
    if (!state.challengeStartDate) return;
    if (checkedInToday) return;
    if (!workoutDoneToday && todayMeals.length === 0) {
      Alert.alert(
        'One small action first',
        'Mark a workout done or log a meal, then come back to check in.',
      );
      return;
    }
    save({ ...state, challengeCheckIns: [...state.challengeCheckIns, today].sort() });
  };
  const shareMilestone = async (milestone: number) => {
    const message = `I completed ${milestone} days of my fitness challenge with GymCoach! One day at a time. #GymCoach #FitnessJourney`;
    try {
      await Share.share({ title: `${milestone}-day GymCoach milestone`, message });
    } catch {
      Alert.alert('Sharing unavailable', 'You can still celebrate your progress in the app.');
    }
  };
  const logWeight = () => {
    const value = moneylessNumber(weightEntry);
    if (value < 25 || value > 350) {
      Alert.alert('Check your weight', 'Enter a weight between 25 and 350 kg.');
      return;
    }
    const next = [
      ...state.weighIns.filter((item) => item.date !== todayKey(now)),
      { id: `${Date.now()}`, weightKg: value, date: todayKey(now), createdAt: now.toISOString() },
    ].sort((a, b) => a.date.localeCompare(b.date));
    save({ ...state, profile: { ...profile, weightKg: value }, weighIns: next });
    setWeightEntry('');
  };
  const saveProfile = () => {
    const error = profileError(profileForm);
    if (error) {
      Alert.alert('Check your profile', error);
      return;
    }
    const weightChanged = profileForm.weightKg !== profile.weightKg;
    const weighIns = weightChanged
      ? [
          ...state.weighIns.filter((item) => item.date !== todayKey(now)),
          {
            id: `${Date.now()}`,
            weightKg: profileForm.weightKg,
            date: todayKey(now),
            createdAt: now.toISOString(),
          },
        ].sort((a, b) => a.date.localeCompare(b.date))
      : state.weighIns;
    save({ ...state, profile: profileForm, weighIns });
    Alert.alert('Profile saved', 'Your workout and nutrition targets are updated.');
  };

  const weekStart = shiftDateKey(today, -((now.getDay() + 6) % 7));
  const thisWeek = (date: string) => date >= weekStart && date <= today;
  const workoutDaysThisWeek = [...completedDays].filter(thisWeek).length;
  const weighInsThisWeek = state.weighIns.filter((item) => thisWeek(item.date)).length;
  const openScheduledWorkout = () => {
    setSelectedDay(null);
    setFocus('All');
    setTab('Workout');
  };
  const renderToday = () => (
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
      <MusclePicker onSelect={muscle => {
        setMuscleFocus(muscle);
        setBuilderOpen(true);
      }} />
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

  const diaryButton = (
    <Pressable accessibilityRole="button" accessibilityLabel="Open workout diary" onPress={() => setDiaryOpen(true)}
      style={({ pressed }) => [styles.rowBetween, { minHeight: 46, paddingHorizontal: 14, borderRadius: 14, backgroundColor: COLORS.hero, opacity: pressed ? 0.8 : 1 }]}>
      <Feather name="book-open" color={COLORS.lime} size={18} />
      <Text style={{ flex: 1, marginLeft: 10, color: COLORS.onHero, fontSize: 14, fontWeight: '700' }}>Workout diary</Text>
      <Text style={{ color: COLORS.lime, fontWeight: '700', fontSize: 12 }}>
        {currentSession ? 'Resume session' : state.trainingLogs.some(log => log.date === today) ? 'Review today' : '+ Log exercise'}
      </Text>
      <Feather name="chevron-right" color={COLORS.lime} size={16} />
    </Pressable>
  );
  const renderWorkout = () => {
    const day = currentDay;
    const filtered = day.exercises
      .map((exercise, index) => ({ exercise, index }))
      .filter(({ exercise }) => {
        if (focus === 'All') return true;
        const primary = EXERCISE_MAP.get(exercise.exerciseId ?? '')?.primaryMuscles ?? [];
        const label = [exercise.name, ...primary].join(' ').toLowerCase();
        if (focus === 'Push') return /chest|tricep|shoulder|press|push|fly/i.test(label);
        if (focus === 'Pull') return /back|bicep|curl|row|pulldown|deadlift/i.test(label);
        return /leg|squat|lunge|calf|calves|quad|hamstring|glute|adductor|abductor|treadmill/i.test(label);
      });
    return (
      <>
        <Header
          eyebrow="TRAINING"
          title="Your workout"
          compact
          right={`${doneCount}/${day.exercises.length}`}
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.horizontalPills}
        >
          {activeWorkout && (
            <Pill
              label={activeWorkout.title}
              active={Boolean(usingCustom)}
              onPress={() => setSelectedDay(-2)}
            />
          )}
          {plan.workout.split.map((item, index) => (
            <Pill
              key={item.day}
              label={item.day.slice(0, 3)}
              active={!usingCustom && activeDayIndex === index}
              onPress={() => setSelectedDay(index)}
            />
          ))}
        </ScrollView>
        <Card style={[styles.workoutIntro, { padding: 12 }]}>
          <Text style={styles.eyebrow}>
            {day.day.toUpperCase()} · {day.exercises.length} MOVES
            {'estimatedMinutes' in day ? ` · ${String(day.estimatedMinutes)} MIN` : ''}
          </Text>
          <Text style={[styles.titleLarge, { fontSize: 22, lineHeight: 27 }]}>{day.focus}</Text>
          {!usingCustom && (
            <Text style={styles.cardHint}>
              {goalLabel(profile.fitnessGoal)} · {profile.experienceLevel} · {plan.workout.split[activeDayIndex].location}
            </Text>
          )}
        </Card>
        <View
          accessibilityLabel="Workout tools"
          style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}
        >
          {[
            {
              label: 'Diary',
              name: 'Open workout diary',
              icon: 'book-open' as const,
              action: () => setDiaryOpen(true),
            },
            {
              label: 'Library',
              name: 'Exercise library & workout builder',
              icon: 'grid' as const,
              action: () => { setMuscleFocus(undefined); setBuilderOpen(true); },
            },
            ...(RELEASE_FEATURES.formGuidance
              ? [
                  {
                    label: 'Form studio',
                    name: 'Check my form',
                    icon: 'camera' as const,
                    action: () => router.push('./form-studio'),
                  },
                  {
                    label: 'Counter',
                    name: 'Exercise rep counter',
                    icon: 'repeat' as const,
                    action: () => setCounterExercise(true),
                  },
                ]
              : []),
          ].map((tool) => (
            <Pressable
              key={tool.name}
              accessibilityRole="button"
              accessibilityLabel={tool.name}
              onPress={tool.action}
              style={({ pressed }) => ({
                flex: 1,
                minHeight: 54,
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                backgroundColor: COLORS.surface,
                opacity: pressed ? 0.75 : 1,
                borderRadius: 14,
                borderWidth: 1,
                borderColor: COLORS.line,
              })}
            >
              <Feather name={tool.icon} size={21} color={COLORS.green} />
              <Text
                style={{ color: COLORS.green, fontSize: 11, fontWeight: '700', textAlign: 'center' }}
              >
                {tool.label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.exerciseList}>
          <View style={[styles.row, { marginBottom: 10 }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Warm-up and session guidance"
              accessibilityState={{ expanded: warmupOpen }}
              onPress={() => setWarmupOpen(!warmupOpen)}
              style={[styles.rowBetween, styles.exerciseControl, styles.flexOne]}
            >
              <Text style={styles.cardTitle}>Warm-up & guide</Text>
              <Feather name={warmupOpen ? 'chevron-up' : 'chevron-down'} size={18} color={COLORS.green} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Filter exercises"
              accessibilityState={{ expanded: filtersOpen }}
              onPress={() => setFiltersOpen(!filtersOpen)}
              style={[styles.row, styles.exerciseControl, focus === 'All' && { backgroundColor: COLORS.surface }]}
            >
              <Feather name="sliders" size={16} color={COLORS.green} />
              <Text style={styles.textLink}>{focus === 'All' ? 'Filter' : focus}</Text>
            </Pressable>
          </View>
          {filtersOpen && (
            <View style={[styles.profileChoices, { marginBottom: 12 }]}>
              {(['All', 'Push', 'Pull', 'Legs'] as FocusFilter[]).map(item => (
                <Pill key={item} label={item} active={focus === item} onPress={() => {
                  setFocus(item);
                  setFiltersOpen(false);
                }} />
              ))}
            </View>
          )}
          {warmupOpen && (
            <Card>
              <Text style={styles.cardHint}>{'warmup' in day ? day.warmup : 'Begin with easy movement and light rehearsal sets before your working load.'}</Text>
              <Text style={styles.cardHint}>{'trainingNote' in day ? day.trainingNote : 'Use a manageable load and rest until ready.'}</Text>
              <Text style={styles.cardHint}>{'cooldown' in day ? day.cooldown : 'Finish with a few minutes of easy movement.'}</Text>
            </Card>
          )}
          {filtered.map(({ exercise, index }) => {
            const id = `${today}:${workoutKey}:${index}:${exercise.name}`;
            const checked = state.completedExercises.includes(id);
            const recovery = day.focus === 'Active recovery';
            const catalog = EXERCISE_MAP.get(exercise.exerciseId ?? '');
            const saved = state.trainingLogs.some(log =>
              log.date === today && log.workoutSessionId === currentSession?.id &&
              log.exerciseId === (exercise.exerciseId ?? `name:${exercise.name}`)
            );
            return (
              <View key={id} style={styles.exerciseRow}>
                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityLabel={`Complete ${exercise.name}`}
                  accessibilityState={{ checked }}
                  aria-checked={checked}
                  onPress={() => toggleExercise(id)}
                  style={styles.exerciseCheck}
                >
                  <View style={[styles.checkCircle, checked && styles.checkCircleDone]}>
                    <Text style={[styles.checkMark, checked && styles.checkedMark]}>
                      {checked ? '✓' : index + 1}
                    </Text>
                  </View>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={recovery ? `Learn ${exercise.name}` : `Log sets for ${exercise.name}`}
                  accessibilityHint={recovery ? 'Open exercise guide' : 'Open sets and exercise guide'}
                  disabled={recovery && !catalog}
                  onPress={() => {
                    if (recovery) setExerciseDetail(catalog ?? null);
                    else setLoggingExercise(exercise);
                  }}
                  style={({ pressed }) => [styles.exerciseAction, pressed && styles.pressed]}
                >
                  <View style={styles.flexOne}>
                    <Text style={[styles.exerciseName, checked && styles.struck]}>{exercise.name}</Text>
                    <Text style={styles.cardHint}>
                      {exercise.sets} {exercise.sets === 1 ? 'set' : 'sets'} · {prescriptionLabel(exercise.reps)}
                      {exercise.rest ? ` · ${exercise.rest} rest` : ''}
                    </Text>
                    {saved && <Text style={styles.textLink}>Saved today</Text>}
                  </View>
                  <Feather name="chevron-right" size={20} color={COLORS.muted} />
                </Pressable>
              </View>
            );
          })}
          {filtered.length === 0 ? (
            <Text style={styles.emptyHint}>
              No exercises match this focus for the selected day.
            </Text>
          ) : null}
        </View>
        <View style={{ height: 16 }} />
        <Button
          label={currentSession || hasFinishedSession ? 'Review session' : workoutDoneToday ? 'Mark workout as not done' : 'Mark workout complete'}
          onPress={currentSession || hasFinishedSession ? () => setDiaryOpen(true) : toggleWorkoutDay}
          secondary={workoutDoneToday}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Workout tips"
          accessibilityState={{ expanded: trainingTipsOpen }}
          onPress={() => setTrainingTipsOpen((value) => !value)}
          style={{
            paddingVertical: 16,
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <Text style={styles.textLink}>Training tips · {goalLabel(profile.fitnessGoal)}</Text>
          <Feather
            name={trainingTipsOpen ? 'chevron-up' : 'chevron-down'}
            size={20}
            color={COLORS.green}
          />
        </Pressable>
        {trainingTipsOpen && (
          <>
            <Card>
              <Text style={styles.cardTitle}>{trainingGuide(profile).title}</Text>
              <Text style={styles.cardHint}>{goalLabel(profile.fitnessGoal)}</Text>
              <Text style={[styles.cardHint, { marginVertical: 8 }]}>
                {trainingGuide(profile).preparation}
              </Text>
              <Text style={[styles.cardHint, { marginVertical: 8 }]}>
                {trainingGuide(profile).effort}
              </Text>
              <Text style={[styles.cardHint, { marginVertical: 8 }]}>
                {trainingGuide(profile).progression}
              </Text>
              <Text style={styles.cardHint}>{trainingGuide(profile).recovery}</Text>
              <Text style={styles.cardHint}>
                Stop a movement if it causes sharp pain. Camera cues cover only limited visible
                positions and cannot confirm safe technique.
              </Text>
            </Card>
          </>
        )}
        <Text style={styles.smallDisclaimer}>
          Tap a move when finished. Use Log sets to record your work.
        </Text>
      </>
    );
  };

  const renderFood = () => (
    <NutritionTracker
      onEntryOpenChange={setFoodEntryOpen}
      mealIdeas={plan.diet.meals}
      profile={profile}
      meals={state.meals}
      savedMeals={state.savedMeals}
      onSavedMeals={update => saveDiaryChange(persistState, current => ({
        ...current, savedMeals: update(current.savedMeals),
      }))}
      today={today}
      onSave={async (meal) => {
        const previous = state.meals.find((entry) => entry.id === meal.id);
        try {
          await persistState((current) => ({
            ...current,
            meals: [...current.meals.filter((entry) => entry.id !== meal.id), meal],
          }));
        } catch (error) {
          persistState((current) => ({
            ...current,
            meals: previous
              ? [...current.meals.filter((entry) => entry.id !== meal.id), previous]
              : current.meals.filter((entry) => entry.id !== meal.id),
          }));
          throw error;
        }
      }}
      onRemove={(id) =>
        persistState((current) => ({ ...current, meals: current.meals.filter((m) => m.id !== id) }))
      }
    />
  );

  const renderProgress = () => {
    const firstWeight = state.weighIns[0]?.weightKg ?? profile.weightKg;
    const direction = profile.targetWeightKg >= firstWeight ? 1 : -1;
    const diff = Math.max(0, (profile.targetWeightKg - latestWeight) * direction);
    const ordered = [...state.weighIns].slice(-7);
    return (
      <>
        <Header eyebrow="YOUR JOURNEY" title="Progress" />
        {diaryButton}
        <ExerciseTrends logs={state.trainingLogs.filter(log => log.date <= today)} />
        <ProgressInsights state={state} today={today} onUpgrade={() => setOfferOpen(true)} />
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
            <Metric label="Exercises done" value={state.completedExercises.length} />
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
          <Text style={styles.cardHint}>{state.weighIns.length} entries</Text>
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
  };

  const renderChallenge = () => {
    const joined = Boolean(state.challengeStartDate);
    const challengeFinished = joined && challengeDay > 30;
    const challengeDates = joined
      ? Array.from({ length: 30 }, (_, index) => shiftDateKey(state.challengeStartDate!, index))
      : [];
    return (
      <>
        <Header eyebrow="CONSISTENCY CHALLENGE" title="30 days, one step at a time" />
        {!joined ? (
          <>
            <Card style={styles.challengeHero}>
              <Text style={styles.challengeHeroEyebrow}>MY 30-DAY CHALLENGE</Text>
              <Text style={styles.challengeHeroTitle}>Small habits add up.</Text>
              <Text style={styles.challengeHeroBody}>
                Follow your own workout and food plan, check in each day, and celebrate the
                milestones you reach.
              </Text>
              <View style={styles.challengePreview}>
                <Text style={styles.challengePreviewDay}>7</Text>
                <Text style={styles.challengePreviewLabel}>day milestone</Text>
                <Text style={styles.challengePreviewDivider}>·</Text>
                <Text style={styles.challengePreviewDay}>14</Text>
                <Text style={styles.challengePreviewLabel}>day milestone</Text>
                <Text style={styles.challengePreviewDivider}>·</Text>
                <Text style={styles.challengePreviewDay}>30</Text>
                <Text style={styles.challengePreviewLabel}>day finish</Text>
              </View>
            </Card>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>How it works</Text>
            </View>
            <Card>
              <View style={styles.challengeStep}>
                <Text style={styles.challengeStepNumber}>01</Text>
                <View style={styles.flexOne}>
                  <Text style={styles.cardTitle}>Do one healthy action</Text>
                  <Text style={styles.cardHint}>Complete a workout or log a meal for the day.</Text>
                </View>
              </View>
              <View style={styles.challengeStep}>
                <Text style={styles.challengeStepNumber}>02</Text>
                <View style={styles.flexOne}>
                  <Text style={styles.cardTitle}>Check in</Text>
                  <Text style={styles.cardHint}>
                    Your calendar and streak update on this device.
                  </Text>
                </View>
              </View>
              <View style={styles.challengeStep}>
                <Text style={styles.challengeStepNumber}>03</Text>
                <View style={styles.flexOne}>
                  <Text style={styles.cardTitle}>Share a milestone</Text>
                  <Text style={styles.cardHint}>
                    Celebrate at days 7, 14, and 30. Shared messages exclude your private stats.
                  </Text>
                </View>
              </View>
            </Card>
            <Button label="Start my 30-day challenge" onPress={beginChallenge} />
          </>
        ) : (
          <>
            <Card style={styles.challengeHero}>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.challengeHeroEyebrow}>
                    {challengeFinished ? 'CHALLENGE FINISHED' : `DAY ${challengeProgressDay} OF 30`}
                  </Text>
                  <Text style={styles.challengeHeroTitle}>
                    {challengeFinished ? 'You showed up.' : 'Keep your promise to yourself.'}
                  </Text>
                </View>
                <View style={styles.streakBadge}>
                  <Text style={styles.streakNumber}>{challengeStreak}</Text>
                  <Text style={styles.streakLabel}>day streak</Text>
                </View>
              </View>
              <Text style={styles.challengeHeroBody}>
                {challengeCheckIns.length} check-ins completed since{' '}
                {new Date(`${state.challengeStartDate}T12:00:00`).toLocaleDateString(undefined, {
                  month: 'short',
                  day: 'numeric',
                })}
                .
              </Text>
              <ProgressBar value={challengeProgressDay} max={30} color={COLORS.lime} />
              <View style={styles.rowBetween}>
                <Text style={styles.challengeLightText}>Challenge progress</Text>
                <Text style={styles.challengeLightText}>
                  {Math.min(challengeProgressDay, 30)} / 30 days
                </Text>
              </View>
            </Card>
            <Card style={styles.checkinCard}>
              <View style={styles.rowBetween}>
                <View style={styles.flexOne}>
                  <Text style={styles.cardTitle}>Today’s check-in</Text>
                  <Text style={styles.cardHint}>
                    {checkedInToday
                      ? 'You’re checked in. Nice work.'
                      : 'Complete a workout or log a meal first.'}
                  </Text>
                </View>
                <Text style={styles.checkinIcon}>{checkedInToday ? '✓' : '○'}</Text>
              </View>
              <View style={styles.checkinAction}>
                {checkedInToday ? (
                  <Button label="Checked in today" secondary onPress={() => undefined} />
                ) : (
                  <Button label="Check in for today" onPress={checkInChallenge} />
                )}
              </View>
            </Card>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Your 30-day calendar</Text>
              <Text style={styles.cardHint}>{challengeCheckIns.length} done</Text>
            </View>
            <Card>
              <View style={styles.challengeCalendar}>
                {challengeDates.map((date, index) => {
                  const isDone = state.challengeCheckIns.includes(date);
                  const isToday = date === today;
                  const isPast = date < today;
                  const color = isDone ? COLORS.green : isPast ? COLORS.red : COLORS.line;
                  return (
                    <View
                      key={date}
                      accessibilityLabel={`Day ${index + 1}, ${date}, ${isDone ? 'complete' : isPast ? 'missed' : 'upcoming'}`}
                      style={[
                        styles.challengeDayCell,
                        { backgroundColor: color },
                        isToday && styles.challengeDayToday,
                      ]}
                    >
                      <Text
                        style={[
                          styles.challengeDayNumber,
                          (isDone || isPast) && styles.challengeDayNumberLight,
                        ]}
                      >
                        {index + 1}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={styles.legendRow}>
                <View style={[styles.legendSquare, { backgroundColor: COLORS.green }]} />
                <Text style={styles.legendText}>Complete</Text>
                <View style={[styles.legendSquare, { backgroundColor: COLORS.red }]} />
                <Text style={styles.legendText}>Missed</Text>
                <View style={[styles.legendSquare, { backgroundColor: COLORS.line }]} />
                <Text style={styles.legendText}>Upcoming</Text>
              </View>
            </Card>
            <View style={styles.sectionHeading}>
              <Text style={styles.sectionTitle}>Milestones</Text>
            </View>
            {[7, 14, 30].map((milestone) => {
              const achieved = challengeCheckIns.length >= milestone;
              return (
                <Card
                  key={milestone}
                  style={[styles.milestoneCard, achieved && styles.milestoneAchieved]}
                >
                  <View style={styles.rowBetween}>
                    <View style={styles.flexOne}>
                      <Text style={styles.cardTitle}>{milestone}-day milestone</Text>
                      <Text style={styles.cardHint}>
                        {achieved
                          ? 'Earned through your daily check-ins.'
                          : `${milestone - challengeCheckIns.length} more check-ins to unlock.`}
                      </Text>
                    </View>
                    {achieved ? (
                      <Button compact label="Share" onPress={() => shareMilestone(milestone)} />
                    ) : (
                      <Text style={styles.lockedMilestone}>○</Text>
                    )}
                  </View>
                </Card>
              );
            })}
            <View style={styles.infoNote}>
              <Text style={styles.infoIcon}>i</Text>
              <Text style={styles.infoText}>
                Sharing includes only your milestone message. Your weight, food log, and photos are
``                not shared.
              </Text>
            </View>
            {challengeFinished ? (
              <Button secondary label="Start a new 30-day challenge" onPress={beginChallenge} />
            ) : null}
          </>
        )}
      </>
    );
  };

    const renderProfile = () => {
    const draftTargets = getNutritionTargets(profileForm);
    const editNumber = (
      label: string,
      key: 'age' | 'heightCm' | 'weightKg' | 'targetWeightKg' | 'sessionDurationMinutes',
      suffix: string,
      decimal = false,
    ) => (
      <View style={styles.inputField} key={key}>
        <Text style={styles.inputLabel}>{label}</Text>
        <View style={styles.profileInputWrap}>
          <TextInput
            accessibilityLabel={label}
            keyboardType={decimal ? 'decimal-pad' : 'number-pad'}
            value={profileForm[key] ? String(profileForm[key]) : ''}
            onChangeText={(text) =>
              patchProfileForm({ [key]: moneylessNumber(text) } as Partial<UserProfile>)
            }
            style={styles.input}
          />
          <Text style={styles.profileSuffix}>{suffix}</Text>
        </View>
      </View>
    );
    return (
      <>
        <Header eyebrow="YOUR SPACE" title="Profile" />
        <ProfileQuickActions onPreview={() => { setOnboardingPreviewStage('tour'); setOnboardingPreviewOpen(true); }} />
        <ProfileOverview
          profile={profileForm}
          email={session?.user.email}
          section={profileSection}
          onSelect={setProfileSection}
        />
        {profileSection === 'account' && (
          <AccountPanel state={state} save={save} syncStatus={status} onSync={() => sync(true)} />
        )}
        {profileSection === 'details' && <AppearanceSettings />}
        {profileSection !== 'account' && (
          <Text style={styles.profileIntro}>
            Your plan, your preferences. Valid changes save automatically.
          </Text>
        )}
        {profileSection === 'training' && (
          <>
            <Text style={styles.sectionTitle}>Your goal</Text>
            <Card>
              <View style={styles.profileChoices}>
                {FITNESS_GOALS.map(({ value, label }) => (
                  <Pill
                    key={value}
                    label={label}
                    active={profileForm.fitnessGoal === value}
                    onPress={() => patchProfileForm({ fitnessGoal: value })}
                  />
                ))}
              </View>
              <Text style={styles.cardHint}>{goalNutritionGuide(profileForm)}</Text>
            </Card>
          </>
        )}
        {profileSection === 'details' && (
          <>
            <Text style={styles.sectionTitle}>About you</Text>
            <Card>
              {(['name', 'dateOfBirth', 'city', 'country'] as const).map((key) => (
                <View key={key}>
                  <Text style={styles.inputLabel}>
                    {key === 'dateOfBirth'
                      ? 'Date of birth'
                      : key[0].toUpperCase() + key.slice(1)}
                  </Text>
                  {key === 'dateOfBirth' ? <BirthDatePicker value={profileForm.dateOfBirth} onChange={(dateOfBirth) => patchProfileForm({ dateOfBirth, age: ageFromBirthDate(dateOfBirth) })} /> : <TextInput
                    accessibilityLabel={key}
                    style={[styles.profileInputWrap, { color: COLORS.ink, fontSize: 15 }]}
                    value={profileForm[key]}
                    onChangeText={(text) =>
                      patchProfileForm(
                        { [key]: text },
                      )
                    }
                  />}
                </View>
              ))}
              <View style={styles.inputGrid}>
                {editNumber('Height', 'heightCm', 'cm')}
                {editNumber('Current weight', 'weightKg', 'kg', true)}
                {editNumber('Target weight', 'targetWeightKg', 'kg', true)}
              </View>
              <Text style={styles.inputLabel}>Gender</Text>
              <View style={styles.profileChoices}>
                {(['male', 'female'] as const).map((value) => (
                  <Pill
                    key={value}
                    label={value === 'male' ? 'Male' : 'Female'}
                    active={profileForm.gender === value}
                    onPress={() => patchProfileForm({ gender: value })}
                  />
                ))}
              </View>
            </Card>
          </>
        )}
        {profileSection === 'training' && (
          <>
            <Text style={styles.sectionTitle}>Training</Text>
            <Card>
              <View style={styles.rowBetween}>
                <View>
                  <Text style={styles.cardTitle}>Days each week</Text>
                  <Text style={styles.cardHint}>Choose 2 to 7 sessions</Text>
                </View>
                <View style={styles.counter}>
                  <Pressable
                    accessibilityLabel="Fewer workout days"
                    onPress={() =>
                      patchProfileForm({
                        workoutDaysPerWeek: Math.max(2, profileForm.workoutDaysPerWeek - 1),
                      })
                    }
                    style={styles.counterButton}
                  >
                    <Text style={styles.counterText}>−</Text>
                  </Pressable>
                  <Text style={styles.counterValue}>{profileForm.workoutDaysPerWeek}</Text>
                  <Pressable
                    accessibilityLabel="More workout days"
                    onPress={() =>
                      patchProfileForm({
                        workoutDaysPerWeek: Math.min(7, profileForm.workoutDaysPerWeek + 1),
                      })
                    }
                    style={styles.counterButton}
                  >
                    <Text style={styles.counterText}>+</Text>
                  </Pressable>
                </View>
              </View>
              <Text style={[styles.inputLabel, { marginTop: 17 }]}>Session length</Text>
              <View style={styles.profileChoices}>
                {[30, 45, 60, 75, 90].map((minutes) => (
                  <Pill
                    key={minutes}
                    label={`${minutes} min`}
                    active={profileForm.sessionDurationMinutes === minutes}
                    onPress={() => patchProfileForm({ sessionDurationMinutes: minutes })}
                  />
                ))}
              </View>
              <Text style={styles.inputLabel}>Location</Text>
              <View style={styles.profileChoices}>
                {(['gym', 'home', 'both'] as const).map((value) => (
                  <Pill
                    key={value}
                    label={value === 'gym' ? 'Gym' : value === 'home' ? 'Home' : 'Both'}
                    active={profileForm.workoutLocation === value}
                    onPress={() =>
                      patchProfileForm({
                        workoutLocation: value,
                        availableEquipment:
                          value === 'home' ? [] : ['dumbbells', 'barbell', 'cable_machine', 'machines'],
                      })
                    }
                  />
                ))}
              </View>
              <Text style={styles.inputLabel}>Available equipment</Text>
              <View style={styles.profileChoices}>{['dumbbells', 'barbell', 'cable_machine', 'machines'].map(value => <Pill key={value} label={value === 'machines' ? 'Gym machines' : value.replace('_', ' ')} active={profileForm.availableEquipment.includes(value)} onPress={() => patchProfileForm({ availableEquipment: profileForm.availableEquipment.includes(value) ? profileForm.availableEquipment.filter(item => item !== value) : [...profileForm.availableEquipment, value] })} />)}</View>
              <Text style={styles.inputLabel}>Experience</Text>
              <View style={styles.profileChoices}>
                {(['beginner', 'intermediate', 'advanced'] as const).map((value) => (
                  <Pill
                    key={value}
                    label={value[0].toUpperCase() + value.slice(1)}
                    active={profileForm.experienceLevel === value}
                    onPress={() => patchProfileForm({ experienceLevel: value })}
                  />
                ))}
              </View>
            </Card>
            <Button
              label="Update onboarding & preferences"
              secondary
              onPress={() => save({ ...state, onboardingComplete: false })}
            />
          </>
        )}
        {profileSection === 'nutrition' && (
          <>
            <Text style={styles.sectionTitle}>Nutrition</Text>
            <Card>
              <Text style={styles.inputLabel}>Daily activity</Text>
              <View style={styles.profileChoices}>
                {(
                  [
                    ['sedentary', 'Mostly sitting'],
                    ['lightly_active', 'Light'],
                    ['moderately_active', 'Moderate'],
                    ['very_active', 'Very active'],
                  ] as [UserProfile['activityLevel'], string][]
                ).map(([value, label]) => (
                  <Pill
                    key={value}
                    label={label}
                    active={profileForm.activityLevel === value}
                    onPress={() => patchProfileForm({ activityLevel: value })}
                  />
                ))}
              </View>
              <Text style={styles.inputLabel}>Food preference</Text>
              <View style={styles.profileChoices}>
                {(
                  [
                    ['vegetarian', 'Vegetarian'],
                    ['omnivore', 'No restrictions'],
                  ] as [DietPreference, string][]
                ).map(([value, label]) => (
                  <Pill
                    key={value}
                    label={label}
                    active={profileForm.dietPreference === value}
                    onPress={() => patchProfileForm({ dietPreference: value })}
                  />
                ))}
              </View>
            </Card>
            <Card style={styles.targetCard}>
              <Text style={styles.cardTitle}>Estimated daily targets</Text>
              <Text style={styles.cardHint}>These update when you save your profile.</Text>
              <View style={styles.macroRow}>
                <Metric label="Calories" value={draftTargets.calories} unit="kcal" />
                <Metric label="Protein" value={draftTargets.protein} unit="g" />
                <Metric
                  label="BMI"
                  value={
                    profileForm.heightCm > 0
                      ? (profileForm.weightKg / (profileForm.heightCm / 100) ** 2).toFixed(1)
                      : '—'
                  }
                />
              </View>
            </Card>
            <Text style={styles.smallDisclaimer}>
              Calorie and macro targets are estimates, not medical advice. Adjust them with a
              qualified health professional when needed.
            </Text>
          </>
        )}
        {profileSection !== 'account' && <Button label="Save profile" onPress={saveProfile} />}
      </>
    );
  };

  const content: Record<TabKey, () => React.ReactNode> = {
    Today: renderToday,
    Workout: renderWorkout,
    Food: renderFood,
    Progress: renderProgress,
    Challenge: renderChallenge,
    Profile: renderProfile,
  };
  const nav: { key: TabKey; icon: React.ComponentProps<typeof Feather>['name'] }[] = [
    { key: 'Today', icon: 'home' },
    { key: 'Workout', icon: 'activity' },
    { key: 'Food', icon: 'coffee' },
    { key: 'Progress', icon: 'bar-chart-2' },
    { key: 'Profile', icon: 'user' },
  ];

  if (!ready)
    return (
      <View style={styles.loading}>
        <Text style={styles.brand}>fitform.</Text>
        <Text style={styles.cardHint}>Getting your plan ready…</Text>
      </View>
    );
  if (!state.onboardingComplete) {
    const onboarding = (
      <OnboardingFlow initialProfile={profileForm} onComplete={completeOnboarding}
        onAccount={userId ? () => setAccountOpen(true) : undefined} />
    );
    const body = userId && !state.profile.name ? (
      <NewAccountImport
        onImport={(data) => {
          persistState(data);
          setOfferOpen(RELEASE_FEATURES.newPurchases);
        }}
      >
        {onboarding}
      </NewAccountImport>
    ) : (
      onboarding
    );
    return <>{body}{userId && <Modal visible={accountOpen} onRequestClose={() => setAccountOpen(false)} presentationStyle="fullScreen">
      <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.paper }}>
        <ScrollView contentContainerStyle={{ padding: 24, gap: 20, maxWidth: 650, width: '100%', alignSelf: 'center' }}>
          <Button label="Back to onboarding" onPress={() => setAccountOpen(false)} secondary />
          <AccountPanel state={state} save={save} syncStatus={status} onSync={() => sync(true)} />
        </ScrollView>
      </SafeAreaView>
    </Modal>}</>;
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AdScreenGate
        active={
          pathname === '/' &&
          !builderOpen &&
          !offerOpen &&
          !exerciseDetail &&
          !loggingExercise &&
          swapIndex === null &&
          !diaryOpen &&
          !counterExercise &&
          !foodEntryOpen &&
          !onboardingPreviewOpen &&
          !conflict &&
          tab !== 'Profile'
        }
      />
      <Modal visible={onboardingPreviewOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setOnboardingPreviewOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.paper }}>
          <View style={{ padding: 14, gap: 4 }}><Button label="Close onboarding preview" secondary onPress={() => setOnboardingPreviewOpen(false)} /><Text style={styles.cardHint}>Preview only. Changes here will not replace your saved profile.</Text></View>
          {onboardingPreviewStage === 'tour' ? <WelcomeScreen startLabel="Continue to setup preview →" secondaryLabel="Close preview" onStart={() => setOnboardingPreviewStage('setup')} onSignIn={() => setOnboardingPreviewOpen(false)} /> : <OnboardingFlow preview initialProfile={profile} onComplete={() => setOnboardingPreviewOpen(false)} />}
        </SafeAreaView>
      </Modal>
      <WorkoutBuilder
        initialMuscle={muscleFocus}
        onUpgrade={() => { setBuilderOpen(false); setOfferOpen(true); }}
        visible={builderOpen}
        onClose={() => setBuilderOpen(false)}
        profile={profile}
        workouts={state.savedWorkouts}
        activeWorkoutId={state.activeWorkoutId}
        onSave={(workout) => {
          persistState((current) => ({
            ...current,
            savedWorkouts: [...current.savedWorkouts, workout],
            activeWorkoutId: workout.id,
          }));
          setSelectedDay(-2);
        }}
        onActivate={(id) => {
          persistState((current) => ({ ...current, activeWorkoutId: id }));
          setSelectedDay(id ? -2 : null);
        }}
        onDelete={(id) => {
          persistState((current) => ({
            ...current,
            savedWorkouts: current.savedWorkouts.filter((w) => w.id !== id),
            activeWorkoutId: current.activeWorkoutId === id ? null : current.activeWorkoutId,
          }));
          setSelectedDay(null);
        }}
      />
      {counterExercise && <RepCounter
        onClose={() => setCounterExercise(false)}
        onSave={saveCounter}
      />}
      <ExerciseDetail exercise={exerciseDetail} onClose={() => setExerciseDetail(null)} />
      {swapOriginal && <Modal visible animationType="slide" onRequestClose={() => setSwapIndex(null)}>
        <SafeAreaView style={styles.screen}>
          <ScrollView contentContainerStyle={{ padding: 22, gap: 12 }}>
            <Button label="Back to workout" secondary onPress={() => setSwapIndex(null)} />
            <Text style={styles.sectionTitle}>Swap {swapOriginal.name}</Text>
            <Text style={styles.cardHint}>Choose a similar movement for this workout. Your saved routine stays the same. The swap resets when you close the app.</Text>
            {swaps[swapKey(swapOriginal)] && <Button label="Restore original exercise" onPress={() => {
              const next = { ...swaps };
              delete next[swapKey(swapOriginal)];
              setSwaps(next);
              setSwapIndex(null);
            }} />}
            {alternatives.map(item => (
              <Pressable key={item.id} accessibilityRole="button" onPress={() => {
                setSwaps({ ...swaps, [swapKey(swapOriginal)]: item });
                setSwapIndex(null);
              }}>
                <Card>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardHint}>{item.equipment ?? 'Bodyweight'} · {item.primaryMuscles.join(', ')}</Text>
                </Card>
              </Pressable>
            ))}
            {!alternatives.length &&
              <Text style={styles.cardHint}>No similar exercises match your equipment and experience.</Text>}
          </ScrollView>
        </SafeAreaView>
      </Modal>}
      {diaryOpen && !loggingExercise && (
        <WorkoutDiary today={today} logs={state.trainingLogs}
          sessions={state.workoutSessions} onChange={update => saveDiaryChange(persistState, update)}
          onClose={() => setDiaryOpen(false)} onLog={setLoggingExercise} />
      )}
      {loggingExercise && (
        <WorkingSetLog
          exercise={loggingExercise}
          onSwap={canSwap ? () => {
            setLoggingExercise(null);
            setSwapIndex(logIndex);
          } : undefined}
          sessions={state.workoutSessions}
          logs={state.trainingLogs}
          onClose={() => setLoggingExercise(null)}
          onSave={(log, original) =>
            saveDiaryChange(persistState, (current) => {
              checkLogVersion(current, log, original);
              return { ...current, trainingLogs: saveTrainingLog(current.trainingLogs, log) };
            })
          }
          onDelete={(entry) =>
            saveDiaryChange(persistState, (current) => {
              checkLogVersion(current, entry, entry.updatedAt);
              return { ...current, trainingLogs: current.trainingLogs.filter(log => trainingKey(log) !== trainingKey(entry)) };
            })
          }
        />
      )}
      <MembershipOffer
        visible={offerOpen}
        onClose={() => setOfferOpen(false)}
        onAccount={() => setDemo(false)}
        name={profile.name}
      />
      {conflict && (
        <View style={{ padding: 16, backgroundColor: COLORS.warningBg, gap: 8 }}>
          <Text style={styles.cardHint}>{status}</Text>
          <Button
            label="Use cloud copy (replace this device’s copy)"
            onPress={() => {
              setProfileForm(null);
              void resolveConflict('cloud');
            }}
          />
          <Button
            label="Keep this device’s copy (replace cloud copy)"
            secondary
            onPress={() => void resolveConflict('local')}
          />
        </View>
      )}
      <KeyboardAvoidingView
        style={styles.flexOne}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          key={tab}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {content[tab]()}
        </ScrollView>
        <FreeUserAdBanner
          compact
          visible={
            (['Today', 'Workout', 'Food', 'Progress'] as TabKey[]).includes(tab) &&
            pathname === '/' &&
            !builderOpen &&
            !offerOpen &&
            !exerciseDetail &&
            !loggingExercise &&
            swapIndex === null &&
            !diaryOpen &&
            !counterExercise &&
            !foodEntryOpen &&
            !conflict
          }
        />
        <View style={[styles.bottomNav, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          {nav.map((item) => (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={item.key}
              accessibilityState={{ selected: tab === item.key }}
              key={item.key}
              onPress={() => setTab(item.key)}
              style={styles.navItem}
            >
              <Feather name={item.icon} size={27} color={tab === item.key ? COLORS.green : COLORS.muted} />
              <Text style={[styles.navLabel, tab === item.key && styles.navLabelActive]}>
                {item.key}
              </Text>
            </Pressable>
          ))}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = themed(COLORS => StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.paper },
  flexOne: { flex: 1 },
  scrollContent: { paddingHorizontal: 20, paddingTop: 24, paddingBottom: 30 },
  loading: {
    flex: 1,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  brand: { fontSize: 32, fontWeight: '900', color: COLORS.ink, letterSpacing: -1.4 },
  header: {
    minHeight: 70,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 22,
  },
  compactHeader: { minHeight: 54, marginBottom: 8 },
  eyebrow: {
    fontSize: 10,
    color: COLORS.muted,
    fontWeight: '800',
    letterSpacing: 1.1,
    marginBottom: 5,
  },
  pageTitle: {
    color: COLORS.ink,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.8,
  },
  headerRight: { color: COLORS.ink, fontSize: 20, fontWeight: '700' },
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 20,
    padding: 17,
    marginBottom: 12,
  },
  heroCard: { backgroundColor: COLORS.hero, borderColor: COLORS.hero, padding: 20, marginBottom: 26 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  heroEyebrow: { fontSize: 10, fontWeight: '800', letterSpacing: 1.1, color: COLORS.heroMuted },
  heroNumber: {
    fontSize: 38,
    fontWeight: '800',
    color: COLORS.onHero,
    letterSpacing: -1.4,
    marginTop: 5,
  },
  heroUnit: { fontSize: 15, color: COLORS.heroMuted, letterSpacing: 0 },
  heroSub: { fontSize: 12, color: COLORS.heroMuted, marginTop: 2 },
  calorieRing: {
    width: 66,
    height: 66,
    borderRadius: 33,
    borderColor: '#53574e',
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  ringNumber: { color: COLORS.lime, fontWeight: '800', fontSize: 16 },
  ringLabel: { color: COLORS.heroMuted, fontSize: 9 },
  progressTrack: {
    height: 7,
    borderRadius: 7,
    backgroundColor: COLORS.line,
    overflow: 'hidden',
    marginTop: 15,
  },
  progressFill: { height: '100%', borderRadius: 7 },
  lightSmall: { color: COLORS.heroMuted, fontSize: 11, fontWeight: '600' },
  sectionHeading: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 10,
  },
  sectionTitle: {
    color: COLORS.ink,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '800',
    marginTop: 12,
    marginBottom: 10,
    letterSpacing: -0.2,
  },
  cardTitle: { color: COLORS.ink, fontSize: 15, fontWeight: '700' },
  cardHint: { color: COLORS.muted, fontSize: 12, lineHeight: 18, marginTop: 4 },
  textLink: { fontSize: 12, fontWeight: '700', color: COLORS.green },
  goalBadge: {
    backgroundColor: COLORS.softGreen,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  goalBadgeText: { color: COLORS.green, fontSize: 10, fontWeight: '800' },
  workoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.softGreen,
    padding: 16,
    borderRadius: 18,
    marginBottom: 8,
  },
  workoutIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: COLORS.hero,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  workoutIconText: { color: COLORS.lime, fontSize: 22, fontWeight: '800' },
  arrow: { color: COLORS.ink, fontSize: 24, marginLeft: 8 },
  emptyHint: { fontSize: 12, color: COLORS.muted, lineHeight: 18, paddingVertical: 8 },
  mealLogRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
    gap: 9,
  },
  bullet: { width: 8, height: 8, borderRadius: 4, backgroundColor: COLORS.green },
  mutedText: { color: COLORS.muted, fontSize: 12 },
  button: {
    backgroundColor: COLORS.action,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { color: COLORS.onAction, fontSize: 12, fontWeight: '800' },
  buttonSecondary: { backgroundColor: COLORS.surface, borderColor: COLORS.line, borderWidth: 1 },
  buttonSecondaryText: { color: COLORS.ink },
  buttonCompact: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: 11 },
  buttonCompactText: { fontSize: 11 },
  pressed: { opacity: 0.7 },
  pill: {
    borderWidth: 1,
    borderColor: COLORS.line,
    backgroundColor: COLORS.surface,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    marginRight: 8,
    marginBottom: 8,
  },
  pillActive: { backgroundColor: COLORS.action, borderColor: COLORS.action },
  pillText: { color: COLORS.ink, fontSize: 12, fontWeight: '700' },
  pillTextActive: { color: COLORS.onAction },
  horizontalPills: { paddingVertical: 4, paddingBottom: 10 },
  wrapPills: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 4 },
  workoutIntro: { backgroundColor: COLORS.softGreen, borderColor: COLORS.line, marginTop: 4 },
  titleLarge: {
    fontSize: 23,
    color: COLORS.ink,
    fontWeight: '800',
    letterSpacing: -0.5,
    marginTop: 4,
  },
  exerciseList: { marginTop: 2 },
  exerciseControl: { paddingHorizontal: 12, minHeight: 44, borderRadius: 14, backgroundColor: COLORS.softGreen },
  exerciseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 16,
    marginBottom: 8,
  },
  exerciseCheck: { width: 54, minHeight: 54, alignItems: 'center', justifyContent: 'center' },
  exerciseAction: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingRight: 12,
    gap: 6,
    minHeight: 68,
  },
  checkedMark: { color: COLORS.surface },
  checkCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: COLORS.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkCircleDone: { backgroundColor: COLORS.green, borderColor: COLORS.green },
  checkMark: { color: COLORS.ink, fontSize: 12, fontWeight: '800' },
  exerciseName: { color: COLORS.ink, fontSize: 14, fontWeight: '700' },
  struck: { color: COLORS.muted, textDecorationLine: 'line-through' },
  smallDisclaimer: {
    color: COLORS.muted,
    fontSize: 11,
    lineHeight: 17,
    paddingHorizontal: 2,
    paddingVertical: 9,
  },
  foodSummary: { padding: 19 },
  foodBig: { fontSize: 32, fontWeight: '800', color: COLORS.ink, marginTop: 4 },
  foodGoal: { color: COLORS.muted, fontSize: 15, fontWeight: '500' },
  foodPercent: { color: COLORS.green, fontWeight: '800', fontSize: 12 },
  macroRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 12 },
  metric: { minWidth: 65 },
  metricValue: { fontSize: 17, fontWeight: '800', color: COLORS.ink },
  metricUnit: { fontSize: 10, color: COLORS.muted, fontWeight: '600' },
  metricLabel: { color: COLORS.muted, fontSize: 10, marginTop: 3 },
  infoNote: {
    flexDirection: 'row',
    backgroundColor: COLORS.softGreen,
    borderRadius: 13,
    padding: 12,
    gap: 9,
    marginBottom: 12,
  },
  infoIcon: { color: COLORS.green, fontSize: 13, fontWeight: '900' },
  infoText: { color: COLORS.muted, fontSize: 11, lineHeight: 16, flex: 1 },
  mealCard: { padding: 15 },
  mealCount: { color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  foodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 12,
    marginTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
    gap: 10,
  },
  foodName: { color: COLORS.ink, fontSize: 12, fontWeight: '600', lineHeight: 17 },
  progressHero: { backgroundColor: COLORS.surface },
  weightLarge: { color: COLORS.ink, fontSize: 36, fontWeight: '800', letterSpacing: -1 },
  weightUnit: { fontSize: 15, color: COLORS.muted, fontWeight: '600' },
  metricGrid: { flexDirection: 'row', gap: 10 },
  metricCard: { flex: 1, marginBottom: 8 },
  input: {
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    color: COLORS.ink,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    minWidth: 0,
  },
  weightInput: { flex: 1 },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  weeklyCard: { backgroundColor: COLORS.softGreen, borderColor: COLORS.line, marginTop: 8 },
  calendarCard: { padding: 16 },
  calendarCount: { color: COLORS.green, fontSize: 11, fontWeight: '800' },
  calendarGrid: { marginTop: 13, marginBottom: 12, alignSelf: 'center' },
  calendarRow: { flexDirection: 'row', alignItems: 'center', height: 22 },
  calendarDayLabel: { width: 32, color: COLORS.muted, fontSize: 9, fontWeight: '700' },
  calendarWeekLabel: { width: 23, alignItems: 'center' },
  calendarWeekText: { color: COLORS.muted, fontSize: 8, fontWeight: '600' },
  calendarCell: { width: 15, height: 15, borderRadius: 4, marginHorizontal: 4 },
  calendarCellToday: { borderWidth: 2, borderColor: COLORS.ink },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 14,
  },
  legendSquare: { width: 10, height: 10, borderRadius: 3 },
  legendText: { color: COLORS.muted, fontSize: 9, marginRight: 7 },
  activityCard: { padding: 16 },
  barChart: {
    height: 126,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    marginTop: 14,
    paddingTop: 8,
  },
  barColumn: { flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%' },
  barValue: { height: 16, color: COLORS.muted, fontSize: 9, fontWeight: '700' },
  barTrack: {
    height: 90,
    width: 20,
    backgroundColor: COLORS.line,
    borderRadius: 7,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  barFill: { width: '100%', borderRadius: 7 },
  barLabel: { marginTop: 6, color: COLORS.muted, fontSize: 10, fontWeight: '700' },
  challengeHomeCard: {
    backgroundColor: COLORS.hero,
    borderRadius: 19,
    padding: 18,
    marginTop: 10,
    marginBottom: 12,
  },
  challengeEyebrow: { color: COLORS.lime, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  challengeHomeTitle: { color: COLORS.onHero, fontSize: 18, fontWeight: '800', marginTop: 6 },
  challengeHomeHint: { color: COLORS.heroMuted, fontSize: 11, marginTop: 5 },
  challengeArrow: { color: COLORS.lime, fontSize: 27, marginLeft: 10 },
  challengeHero: { backgroundColor: COLORS.hero, borderColor: COLORS.hero, padding: 20 },
  challengeHeroEyebrow: { color: COLORS.lime, fontSize: 9, fontWeight: '900', letterSpacing: 1.1 },
  challengeHeroTitle: {
    color: COLORS.onHero,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800',
    marginTop: 6,
    maxWidth: 245,
  },
  challengeHeroBody: { color: COLORS.heroMuted, fontSize: 12, lineHeight: 18, marginTop: 10 },
  challengePreview: { flexDirection: 'row', alignItems: 'center', marginTop: 20 },
  challengePreviewDay: { color: COLORS.lime, fontSize: 20, fontWeight: '800', marginRight: 4 },
  challengePreviewLabel: { color: COLORS.heroMuted, fontSize: 9, marginRight: 7 },
  challengePreviewDivider: { color: '#777c70', marginRight: 7 },
  challengeStep: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.line,
  },
  challengeStepNumber: {
    width: 31,
    height: 31,
    borderRadius: 11,
    backgroundColor: COLORS.softGreen,
    color: COLORS.green,
    fontSize: 10,
    fontWeight: '900',
    textAlign: 'center',
    textAlignVertical: 'center',
    overflow: 'hidden',
    paddingTop: 9,
  },
  streakBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#30342d',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  streakNumber: { color: COLORS.lime, fontSize: 21, fontWeight: '900' },
  streakLabel: { color: COLORS.heroMuted, fontSize: 8 },
  challengeLightText: { color: COLORS.heroMuted, fontSize: 10, marginTop: 10 },
  checkinCard: { padding: 16 },
  checkinIcon: { color: COLORS.green, fontSize: 21, fontWeight: '800', marginLeft: 10 },
  checkinAction: { marginTop: 13 },
  challengeCalendar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 8,
  },
  challengeDayCell: {
    width: '14%',
    aspectRatio: 1,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeDayToday: { borderWidth: 2, borderColor: COLORS.ink },
  challengeDayNumber: { color: COLORS.ink, fontSize: 11, fontWeight: '800' },
  challengeDayNumberLight: { color: COLORS.surface },
  milestoneCard: { paddingVertical: 14 },
  milestoneAchieved: { backgroundColor: COLORS.softGreen, borderColor: COLORS.line },
  lockedMilestone: { color: '#b7bcb2', fontSize: 22, marginHorizontal: 7 },
  inputGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  inputField: { width: '48%', marginBottom: 12 },
  inputLabel: { color: COLORS.muted, fontSize: 12, fontWeight: '700', marginBottom: 6 },
  counter: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  counterButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: COLORS.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: { fontSize: 18, fontWeight: '700', color: COLORS.ink },
  counterValue: { fontSize: 16, fontWeight: '800', color: COLORS.ink },
  targetCard: { backgroundColor: COLORS.softGreen, borderColor: COLORS.line, marginTop: 10 },
  profileIntro: {
    marginTop: 16,
    color: COLORS.muted,
    fontSize: 13,
    lineHeight: 19,

    marginBottom: 6,
  },
  profileChoices: { flexDirection: 'row', flexWrap: 'wrap', marginTop: 3, marginBottom: 4 },
  profileInputWrap: {
    minHeight: 45,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.paper,
    borderWidth: 1,
    borderColor: COLORS.line,
    borderRadius: 12,
    paddingHorizontal: 10,
  },
  profileSuffix: { color: COLORS.muted, fontSize: 10, fontWeight: '600' },
  bottomNav: {
    flexDirection: 'row',
    paddingTop: 9,
    paddingHorizontal: 5,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.line,
  },
  navItem: { flex: 1, minHeight: 54, alignItems: 'center', justifyContent: 'center', gap: 5, paddingVertical: 3 },
  navLabel: { fontSize: 11, color: COLORS.muted, fontWeight: '600' },
  navLabelActive: { color: COLORS.green, fontWeight: '800' },
}));
