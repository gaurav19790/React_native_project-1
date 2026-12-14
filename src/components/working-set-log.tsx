import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { Exercise } from '../lib/planner';
import { getLocalDateKey } from '../data/default-profile';
import { describeTrainingSet, trainingLogSchema, type TrainingLog } from '../lib/training-log';
import { ui } from './ui';
import RestTimer from './rest-timer';

type Row = { weight: string; amount: string; rir: string };
export default function WorkingSetLog({
  exercise,
  logs,
  onSave,
  onDelete,
  onClose,
}: {
  exercise: Exercise;
  logs: TrainingLog[];
  onSave: (log: TrainingLog) => void;
  onDelete: (exerciseId: string, date: string) => void;
  onClose: () => void;
}) {
  const date = getLocalDateKey();
  const exerciseId = exercise.exerciseId ?? `name:${exercise.name}`;
  const history = logs
    .filter((log) => log.exerciseId === exerciseId)
    .sort((a, b) => b.date.localeCompare(a.date));
  const existing = history.find((log) => log.date === date);
  const previous = history.find((log) => log.date < date);
  const plannedMode = /sec|hold|min/i.test(exercise.reps) ? 'seconds' : 'reps';
  const mode = existing?.mode ?? plannedMode;
  const [rows, setRows] = useState<Row[]>(
    () =>
      existing?.sets.map((set) => ({
        weight: String(set.weightKg),
        amount: String(set.amount),
        rir: set.rir === null ? '' : String(set.rir),
      })) ??
      Array.from({ length: Math.min(10, exercise.sets) }, () => ({
        weight: '',
        amount: '',
        rir: '',
      })),
  );
  const [error, setError] = useState('');
  const update = (index: number, key: keyof Row, text: string) => {
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [key]: text } : row)));
    setError('');
  };
  const save = () => {
    const result = trainingLogSchema.safeParse({
      exerciseId,
      exerciseName: exercise.name,
      date,
      mode,
      sets: rows.map((row) => ({
        weightKg: row.weight.trim() ? Number(row.weight.replace(',', '.')) : 0,
        amount: row.amount.trim() ? Number(row.amount) : NaN,
        rir: row.rir.trim() ? Number(row.rir) : null,
      })),
      updatedAt: new Date().toISOString(),
    });
    if (!result.success) {
      setError(
        `Complete every set: weight 0–1000 kg, ${mode === 'seconds' ? 'duration 1–3600 seconds' : '1–100 reps'}, and optional reserve 0–5.`,
      );
      return;
    }
    onSave(result.data);
    onClose();
  };
  return (
    <Modal visible animationType="slide" onRequestClose={onClose} presentationStyle="fullScreen">
      <SafeAreaView style={ui.safe}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              padding: 24,
              gap: 18,
              maxWidth: 650,
              width: '100%',
              alignSelf: 'center',
            }}
          >
            <View style={ui.row}>
              <Text style={[ui.title, { flex: 1 }]}>Log working sets</Text>
              <Pressable accessibilityRole="button" onPress={onClose}>
                <Text style={ui.link}>Close set log</Text>
              </Pressable>
            </View>
            <Text style={ui.subtitle}>{exercise.name}</Text>
            <Text style={ui.caption}>
              Today · {date}. Save the sets you actually performed. Reopening updates today’s entry.
              Earlier dates stay in your history.
            </Text>
            <Text style={ui.body}>
              Enter the total external load in kg. Use 0 for unloaded/bodyweight movements; record
              dumbbell loads consistently.{' '}
              {mode === 'reps'
                ? 'Reps in reserve means how many more controlled reps you think you could perform; leave blank if unsure.'
                : 'Record the hold duration in seconds. Leave repetitions in reserve blank for timed sets.'}
            </Text>
            {previous && (
              <View style={ui.card}>
                <Text style={ui.label}>Previous session · {previous.date}</Text>
                {previous.sets.map((set, i) => (
                  <Text key={i} style={ui.caption}>
                    {i + 1}. {describeTrainingSet(set, previous.mode)}
                  </Text>
                ))}
                {previous.mode === mode && (
                  <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => {
                    setRows(previous.sets.map((set) => ({
                      weight: String(set.weightKg), amount: String(set.amount),
                      rir: set.rir === null ? '' : String(set.rir),
                    })));
                    setError('');
                  }}>
                    <Text style={ui.secondaryText}>Copy previous session</Text>
                  </Pressable>
                )}
              </View>
            )}
            {existing && existing.mode !== plannedMode && <Text style={ui.caption}>
              Today’s saved sets use {mode === 'seconds' ? 'seconds' : 'repetitions'}. To switch units, delete today’s entry before starting a new log. Existing values are never converted automatically.
            </Text>}
            <RestTimer guidance={exercise.rest} />
            <Text style={ui.label}>Today’s working sets</Text>
            {rows.map((row, index) => (
              <View key={index} style={ui.card}>
                <View style={ui.row}>
                  <Text style={[ui.label, { flex: 1 }]}>Set {index + 1}</Text>
                  {rows.length > 1 && (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove set ${index + 1}`}
                      onPress={() => setRows((current) => current.filter((_, i) => i !== index))}
                    >
                      <Text style={ui.link}>Remove</Text>
                    </Pressable>
                  )}
                </View>
                <View style={ui.row}>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.caption}>Weight · kg</Text>
                    <TextInput
                      accessibilityLabel={`Set ${index + 1} weight kg`}
                      style={ui.input}
                      keyboardType="decimal-pad"
                      placeholder="0"
                      value={row.weight}
                      onChangeText={(value) => update(index, 'weight', value)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={ui.caption}>{mode === 'seconds' ? 'Hold · sec' : 'Reps'}</Text>
                    <TextInput
                      accessibilityLabel={`Set ${index + 1} ${mode === 'seconds' ? 'seconds' : 'reps'}`}
                      style={ui.input}
                      keyboardType="number-pad"
                      value={row.amount}
                      onChangeText={(value) => update(index, 'amount', value)}
                    />
                  </View>
                  {mode === 'reps' && (
                    <View style={{ flex: 1 }}>
                      <Text style={ui.caption}>Reserve · 0–5</Text>
                      <TextInput
                        accessibilityLabel={`Set ${index + 1} reps in reserve`}
                        style={ui.input}
                        keyboardType="number-pad"
                        placeholder="Optional"
                        value={row.rir}
                        onChangeText={(value) => update(index, 'rir', value)}
                      />
                    </View>
                  )}
                </View>
              </View>
            ))}
            {rows.length < 10 && (
              <Pressable
                accessibilityRole="button"
                style={ui.secondary}
                onPress={() =>
                  setRows((current) => [...current, { weight: '', amount: '', rir: '' }])
                }
              >
                <Text style={ui.secondaryText}>Add working set</Text>
              </Pressable>
            )}
            {error ? (
              <Text accessibilityRole="alert" style={ui.message}>
                {error}
              </Text>
            ) : null}
            <Pressable accessibilityRole="button" style={ui.button} onPress={save}>
              <Text style={ui.buttonText}>Save working sets</Text>
            </Pressable>
            <Text style={ui.label}>Recent training</Text>
            {history.length ? (
              history.slice(0, 8).map((log) => (
                <View key={log.date} style={ui.card}>
                  <Text style={ui.label}>{log.date}</Text>
                  {log.sets.map((set, i) => (
                    <Text key={i} style={ui.caption}>
                      {i + 1}. {describeTrainingSet(set, log.mode)}
                    </Text>
                  ))}
                </View>
              ))
            ) : (
              <Text style={ui.caption}>Your saved sessions will appear here.</Text>
            )}
            {existing && (
              <Pressable
                accessibilityRole="button"
                style={ui.secondary}
                onPress={() => {
                  onDelete(exerciseId, date);
                  onClose();
                }}
              >
                <Text style={ui.secondaryText}>Delete today’s set log</Text>
              </Pressable>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}
