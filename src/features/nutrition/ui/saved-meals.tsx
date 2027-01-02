import { useState } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import type { LoggedMeal } from '../../../data/default-profile';
import { buildRecipe, editMealDraft, savedMealSchema, type SavedMeal } from '../nutrition';
import { useTheme } from '../../../shared/ui/theme';

type Props = {
  meals: LoggedMeal[];
  saved: SavedMeal[];
  onChange: (update: (items: SavedMeal[]) => SavedMeal[]) => Promise<void>;
  onUse: (item: SavedMeal) => void;
};

export default function SavedMeals({ meals, saved, onChange, onUse }: Props) {
  const { ui, colors } = useTheme();
  const [open, setOpen] = useState(false);
  const [building, setBuilding] = useState(false);
  const [name, setName] = useState('');
  const [portions, setPortions] = useState('1');
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState<string>();
  const chosen = meals.filter(m => selected.includes(m.id));
  const save = async (favorite?: LoggedMeal) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const id = randomUUID();
      const item = favorite
        ? savedMealSchema.parse({ id, draft: editMealDraft(favorite), ingredients: [], source: favorite.source ?? 'manual' })
        : buildRecipe(name, Number(portions), chosen, id);
      await onChange(items => {
        if (items.length >= 100) throw new Error('Remove a saved meal to make room.');
        return [item, ...items];
      });
      setSelected([]);
      setName('');
      setPortions('1');
      setBuilding(false);
    } catch {
      setError('Check the name, portions and ingredients. You can save up to 100 meals.');
    } finally {
      setBusy(false);
    }
  };
  const remove = async (id: string) => {
    setBusy(true);
    try {
      await onChange(items => items.filter(item => item.id !== id));
      setRemoving(undefined);
    } catch {
      setError('Could not remove this saved meal. Try again.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <View style={ui.card}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)}>
        <Text style={ui.title}>Favorites & recipes · {saved.length}</Text>
        <Text style={ui.caption}>{open ? 'Hide saved meals' : 'Save a meal or combine ingredients'}</Text>
      </Pressable>
      {open && <>
        {!!error && <Text accessibilityRole="alert" style={ui.message}>{error}</Text>}
        {building ? <>
          <Text style={ui.body}>Select today’s entries for the whole recipe. The total is divided by the number of portions.</Text>
          <TextInput style={ui.input} accessibilityLabel="Recipe name" placeholder="Recipe name"
            placeholderTextColor={colors.muted} value={name} maxLength={160} onChangeText={setName} />
          <Text style={ui.label}>Portions in the recipe</Text>
          <TextInput style={ui.input} accessibilityLabel="Recipe portions" keyboardType="number-pad"
            value={portions} onChangeText={setPortions} />
          {meals.map(meal => (
            <Pressable key={meal.id} accessibilityRole="checkbox" accessibilityState={{ checked: selected.includes(meal.id) }}
              style={ui.secondary} onPress={() => setSelected(ids => ids.includes(meal.id)
                ? ids.filter(id => id !== meal.id) : [...ids, meal.id])}>
              <Text style={ui.body}>{selected.includes(meal.id) ? '✓ ' : ''}{meal.name} · {meal.calories} kcal</Text>
            </Pressable>
          ))}
          <Text style={ui.body}>Total · {Math.round(chosen.reduce((sum, m) => sum + m.calories, 0))} kcal</Text>
          <Pressable accessibilityRole="button" style={ui.button} disabled={busy} onPress={() => void save()}>
            <Text style={ui.buttonText}>Save recipe</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={() => setBuilding(false)}><Text style={ui.link}>Cancel</Text></Pressable>
        </> : <>
          {saved.map(item => (
            <View key={item.id} style={{ gap: 6 }}>
              <Text style={ui.label}>{item.draft.name} · {Math.round(item.draft.calories)} kcal per portion</Text>
              {!!item.ingredients.length && <Text style={ui.caption}>{item.ingredients.join(' / ')}</Text>}
              <View style={ui.row}>
                <Pressable accessibilityRole="button" onPress={() => onUse(item)}>
                  <Text style={ui.link}>Log {item.draft.name}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" disabled={busy} onPress={() => removing === item.id
                  ? void remove(item.id) : setRemoving(item.id)}>
                  <Text style={ui.link}>{removing === item.id ? 'Confirm removal' : 'Remove favorite'}</Text>
                </Pressable>
              </View>
            </View>
          ))}
          {meals.length ? <>
            <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => setBuilding(true)}>
              <Text style={ui.secondaryText}>Create recipe</Text>
            </Pressable>
            {meals.map(meal => (
              <Pressable key={meal.id} accessibilityRole="button" disabled={busy} onPress={() => void save(meal)}>
                <Text style={ui.link}>Save {meal.name} as favorite</Text>
              </Pressable>
            ))}
          </> : <Text style={ui.caption}>Log a meal on this date to save it here.</Text>}
        </>}
      </>}
    </View>
  );
}
