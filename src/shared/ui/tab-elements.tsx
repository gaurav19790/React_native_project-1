import { useTheme } from './theme';
import { Pressable, Text, View } from 'react-native';
import { useStyles } from './tab-styles';

export function Button({
  label,
  onPress,
  secondary = false,
  compact = false,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  compact?: boolean;
  disabled?: boolean;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      accessibilityState={{ disabled }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.buttonSecondary,
        compact && styles.buttonCompact,
        pressed && styles.pressed,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text
        style={[
          styles.buttonText,
          secondary && styles.buttonSecondaryText,
          compact && styles.buttonCompactText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Pill({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      aria-pressed={active}
      onPress={onPress}
      style={[styles.pill, active && styles.pillActive]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: object }) {
  const styles = useStyles();
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ProgressBar({ value, max, color }: { value: number; max: number; color?: string }) {
  const { colors: COLORS } = useTheme();
  const styles = useStyles();
  const width = `${Math.max(0, Math.min(100, max > 0 ? (value / max) * 100 : 0))}%` as `${number}%`;
  return (
    <View style={styles.progressTrack}>
      <View style={[styles.progressFill, { width, backgroundColor: color ?? COLORS.green }]} />
    </View>
  );
}

export function Metric({
  label,
  value,
  unit,
}: {
  label: string;
  value: string | number;
  unit?: string;
}) {
  const styles = useStyles();
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>
        {value}
        <Text style={styles.metricUnit}>{unit ? ` ${unit}` : ''}</Text>
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

export function Header({
  eyebrow,
  title,
  right,
  compact,
}: {
  eyebrow: string;
  title: string;
  right?: string;
  compact?: boolean;
}) {
  const styles = useStyles();
  return (
    <View style={[styles.header, compact && styles.compactHeader]}>
      <View>
        <Text style={styles.eyebrow}>{eyebrow.toUpperCase()}</Text>
        <Text style={styles.pageTitle}>{title}</Text>
      </View>
      {right ? <Text style={styles.headerRight}>{right}</Text> : null}
    </View>
  );
}
