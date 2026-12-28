import { RELEASE_FEATURES } from '../lib/release-features';
import { savedRoutineLimit } from '../lib/feature-access';
import { useMembership } from './membership-provider';
import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import { Image } from 'expo-image';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserProfile } from '../data/default-profile';
import {
  CatalogExercise,
  EQUIPMENT,
  EXERCISES,
  EXERCISE_MAP,
  MUSCLES,
  SavedWorkout,
  WorkoutEntry,
  equipmentForProfile,
  exerciseImage,
  searchExercises,
  validateWorkoutEntries,
  workoutAmount,
} from '../lib/exercises';
import { callService, supabase } from '../lib/supabase';
import { useSession } from './session-provider';
import ExerciseDetail from './exercise-detail';
import { useTheme } from './ui';
import { muscleExercises } from '../lib/planner';
import { goalLabel } from '../lib/fitness-goals';

type Suggestion = { title: string; explanation: string; entries: WorkoutEntry[] };
export default function WorkoutBuilder({
  initialMuscle,
  visible,
  onClose,
  profile,
  workouts,
  activeWorkoutId,
  onSave,
  onActivate,
  onDelete,
  onUpgrade,
}: {
  visible: boolean;
  initialMuscle?: string;
  onClose: () => void;
  profile: UserProfile;
  workouts: SavedWorkout[];
  activeWorkoutId: string | null;
  onSave: (w: SavedWorkout) => void;
  onActivate: (id: string | null) => void;
  onDelete: (id: string) => void;
  onUpgrade: () => void;
}) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const { status: membership } = useMembership();
  const routineLimit = savedRoutineLimit(membership);
  const [section, setSection] = useState<'browse' | 'draft' | 'coach' | 'saved'>('browse');
  const [query, setQuery] = useState('');
  const [muscle, setMuscle] = useState('All');
  const [equipment, setEquipment] = useState('All');
  const [detail, setDetail] = useState<CatalogExercise | null>(null);
  const [entries, setEntries] = useState<WorkoutEntry[]>([]);
  const [title, setTitle] = useState('My workout');
  const [brief, setBrief] = useState(
    'A balanced workout that fits my equipment and available time.',
  );
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [source, setSource] = useState<'manual' | 'ai'>('manual');
  const [catalog, setCatalog] = useState(EXERCISES);
  useEffect(() => {
    if (!visible || !session || !supabase) return;
    let active = true;
    supabase
      .from('exercise_catalog')
      .select('record')
      .order('id')
      .range(0, 999)
      .then(({ data, error }) => {
        if (!active) return;
        // A missing migration or partial upload should not hide the offline catalog.
        if (error || !data?.length) return;
        const valid = data
          .map((r) => r.record as CatalogExercise)
          .filter((r) => EXERCISE_MAP.has(r?.id));
        const merged = new Map(EXERCISES.map((e) => [e.id, e]));
        for (const item of valid) merged.set(item.id, EXERCISE_MAP.get(item.id)!);
        setCatalog([...merged.values()].sort((a, b) => a.name.localeCompare(b.name)));
      });
    return () => {
      active = false;
    };
  }, [visible, session]);
  const [personalized, setPersonalized] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (wasVisible !== visible) {
    setWasVisible(visible);
    setSection('browse');
    setQuery('');
    setEquipment('All');
    setMuscle(initialMuscle ?? 'All');
    setPersonalized(Boolean(initialMuscle));
    setMessage('');
  }
  const filtered = useMemo(() => {
    const list = personalized ? muscleExercises(muscle, profile) : catalog;
    return searchExercises(list, query, muscle, equipment);
  }, [catalog, query, muscle, equipment, personalized, profile]);
  const add = (id: string) => {
    if (entries.some((e) => e.exerciseId === id)) return;
    if (entries.length >= 12) {
      setMessage('Keep a workout to 12 exercises or fewer.');
      return;
    }
    const sets = personalized && profile.experienceLevel === 'beginner' ? 2 : 3;
    setEntries((current) => [...current, { exerciseId: id, sets, reps: 10, restSeconds: 60 }]);
    setMessage('');
  };
  const updateEntry = (index: number, patch: Partial<WorkoutEntry>) =>
    setEntries((current) => current.map((e, i) => (i === index ? { ...e, ...patch } : e)));
  const request = async () => {
    if (!AI_ENABLED) {
      setMessage(AI_DISABLED_MESSAGE);
      return;
    }
    if (!session) {
      setMessage('Sign in to request an AI workout. You can build one manually in the demo.');
      return;
    }
    if (!profile.aiConsent) {
      setMessage('Enable AI assistance in your onboarding preferences first.');
      return;
    }
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      const result = await callService<Suggestion>('workout-assistant', {
        consent: true,
        brief,
        muscle,
        equipment: equipmentForProfile(profile),
        experience: profile.experienceLevel,
        duration: profile.sessionDurationMinutes,
        goal: profile.fitnessGoal,
        healthNotes: profile.healthNotes,
      });
      if (!validateWorkoutEntries(result.entries))
        throw new Error('The suggested exercises could not be verified. Try a different request.');
      setSuggestion(result);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'AI is unavailable. Your manual builder is ready.',
      );
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    if (!title.trim() || title.trim().length > 80 || !validateWorkoutEntries(entries)) {
      setMessage(
        'Add exercises and enter a title. Use 1–8 sets, 1–50 reps or 1–3600 seconds, and 15–300 seconds rest.',
      );
      return;
    }
    if (workouts.length >= routineLimit) {
      setMessage(
        membership === 'unknown'
          ? 'Checking your membership. Please retry when your account is ready.'
          : membership === 'paid'
            ? 'You have 50 saved workouts. Remove one before adding another.'
            : 'Starter includes 3 saved routines. Coach Plus includes up to 50. Existing routines remain available.',
      );
      return;
    }
    const workout: SavedWorkout = {
      id: `workout-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title: title.trim(),
      entries,
      source,
      createdAt: new Date().toISOString(),
    };
    onSave(workout);
    setEntries([]);
    setSuggestion(null);
    setSource('manual');
    setTitle('My workout');
    setSection('saved');
    setMessage('Workout saved and selected. Close the library to start it.');
  };
  const filters = (
    values: string[],
    selected: string,
    change: (v: string) => void,
    label: string,
  ) => (
    <>
      <Text style={ui.label}>{label}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 7, paddingBottom: 8 }}
      >
        {['All', ...values].map((v) => (
          <Pressable
            key={v}
            accessibilityRole="button"
            accessibilityState={{ selected: selected === v }}
            style={[ui.chip, selected === v && ui.chipActive]}
            onPress={() => change(v)}
          >
            <Text style={[ui.chipText, selected === v && ui.chipTextActive]}>{v}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );
  const header = (
    <View style={{ gap: 14, paddingBottom: 18 }}>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Text style={ui.eyebrow}>EXERCISE LIBRARY</Text>
        <Pressable accessibilityRole="button" onPress={onClose}>
          <Text style={ui.link}>Close library</Text>
        </Pressable>
      </View>
      {personalized ? (
        <View style={{ gap: 6 }}>
          <Text style={[ui.title, { textTransform: 'capitalize' }]}>{muscle} exercises</Text>
          <Text style={ui.body}>{goalLabel(profile.fitnessGoal)} · {profile.experienceLevel} · {profile.workoutLocation}</Text>
          <Text style={ui.caption}>Tap + to add an exercise.</Text>
          <Pressable accessibilityRole="button" onPress={() => {
            setPersonalized(false);
            setMuscle('All');
            setQuery('');
            setEquipment('All');
          }}>
            <Text style={ui.link}>Browse all exercises</Text>
          </Pressable>
        </View>
      ) : <Text style={ui.title}>{catalog.length} exercises</Text>}
      <View style={ui.row}>
        {(
          [
            { value: 'browse', label: 'Browse' },
            { value: 'draft', label: `My workout (${entries.length})` },
            ...(AI_ENABLED ? [{ value: 'coach', label: 'AI coach' } as const] : []),
            { value: 'saved', label: 'Saved workouts' },
          ] as const
        ).map((tab) => (
          <Pressable
            key={tab.value}
            accessibilityRole="button"
            accessibilityState={{ selected: section === tab.value }}
            onPress={() => setSection(tab.value)}
            style={[ui.chip, section === tab.value && ui.chipActive]}
          >
            <Text style={[ui.chipText, section === tab.value && ui.chipTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {section === 'saved' && (
        <View style={ui.card}>
          <Text style={ui.title}>Your saved workouts</Text>
          <Text style={ui.caption}>
            {workouts.length} saved ·{' '}
            {membership === 'paid' ? 'Coach Plus: up to 50 routines' : 'Starter: 3 routines'}
          </Text>
          {RELEASE_FEATURES.newPurchases && membership !== 'paid' && (
            <Pressable accessibilityRole="button" style={ui.secondary} onPress={onUpgrade}>
              <Text style={ui.secondaryText}>Unlock more saved routines</Text>
            </Pressable>
          )}
          {workouts.length ? (
            workouts.map((w) => (
              <View
                key={w.id}
                style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 12, gap: 5 }}
              >
                <Text style={[ui.body, { fontWeight: '800' }]}>
                  {w.title} {activeWorkoutId === w.id ? '· Active' : ''}
                </Text>
                <Text style={ui.caption}>
                  {w.entries.length} exercises ·{' '}
                  {w.source === 'ai' ? 'AI assisted' : 'Built by you'}
                </Text>
                <View style={ui.row}>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      onActivate(w.id);
                      setMessage(`${w.title} is selected. Close the library to start it.`);
                    }}
                  >
                    <Text style={ui.link}>Use {w.title}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      setTitle(`${w.title} copy`.slice(0, 80));
                      setEntries(w.entries.map((e) => ({ ...e })));
                      setSource(w.source);
                      setSection('draft');
                      setMessage('Edit this copy, then save it as a new workout.');
                    }}
                  >
                    <Text style={ui.link}>Copy & edit {w.title}</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => onDelete(w.id)}>
                    <Text style={[ui.link, { color: colors.red }]}>Delete {w.title}</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <Text style={ui.body}>
              Start with a few exercises below. Your saved workouts stay with your fitness data.
            </Text>
          )}
          {activeWorkoutId && (
            <Pressable
              accessibilityRole="button"
              style={ui.secondary}
              onPress={() => onActivate(null)}
            >
              <Text style={ui.secondaryText}>Return to my starter plan</Text>
            </Pressable>
          )}
        </View>
      )}
      {section === 'coach' && (
        <View style={[ui.card, { backgroundColor: colors.softGreen }]}>
          <Text style={ui.eyebrow}>✦ LET YOUR COACH HELP</Text>
          <Text style={ui.body}>
            AI chooses from the exercise database using your equipment, experience, and time. Review
            its suggestion before applying it.
          </Text>
          <TextInput
            accessibilityLabel="AI workout brief"
            style={[ui.input, { minHeight: 75 }]}
            value={brief}
            onChangeText={setBrief}
            maxLength={600}
            multiline
          />
          <Pressable accessibilityRole="button" disabled={busy} style={ui.button} onPress={request}>
            {busy ? (
              <ActivityIndicator color={colors.lime} />
            ) : (
              <Text style={ui.buttonText}>Suggest a workout with AI</Text>
            )}
          </Pressable>
          <Text style={ui.caption}>
            Uses one monthly AI request. The muscle filter below is included; equipment comes from
            your profile.
          </Text>
          {suggestion && (
            <View style={{ gap: 10 }}>
              <Text style={ui.title}>{suggestion.title}</Text>
              <Text style={ui.body}>{suggestion.explanation}</Text>
              <ReportAI source="workout" content={JSON.stringify(suggestion)} />
              {suggestion.entries.map((e) => (
                <Text key={e.exerciseId} style={ui.body}>
                  {EXERCISE_MAP.get(e.exerciseId)?.name} · {e.sets} × {workoutAmount(e)}
                </Text>
              ))}
              <Pressable
                accessibilityRole="button"
                style={ui.secondary}
                onPress={() => {
                  setEntries(suggestion.entries);
                  setTitle(suggestion.title);
                  setSource('ai');
                  setSection('draft');
                  setSuggestion(null);
                  setMessage(
                    'AI suggestion applied to your draft. Review the exercises, then save.',
                  );
                }}
              >
                <Text style={ui.secondaryText}>Replace my draft with this suggestion</Text>
              </Pressable>
            </View>
          )}
        </View>
      )}
      {section === 'draft' && (
        <View style={ui.card}>
          <Text style={ui.title}>Your workout draft · {entries.length}/12</Text>
          <TextInput
            accessibilityLabel="Workout title"
            style={ui.input}
            value={title}
            onChangeText={setTitle}
            maxLength={80}
          />
          {entries.map((e, index) => (
            <View
              key={e.exerciseId}
              style={{ borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 14, gap: 9 }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={[ui.body, { flex: 1, fontWeight: '800' }]}>
                  {index + 1}. {EXERCISE_MAP.get(e.exerciseId)!.name}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${EXERCISE_MAP.get(e.exerciseId)!.name} from draft`}
                  onPress={() => setEntries((current) => current.filter((_, i) => i !== index))}
                >
                  <Text style={ui.link}>Remove</Text>
                </Pressable>
              </View>
              <Text style={ui.caption}>Track this exercise in</Text>
              <View style={ui.row}>
                {(['reps', 'seconds'] as const).map((mode) => (
                  <Pressable
                    key={mode}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: (e.mode ?? 'reps') === mode }}
                    accessibilityLabel={`Track ${EXERCISE_MAP.get(e.exerciseId)!.name} in ${mode}`}
                    style={(e.mode ?? 'reps') === mode ? ui.button : ui.secondary}
                    onPress={() => updateEntry(index, { mode })}
                  >
                    <Text style={(e.mode ?? 'reps') === mode ? ui.buttonText : ui.secondaryText}>
                      {mode === 'seconds' ? 'Seconds' : 'Reps'}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={ui.row}>
                {(
                  [
                    { key: 'sets', label: 'Sets' },
                    { key: 'reps', label: e.mode === 'seconds' ? 'Duration · sec' : 'Reps' },
                    { key: 'restSeconds', label: 'Rest · sec' },
                  ] as const
                ).map((field) => (
                  <View key={field.key} style={{ flex: 1 }}>
                    <Text style={ui.caption}>{field.label}</Text>
                    <TextInput
                      accessibilityLabel={`${EXERCISE_MAP.get(e.exerciseId)!.name} ${field.label}`}
                      style={ui.input}
                      keyboardType="number-pad"
                      value={Number.isNaN(e[field.key]) ? '' : String(e[field.key])}
                      onChangeText={(v) =>
                        updateEntry(index, { [field.key]: v.trim() ? Number(v) : NaN })
                      }
                    />
                  </View>
                ))}
              </View>
              <View style={ui.row}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setDetail(EXERCISE_MAP.get(e.exerciseId)!)}
                >
                  <Text style={ui.link}>View instructions</Text>
                </Pressable>
                {index > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Move ${EXERCISE_MAP.get(e.exerciseId)!.name} earlier`}
                    onPress={() =>
                      setEntries((current) => {
                        const next = [...current];
                        [next[index - 1], next[index]] = [next[index], next[index - 1]];
                        return next;
                      })
                    }
                  >
                    <Text style={ui.link}>Move earlier ↑</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))}
          <Pressable accessibilityRole="button" style={ui.button} onPress={save}>
            <Text style={ui.buttonText}>Save & use workout →</Text>
          </Pressable>
          <Text style={ui.caption}>
            Drafts become persistent when you save. Sets/reps are defaults you can edit, not an
            individualized prescription.
          </Text>
        </View>
      )}
      {RELEASE_FEATURES.newPurchases &&
        workouts.length >= routineLimit &&
        membership === 'free' && (
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={onUpgrade}>
            <Text style={ui.secondaryText}>Explore Coach Plus routine limit</Text>
          </Pressable>
        )}
      {message ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {message}
        </Text>
      ) : null}
      {section === 'browse' && (
        <>
          <TextInput
            accessibilityLabel="Search exercises"
            style={ui.input}
            placeholderTextColor={colors.muted}
            placeholder="Search name, muscle, or equipment…"
            value={query}
            onChangeText={setQuery}
          />
          {!personalized && filters(MUSCLES, muscle, setMuscle, 'Muscle group')}
          {!personalized && filters(EQUIPMENT, equipment, setEquipment, 'Equipment')}
          <Text style={ui.caption}>
            {filtered.length} matches · Tap a name for photos and instructions
          </Text>
        </>
      )}
    </View>
  );
  return (
    <Modal
      visible={visible}
      onRequestClose={onClose}
      animationType="slide"
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={ui.safe}>
        <FlatList
          data={section === 'browse' ? filtered : []}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          initialNumToRender={8}
          maxToRenderPerBatch={8}
          windowSize={7}
          contentContainerStyle={{
            width: '100%',
            maxWidth: 800,
            alignSelf: 'center',
            padding: 22,
            paddingBottom: 60,
          }}
          ListHeaderComponent={header}
          ListEmptyComponent={
            section === 'browse' ? (
              <Text style={ui.body}>
                {personalized ? 'No matches for your equipment and experience. Check your training preferences in Profile or browse all exercises.' : 'No matching exercises. Try another name or clear a filter.'}
              </Text>
            ) : undefined
          }
          renderItem={({ item }) => (
            <View
              style={[
                ui.card,
                { flexDirection: 'row', alignItems: 'center', padding: 12, gap: 12 },
              ]}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`View ${item.name}`}
                onPress={() => setDetail(item)}
                style={{ flexDirection: 'row', flex: 1, gap: 12, alignItems: 'center' }}
              >
                <Image
                  source={{ uri: exerciseImage(item.images[0]) }}
                  style={{ width: 64, height: 74, borderRadius: 10, backgroundColor: colors.softGreen }}
                  contentFit="contain"
                  cachePolicy="memory-disk"
                  accessibilityLabel={`${item.name} preview`}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[ui.body, { fontWeight: '800', color: colors.ink }]}>
                    {item.name}
                  </Text>
                  <Text style={ui.caption}>
                    {item.primaryMuscles.join(', ')} · {item.equipment ?? 'unspecified'}
                  </Text>
                  <Text style={ui.caption}>
                    {item.level} · {item.images.length} photos
                  </Text>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add ${item.name}`}
                disabled={entries.some((e) => e.exerciseId === item.id)}
                onPress={() => add(item.id)}
                style={[ui.secondary, { minWidth: 48 }]}
              >
                <Text style={ui.secondaryText}>
                  {entries.some((e) => e.exerciseId === item.id) ? '✓' : '+'}
                </Text>
              </Pressable>
            </View>
          )}
        />
        <ExerciseDetail
          exercise={detail}
          onClose={() => setDetail(null)}
          selected={entries.some((e) => e.exerciseId === detail?.id)}
          onAdd={() => {
            if (detail) add(detail.id);
            setDetail(null);
          }}
        />
      </SafeAreaView>
    </Modal>
  );
}
