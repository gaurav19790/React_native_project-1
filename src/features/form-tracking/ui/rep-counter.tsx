import { useRef, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLocalDateKey } from '../../../data/default-profile';
import { usePoseSession } from '../use-pose-session';
import type { SupportedMovement } from '../form-analysis';
import { COUNTER_MOVEMENTS, type CounterSet } from '../rep-counter';
import { EXERCISES, EXERCISE_MAP, exerciseImage, searchExercises } from '../../workouts/exercises';
import LivePosePanel from './live-pose-panel';
import { useTheme } from '../../../shared/ui/theme';
import ExercisePicker from '../../workouts/ui/exercise-picker';
import { MovementRecognizer } from '../movement-recognition';

export default function RepCounter({
  initialExercise,
  onSave,
  onClose,
}: {
  initialExercise?: SupportedMovement;
  onSave: (draft: CounterSet) => void | Promise<void>;
  onClose: () => void;
}) {
  const { ui, colors } = useTheme();
  const [exercise, setExercise] = useState<SupportedMovement>(initialExercise ?? 'Squat');
  const [automatic, setAutomatic] = useState(!initialExercise);
  const [lastExerciseId, setLastExerciseId] = useState('');
  const [catalogId, setCatalogId] = useState('');
  const [query, setQuery] = useState('');
  const [side, setSide] = useState<'left' | 'right'>('left');
  const [date, setDate] = useState(getLocalDateKey);
  const [helpOpen, setHelpOpen] = useState(false);
  const [review, setReview] = useState(false);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [independentlyCounted, setIndependentlyCounted] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [suggested, setSuggested] = useState<SupportedMovement | null>(null);
  const recognizer = useRef(new MovementRecognizer());
  const [message, setMessage] = useState('');
  const [discard, setDiscard] = useState<'close' | 'reset' | null>(null);
  const locked = useRef(false);
  const sessionId = useRef(randomUUID());
  const pose = usePoseSession(exercise, automatic);
  const movement = COUNTER_MOVEMENTS[exercise];
  const possibleExercise = pose.suggestion();
  const hasDraft = !saved && (pose.feedback.reps > 0 || reps.trim() !== '');
  const chooseLocked = hasDraft || review || saving;
  const reset = () => {
    if (saving) return;
    sessionId.current = randomUUID();
    pose.reset();
    setCatalogId('');
    setQuery('');
    setReview(false);
    setReps('');
    setWeight('');
    setSaved(false);
    setIndependentlyCounted(false);
    setDetecting(false);
    setSuggested(null);
    recognizer.current.reset();
    setMessage('');
    setDiscard(null);
    setDate(getLocalDateKey());
    locked.current = false;
  };
  const close = () => {
    if (saving) return;
    pose.stop();
    if (hasDraft) setDiscard('close');
    else onClose();
  };
  const finish = () => {
    if (detecting || saving) return;
    const count = pose.count();
    const suggestion = pose.suggestion();
    if (automatic && suggestion) setCatalogId(COUNTER_MOVEMENTS[suggestion].id);
    pose.stop('Set finished');
    setReview(true);
    setReps(count > 0 ? String(count) : '');
    setMessage('');
  };
  const save = async () => {
    if (locked.current || saved) return;
    locked.current = true;
    setSaving(true);
    try {
      if (automatic && !catalogId)
        throw new Error('Choose the exercise you performed before saving.');
      await onSave({
        exercise,
        catalogId: automatic ? catalogId : undefined,
        reps,
        weight,
        date,
        sessionId: sessionId.current,
        trackedReps: pose.count(),
        independentlyCounted,
        ...pose.metrics(),
      });
      if (automatic) setLastExerciseId(catalogId);
      setSaved(true);
      setMessage(
        'Set added to today’s workout log. Account sync status is shown on the main screen.',
      );
    } catch (error) {
      locked.current = false;
      setMessage(error instanceof Error ? error.message : 'Could not add this set. Please retry.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={ui.safe}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 22,
            gap: 12,
            maxWidth: 850,
            width: '100%',
            alignSelf: 'center',
            paddingBottom: 50,
          }}
        >
          <View style={ui.row}>
            <Text style={[ui.eyebrow, { flex: 1 }]}>GYMCOACH / ON-DEVICE POSE AI</Text>
            <Pressable accessibilityRole="button" onPress={close}>
              <Text style={ui.link}>Close counter</Text>
            </Pressable>
          </View>
          <Text style={[ui.title, { fontSize: 28 }]}>
            {automatic ? 'Automatic rep counter' : 'Exercise rep counter'}
          </Text>
          {discard && (
            <View style={ui.card}>
              <Text style={ui.title}>Discard this unsaved set?</Text>
              <Pressable
                accessibilityRole="button"
                style={ui.secondary}
                onPress={() => setDiscard(null)}
              >
                <Text style={ui.secondaryText}>Keep this set</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                style={ui.button}
                onPress={() => (discard === 'close' ? onClose() : reset())}
              >
                <Text style={ui.buttonText}>Discard unsaved set</Text>
              </Pressable>
            </View>
          )}
          {!discard && (
            <>
              {automatic && !review && (
                <Text style={ui.body}>
                  Both sides are tracked automatically. Hold still until ready, then do your set.
                </Text>
              )}
              {!automatic && (
                <ExercisePicker
                  value={exercise}
                  options={Object.keys(COUNTER_MOVEMENTS) as SupportedMovement[]}
                  disabled={chooseLocked}
                  onOpen={() => {
                    pose.stop();
                    setDetecting(false);
                    setSuggested(null);
                    recognizer.current.reset();
                  }}
                  onChange={(value) => {
                    pose.reset(value);
                    setExercise(value);
                    setSaved(false);
                    setMessage('');
                    setDate(getLocalDateKey());
                  }}
                />
              )}
              {!automatic && !review && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    detecting ? 'Cancel exercise suggestion' : 'Suggest my exercise'
                  }
                  disabled={chooseLocked}
                  style={ui.secondary}
                  onPress={() => {
                    pose.reset();
                    recognizer.current.reset();
                    setSuggested(null);
                    setDetecting((v) => !v);
                  }}
                >
                  <Text style={ui.secondaryText}>
                    {detecting ? 'Cancel exercise suggestion' : 'Suggest my exercise'}
                  </Text>
                </Pressable>
              )}
              {detecting && (
                <View style={ui.card}>
                  <Text style={ui.title}>Experimental movement suggestion</Text>
                  <Text style={ui.body}>
                    Start the camera and rehearse a comfortable movement. Suggestions cover only
                    squat, standard push-up and single-arm biceps curl. Counting stays paused until
                    you confirm, then start a fresh set.
                  </Text>
                  <Text style={ui.message}>
                    {suggested
                      ? `Possible exercise: ${suggested}`
                      : 'Waiting for a clear movement; choose manually if unsure.'}
                  </Text>
                  {!!suggested && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Use suggested ${suggested}`}
                      disabled={!pose.active}
                      style={ui.button}
                      onPress={() => {
                        const next = suggested;
                        pose.stop();
                        pose.reset(next);
                        setExercise(next);
                        setDetecting(false);
                        setSuggested(null);
                        recognizer.current.reset();
                        sessionId.current = randomUUID();
                      }}
                    >
                      <Text style={ui.buttonText}>Use {suggested} · then start a fresh set</Text>
                    </Pressable>
                  )}
                  <Text style={ui.caption}>
                    A pose heuristic may confuse similar movements and does not identify equipment
                    or certify technique. Other exercises require manual selection.
                  </Text>
                </View>
              )}
              {!automatic && !review && chooseLocked && (
                <Text style={ui.caption}>
                  Finish or reset this set before changing exercise or side.
                </Text>
              )}

              {!review && (
                <LivePosePanel
                  key={`${exercise}:${side}`}
                  compact
                  automatic={automatic}
                  exercise={exercise}
                  side={side}
                  active={pose.active}
                  counter={pose.feedback.reps}
                  onActiveChange={(value) => {
                    if (!value) {
                      recognizer.current.reset();
                      setSuggested(null);
                    }
                    pose.onActiveChange(value);
                  }}
                  onSample={(frame) => {
                    if (detecting) {
                      pose.heartbeat();
                      setSuggested(recognizer.current.update(frame));
                    } else pose.sample(frame);
                  }}
                  onTrackingLost={(text) => {
                    recognizer.current.reset();
                    setSuggested(null);
                    pose.invalidate(text);
                  }}
                  onUnavailable={pose.stop}
                />
              )}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderRadius: 16,
                  backgroundColor: colors.hero,
                  paddingVertical: 10,
                  paddingHorizontal: 18,
                }}
              >
                <Text
                  accessibilityLabel={`${pose.feedback.reps} tracked reps`}
                  style={{
                    fontSize: 38,
                    fontWeight: '900',
                    color: colors.lime,
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {pose.feedback.reps}
                </Text>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[ui.eyebrow, { color: colors.lime }]}>
                    {review ? 'SET REVIEW' : pose.feedback.phase.toUpperCase()}
                  </Text>
                  <Text style={[ui.caption, { color: colors.heroMuted }]}>
                    {!automatic && exercise === 'Biceps curl'
                      ? 'Selected arm · estimated reps'
                      : 'Estimated reps'}
                  </Text>
                </View>
              </View>
              {!review && (
                <>
                  <View style={{ gap: 5 }}>
                    <Text accessibilityLiveRegion="polite" style={[ui.body, { fontWeight: '800' }]}>
                      {pose.feedback.title}
                    </Text>
                    {automatic && pose.active && possibleExercise && (
                      <Text style={ui.caption}>Possible exercise · {possibleExercise}</Text>
                    )}
                    <Text style={ui.caption}>
                      {automatic && !pose.active
                        ? 'Start the camera when you are ready.'
                        : pose.feedback.adjustment}
                    </Text>
                    {pose.feedback.positives.map((text) => (
                      <Text key={text} style={ui.body}>
                        ✓ {text}
                      </Text>
                    ))}
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    style={[ui.button, detecting && { opacity: 0.5 }]}
                    disabled={detecting || saving}
                    onPress={finish}
                  >
                    <Text style={ui.buttonText}>Finish set & review</Text>
                  </Pressable>
                  <Text style={ui.caption}>
                    No usable camera? Finish and enter the reps you performed manually.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    style={ui.secondary}
                    onPress={() => pose.stop('Stop the set if you have pain')}
                  >
                    <Text style={ui.secondaryText}>I feel pain · stop counting</Text>
                  </Pressable>
                </>
              )}
              {review && (
                <View style={ui.card}>
                  <Text style={ui.title}>Review your set</Text>
                  <Text style={ui.body}>
                    Correct missed or extra reps before saving. This app does not certify technique
                    or assess injury risk. Nothing is logged until you choose Save reviewed set.
                  </Text>
                  {automatic && (
                    <>
                      <Text style={ui.label}>Exercise performed</Text>
                      {catalogId &&
                      possibleExercise &&
                      catalogId === COUNTER_MOVEMENTS[possibleExercise].id ? (
                        <Text style={ui.caption}>
                          Suggested from your movement. Check the exercise and equipment.
                        </Text>
                      ) : null}
                      {catalogId ? (
                        <Pressable
                          accessibilityRole="button"
                          disabled={saving || saved}
                          style={ui.secondary}
                          onPress={() => {
                            setCatalogId('');
                            setQuery('');
                          }}
                        >
                          <Text style={ui.secondaryText}>
                            {EXERCISE_MAP.get(catalogId)?.name} · Change
                          </Text>
                        </Pressable>
                      ) : (
                        <>
                          {!!lastExerciseId && !query && (
                            <Pressable
                              accessibilityRole="button"
                              onPress={() => setCatalogId(lastExerciseId)}
                              style={ui.secondary}
                            >
                              <Text style={ui.secondaryText}>
                                Repeat {EXERCISE_MAP.get(lastExerciseId)?.name}
                              </Text>
                            </Pressable>
                          )}
                          <TextInput
                            accessibilityLabel="Find exercise for this set"
                            style={ui.input}
                            placeholder="Search by exercise or muscle"
                            placeholderTextColor={colors.muted}
                            value={query}
                            onChangeText={setQuery}
                          />
                          {query.trim() &&
                            searchExercises(EXERCISES, query)
                              .slice(0, 6)
                              .map((item) => (
                                <Pressable
                                  key={item.id}
                                  accessibilityRole="button"
                                  style={ui.secondary}
                                  onPress={() => setCatalogId(item.id)}
                                >
                                  <Text style={ui.secondaryText}>{item.name}</Text>
                                </Pressable>
                              ))}
                        </>
                      )}
                    </>
                  )}
                  <Text style={ui.label}>Reps performed · 1–100</Text>
                  <TextInput
                    accessibilityLabel="Reviewed reps"
                    keyboardType="number-pad"
                    value={reps}
                    onChangeText={setReps}
                    editable={!saved && !saving}
                    style={ui.input}
                  />
                  <Text style={ui.label}>Actual external load · kg (optional)</Text>
                  <TextInput
                    accessibilityLabel="Counter external load in kilograms"
                    keyboardType="decimal-pad"
                    value={weight}
                    onChangeText={setWeight}
                    editable={!saved && !saving}
                    style={ui.input}
                    placeholder="0 for bodyweight / unloaded"
                    placeholderTextColor={colors.muted}
                  />
                  <Text style={ui.caption}>
                    {date} · Up to 10 sets per exercise in this session.
                  </Text>
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel="I counted these reps independently"
                    accessibilityState={{ checked: independentlyCounted }}
                    disabled={saved || saving}
                    onPress={() => setIndependentlyCounted((v) => !v)}
                  >
                    <Text style={ui.body}>
                      {independentlyCounted ? '☑' : '☐'} I counted these reps independently. Compare
                      my count with the camera estimate in Form Studio.
                    </Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    style={[ui.button, saved && { opacity: 0.5 }]}
                    disabled={saved || saving}
                    onPress={save}
                  >
                    <Text style={ui.buttonText}>
                      {saved ? 'Set added' : saving ? 'Saving…' : 'Save reviewed set'}
                    </Text>
                  </Pressable>
                </View>
              )}
              {!!message && (
                <Text accessibilityRole="alert" style={ui.message}>
                  {message}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                style={ui.secondary}
                onPress={() => {
                  pose.stop();
                  if (hasDraft) setDiscard('reset');
                  else reset();
                }}
              >
                <Text style={ui.secondaryText}>{saved ? 'Start next set' : 'Reset counter'}</Text>
              </Pressable>
              {!review && !chooseLocked && (
                <Pressable
                  accessibilityRole="button"
                  style={ui.secondary}
                  onPress={() => {
                    pose.reset(exercise, !automatic);
                    setAutomatic(!automatic);
                    setSide('left');
                    setDetecting(false);
                    setSuggested(null);
                    setHelpOpen(false);
                  }}
                >
                  <Text style={ui.secondaryText}>
                    {automatic ? 'Choose a guided movement' : 'Count automatically'}
                  </Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Camera setup & reference"
                accessibilityState={{ expanded: helpOpen }}
                onPress={() => setHelpOpen((value) => !value)}
                style={ui.secondary}
              >
                <Text style={ui.secondaryText}>
                  {helpOpen ? 'Hide camera help' : 'Camera setup & reference'}
                </Text>
              </Pressable>
              {helpOpen && (
                <>
                  <View style={ui.card}>
                    <Text style={ui.title}>Camera setup</Text>
                    {!automatic && !review && (
                      <>
                        <Text style={ui.label}>Guided tracking side</Text>
                        <View style={ui.row}>
                          {(['left', 'right'] as const).map((value) => (
                            <Pressable
                              key={value}
                              accessibilityRole="button"
                              aria-pressed={side === value}
                              disabled={chooseLocked}
                              onPress={() => {
                                pose.reset();
                                recognizer.current.reset();
                                setSuggested(null);
                                setSide(value);
                              }}
                              style={[ui.chip, side === value && ui.chipActive]}
                            >
                              <Text style={[ui.chipText, side === value && ui.chipTextActive]}>
                                {value === 'left' ? 'Left' : 'Right'} side
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </>
                    )}
                    {automatic && (
                      <Text style={ui.caption}>
                        The camera can suggest squats, push-ups and biceps curls. For other
                        movements, review the estimated count and choose a name before saving.
                      </Text>
                    )}
                    <Text style={ui.body}>
                      {automatic
                        ? 'Set the phone on a stable support. Show your moving joints from the side and hold still briefly before starting.'
                        : movement.setup}
                    </Text>
                    <Text style={ui.caption}>
                      Use even lighting. Check the estimated reps before saving.
                    </Text>
                  </View>
                  {!automatic && (
                    <View style={ui.card}>
                      <Text style={ui.title}>Reference positions</Text>
                      <View style={ui.row}>
                        {EXERCISE_MAP.get(movement.id)!
                          .images.slice(0, 2)
                          .map((path, i) => (
                            <Image
                              key={path}
                              source={{ uri: exerciseImage(path) }}
                              accessibilityLabel={`${exercise} counter reference ${i + 1}`}
                              contentFit="contain"
                              style={{
                                flex: 1,
                                minWidth: 180,
                                height: 180,
                                backgroundColor: colors.surface,
                                borderRadius: 14,
                              }}
                            />
                          ))}
                      </View>
                    </View>
                  )}
                </>
              )}
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
