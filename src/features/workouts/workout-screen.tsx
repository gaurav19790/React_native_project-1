import { useState } from 'react';
import { focusLabels, type TrainingFocus } from './weekly-focus';
import { focusTargets } from './muscle-focus';
import { useTheme } from '../../shared/ui/theme';
import { RELEASE_FEATURES } from '../../config/release-features';
import Feather from '@expo/vector-icons/Feather';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { EXERCISE_MAP, prescriptionLabel } from './exercises';
import { goalLabel } from '../profile/fitness-goals';
import { Button, Pill, Card, Header } from '../../shared/ui/tab-elements';
import { useStyles } from '../../shared/ui/tab-styles';
import type { MainTabProps } from '../../navigation/use-main-tabs';

export default function WorkoutScreen({
  currentDay,
  setBuilderInitialSection,
  focusNotice,
  canUndoFocus,
  undoTrainingFocus,
  doneCount,
  activeWorkout,
  usingCustom,
  focusSuggestion,
  chooseTrainingFocus,
  setSelectedDay,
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
}: MainTabProps['workout']) {
  const styles = useStyles();
  const { colors: COLORS } = useTheme();
  const day = currentDay;
  const [focusDay, setFocusDay] = useState<string | null>(null);
  const planned = plan.workout.split[activeDayIndex];
  const editingFocus = focusDay === planned.day;
  return (
    <>
      <Header
        eyebrow="TRAINING"
        title="Your workout"
        compact
        right={`${doneCount}/${day.exercises.length}`}
      />
      <View accessibilityLabel="Choose what to train" style={{ marginBottom: 10, gap: 7 }}>
        <View style={styles.rowBetween}>
          <Text style={styles.cardTitle}>What will you train?</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Open my routines"
            onPress={() => { setBuilderInitialSection('saved'); setMuscleFocus(undefined); setBuilderOpen(true); }}
            style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
            <Text style={styles.textLink}>My routines</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {(['chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'core', 'full'] as TrainingFocus[]).map(muscle => {
            const enabled = planned.choices.includes(muscle) && !currentSession;
            const selected = !usingCustom && planned.selectedFocus === muscle;
            return <Pressable key={muscle} accessibilityRole="button"
              accessibilityLabel={`Train ${focusLabels[muscle]} every ${planned.day}`}
              accessibilityState={{ selected, disabled: !enabled }} disabled={!enabled}
              onPress={() => chooseTrainingFocus(muscle)}
              style={{ flexBasis: '23%', flexGrow: 1, minHeight: 44, justifyContent: 'center', alignItems: 'center',
                borderRadius: 12, paddingHorizontal: 4, opacity: enabled ? 1 : 0.45,
                borderWidth: 1, borderColor: selected ? COLORS.green : COLORS.line,
                backgroundColor: selected ? COLORS.softGreen : COLORS.surface }}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: selected ? COLORS.green : COLORS.ink }}>
                {muscle === 'legs' ? 'Legs' : muscle === 'full' ? 'Full body' : focusLabels[muscle]}
              </Text>
            </Pressable>;
          })}
        </View>
        {currentSession ? <Text style={styles.cardHint}>Finish your session before changing the weekly plan.</Text>
          : !planned.selectedFocus ? <Text style={styles.cardHint}>Recovery suggested · you can still choose a muscle to train today.</Text> : null}
        {!!focusNotice && <View style={styles.rowBetween}>
          <Text accessibilityLiveRegion="polite" style={[styles.cardHint, { flex: 1 }]}>{focusNotice}</Text>
          {canUndoFocus && <Pressable accessibilityRole="button" onPress={undoTrainingFocus}
            style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' }}><Text style={styles.textLink}>Undo</Text></Pressable>}
        </View>}
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalPills}
      >
        {activeWorkout && (
          <Pill
            label={activeWorkout.title}
            active={Boolean(usingCustom)}
            onPress={() => { setFocusDay(null); setSelectedDay(-2); }}
          />
        )}
        {plan.workout.split.map((item, index) => (
          <Pill
            key={item.day}
            label={item.day.slice(0, 3)}
            active={!usingCustom && activeDayIndex === index}
            onPress={() => { setFocusDay(null); setSelectedDay(index); }}
          />
        ))}
      </ScrollView>
      <Card style={[styles.workoutIntro, { padding: 12 }]}>
        <View style={[styles.rowBetween, { gap: 6 }]}>
          <View style={styles.flexOne}>
            <Text style={styles.eyebrow}>
              {day.day.toUpperCase()} · {day.exercises.length} MOVES
              {'estimatedMinutes' in day ? ` · ${String(day.estimatedMinutes)} MIN` : ''}
            </Text>
            <Text accessibilityRole="header" style={[styles.titleLarge, { fontSize: 22, lineHeight: 27 }]}>{day.focus}</Text>
            {!usingCustom && planned.selectedFocus && focusTargets[planned.selectedFocus] && day.exercises.length < 6 && (
              <Text style={styles.cardHint}>{day.exercises.length} matching exercises for your equipment and level.</Text>
            )}
            {!usingCustom && (
              <Text style={styles.cardHint}>
                {goalLabel(profile.fitnessGoal)} · {profile.experienceLevel} · {planned.location}
              </Text>
            )}
          </View>
          {focusSuggestion && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Change ${planned.day} focus`}
              accessibilityState={{ expanded: editingFocus }}
              onPress={() => setFocusDay(editingFocus ? null : planned.day)}
              style={[styles.row, { gap: 5, paddingHorizontal: 10, borderRadius: 12,
                backgroundColor: COLORS.surface, minHeight: 44 }]}
            >
              <Feather name={editingFocus ? 'x' : 'edit-2'} size={15} color={COLORS.green} />
              <Text style={styles.textLink}>{editingFocus ? 'Close' : 'Focus'}</Text>
            </Pressable>
          )}
        </View>
        {focusSuggestion && editingFocus && (
          <View style={{ marginTop: 12, gap: 6 }}>
            <Text style={styles.cardTitle}>Every {planned.day}</Text>
            <Text style={styles.cardHint}>
              {focusSuggestion.days < 2
                ? `Suggested: ${focusLabels[planned.defaultFocus]}. Log working sets on two ${planned.day}s to personalize this on your device.`
                : `Suggested: ${focusLabels[focusSuggestion.focus]}. Based on your plan and sets from ${focusSuggestion.days} recent ${planned.day}s.`}
            </Text>
            <View style={styles.profileChoices}>
              {planned.choices.map(option => (
                <Pill
                  key={option}
                  active={planned.selectedFocus === option}
                  label={focusLabels[option]}
                  onPress={() => {
                    chooseTrainingFocus(option);
                    setFocusDay(null);
                  }}
                />
              ))}
            </View>
            {state.weeklyFocus?.[planned.day] && (
              <Button
                compact
                secondary
                label={`Restore plan · ${planned.defaultRecovery ? 'Recovery' : focusLabels[planned.defaultFocus]}`}
                onPress={() => {
                  chooseTrainingFocus(null);
                  setFocusDay(null);
                }}
              />
            )}
          </View>
        )}
      </Card>
      <View style={styles.exerciseList}>
        {day.exercises.map((exercise, index) => {
          const id = `${today}:${workoutKey}:${index}:${exercise.name}`;
          const checked = state.completedExercises.includes(id);
          const recovery = day.focus === 'Active recovery';
          const catalog = EXERCISE_MAP.get(exercise.exerciseId ?? '');
          const saved = state.trainingLogs.some(
            (log) =>
              log.date === today &&
              log.workoutSessionId === currentSession?.id &&
              log.exerciseId === (exercise.exerciseId ?? `name:${exercise.name}`),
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
                accessibilityLabel={
                  recovery ? `Learn ${exercise.name}` : `Log sets for ${exercise.name}`
                }
                accessibilityHint={
                  recovery ? 'Open exercise guide' : 'Open sets and exercise guide'
                }
                disabled={recovery && !catalog}
                onPress={() => {
                  if (recovery) setExerciseDetail(catalog ?? null);
                  else setLoggingExercise(exercise);
                }}
                style={({ pressed }) => [styles.exerciseAction, pressed && styles.pressed]}
              >
                <View style={styles.flexOne}>
                  <Text style={[styles.exerciseName, checked && styles.struck]}>
                    {exercise.name}
                  </Text>
                  <Text style={styles.cardHint}>
                    {exercise.sets} {exercise.sets === 1 ? 'set' : 'sets'} ·{' '}
                    {prescriptionLabel(exercise.reps)}
                    {exercise.rest ? ` · ${exercise.rest} rest` : ''}
                  </Text>
                  {saved && <Text style={styles.textLink}>Saved today</Text>}
                </View>
                <Feather name="chevron-right" size={20} color={COLORS.muted} />
              </Pressable>
            </View>
          );
        })}
        {day.exercises.length === 0 ? (
          <Text style={styles.emptyHint}>No matching exercises for your equipment and level.</Text>
        ) : null}
      </View>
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
            action: () => {
              setBuilderInitialSection('browse');
              setMuscleFocus(undefined);
              setBuilderOpen(true);
            },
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

      <View style={{ height: 16 }} />
      <Button
        label={
          currentSession || hasFinishedSession
            ? 'Review session'
            : workoutDoneToday
              ? 'Mark workout as not done'
              : 'Mark workout complete'
        }
        onPress={currentSession || hasFinishedSession ? () => setDiaryOpen(true) : toggleWorkoutDay}
        secondary={workoutDoneToday}
      />
    </>
  );
}
