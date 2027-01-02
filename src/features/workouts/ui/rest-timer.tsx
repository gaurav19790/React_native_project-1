import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { remainingRestSeconds, suggestedRestSeconds } from '../rest-timer';
import { useTheme } from '../../../shared/ui/theme';

export default function RestTimer({ guidance }: { guidance?: string }) {
  const { ui } = useTheme();
  const seconds = suggestedRestSeconds(guidance);
  const [deadline, setDeadline] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= deadline) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [deadline]);
  const remaining = deadline === null ? 0 : remainingRestSeconds(deadline, now);
  return (
    <View style={ui.card}>
      <Text style={ui.label}>Rest timer</Text>
      {deadline !== null && (
        <Text accessibilityRole="timer" style={ui.title}>
          {remaining ? `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, '0')}` : 'Rest complete'}
        </Text>
      )}
      <Text style={ui.caption}>Timer is a reminder. Start your next set when ready. Closing this set log stops the timer.</Text>
      <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => {
        const time = Date.now();
        setNow(time);
        setDeadline(time + seconds * 1000);
      }}>
        <Text style={ui.secondaryText}>Start {seconds} sec rest</Text>
      </Pressable>
      {deadline !== null && remaining > 0 && (
        <View style={ui.row}>
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => setDeadline((current) => current === null ? null : current + 30000)}>
            <Text style={ui.secondaryText}>Add 30 sec</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => setDeadline(null)}>
            <Text style={ui.secondaryText}>Stop rest timer</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
