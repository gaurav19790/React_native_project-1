import { useMemo, useState } from 'react';
import { randomUUID } from 'expo-crypto';
import { activeSession, finishWorkout, startWorkout, type WorkoutSession } from '../workout-session';
import type { AppState } from '../../../data/default-profile';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import { EXERCISES, searchExercises } from '../exercises';
import { describeTrainingSet, trainingTotals, type TrainingLog } from '../training-log';
import type { Exercise } from '../planner';
import { themed, useTheme } from '../../../shared/ui/theme';
import { useHistoryAccess } from '../../progress/use-history-access';

type Props = {
  today: string;
  logs: TrainingLog[];
  sessions: WorkoutSession[];
  onChange: (update: (state: AppState) => AppState) => Promise<void>;
  onLog: (exercise: Exercise) => void;
  onClose: () => void;
};

function DayTotals({ logs }: { logs: TrainingLog[] }) {
  const s = useStyles();
  const t = trainingTotals(logs);
  const stats = [
    [t.workingSets, 'Work sets'], [t.reps, 'Reps'],
    ...(t.seconds ? [[t.seconds, 'Seconds']] : []), [t.volumeKg, 'Volume (kg)'],
  ];
  return (
    <View style={s.summary}>
      <View style={s.between}>
        <Text style={s.kicker}>WORKING TOTALS</Text>
        <Text style={s.small}>{t.warmupSets} warm-up {t.warmupSets === 1 ? 'set' : 'sets'}</Text>
      </View>
      <View style={s.stats}>
        {stats.map(([value, label]) => (
          <View key={label} style={s.stat}>
            <Text style={s.number}>{value.toLocaleString()}</Text>
            <Text style={s.small}>{label}</Text>
          </View>
        ))}
      </View>
      <Text style={s.small}>Volume sums added weight × reps. It excludes warm-ups, body weight and timed holds.</Text>
    </View>
  );
}

