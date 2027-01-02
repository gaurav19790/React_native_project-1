import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState as NativeAppState, Share } from 'react-native';
import { useSession } from '../features/account/session-provider';
import { type ProfileSection } from '../features/profile/ui/profile-overview';
import { CatalogExercise, EXERCISE_MAP, workoutAmount } from '../features/workouts/exercises';
import { useFitnessData } from '../state/fitness-context';
import { buildPlan, exerciseAlternatives, type Exercise } from '../features/workouts/planner';
import { focusLabels, suggestFocus, weekdays, type TrainingFocus } from '../features/workouts/weekly-focus';
import { useCounterSave } from '../features/form-tracking/use-counter-save';
import { activeSession } from '../features/workouts/workout-session';
import { useWorkoutAds } from '../features/ads/ads-context';
import { ageFromBirthDate } from '../features/profile/profile';
import { applyProfileDraft, validateProfileDraft } from '../features/profile/profile-editing';
import { AppState, UserProfile, getNutritionTargets } from '../data/default-profile';
import { todayKey, shiftDateKey, dateDistance, moneylessNumber } from '../shared/format';

export type TabKey = 'Today' | 'Workout' | 'Food' | 'Progress' | 'Challenge' | 'Profile';

// Keep session state above the tab screens so a tab change cannot discard a draft.
export function useMainTabs() {
  const saveCounter = useCounterSave();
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
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState('');
  const [profileSaveMessage, setProfileSaveMessage] = useState('');
  const profileSaveLock = useRef(false);
  const profileValidation = useMemo(() => validateProfileDraft(profileForm), [profileForm]);
  const profileValidationError = profileValidation.success ? '' : profileValidation.error.issues[0].message;
  const profileDirty = JSON.stringify(profileForm) !== JSON.stringify(state.profile);
  const [now, setNow] = useState(() => new Date());
  const today = todayKey(now);
  const currentSession = activeSession(state.workoutSessions, today);
  const [tab, setTab] = useState<TabKey>('Today');
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderInitialSection, setBuilderInitialSection] = useState<'browse' | 'saved'>('browse');
  const [muscleFocus, setMuscleFocus] = useState<string>();
  const [offerOpen, setOfferOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [exerciseDetail, setExerciseDetail] = useState<CatalogExercise | null>(null);
  const [counterExercise, setCounterExercise] = useState(false);
  const [loggingExercise, setLoggingExercise] = useState<Exercise | null>(null);
  const [swaps, setSwaps] = useState<Record<string, CatalogExercise>>({});
  const [swapIndex, setSwapIndex] = useState<number | null>(null);
  const [diaryOpen, setDiaryOpen] = useState(false);
  const [profileSection, setProfileSection] = useState<ProfileSection>('details');
  const [foodEntryOpen, setFoodEntryOpen] = useState(false);
  const [focusNotice, setFocusNotice] = useState('');
  const [focusUndo, setFocusUndo] = useState<{ day: typeof weekdays[number]; previous?: TrainingFocus; applied: TrainingFocus | null } | null>(null);
  const [weightEntry, setWeightEntry] = useState('');

  useEffect(() => {
    const refresh = () => {
      const next = new Date();
      if (todayKey(next) !== today) {
        setSelectedDay(null);
      }
      setNow(next);
    };
    const timer = setInterval(refresh, 30_000);
    const midnight = setTimeout(
      refresh,
      Math.max(0, new Date(`${shiftDateKey(today, 1)}T00:00:00`).getTime() - Date.now()),
    );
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
  const patchProfileForm = (patch: Partial<UserProfile>) => {
    if (profileSaveLock.current) return;
    setProfileForm(current => ({ ...(current ?? state.profile), ...patch }));
    setProfileSaveError(''); setProfileSaveMessage('');
  };
  const setAIConsent = (aiConsent: boolean) => {
    if (profileSaveLock.current) return;
    setProfileForm(current => current ? { ...current, aiConsent } : null);
    void persistState(current => ({ ...current, profile: { ...current.profile, aiConsent } }))?.catch(() => {
      setProfileSaveError('Could not confirm the AI preference was saved. Tap Save profile to retry.');
    });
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
  const plan = useMemo(() => {
    const result = buildPlan(profile, state.weeklyFocus);
    return { ...result, workout: { ...result.workout, split: result.workout.calendar } };
  }, [profile, state.weeklyFocus]);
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
  const activeDayIndex =
    selectedDay === null || selectedDay < 0 || selectedDay >= plan.workout.split.length
      ? scheduledDayIndex
      : selectedDay;
  const activeWorkout = state.savedWorkouts.find((w) => w.id === state.activeWorkoutId);
  const usingCustom = activeWorkout && (selectedDay === null || selectedDay === -2);
  const selectedPlan = plan.workout.split[activeDayIndex];
  const focusSuggestion = useMemo(
    () => !usingCustom && selectedPlan.selectedFocus
      ? suggestFocus(selectedPlan.day, selectedPlan.defaultFocus, selectedPlan.choices, state.trainingLogs, today)
      : null,
    [usingCustom, selectedPlan, state.trainingLogs, today],
  );
  const chooseDay = (index: number | null) => {
    setSelectedDay(index);
  };
  const chooseTrainingFocus = (choice: TrainingFocus | null) => {
    if (currentSession) { setFocusNotice('Finish your current session before changing the recurring plan.'); return; }
    if (choice && !selectedPlan.choices.includes(choice)) return;
    setFocusUndo({ day: selectedPlan.day, previous: state.weeklyFocus?.[selectedPlan.day], applied: choice });
    persistState(current => {
      const weeklyFocus = { ...current.weeklyFocus };
      if (choice) weeklyFocus[selectedPlan.day] = choice;
      else delete weeklyFocus[selectedPlan.day];
      return { ...current, weeklyFocus };
    });
    chooseDay(activeDayIndex);
    setFocusNotice(choice ? `Every ${selectedPlan.day} updated to ${focusLabels[choice]}.` : `${selectedPlan.day} restored to your plan.`);
  };
  const undoTrainingFocus = () => {
    if (!focusUndo || currentSession) return;
    persistState(current => {
      if ((current.weeklyFocus?.[focusUndo.day] ?? null) !== focusUndo.applied) return current;
      const weeklyFocus = { ...current.weeklyFocus };
      if (focusUndo.previous) weeklyFocus[focusUndo.day] = focusUndo.previous;
      else delete weeklyFocus[focusUndo.day];
      return { ...current, weeklyFocus };
    });
    setFocusUndo(null); setFocusNotice('Previous weekly plan restored.');
  };
  // Keep old check marks on default plans and isolate temporary swaps by focus.
  const workoutKey = usingCustom ? `custom:${activeWorkout.id}`
    : selectedPlan.selectedFocus && selectedPlan.selectedFocus !== selectedPlan.defaultFocus
      ? `${selectedPlan.day}:${selectedPlan.selectedFocus}` : selectedPlan.planKey;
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
      return replacement
        ? { ...exercise, name: replacement.name, exerciseId: replacement.id }
        : exercise;
    }),
  };
  const swapOriginal = swapIndex === null ? undefined : baseDay.exercises[swapIndex];
  const logIndex = currentDay.exercises.findIndex(
    (item) =>
      item.exerciseId === loggingExercise?.exerciseId && item.name === loggingExercise?.name,
  );
  const canSwap =
    logIndex >= 0 &&
    loggingExercise &&
    !diaryOpen &&
    Boolean(loggingExercise.exerciseId) &&
    !/sec|hold|min/i.test(loggingExercise.reps) &&
    !state.completedExercises.includes(
      `${today}:${workoutKey}:${logIndex}:${loggingExercise.name}`,
    );
  const swapProfile =
    profile.workoutLocation === 'both' &&
    !usingCustom &&
    plan.workout.split[activeDayIndex].location === 'home'
      ? { ...profile, workoutLocation: 'home' as const, availableEquipment: [] }
      : profile;
  const alternatives = swapOriginal
    ? exerciseAlternatives(swapOriginal, currentDay.exercises, swapProfile, usingCustom ? undefined : selectedPlan.selectedFocus ?? undefined)
    : [];
  const doneCount = currentDay.exercises.filter((exercise, index) =>
    state.completedExercises.includes(`${today}:${workoutKey}:${index}:${exercise.name}`),
  ).length;
  const completedDays = new Set(state.completedWorkoutDays);
  for (const workout of state.workoutSessions) {
    if (workout.finishedAt) completedDays.add(workout.date);
  }
  const workoutDoneToday = completedDays.has(today);
  const hasFinishedSession = state.workoutSessions.some(
    (workout) => workout.date === today && workout.finishedAt,
  );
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
  const saveProfile = async () => {
    if (profileSaveLock.current) return;
    if (profileValidationError) { setProfileSaveError(profileValidationError); return; }
    profileSaveLock.current = true; setProfileSaving(true);
    setProfileSaveError(''); setProfileSaveMessage('');
    try {
      await persistState(current => applyProfileDraft(current, profileForm));
      setProfileForm(null); setProfileSaveMessage('Profile saved. Your plan is updated.');
    } catch (error) {
      setProfileSaveError(error instanceof Error && /target|weight|birth|age|goal/i.test(error.message)
        ? error.message : 'Could not confirm device save. Your changes are still open; tap Save profile to retry.');
    } finally { profileSaveLock.current = false; setProfileSaving(false); }
  };

  const weekStart = shiftDateKey(today, -((now.getDay() + 6) % 7));
  const thisWeek = (date: string) => date >= weekStart && date <= today;
  const workoutDaysThisWeek = [...completedDays].filter(thisWeek).length;
  const weighInsThisWeek = state.weighIns.filter((item) => thisWeek(item.date)).length;
  const openScheduledWorkout = () => {
    setSelectedDay(null);
    setTab('Workout');
  };

  return {
    shell: {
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
      setSelectedDay: chooseDay,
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
    },
    today: {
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
    },
    workout: {
      setBuilderInitialSection,
      focusNotice,
      canUndoFocus: Boolean(focusUndo) && !currentSession,
      undoTrainingFocus,
      currentDay,
      doneCount,
      activeWorkout,
      usingCustom,
      setSelectedDay: chooseDay,
      focusSuggestion,
      chooseTrainingFocus,
      plan,
      activeDayIndex,
      profile,
      setDiaryOpen,
      setMuscleFocus,
      setBuilderOpen,
      setCounterExercise,
      today,
      workoutKey,
      state,
      currentSession,
      toggleExercise,
      setExerciseDetail,
      setLoggingExercise,
      hasFinishedSession,
      workoutDoneToday,
      toggleWorkoutDay,
    },
    food: { setFoodEntryOpen, plan, profile, state, persistState, today, setOfferOpen },
    progress: {
      setDiaryOpen,
      currentSession,
      state,
      profile,
      latestWeight,
      today,
      setOfferOpen,
      bmi,
      weightEntry,
      setWeightEntry,
      logWeight,
      now,
    },
    challenge: {
      state,
      challengeDay,
      beginChallenge,
      challengeProgressDay,
      challengeStreak,
      challengeCheckIns,
      checkedInToday,
      checkInChallenge,
      today,
      shareMilestone,
    },
    profile: {
      discardProfileDraft: () => { if (!profileSaveLock.current) { setProfileForm(null); setProfileSaveError(''); setProfileSaveMessage(''); } },
      profileSaving,
      profileSaveError,
      profileSaveMessage,
      profileValidationError,
      profileDirty,
      setAIConsent,
      profileForm,
      patchProfileForm,
      session,
      profileSection,
      setProfileSection,
      state,
      save,
      status,
      sync,
      saveProfile,
    },
  };
}

export type MainTabProps = ReturnType<typeof useMainTabs>;
