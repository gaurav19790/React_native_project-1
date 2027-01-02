import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { platePlan, plateSizes } from '../plate-calculator';
import { displayLoad, parseLoad, type WeightUnit } from '../training-log';
import { useTheme } from '../../../shared/ui/theme';

export default function PlateCalculator({ unit, weight, onApply }: {
  unit: WeightUnit;
  weight: string;
  onApply: (value: string) => void;
}) {
  const { ui, colors } = useTheme();
  const [bar, setBar] = useState(unit === 'kg' ? '20' : '45');
  const [target, setTarget] = useState(weight);
  const [available, setAvailable] = useState<number[]>(plateSizes[unit]);
  const read = (text: string) => displayLoad(parseLoad(text, unit), unit);
  const plan = platePlan(read(target), read(bar), unit, available);
  return (
    <View style={[ui.card, { padding: 14 }]}>
      <Text style={ui.label}>Barbell plates · {unit}</Text>
      <View style={ui.row}>
        <View style={{ flex: 1 }}>
          <Text style={ui.body}>Bar weight</Text>
          <TextInput style={ui.input} accessibilityLabel="Bar weight" keyboardType="decimal-pad" value={bar} onChangeText={setBar} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={ui.body}>Total weight</Text>
          <TextInput style={ui.input} accessibilityLabel="Total barbell weight" keyboardType="decimal-pad" value={target}
            placeholder="Including bar" placeholderTextColor={colors.muted} onChangeText={setTarget} />
        </View>
      </View>
      <Text style={ui.body}>Available sizes · tap to exclude</Text>
      <Text style={ui.caption}>Assumes enough pairs of each selected size.</Text>
      <View style={ui.row}>
        {plateSizes[unit].map(size => {
          const selected = available.includes(size);
          return (
            <Pressable accessibilityRole="button" key={size} accessibilityState={{ selected }}
              style={[ui.chip, selected && ui.chipActive]} onPress={() => setAvailable(items =>
                selected ? items.filter(item => item !== size) : [...items, size])}>
              <Text style={[ui.chipText, selected && ui.chipTextActive]}>{size}</Text>
            </Pressable>
          );
        })}
      </View>
      {plan ? <>
        <Text style={ui.label}>Each side</Text>
        <Text style={ui.body}>{plan.plates.length
          ? plan.plates.map(p => `${p.count} × ${p.size} ${unit}`).join(' + ') : 'Bar only'}</Text>
        <Text style={ui.body}>{plan.exact ? 'Total' : 'Closest lower load'} · {plan.total} {unit}</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => onApply(String(plan.total))}>
          <Text style={ui.buttonText}>Use {plan.total} {unit} for this set</Text>
        </Pressable>
      </> : <Text style={ui.caption}>Enter a total at least as heavy as the bar.</Text>}
    </View>
  );
}
