import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { getLocalDateKey } from '../data/default-profile';
import { usePoseSession } from '../hooks/use-pose-session';
import type { SupportedMovement } from '../lib/form-analysis';
import { COUNTER_MOVEMENTS, type CounterSet } from '../lib/rep-counter';
import { EXERCISE_MAP, exerciseImage } from '../lib/exercises';
import LivePosePanel from './live-pose-panel';
import { ui } from './ui';

export default function RepCounter({
  initialExercise,
  onSave,
  onClose,
}: {
  initialExercise: SupportedMovement;
  onSave: (draft: CounterSet) => void;
  onClose: () => void;
}) {
  const [exercise, setExercise] = useState(initialExercise);
  const [side, setSide] = useState<'left' | 'right'>('left');
  const [date, setDate] = useState(getLocalDateKey);
  const [review, setReview] = useState(false);
  const [reps, setReps] = useState('');
  const [weight, setWeight] = useState('');
  const [saved, setSaved] = useState(false);
  const [message, setMessage] = useState('');
  const [discard, setDiscard] = useState<'close' | 'reset' | null>(null);
  const locked = useRef(false);
  const pose = usePoseSession(exercise);
  const movement = COUNTER_MOVEMENTS[exercise];
  const hasDraft = !saved && (pose.feedback.reps > 0 || reps.trim() !== '');
  const chooseLocked = pose.active || hasDraft || review;
  const reset = () => {
    pose.reset();
    setReview(false);
    setReps('');
    setWeight('');
    setSaved(false);
    setMessage('');
    setDiscard(null);
    setDate(getLocalDateKey());
    locked.current = false;
  };
  const close = () => {
    pose.stop();
    if (hasDraft) setDiscard('close');
    else onClose();
  };
  const finish = () => {
    const count = pose.count();
    pose.stop('Set finished');
    setReview(true);
    setReps(count > 0 ? String(count) : '');
    setMessage('');
  };
  const save = () => {
    if (locked.current || saved) return;
    locked.current = true;
    try {
      onSave({ exercise, reps, weight, date });
      setSaved(true);
      setMessage(
        'Set added to today’s workout log. Account sync status is shown on the main screen.',
      );
    } catch (error) {
      locked.current = false;
      setMessage(error instanceof Error ? error.message : 'Could not add this set. Please retry.');
    }
  };
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={ui.safe}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            padding: 22,
            gap: 16,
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
          <Text style={ui.largeTitle}>
            {exercise === 'Push-up' ? 'Push-up counter' : 'Exercise rep counter'}
          </Text>
          <Text style={ui.subtitle}>Track a set. Review the count. Keep your history.</Text>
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
              <Text style={ui.label}>Exercise</Text>
              <View style={ui.row}>
                {(Object.keys(COUNTER_MOVEMENTS) as SupportedMovement[]).map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    aria-pressed={exercise === value}
                    disabled={chooseLocked}
                    style={[ui.chip, exercise === value && ui.chipActive]}
                    onPress={() => {
                      pose.reset(value);
                      setExercise(value);
                      setSaved(false);
                      setMessage('');
                      setDate(getLocalDateKey());
                    }}
                  >
                    <Text style={[ui.chipText, exercise === value && ui.chipTextActive]}>
                      {value}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <Text style={ui.caption}>
                Camera counting supports only these movements. Other exercises use the manual set
                logger. Finish or reset this set before changing movement or side.
              </Text>
              <View style={ui.card}>
                <Text style={ui.title}>Camera setup</Text>
                <Text style={ui.body}>{movement.setup}</Text>
                <Text style={ui.caption}>
                  One person, even lighting, stable phone. No camera recording or upload. Move
                  within your own comfortable range; a missed count does not mean a bad repetition.
                </Text>
              </View>
              <Text style={ui.label}>Visible side</Text>
              <View style={ui.row}>
                {(['left', 'right'] as const).map((value) => (
                  <Pressable
                    key={value}
                    accessibilityRole="button"
                    aria-pressed={side === value}
                    disabled={chooseLocked}
                    onPress={() => {
                      pose.reset();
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
              <View style={[ui.card, { backgroundColor: '#19251c', alignItems: 'center' }]}>
                <Text style={[ui.eyebrow, { color: '#d9f36a' }]}>
                  {review ? 'SET REVIEW' : pose.feedback.phase.toUpperCase()}
                </Text>
                <Text
                  accessibilityLabel={`${pose.feedback.reps} tracked reps`}
                  style={{
                    fontSize: 88,
                    fontWeight: '900',
                    color: '#d9f36a',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {pose.feedback.reps}
                </Text>
                <Text style={[ui.body, { color: '#dae4d2' }]}>
                  Estimated reps · {exercise === 'Biceps curl' ? 'selected arm only' : exercise}
                </Text>
              </View>
              {!review && (
                <>
                  <LivePosePanel
                    key={`${exercise}:${side}`}
                    exercise={exercise}
                    side={side}
                    active={pose.active}
                    counter={pose.feedback.reps}
                    onActiveChange={pose.onActiveChange}
                    onSample={pose.sample}
                onTrackingLost={pose.invalidate}
                    onUnavailable={pose.stop}
                  />
                  <View style={ui.card}>
                    <Text style={ui.title}>{pose.feedback.title}</Text>
                    <Text style={ui.body}>{pose.feedback.observation}</Text>
                    <Text style={ui.body}>{pose.feedback.adjustment}</Text>
                    {pose.feedback.positives.map((text) => (
                      <Text key={text} style={ui.body}>
                        ✓ {text}
                      </Text>
                    ))}
                  </View>
                  <Pressable accessibilityRole="button" style={ui.button} onPress={finish}>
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
                  <Text style={ui.label}>Reps performed · 1–100</Text>
                  <TextInput
                    accessibilityLabel="Reviewed reps"
                    keyboardType="number-pad"
                    value={reps}
                    onChangeText={setReps}
                    editable={!saved}
                    style={ui.input}
                  />
                  <Text style={ui.label}>Actual external load · kg (optional)</Text>
                  <TextInput
                    accessibilityLabel="Counter external load in kilograms"
                    keyboardType="decimal-pad"
                    value={weight}
                    onChangeText={setWeight}
                    editable={!saved}
                    style={ui.input}
                    placeholder="0 for bodyweight / unloaded"
                    placeholderTextColor="#717a70"
                  />
                  <Text style={ui.caption}>
                    Today · {date}. Appends one set to this exercise’s existing daily log. The log
                    supports up to 10 sets per exercise/day.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    style={[ui.button, saved && { opacity: 0.5 }]}
                    disabled={saved}
                    onPress={save}
                  >
                    <Text style={ui.buttonText}>{saved ? 'Set added' : 'Save reviewed set'}</Text>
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
                          backgroundColor: '#fff',
                          borderRadius: 14,
                        }}
                      />
                    ))}
                </View>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
