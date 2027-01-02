import { useTheme } from '../shared/ui/theme';
import { AnalyticsScreen } from '../services/analytics/analytics-provider';
import { LOCAL_PREVIEW_ALLOWED } from '../config/local-preview';
import { RELEASE_FEATURES } from '../config/release-features';
import Feather from '@expo/vector-icons/Feather';
import { usePathname } from 'expo-router';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import PersonalOnboarding from '../features/onboarding/ui/personal-onboarding';
import AccountPanel from '../features/account/ui/account-panel';
import WorkoutBuilder from '../features/workouts/ui/workout-builder';
import ExerciseDetail from '../features/workouts/ui/exercise-detail';
import MembershipOffer from '../features/membership/ui/membership-offer';
import NewAccountImport from '../features/account/ui/new-account-import';
import WorkingSetLog from '../features/workouts/ui/working-set-log';
import WorkoutDiary from '../features/workouts/ui/workout-diary';
import { saveDiaryChange } from '../state/diary-save';
import RepCounter from '../features/form-tracking/ui/rep-counter';
import { saveTrainingLog, trainingKey } from '../features/workouts/training-log';
import { checkLogVersion } from '../features/workouts/workout-session';
import { writeRoutine } from '../features/workouts/routine-editing';
import { savedRoutineLimit, canUseNutritionTracking } from '../features/membership/feature-access';
import { useMembership } from '../features/membership/membership-provider';
import { AdScreenGate, FreeUserAdBanner } from '../features/ads/ads.native';
import { Button, Card } from '../shared/ui/tab-elements';
import { useStyles } from '../shared/ui/tab-styles';
import { useMainTabs, type TabKey } from './use-main-tabs';
import TodayScreen from '../features/home/today-screen';
import WorkoutScreen from '../features/workouts/workout-screen';
import FoodScreen from '../features/nutrition/food-screen';
import ProgressScreen from '../features/progress/progress-screen';
import ChallengeScreen from '../features/home/challenge-screen';
import ProfileScreen from '../features/profile/profile-screen';