export default function WorkoutDiary({ today, logs:allLogs, sessions:allSessions, onChange, onLog, onClose }: Props) {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const access=useHistoryAccess(today,[...allLogs.map(log=>log.date),...allSessions.map(session=>session.date)]);
  const logs=useMemo(()=>allLogs.filter(log=>log.date>=access.start&&log.date<=today),[allLogs,access.start,today]);
  const sessions=useMemo(()=>allSessions.filter(session=>session.date>=access.start&&session.date<=today),[allSessions,access.start,today]);
  const [selected, setSelected] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [limit, setLimit] = useState(15);
  const [view, setView] = useState<string | undefined>();
  const [finishing, setFinishing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const days = useMemo(() => {
    const dates = new Set([...logs.map(log => log.date), ...sessions.map(s => s.date)]);
    return [today, ...[...dates].filter(date => date < today).sort().reverse()];
  }, [logs, sessions, today]);
  const date = selected && days.includes(selected) ? selected : today;
  const dayLogs = logs.filter(l => l.date === date);
  const daySessions = sessions.filter(s => s.date === date);
  const active = activeSession(sessions, date);
  const session = daySessions.find(s => s.id === view) ?? (view === 'quick' ? undefined : active ?? daySessions[0]);
  const entries = dayLogs.filter(l => l.workoutSessionId === session?.id ||
    (!session && !daySessions.some(item => item.id === l.workoutSessionId)));
  const editable = date === today && !session?.finishedAt && (!active || active.id === session?.id);
  const quickLogs = dayLogs.some(l => !daySessions.some(item => item.id === l.workoutSessionId));
  const changeSession = async (effort?: WorkoutSession['effort']) => {
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      const now = new Date();
      const id = active?.id ?? randomUUID();
      await onChange(state => active ? finishWorkout(state, id, effort, now) : startWorkout(state, id, now));
      setFinishing(false);
      setView(undefined);
    } catch {
      setError('Could not save the session. Check your storage and try again.');
    } finally {
      setSaving(false);
    }
  };
  const matches = useMemo(() => searchExercises(EXERCISES, search), [search]);
  const begin = (exerciseId: string, name: string, mode?: TrainingLog['mode']) => {
    const last = logs.find(l => l.exerciseId === exerciseId);
    const timed = (mode ?? last?.mode) ? (mode ?? last?.mode) === 'seconds' : /plank|hold|wall sit/i.test(name);
    onLog({ exerciseId, name, sets: 1, reps: timed ? 'seconds' : 'reps', rest: '90 sec' });
  };
  const back = () => {
    if (saving) return;
    if (finishing) setFinishing(false);
    else if (adding) setAdding(false);
    else onClose();
  };
  return (
    <Modal visible presentationStyle="fullScreen" animationType="slide" onRequestClose={back}>
      <SafeAreaView style={ui.safe}>
        <View style={s.wrap}>
          <View style={s.between}>
            <Text style={[ui.title, { flex: 1 }]}>{adding ? 'Log an exercise' : 'Workout diary'}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={adding ? 'Back to diary' : 'Close workout diary'} onPress={back} style={s.action}>
              <Text style={ui.link}>{adding ? 'Back' : 'Done'}</Text>
            </Pressable>
          </View>
          {adding ? (
            <>
              <TextInput accessibilityLabel="Find exercise to log" style={[ui.input, s.input]} autoFocus
                value={search} placeholderTextColor={colors.muted} placeholder="Exercise, muscle or equipment"
                onChangeText={text => { setSearch(text); setLimit(15); }} />
              <Text style={s.secondary}>Log a set for today without changing your routine.</Text>
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.list}>
                {matches.slice(0, limit).map(e => (
                  <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`Log today: ${e.name}`}
                    onPress={() => begin(e.id, e.name)} style={[s.between, s.item]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.name}>{e.name}</Text>
                      <Text style={s.secondary}>{e.primaryMuscles.join(', ')} · {e.equipment ?? 'unspecified'}</Text>
                    </View>
                    <Feather name="plus-circle" size={22} color={colors.green} />
                  </Pressable>
                ))}
                {!matches.length && <Text style={ui.body}>No match. Try a muscle or a shorter exercise name.</Text>}
                {matches.length > limit && <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => setLimit(n => n + 20)}><Text style={ui.secondaryText}>More exercises</Text></Pressable>}
              </ScrollView>
            </>
          ) : (
            <>
              {!access.premium&&<Text style={s.secondary}>Free history includes today and the previous 6 days. Older records stay saved for Coach Plus.</Text>}
              <ScrollView horizontal style={{ flexGrow: 0 }} showsHorizontalScrollIndicator={false} contentContainerStyle={s.dates}>
                {days.map(d => (
                  <Pressable key={d} accessibilityRole="button" accessibilityLabel={`Diary for ${d}`}
                    accessibilityState={{ selected: date === d }} style={[ui.chip, date === d && ui.chipActive]}
                    onPress={() => { setSelected(d); setView(undefined); setFinishing(false); }}>
                    <Text style={[ui.chipText, date === d && ui.chipTextActive]}>
                      {d === today ? 'Today' : new Date(d + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
              {!!daySessions.length && (
                <ScrollView horizontal style={{ flexGrow: 0 }} contentContainerStyle={s.dates}>
                  {daySessions.map((item, index) => (
                    <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected: item.id === session?.id }}
                      onPress={() => { setView(item.id); setFinishing(false); }}
                      style={[ui.chip, item.id === session?.id && ui.chipActive]}>
                      <Text style={[ui.chipText, item.id === session?.id && ui.chipTextActive]}>
                        Session {daySessions.length - index} · {item.finishedAt ? 'Done' : 'Open'}
                      </Text>
                    </Pressable>
                  ))}
                  {quickLogs && <Pressable accessibilityRole="button" style={ui.chip} onPress={() => { setView('quick'); setFinishing(false); }}>
                    <Text style={ui.chipText}>Quick logs</Text>
                  </Pressable>}
                </ScrollView>
              )}
              <ScrollView key={session?.id ?? date} contentContainerStyle={s.list}>
                {session && <Text style={s.secondary}>
                  {new Date(session.startedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  {session.finishedAt ? ` · ${Math.round((Date.parse(session.finishedAt) - Date.parse(session.startedAt)) / 60000)} min` : ' · In progress'}
                  {session.effort ? ` · ${session.effort}` : ''}
                </Text>}
                {entries.length ? (
                  <>
                    <DayTotals logs={entries} />
                    <Text style={ui.eyebrow}>{date} · {entries.length} {entries.length === 1 ? 'EXERCISE' : 'EXERCISES'}</Text>
                    {entries.map(entry => (
                      <View key={entry.exerciseId} style={s.item}>
                        <Text style={s.name}>{entry.exerciseName}</Text>
                        {entry.sets.map((set, index) => (
                          <Text key={index} style={ui.body}>{index + 1}. {describeTrainingSet(set, entry.mode, entry.unit)}</Text>
                        ))}
                        {!!entry.notes && <Text style={s.note}>{entry.notes}</Text>}
                        <Pressable accessibilityRole="button" accessibilityLabel={`${editable ? 'Edit' : 'Log today'}: ${entry.exerciseName}`}
                          style={s.action} onPress={() => begin(entry.exerciseId, entry.exerciseName, entry.mode)}>
                          <Text style={ui.link}>{editable ? 'Edit sets' : 'Log this exercise today'} →</Text>
                        </Pressable>
                      </View>
                    ))}
                  </>
                ) : (
                  <View style={s.item}>
                    <Text style={s.name}>Your first set goes here</Text>
                    <Text style={ui.body}>Choose an exercise below, or use Log sets in your plan. You can record just one set and come back for more.</Text>
                  </View>
                )}
              </ScrollView>
              {!!error && <Text accessibilityRole="alert" style={ui.message}>{error}</Text>}
              {finishing && active ? (
                <View style={s.item}>
                  <Text style={s.name}>How did this workout feel?</Text>
                  <View style={ui.row}>
                    {(['Easy', 'Moderate', 'Hard'] as const).map(effort => (
                      <Pressable key={effort} accessibilityRole="button" disabled={saving} style={ui.chip} onPress={() => void changeSession(effort)}>
                        <Text style={ui.chipText}>{effort}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <Pressable accessibilityRole="button" disabled={saving} onPress={() => void changeSession()}>
                    <Text style={ui.link}>Finish without feedback</Text>
                  </Pressable>
                </View>
              ) : <>
              {(!active || active.id === session?.id) && (date === today || active) && <Pressable accessibilityRole="button" disabled={saving} style={ui.secondary}
                onPress={() => active && dayLogs.some(l => l.workoutSessionId === active.id) ? setFinishing(true) : void changeSession()}>
                <Text style={ui.secondaryText}>{active ? 'Finish session' : 'Start new session'}</Text>
              </Pressable>}
              <Pressable accessibilityRole="button" disabled={saving} style={ui.button} onPress={() => setAdding(true)}>
                <Text style={ui.buttonText}>+ Log an exercise today</Text>
              </Pressable>
              </>}
            </>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = themed(colors => StyleSheet.create({
  wrap: { flex: 1, width: '100%', maxWidth: 650, alignSelf: 'center', paddingHorizontal: 18, paddingBottom: 14, gap: 10 },
  between: { flexDirection: 'row', gap: 10, alignItems: 'center', justifyContent: 'space-between' },
  list: { gap: 12, paddingVertical: 6 },
  dates: { gap: 8, alignItems: 'center', minHeight: 48 },
  summary: { backgroundColor: colors.hero, padding: 18, borderRadius: 22, gap: 16 },
  kicker: { fontWeight: '800', fontSize: 11, color: colors.lime, letterSpacing: 1.1 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  stat: { flexGrow: 1, minWidth: 58, gap: 3 },
  number: { color: colors.onHero, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'] },
  small: { color: colors.heroMuted, fontSize: 12, lineHeight: 17 },
  item: { borderRadius: 18, padding: 16, backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1, gap: 6 },
  name: { fontSize: 16, fontWeight: '800', color: colors.ink },
  secondary: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  note: { padding: 10, borderRadius: 10, color: colors.muted, backgroundColor: colors.softGreen, lineHeight: 20 },
  action: { minHeight: 44, minWidth: 54, alignItems: 'center', justifyContent: 'center' },
  input: { backgroundColor: colors.surface },
}));
