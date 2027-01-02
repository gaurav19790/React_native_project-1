import { useEffect, useRef, useState } from 'react';
import storage from '../../../services/storage/device-storage';
import {
  KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Feather from '@expo/vector-icons/Feather';
import type { Exercise } from '../planner';
import { getLocalDateKey } from '../../../data/default-profile';
import {
  describeTrainingSet, displayLoad, exerciseBests, parseLoad, summarizeTraining,
  trainingLogSchema, type TrainingLog, type WeightUnit,
} from '../training-log';
import { useTheme, themed } from '../../../shared/ui/theme';
import { ExerciseGuide } from './exercise-detail';
import RestTimer from './rest-timer';
import PlateCalculator from './plate-calculator';
import { EXERCISE_MAP } from '../exercises';
import { nextRepTarget, progressionHint, type WorkoutSession } from '../workout-session';
import { trainingKey } from '../training-log';

type Row = {
  completedAt?: string;
  weight: string;
  // Keep the exact stored value across display-unit changes until the user edits it.
  originalKg?: number;
  amount: string;
  rir: string;
  kind: 'working' | 'warmup';
};
type Props = {
  exercise: Exercise;
  onSwap?: () => void;
  logs: TrainingLog[];
  sessions: WorkoutSession[];
  onSave: (log: TrainingLog, original?: string) => Promise<void>;
  onDelete: (log: TrainingLog) => Promise<void>;
  onClose: () => void;
};

const emptyRow = (): Row => ({ weight: '', amount: '', rir: '', kind: 'working' });
const fromLog = (entry: TrainingLog, unit: WeightUnit, keepTimes = false): Row[] => entry.sets.map(set => ({
  completedAt: keepTimes ? set.completedAt : undefined,
  weight: String(displayLoad(set.weightKg, unit)),
  originalKg: set.weightKg,
  amount: String(set.amount),
  rir: set.rir === null ? '' : String(set.rir),
  kind: set.kind ?? 'working',
}));
const whole = (text: string) => /^\d+$/.test(text.trim()) ? Number(text) : NaN;
const hasInput = (row: Row) => Boolean(row.weight.trim() || row.amount.trim() || row.rir.trim());
const countLabel = (count: number) => `${count} working ${count === 1 ? 'set' : 'sets'}`;

function PastSession({ log, unit }: { log: TrainingLog; unit: WeightUnit }) {
  const { ui } = useTheme();
  const s = useStyles();
  const totals = summarizeTraining(log);
  return (
    <View style={s.panel}>
      <Text style={ui.eyebrow}>{log.date}</Text>
      <Text style={s.name}>{countLabel(totals.workingSets)} · {totals.warmupSets} warm-up · {totals.totalAmount} {log.mode === 'seconds' ? 'sec' : 'reps'}</Text>
      {totals.externalVolumeKg !== null && <Text style={s.hint}>Added weight × reps · {totals.externalVolumeKg} kg</Text>}
      {log.sets.map((set, i) => <Text key={i} style={ui.body}>{i + 1}. {describeTrainingSet(set, log.mode, unit)}</Text>)}
      {!!log.notes && <Text style={s.hint}>{log.notes}</Text>}
    </View>
  );
}

export default function WorkingSetLog({ exercise, logs, sessions, onSave, onDelete, onClose, onSwap }: Props) {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const [guideOpen, setGuideOpen] = useState(false);
  const [layout, setLayout] = useState<'guided' | 'compact'>('guided');
  const choseLayout = useRef(false);
  useEffect(() => {
    let active = true;
    void storage.getItem('gymcoach:set-log-layout:v1').then(value => {
      if (active && !choseLayout.current && (value === 'guided' || value === 'compact')) setLayout(value);
    }).catch(() => {});
    return () => { active = false; };
  }, []);
  const chooseLayout = (value: 'guided' | 'compact') => {
    choseLayout.current = true; setLayout(value);
    void storage.setItem('gymcoach:set-log-layout:v1', value).catch(() => {});
  };
  const catalog = EXERCISE_MAP.get(exercise.exerciseId ?? '');
  const [date] = useState(() => getLocalDateKey());
  const [workoutSessionId] = useState(() => sessions.find(s => s.date === date && !s.finishedAt)?.id);
  const exerciseId = exercise.exerciseId ?? `name:${exercise.name}`;
  const history = logs.filter(log => log.exerciseId === exerciseId && log.date <= date)
    .sort((a, b) => b.date.localeCompare(a.date));
  const [existing] = useState(() => history.find(log => log.date === date && log.workoutSessionId === workoutSessionId));
  const previous = history.find(log => log.date < date || log.workoutSessionId !== workoutSessionId);
  const plannedMode = /sec|hold|min/i.test(exercise.reps) ? 'seconds' : 'reps';
  const [mode, setMode] = useState<TrainingLog['mode']>(existing?.mode ?? plannedMode);
  const lastEffort = sessions.find(s => s.id === previous?.workoutSessionId)?.effort;
  const hint = previous?.mode === mode ? progressionHint(previous, lastEffort) : null;
  const target = mode === 'reps' && !existing ? nextRepTarget(history, sessions, exerciseId, date) : null;
  const [unit, setUnit] = useState<WeightUnit>(existing?.unit ?? previous?.unit ?? 'kg');
  const [rows, setRows] = useState<Row[]>(() => existing
    ? fromLog(existing, unit, true)
    : Array.from({ length: Math.min(10, Math.max(1, exercise.sets)) }, emptyRow));
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState<'discard' | 'delete' | 'replace' | null>(null);
  const [dirty, setDirty] = useState(false);
  const [tips, setTips] = useState(false);
  const [plateRow, setPlateRow] = useState<number | null>(null);
  const barbell = EXERCISE_MAP.get(exerciseId)?.equipment === 'barbell';
  const saveLock = useRef(false);
  const best = exerciseBests(history, exerciseId, mode);
  const changeRows = (next: Row[]) => {
    setPlateRow(null);
    setDirty(true);
    setRows(next);
    setError('');
  };
  const update = (index: number, patch: Partial<Row>) => {
    changeRows(rows.map((row, i) => i === index ? { ...row, ...patch } : row));
  };
  const load = (row: Row) => row.originalKg ?? parseLoad(row.weight, unit);
  const switchUnits = () => {
    const next = unit === 'kg' ? 'lb' : 'kg';
    if (rows.some(row => !Number.isFinite(load(row)) || load(row) > 1000)) {
      setError('Check the weight before switching units.');
      return;
    }
    setRows(rows.map(row => row.weight.trim() ? {
      ...row, weight: String(displayLoad(load(row), next)), originalKg: load(row),
    } : row));
    setUnit(next);
    setPlateRow(null);
    setError('');
  };
  const close = () => {
    if (saveLock.current) return;
    if (confirm) setConfirm(null);
    else if (dirty) setConfirm('discard');
    else onClose();
  };
  const copyPrevious = () => {
    if (previous && previous.mode === mode) changeRows(fromLog(previous, unit));
    setConfirm(null);
  };
  const save = async (deleting = false) => {
    if (saveLock.current) return;
    // A planned set is a suggestion. Only populated rows belong in the diary.
    const timestamp = new Date().toISOString();
    const sets = rows.filter(hasInput).map(row => ({
      completedAt: row.completedAt ?? timestamp,
      weightKg: load(row), amount: whole(row.amount), kind: row.kind,
      rir: mode === 'reps' && row.rir.trim() ? whole(row.rir) : null,
    }));
    const result = trainingLogSchema.safeParse({
      exerciseId, exerciseName: exercise.name, date, mode, unit, notes, sets, workoutSessionId,
      updatedAt: timestamp,
    });
    if (!deleting && !result.success) {
      setError(`Complete every set you started. Enter ${mode === 'seconds' ? '1–3600 seconds' : '1–100 reps and optional reserve 0–5'}. Weight is optional (0–${unit === 'kg' ? '1000 kg' : '2204.622 lb'}).`);
      return;
    }
    saveLock.current = true;
    setSaving(true);
    setConfirm(null);
    try {
      if (deleting && existing) await onDelete(existing);
      else if (result.success) await onSave(result.data, existing?.updatedAt);
      onClose();
    } catch (error) {
      setError(error instanceof Error && /log changed|diary is full|workout is no longer/.test(error.message)
        ? error.message : 'Could not save on this device. Your entries are still here. Try again.');
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  };
  const amountLabel = mode === 'reps' ? 'reps' : 'seconds';
  return (
    <Modal visible animationType="slide" onRequestClose={close} presentationStyle="fullScreen">
      <SafeAreaView style={ui.safe}>
        <KeyboardAvoidingView style={s.wrap} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={s.line}>
            <View style={{ flex: 1 }}>
              <Text style={ui.eyebrow}>SET LOG  /  {date}</Text>
              <Text style={ui.title}>{exercise.name}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Close set log" disabled={saving} style={s.action} onPress={close}>
              <Feather name="x" size={24} color={colors.ink} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.content}>
            <View style={s.line} accessibilityLabel="Set logging view">
              {(['guided', 'compact'] as const).map(value => <Pressable key={value} accessibilityRole="button"
                accessibilityState={{ selected: layout === value }} onPress={() => chooseLayout(value)}
                style={layout === value ? ui.button : ui.secondary}>
                <Text style={layout === value ? ui.buttonText : ui.secondaryText}>{value === 'guided' ? 'Guided view' : 'Compact log'}</Text>
              </Pressable>)}
            </View>
            {catalog && (
              <View style={s.line}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: guideOpen }}
                  style={s.chip} onPress={() => setGuideOpen(!guideOpen)}>
                  <Text style={ui.chipText}>{guideOpen ? 'Hide guide' : 'Guide & photos'}</Text>
                </Pressable>
                {onSwap && (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Swap ${exercise.name}`}
                    disabled={dirty || saving} style={[s.chip, dirty && { opacity: 0.5 }]} onPress={onSwap}>
                    <Text style={ui.chipText}>Swap exercise</Text>
                  </Pressable>
                )}
              </View>
            )}
            {onSwap && dirty && <Text style={s.hint}>Save or discard your edits before swapping.</Text>}
            {catalog && guideOpen && <ExerciseGuide exercise={catalog} />}
            <View style={s.line}>
              <Pressable accessibilityRole="button" accessibilityLabel="How to log sets" accessibilityState={{ expanded: tips }} onPress={() => setTips(!tips)} style={s.action}>
                <Text style={ui.link}>How to log</Text>
              </Pressable>
              <View style={{ flex: 1 }} />
              {!existing && (
                <Pressable accessibilityRole="button" accessibilityLabel="Switch reps and seconds"
                  disabled={saving || rows.some(hasInput)} style={s.chip}
                  onPress={() => { setMode(mode === 'reps' ? 'seconds' : 'reps'); setError(''); }}>
                  <Text style={ui.chipText}>{mode === 'reps' ? 'Reps' : 'Seconds'}{!rows.some(hasInput) && ' ↕'}</Text>
                </Pressable>
              )}
              <Pressable accessibilityRole="button" accessibilityLabel={`Switch weight to ${unit === 'kg' ? 'lb' : 'kg'}`} disabled={saving} style={s.chip} onPress={switchUnits}>
                <Text style={ui.chipText}>{unit === 'kg' ? 'kg → lb' : 'lb → kg'}</Text>
              </Pressable>
            </View>
            <Text style={s.hint}>Enter one set to start. Leave unused rows blank. Use 0 for bodyweight.</Text>
            {tips && <Text style={ui.body}>
              Record the total added weight, including both dumbbells if using two. Tap Working to mark a warm-up. Warm-ups stay in history and are excluded from working totals.
              {mode === 'reps' ? ' Reserve means how many more controlled reps you could have done. Leave it blank if unsure.' : ' Enter the time in seconds for each hold.'}
            </Text>}
            {existing && existing.mode !== plannedMode && <Text style={s.hint}>
              Today’s saved sets use {mode === 'seconds' ? 'seconds' : 'repetitions'}. The saved unit stays the same when the plan changes.
            </Text>}
            {previous && <View style={s.previous}>
              <Text style={s.name}>Previous session · {previous.date}</Text>
              {target && !rows.some(hasInput) ? (
                <Pressable accessibilityRole="button" disabled={saving} style={ui.secondary}
                  onPress={() => update(0, { amount: String(target.reps), weight: String(displayLoad(target.kg, unit)), originalKg: target.kg })}>
                  <Text style={ui.secondaryText}>Try {target.reps} reps at {displayLoad(target.kg, unit)} {unit}</Text>
                  <Text style={ui.caption}>{target.reason}. Tap to fill set 1 and adjust it as needed.</Text>
                </Pressable>
              ) : !!hint && <Text style={ui.body}>{hint}</Text>}
              {!!previous.notes && <Text style={ui.body}>{previous.notes}</Text>}
              {previous.mode === mode && <Pressable accessibilityRole="button" disabled={saving} onPress={() => rows.some(hasInput) ? setConfirm('replace') : copyPrevious()}>
                <Text style={ui.link}>Copy previous session</Text>
              </Pressable>}
            </View>}
            {rows.map((row, index) => (
              <View key={index} style={layout === 'compact' ? s.compactRow : s.panel}>
                <View style={s.line}>
                  <Text style={s.name}>Set {index + 1}</Text>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Set ${index + 1} type: ${row.kind === 'warmup' ? 'warm-up' : 'working'}`}
                    disabled={saving} style={[s.type, row.kind === 'warmup' && { backgroundColor: colors.warningBg }]}
                    onPress={() => update(index, { kind: row.kind === 'warmup' ? 'working' : 'warmup' })}>
                    <Text style={ui.chipText}>{row.kind === 'warmup' ? 'Warm-up' : 'Working'} ↕</Text>
                  </Pressable>
                  <View style={{ flex: 1 }} />
                  {rows.length > 1 && <Pressable accessibilityRole="button" accessibilityLabel={`Remove set ${index + 1}`} style={s.action}
                    disabled={saving} onPress={() => changeRows(rows.filter((_, i) => i !== index))}>
                    <Feather name="minus-circle" size={20} color={colors.muted} />
                  </Pressable>}
                </View>
                {previous?.mode === mode && previous.sets[index] && (
                  <Pressable accessibilityRole="button" disabled={saving || hasInput(row)}
                    accessibilityLabel={`Use previous set ${index + 1}`}
                    onPress={() => update(index, { ...fromLog(previous, unit)[index], rir: '' })}>
                    <Text style={s.hint}>Last time · {describeTrainingSet(previous.sets[index], mode, unit)}</Text>
                    {!hasInput(row) && <Text style={ui.link}>Use previous set</Text>}
                  </Pressable>
                )}
                <View style={s.line}>
                  <View style={s.field}>
                    <Text style={s.hint}>Weight · {unit}</Text>
                    <TextInput accessibilityLabel={`Set ${index + 1} weight ${unit}`} style={s.input} keyboardType="decimal-pad"
                      placeholder="0" placeholderTextColor={colors.muted} value={row.weight} editable={!saving}
                      onChangeText={weight => update(index, { weight, originalKg: undefined })} />
                  </View>
                  <View style={s.field}>
                    <Text style={s.hint}>{mode === 'reps' ? 'Reps' : 'Hold · sec'}</Text>
                    <TextInput accessibilityLabel={`Set ${index + 1} ${amountLabel}`} style={s.input} keyboardType="number-pad"
                      value={row.amount} editable={!saving} placeholder="—" placeholderTextColor={colors.muted} onChangeText={amount => update(index, { amount })} />
                  </View>
                  {mode === 'reps' && layout === 'guided' && <View style={s.field}>
                    <Text style={s.hint}>Reserve · 0–5</Text>
                    <TextInput accessibilityLabel={`Set ${index + 1} reps in reserve`} style={s.input} keyboardType="number-pad"
                      value={row.rir} editable={!saving} placeholder="—" placeholderTextColor={colors.muted} onChangeText={rir => update(index, { rir })} />
                  </View>}
                </View>
                {barbell && layout === 'guided' && <Pressable accessibilityRole="button" disabled={saving}
                  accessibilityLabel={`Plate calculator for set ${index + 1}`}
                  accessibilityState={{ expanded: plateRow === index }}
                  onPress={() => setPlateRow(plateRow === index ? null : index)}>
                  <Text style={ui.link}>{plateRow === index ? 'Hide plates' : 'Calculate plates'}</Text>
                </Pressable>}
                {layout === 'guided' && plateRow === index && <PlateCalculator unit={unit} weight={row.weight}
                  onApply={weight => update(index, { weight, originalKg: undefined })} />}
                {index > 0 && !hasInput(row) && !!rows[index - 1].amount && (
                  <Pressable accessibilityRole="button" disabled={saving} onPress={() => update(index, { ...rows[index - 1], completedAt: undefined, kind: row.kind, rir: '' })}>
                    <Text style={ui.link}>Repeat set {index}</Text>
                  </Pressable>
                )}
              </View>
            ))}
            {rows.length < 10 && <Pressable accessibilityRole="button" style={ui.secondary} disabled={saving} onPress={() => changeRows([...rows, emptyRow()])}>
              <Text style={ui.secondaryText}>Add working set</Text>
            </Pressable>}
            <RestTimer guidance={exercise.rest} />
            <Text style={s.name}>Session notes · optional</Text>
            <TextInput accessibilityLabel="Exercise session notes" style={[ui.input, { backgroundColor: colors.surface, minHeight: 80, textAlignVertical: 'top' }]}
              multiline maxLength={500} placeholderTextColor={colors.muted} placeholder="Equipment, tempo or how the session felt" value={notes}
              onChangeText={value => { setDirty(true); setNotes(value); }} editable={!saving} />
            <Text style={s.hint}>{notes.length}/500 · Saved with this exercise and date</Text>
            {best && <View style={s.best}>
              <Text style={[ui.eyebrow, { color: colors.lime }]}>PERSONAL BEST · WORKING SETS</Text>
              <Text style={[s.name, { color: colors.onHero }]}>
                {best.heaviest.weightKg > 0
                  ? `Heaviest · ${displayLoad(best.heaviest.weightKg, unit)} ${unit} × ${best.heaviest.amount} ${amountLabel}`
                  : `Best set · ${best.longest} ${amountLabel}`}
              </Text>
            </View>}
            {!!history.length && <Text style={s.name}>Recent training</Text>}
            {history.slice(0, 8).map(log => <PastSession key={trainingKey(log)} log={log} unit={unit} />)}
            {existing && <Pressable accessibilityRole="button" style={ui.secondary} disabled={saving} onPress={() => setConfirm('delete')}>
              <Text style={s.danger}>{date === getLocalDateKey() ? 'Delete today’s set log' : `Delete set log for ${date}`}</Text>
            </Pressable>}
          </ScrollView>
          {error ? <Text accessibilityRole="alert" style={ui.message}>{error}</Text> : null}
          {confirm ? (
            <View style={s.panel}>
              <Text style={s.name}>{confirm === 'delete' ? `Delete this exercise log for ${date}?` : confirm === 'discard' ? 'Discard unsaved changes?' : 'Replace these sets with the previous session?'}</Text>
              <View style={s.line}>
                <Pressable style={[s.action, { flex: 1 }]} accessibilityRole="button" onPress={() => setConfirm(null)}><Text style={ui.link}>Cancel</Text></Pressable>
                <Pressable style={[s.action, { flex: 1 }]} accessibilityRole="button" onPress={() => {
                  if (confirm === 'discard') onClose();
                  else if (confirm === 'replace') copyPrevious();
                  else void save(true);
                }}><Text style={s.danger}>{confirm === 'delete' ? 'Confirm delete' : confirm === 'discard' ? 'Discard changes' : 'Replace sets'}</Text></Pressable>
              </View>
            </View>
          ) : (
            <Pressable accessibilityRole="button" style={ui.button} disabled={saving} onPress={() => void save()}>
              <Text style={ui.buttonText}>{saving ? 'Saving sets…' : 'Save working sets'}</Text>
            </Pressable>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const useStyles = themed((colors, ui) => StyleSheet.create({
  wrap: { flex: 1, padding: 14, gap: 8, width: '100%', maxWidth: 650, alignSelf: 'center' },
  content: { gap: 10, paddingBottom: 16 },
  panel: { borderWidth: 1, borderColor: colors.line, backgroundColor: colors.surface, padding: 12, borderRadius: 18, gap: 7 },
  compactRow: { borderBottomWidth: 1, borderColor: colors.line, paddingVertical: 6, gap: 4 },
  previous: { padding: 14, gap: 4, backgroundColor: colors.softGreen, borderRadius: 16 },
  best: { padding: 16, backgroundColor: colors.hero, gap: 8, borderRadius: 18 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  field: { flex: 1, minWidth: 72, gap: 4 },
  input: { ...ui.input, padding: 8, textAlign: 'center', fontWeight: '700', fontSize: 17, fontVariant: ['tabular-nums'] },
  name: { color: colors.ink, fontWeight: '800', fontSize: 15 },
  danger: { color: colors.red, fontSize: 14, fontWeight: '700' },
  hint: { color: colors.muted, lineHeight: 17, fontSize: 12 },
  action: { minWidth: 44, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  type: { paddingHorizontal: 12, minHeight: 44, justifyContent: 'center', borderRadius: 15, backgroundColor: colors.softGreen },
  chip: { paddingHorizontal: 10, minHeight: 44, justifyContent: 'center', backgroundColor: colors.softGreen, borderRadius: 14 },
}));