export default function MainTabs({ userId }: { userId?: string }) {
  const { status: membershipStatus } = useMembership();
  const { colors: COLORS } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const screens = useMainTabs();
  const {
    ready,
    state,
    profileForm,
    completeOnboarding,
    setAccountOpen,
    persistState,
    setOfferOpen,
    accountOpen,
    save,
    status,
    sync,
    builderOpen,
    offerOpen,
    exerciseDetail,
    loggingExercise,
    swapIndex,
    diaryOpen,
    counterExercise,
    foodEntryOpen,
    conflict,
    tab,
    muscleFocus,
    builderInitialSection,
    setBuilderOpen,
    profile,
    setSelectedDay,
    setCounterExercise,
    saveCounter,
    setExerciseDetail,
    swapOriginal,
    setSwapIndex,
    swaps,
    swapKey,
    setSwaps,
    alternatives,
    today,
    setDiaryOpen,
    setLoggingExercise,
    canSwap,
    logIndex,
    setDemo,
    setProfileForm,
    resolveConflict,
    setTab,
  } = screens.shell;

  const content: Record<TabKey, React.ReactNode> = {
    Today: <TodayScreen {...screens.today} />,
    Workout: <WorkoutScreen {...screens.workout} />,
    Food: <FoodScreen {...screens.food} />,
    Progress: <ProgressScreen {...screens.progress} />,
    Challenge: <ChallengeScreen {...screens.challenge} />,
    Profile: <ProfileScreen {...screens.profile} />,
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
        <Text style={styles.brand}>GYM COACH.</Text>
        <Text style={styles.cardHint}>Getting your plan ready…</Text>
      </View>
    );
  if (!state.onboardingComplete) {
    const onboarding = (
      <PersonalOnboarding
        initialProfile={profileForm}
        onComplete={completeOnboarding}
        onAccount={userId ? () => setAccountOpen(true) : undefined}
      />
    );
    const body =
      LOCAL_PREVIEW_ALLOWED && userId && !state.profile.name ? (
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
    return (
      <>
        <AnalyticsScreen screen="Onboarding" active={pathname === '/'} />
        {body}
        {userId && (
          <Modal
            visible={accountOpen}
            onRequestClose={() => setAccountOpen(false)}
            presentationStyle="fullScreen"
          >
            <SafeAreaView style={{ flex: 1, backgroundColor: COLORS.paper }}>
              <ScrollView
                contentContainerStyle={{
                  padding: 24,
                  gap: 20,
                  maxWidth: 650,
                  width: '100%',
                  alignSelf: 'center',
                }}
              >
                <Button
                  label="Back to onboarding"
                  onPress={() => setAccountOpen(false)}
                  secondary
                />
                <AccountPanel
                  state={state}
                  save={save}
                  syncStatus={status}
                  onSync={() => sync(true)}
                />
              </ScrollView>
            </SafeAreaView>
          </Modal>
        )}
      </>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <AnalyticsScreen active={pathname === '/'} screen={counterExercise ? 'RepCounter' : loggingExercise ? 'WorkoutLog' : builderOpen ? 'WorkoutBuilder' : offerOpen ? 'Membership' : exerciseDetail ? 'ExerciseGuide' : diaryOpen ? 'WorkoutDiary' : accountOpen ? 'Account' : tab === 'Challenge' ? 'Today' : tab} />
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
          !conflict &&
          tab !== 'Profile'
        }
      />
      <WorkoutBuilder
        initialSection={builderInitialSection}
        initialMuscle={muscleFocus}
        onUpgrade={() => {
          setBuilderOpen(false);
          setOfferOpen(true);
        }}
        visible={builderOpen}
        onClose={() => setBuilderOpen(false)}
        profile={profile}
        workouts={state.savedWorkouts}
        activeWorkoutId={state.activeWorkoutId}
        onSave={async (workout, original) => {
          await persistState((current) => ({
            ...current,
            savedWorkouts: writeRoutine(current.savedWorkouts, workout, savedRoutineLimit(membershipStatus), original),
            activeWorkoutId: original ? current.activeWorkoutId : workout.id,
          }));
          if (!original) setSelectedDay(-2);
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
      {counterExercise && (
        <RepCounter onClose={() => setCounterExercise(false)} onSave={saveCounter} />
      )}
      <ExerciseDetail exercise={exerciseDetail} onClose={() => setExerciseDetail(null)} />
      {swapOriginal && (
        <Modal visible animationType="slide" onRequestClose={() => setSwapIndex(null)}>
          <SafeAreaView style={styles.screen}>
            <ScrollView contentContainerStyle={{ padding: 22, gap: 12 }}>
              <Button label="Back to workout" secondary onPress={() => setSwapIndex(null)} />
              <Text style={styles.sectionTitle}>Swap {swapOriginal.name}</Text>
              <Text style={styles.cardHint}>
                Choose a similar movement for this workout. Your saved routine stays the same. The
                swap resets when you close the app.
              </Text>
              {swaps[swapKey(swapOriginal)] && (
                <Button
                  label="Restore original exercise"
                  onPress={() => {
                    const next = { ...swaps };
                    delete next[swapKey(swapOriginal)];
                    setSwaps(next);
                    setSwapIndex(null);
                  }}
                />
              )}
              {alternatives.map((item) => (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  onPress={() => {
                    setSwaps({ ...swaps, [swapKey(swapOriginal)]: item });
                    setSwapIndex(null);
                  }}
                >
                  <Card>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <Text style={styles.cardHint}>
                      {item.equipment ?? 'Bodyweight'} · {item.primaryMuscles.join(', ')}
                    </Text>
                  </Card>
                </Pressable>
              ))}
              {!alternatives.length && (
                <Text style={styles.cardHint}>
                  No similar exercises match your equipment and experience.
                </Text>
              )}
            </ScrollView>
          </SafeAreaView>
        </Modal>
      )}
      {diaryOpen && !loggingExercise && (
        <WorkoutDiary
          today={today}
          logs={state.trainingLogs}
          sessions={state.workoutSessions}
          onChange={(update) => saveDiaryChange(persistState, update)}
          onClose={() => setDiaryOpen(false)}
          onLog={setLoggingExercise}
        />
      )}
      {loggingExercise && (
        <WorkingSetLog
          exercise={loggingExercise}
          onSwap={
            canSwap
              ? () => {
                  setLoggingExercise(null);
                  setSwapIndex(logIndex);
                }
              : undefined
          }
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
              return {
                ...current,
                trainingLogs: current.trainingLogs.filter(
                  (log) => trainingKey(log) !== trainingKey(entry),
                ),
              };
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
          {content[tab]}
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
              accessibilityHint={item.key==='Food'&&!canUseNutritionTracking(membershipStatus)?'Nutrition tracking requires Coach Plus. Three free food scans per month are available.':undefined}
              accessibilityState={{ selected: tab === item.key }}
              key={item.key}
              onPress={() => setTab(item.key)}
              style={styles.navItem}
            >
              <View>
              <Feather
                name={item.icon}
                size={27}
                color={tab === item.key ? COLORS.green : COLORS.muted}
              />
              {item.key==='Food'&&!canUseNutritionTracking(membershipStatus)&&<View style={{position:'absolute',right:-7,top:-4,backgroundColor:COLORS.paper,borderRadius:8,padding:2}}><Feather name="lock" size={12} color={COLORS.muted}/></View>}
              </View>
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
