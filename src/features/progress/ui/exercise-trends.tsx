import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { displayLoad, summarizeTraining, trainingKey, type TrainingLog } from '../../workouts/training-log';
import { useTheme } from '../../../shared/ui/theme';

export default function ExerciseTrends({ logs }: { logs: TrainingLog[] }) {
  const { ui, colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string>();
  const exercises = new Map<string, TrainingLog>();
  for (const log of logs) {
    if (!log.sets.some(set => set.kind !== 'warmup')) continue;
    const key = JSON.stringify([log.exerciseId, log.mode]);
    if (!exercises.has(key)) exercises.set(key, log);
  }
  const current = exercises.get(selected ?? '') ?? exercises.values().next().value;
  if (!current) return null;
  const history = logs.filter(log => log.exerciseId === current.exerciseId && log.mode === current.mode &&
    log.sets.some(set => set.kind !== 'warmup')).slice(0, 8);
  const unit = current.unit ?? 'kg';
  const loaded = current.mode === 'reps' && history.some(log => log.sets.some(s => s.weightKg && s.kind !== 'warmup'));
  const points = history.map(log => ({
    log,
    value: loaded ? displayLoad(Math.max(...log.sets.filter(s => s.kind !== 'warmup').map(s => s.weightKg)), unit)
      : summarizeTraining(log).totalAmount,
  }));
  const peak = Math.max(1, ...points.map(p => p.value));
  const label = loaded ? 'Heaviest working set' : current.mode === 'seconds' ? 'Total hold time' : 'Total repetitions';
  const suffix = loaded ? unit : current.mode === 'seconds' ? 'sec' : 'reps';
  return (
    <View style={ui.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
        <Text style={ui.title}>Exercise trends</Text>
        <Text style={ui.body}>{current.exerciseName} · {points[0].value} {suffix} last session</Text>
      </Pressable>
      {open && <>
        <View style={ui.row}>
          {[...exercises].map(([key, log]) => (
            <Pressable key={key} accessibilityRole="button" onPress={() => setSelected(key)}
              style={[ui.chip, log === current && ui.chipActive]}>
              <Text style={[ui.chipText, log === current && ui.chipTextActive]}>
                {log.exerciseName}{log.mode === 'seconds' ? ' · timed' : ''}
              </Text>
            </Pressable>
          ))}
        </View>
        <Text style={ui.label}>{label} · Last {points.length} {points.length === 1 ? 'entry' : 'entries'}</Text>
        {points.reverse().map(({ log, value }) => (
          <View key={trainingKey(log)} style={{ gap: 5 }}>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <Text style={ui.body}>{log.date} · {new Date(log.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</Text>
              <Text style={ui.body}>{value} {suffix}</Text>
            </View>
            <View style={{ height: 8, backgroundColor: colors.softGreen, borderRadius: 4 }}>
              <View style={{ height: 8, borderRadius: 4, backgroundColor: colors.green, width: `${100 * value / peak}%` }} />
            </View>
          </View>
        ))}
        <Text style={ui.caption}>Warm-ups excluded. Times show when the entry was last saved.</Text>
      </>}
    </View>
  );
}
