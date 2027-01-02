import { useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { randomUUID } from 'expo-crypto';
import { Redirect, router } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import { FORM_GUIDES, FORM_GUIDE_MAP, formReferences, type FormGuide } from '../form-catalog';
import {
  addFormHistory,
  compareFormHistory,
  compareMeasurements,
  measurementRecord,
  type Measurement,
  frameCoverage,
  FORM_HISTORY_LIMIT,
  type FormHistoryRecord,
} from '../form-history';
import { EXERCISE_MAP, exerciseImage } from '../../workouts/exercises';
import { useFitnessData } from '../../../state/fitness-context';
import { DiaryUnavailableError, saveDiaryChange } from '../../../state/diary-save';
import { useCounterSave } from '../use-counter-save';
import type { SupportedMovement } from '../form-analysis';
import { LOCAL_PREVIEW_ALLOWED } from '../../../config/local-preview';
import MediaReview from './media-review';
import { useSession } from '../../account/session-provider';
import RepCounter from './rep-counter';
import { useTheme } from '../../../shared/ui/theme';

function Action({
  label,
  onPress,
  secondary = false,
  disabled = false,
  accessibilityLabel,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
}) {
  const { ui } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      onPress={onPress}
      style={[secondary ? ui.secondary : ui.button, disabled && { opacity: 0.5 }]}
    >
      <Text style={secondary ? ui.secondaryText : ui.buttonText}>{label}</Text>
    </Pressable>
  );
}
const signed = (value: number) => `${value > 0 ? '+' : ''}${value}`;
export default function FormStudio() {
  const { ui, colors } = useTheme();
  const { session, loading, demo } = useSession();
  const { state, ready, save, status } = useFitnessData();
  const saveCounter = useCounterSave();
  const [tab, setTab] = useState<'Exercises' | 'History'>('Exercises');
  const [query, setQuery] = useState('');
  const [guide, setGuide] = useState<FormGuide | null>(null);
  const [counter, setCounter] = useState<SupportedMovement | null>(null);
  const [reps, setReps] = useState('');
  const [seconds, setSeconds] = useState('');
  const [saving, setSaving] = useState(false);
  const saveLock = useRef(false);
  const [message, setMessage] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [removeId, setRemoveId] = useState<string | null>(null);
  const history = state.formHistory ?? [];
  const references = guide ? formReferences(guide) : [];
  const comparison = selected
    .map((id) => history.find((r) => r.id === id))
    .filter((r): r is FormHistoryRecord => Boolean(r))
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const result =
    comparison.length === 2 && comparison[0].exerciseId === comparison[1].exerciseId
      ? compareFormHistory(comparison[0], comparison[1])
      : null;
  const first = comparison[0]?.measurement;
  const second = comparison[1]?.measurement;
  const measurementChange = first && second ? compareMeasurements(first, second) : null;
  const closeGuide = () => {
    if (!saveLock.current) {
      setGuide(null);
      setMessage('');
      setReps('');
      setSeconds('');
    }
  };
  const saveManual = async () => {
    if (!guide || saveLock.current) return;
    const count = reps.trim() ? Number(reps) : 0,
      duration = seconds.trim() ? Number(seconds) : 0;
    if (
      !Number.isInteger(count) ||
      count < 0 ||
      count > 1000 ||
      !Number.isInteger(duration) ||
      duration < 0 ||
      duration > 3600 ||
      (!count && !duration)
    ) {
      setMessage('Enter 1–1000 reps or 1–3600 seconds.');
      return;
    }
    const record: FormHistoryRecord = {
      id: randomUUID(),
      exerciseId: guide.id,
      createdAt: new Date().toISOString(),
      source: 'manual',
      trackedReps: 0,
      reviewedReps: count,
      independentlyCounted: false,
      receivedFrames: 0,
      clearFrames: 0,
      durationSeconds: duration,
      formScore: null,
    };
    saveLock.current = true;
    setSaving(true);
    setMessage('');
    try {
      await saveDiaryChange(save, (current) => ({
        ...current,
        formHistory: addFormHistory(current.formHistory, record),
      }));
      setGuide(null);
      setReps('');
      setSeconds('');
      setTab('History');
      setMessage('Practice saved. No photo, video or AI score was stored.');
    } catch (error) {
      setMessage(error instanceof DiaryUnavailableError ? error.message :
        'Could not save to device. Keep this screen open and retry.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  const saveMeasurement = async (measurement: Measurement) => {
    if (!guide || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    try {
      const record = measurementRecord(randomUUID(), guide.id, measurement);
      await saveDiaryChange(save, current => ({
        ...current, formHistory: addFormHistory(current.formHistory, record),
      }));
      setGuide(null);
      setTab('History');
      setMessage('Measurement saved. Your media stays on this device.');
    } catch {
      setMessage('Could not save the measurement. Try again.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  const remove = async () => {
    if (!removeId || saveLock.current) return;
    saveLock.current = true;
    setSaving(true);
    setMessage('');
    try {
      await saveDiaryChange(save, (current) => ({
        ...current,
        formHistory: (current.formHistory ?? []).filter((r) => r.id !== removeId),
      }));
      setSelected((ids) => ids.filter((id) => id !== removeId));
      setRemoveId(null);
    } catch (error) {
      setRemoveId(null);
      setMessage(error instanceof DiaryUnavailableError ? error.message :
        'Deletion was not saved. Please retry.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  if (loading || !ready)
    return (
      <SafeAreaView style={ui.safe}>
        <Text style={ui.body}>Opening Form Studio…</Text>
      </SafeAreaView>
    );
  if (!session && !(LOCAL_PREVIEW_ALLOWED && demo)) return <Redirect href="/" />;
  return (
    <SafeAreaView style={ui.safe}>
      <ScrollView
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 48,
          maxWidth: 850,
          width: '100%',
          alignSelf: 'center',
          gap: 14,
        }}
      >
        <Action
          label="Back to workout"
          secondary
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <Text style={ui.eyebrow}>GYMCOACH / MOVE & REVIEW</Text>
        <Text style={[ui.title, { fontSize: 30 }]}>Form Studio</Text>
        <View style={{ backgroundColor: colors.hero, borderRadius: 22, padding: 20, gap: 9 }}>
          <Text style={{ color: colors.lime, fontWeight: '900', fontSize: 22 }}>
            Learn. Practise. Compare.
          </Text>
          <Text style={{ color: colors.onHero, lineHeight: 21 }}>
            25 exercise entries · 3 live counters · cloud AI off
          </Text>
          <Text style={{ color: colors.heroMuted, fontSize: 12 }}>
            Tracking coverage describes received camera frames. It is not a form score or injury
            assessment.
          </Text>
        </View>
        <View style={ui.row}>
          {(['Exercises', 'History'] as const).map((t) => (
            <Pressable
              key={t}
              accessibilityRole="tab"
              accessibilityLabel={`Form ${t.toLowerCase()}`}
              accessibilityState={{ selected: tab === t }}
              onPress={() => {
                setTab(t);
                setMessage('');
              }}
              style={[ui.chip, tab === t && ui.chipActive]}
            >
              <Text style={[ui.chipText, tab === t && ui.chipTextActive]}>
                {t}
                {t === 'History' ? ` · ${history.length}` : ''}
              </Text>
            </Pressable>
          ))}
        </View>
        {!!message && !guide && (
          <Text accessibilityRole="alert" style={ui.message}>
            {message}
          </Text>
        )}
        {tab === 'Exercises' ? (
          <>
            <TextInput
              accessibilityLabel="Search form exercises"
              value={query}
              onChangeText={setQuery}
              style={ui.input}
              placeholderTextColor={colors.muted}
              placeholder="Search 25 exercises"
            />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {FORM_GUIDES.filter((g) =>
                g.title.toLowerCase().includes(query.trim().toLowerCase()),
              ).map((g) => {
                const reference = formReferences(g)[0];
                return (
                  <Pressable
                    key={g.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Learn ${g.title}`}
                    onPress={() => {
                      setGuide(g);
                      setMessage('');
                      setReps('');
                      setSeconds('');
                    }}
                    style={{
                      width: '47%',
                      flexGrow: 1,
                      borderRadius: 18,
                      backgroundColor: colors.surface,
                      padding: 12,
                      borderWidth: 1,
                      borderColor: colors.line,
                      gap: 8,
                    }}
                  >
                    {!!reference && (
                      <Image
                        source={{ uri: exerciseImage(reference.images[0]) }}
                        accessibilityLabel={`${g.title} catalog reference`}
                        contentFit="contain"
                        style={{ height: 110, width: '100%' }}
                      />
                    )}
                    <Text style={[ui.body, { fontWeight: '800', color: colors.ink }]}>
                      {g.title}
                    </Text>
                    <Text style={ui.caption}>
                      {g.live
                        ? 'Live counter + guide'
                        : g.id === 'Burpee'
                          ? 'Component references'
                          : 'Reference guide · manual log'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : (
          <>
            <Text style={ui.caption}>
              {status}. Latest {FORM_HISTORY_LIMIT} sessions; summary numbers only, no saved
              photos/videos.
            </Text>
            <View style={ui.card}>
              <Text style={ui.label}>AI FORM SCORE</Text>
              <Text style={ui.title}>Not assessed</Text>
              <Text style={ui.body}>
                Tracking coverage and rep counts describe your recording. They cannot grade technique.
              </Text>
            </View>
            {!history.length && (
              <View style={ui.card}>
                <Feather name="activity" size={30} color={colors.green} />
                <Text style={ui.title}>Your practice starts here</Text>
                <Text style={ui.body}>
                  Choose an exercise, save a manual practice or finish and save a reviewed camera
                  set.
                </Text>
              </View>
            )}
            {!!selected.length && (
              <Action label="Clear comparison" secondary onPress={() => setSelected([])} />
            )}
            {comparison.length === 2 && !result && (
              <Text accessibilityRole="alert" style={ui.message}>
                Choose two sessions of the same exercise.
              </Text>
            )}
            {result && (first || second) && (
              <View style={ui.card}>
                <Text style={ui.title}>Measurement comparison</Text>
                <Text style={ui.body}>{measurementChange
                  ? `Change · ${signed(measurementChange.delta)}${measurementChange.unit}`
                  : 'Choose two photos or two videos of the same side.'}</Text>
              </View>
            )}
            {result && !first && !second && (
              <View style={ui.card}>
                <Text style={ui.title}>Session comparison</Text>
                <Text style={ui.body}>
                  Reviewed reps change: {signed(result.reviewedRepsChange)}
                </Text>
                <Text style={ui.body}>
                  Received-frame coverage change:{' '}
                  {result.coverageChange === null
                    ? 'Not available for manual logs'
                    : `${signed(result.coverageChange)} percentage points`}
                </Text>
                <Text style={ui.body}>
                  Camera minus independent count: {result.olderCountDifference ?? 'not verified'} →{' '}
                  {result.newerCountDifference ?? 'not verified'}
                </Text>
                <Text style={ui.caption}>
                  This compares your records, not technique quality. A checked independent count is
                  self-reported, not a validated accuracy study.
                </Text>
              </View>
            )}
            {history.map((r) => (
              <View key={r.id} style={ui.card}>
                <Text style={ui.title}>
                  {FORM_GUIDE_MAP.get(r.exerciseId)?.title ?? EXERCISE_MAP.get(r.exerciseId)?.name ?? r.exerciseId}
                </Text>
                <Text style={ui.caption}>
                  {new Date(r.createdAt).toLocaleString()} ·{' '}
                  {r.source === 'manual' ? 'Manual practice' : 'On-device session'}
                </Text>
                {r.measurement ? <Text style={ui.body}>
                  {r.measurement.kind === 'photo'
                    ? `Photo · ${r.measurement.side} side · ${r.measurement.angle}°`
                    : `Video · ${r.measurement.side} side · ${r.measurement.reps} estimated reps · ${r.measurement.seconds} sec · ${r.measurement.clear}/${r.measurement.expected} clear samples`}
                </Text> : <>
                <Text style={ui.body}>
                  {r.reviewedReps} reviewed reps · {r.durationSeconds} seconds
                </Text>
                <Text style={ui.body}>
                  {r.source === 'on-device'
                    ? `Camera estimate: ${r.trackedReps} · received-frame coverage: ${frameCoverage(r)}%`
                    : 'No camera count or tracking metric recorded.'}
                </Text>
                </>}
                {r.independentlyCounted && (
                  <Text style={ui.caption}>Independent count confirmed by you.</Text>
                )}
                <Action
                  label={selected.includes(r.id) ? 'Unselect' : 'Compare'}
                  accessibilityLabel={`${selected.includes(r.id) ? 'Unselect' : 'Compare'} session ${r.id}`}
                  secondary
                  onPress={() =>
                    setSelected((ids) =>
                      ids.includes(r.id)
                        ? ids.filter((id) => id !== r.id)
                        : [...ids.slice(-1), r.id],
                    )
                  }
                />
                <Action
                  label="Delete"
                  accessibilityLabel={`Delete session ${r.id}`}
                  secondary
                  onPress={() => setRemoveId(r.id)}
                />
              </View>
            ))}
          </>
        )}
      </ScrollView>
      <Modal
        visible={!!guide}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeGuide}
      >
        <SafeAreaView style={ui.safe}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: 22,
              gap: 14,
              maxWidth: 850,
              width: '100%',
              alignSelf: 'center',
              paddingBottom: 50,
            }}
          >
            <Action label="Close exercise guide" secondary onPress={closeGuide} disabled={saving} />
            <Text style={ui.title}>{guide?.title}</Text>
            {!!guide?.note && <Text style={ui.message}>{guide.note}</Text>}
            {references.map((reference) => (
              <View key={reference.id} style={ui.card}>
                <Text style={ui.label}>{reference.name} · catalog reference</Text>
                <View style={ui.row}>
                  {reference.images.slice(0, 2).map((path, i) => (
                    <Image
                      key={path}
                      source={{ uri: exerciseImage(path) }}
                      accessibilityLabel={`${reference.name} reference ${i + 1}`}
                      contentFit="contain"
                      style={{ flex: 1, minWidth: 120, height: 160 }}
                    />
                  ))}
                </View>
                {reference.instructions.map((text, i) => (
                  <Text key={i} style={ui.body}>
                    {i + 1}. {text}
                  </Text>
                ))}
              </View>
            ))}
            <Text style={ui.caption}>
              Use a comfortable range and appropriate equipment. These references and camera
              estimates do not replace individual coaching. Stop if painful or unwell.
            </Text>
            {!!guide?.live && (
              <Action
                label="Start live rep counter"
                disabled={saving}
                onPress={() => {
                  const value = guide.live!;
                  closeGuide();
                  setCounter(value);
                }}
              />
            )}
            {(guide?.live === 'Squat' || guide?.live === 'Push-up') && (
              <Action
                label="Open live technique cues"
                disabled={saving}
                secondary
                onPress={() => {
                  const value = guide.live!;
                  closeGuide();
                  router.push({ pathname: '/form-checker', params: { exercise: value } });
                }}
              />
            )}
            {!guide?.live && (
              <Text style={ui.message}>
                Live recognition/counting is not supported for this exercise. Use the guide and
                manual practice log.
              </Text>
            )}
            <View style={ui.card}>
              <Text style={ui.title}>Log manual practice</Text>
              <Text style={ui.caption}>
                Self-reported practice only. This does not run a photo/video scan or add a workout
                set.
              </Text>
              <TextInput
                accessibilityLabel="Practice reps"
                value={reps}
                onChangeText={setReps}
                keyboardType="number-pad"
                style={ui.input}
                placeholderTextColor={colors.muted}
                placeholder="Reps (or leave blank for a timed hold)"
                editable={!saving}
              />
              <TextInput
                accessibilityLabel="Practice duration in seconds"
                value={seconds}
                onChangeText={setSeconds}
                keyboardType="number-pad"
                style={ui.input}
                placeholderTextColor={colors.muted}
                placeholder="Duration in seconds (optional)"
                editable={!saving}
              />
              <Action
                label={saving ? 'Saving practice…' : 'Save manual practice'}
                onPress={() => void saveManual()}
                disabled={saving}
              />
            </View>
          {!!message && !!guide && (
              <Text accessibilityRole="alert" style={ui.message}>
                {message}
              </Text>
            )}
            {guide?.live && <MediaReview key={guide.id} exercise={guide.live} onSave={saveMeasurement} saving={saving} />}
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal
        visible={!!removeId}
        transparent
        animationType="fade"
        onRequestClose={() => {
          if (!saving) setRemoveId(null);
        }}
      >
        <View style={{ flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#0008' }}>
          <View style={ui.card}>
            <Text style={ui.title}>Delete this practice record?</Text>
            <Text style={ui.body}>
              This removes its summary from your synced history, not your workout set log.
            </Text>
            <Action
              label="Keep practice record"
              secondary
              onPress={() => setRemoveId(null)}
              disabled={saving}
            />
            <Action
              label="Confirm delete practice record"
              onPress={() => void remove()}
              disabled={saving}
            />
          </View>
        </View>
      </Modal>
      {!!counter && (
        <RepCounter
          initialExercise={counter}
          onClose={() => setCounter(null)}
          onSave={saveCounter}
        />
      )}
    </SafeAreaView>
  );
}
