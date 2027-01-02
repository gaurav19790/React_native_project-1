import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { z } from 'zod';
import type { UserProfile } from '../../../data/default-profile';
import { coachingContext } from '../../profile/profile';
import { callService } from '../../../services/supabase';
import { useTheme } from '../../../shared/ui/theme';
import { AI_ENABLED } from '../../../config/capabilities';

const number = z.number().finite().min(0);
const resultSchema = z.object({ summary: z.string().max(3000), cautions: z.array(z.string().max(3000)).max(8), meals: z.array(z.object({ name: z.string().max(3000), ingredients: z.array(z.string().max(3000)).max(15), preparation: z.string().max(3000), calories: number.max(10000), protein: number.max(500), carbs: number.max(1500), fat: number.max(500) })).min(1).max(6) });
export default function AIMealPlan({ profile }: { profile: UserProfile }) {
  const { ui, colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState<z.infer<typeof resultSchema> | null>(null);
  const [consent, setConsent] = useState(false);
  if (!AI_ENABLED) return null;
  const generate = async () => {
    if (busy || !consent) return;
    setBusy(true); setError(''); setPlan(null);
    try { setPlan(resultSchema.parse(await callService('meal-plan', { consent: true, profile: coachingContext(profile) }))); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not generate meal ideas.'); }
    finally { setBusy(false); }
  };
  return <View style={[ui.card, { gap: 12 }]}>
    <Text style={ui.title}>Meal ideas with Gemini</Text>
    <Text style={ui.caption}>Suggestions based on your goals and food preferences. Review ingredients, portions and estimates before logging.</Text>
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: consent }} onPress={() => setConsent(v => !v)}>
      <Text style={ui.body}>{consent ? '☑' : '☐'} Send my fitness preferences, allergy list and health notes to Google Gemini for this request.</Text>
    </Pressable>
    <Pressable accessibilityRole="button" disabled={busy || !consent} style={[ui.secondary, !consent && { opacity: 0.5 }]} onPress={() => void generate()}>
      {busy ? <ActivityIndicator color={colors.ink} /> : <Text style={ui.secondaryText}>Generate meal ideas</Text>}
    </Pressable>
    {error ? <Text accessibilityRole="alert" style={ui.message}>{error}</Text> : null}
    {plan && <>
      <Text style={ui.body}>{plan.summary}</Text>
      {plan.meals.map((meal, i) => <View key={i} style={{ gap: 6 }}>
        <Text style={ui.label}>{meal.name}</Text>
        <Text style={ui.body}>{meal.ingredients.join(', ')}</Text>
        <Text style={ui.body}>{meal.preparation}</Text>
        <Text style={ui.caption}>Approx. {Math.round(meal.calories)} kcal · P {Math.round(meal.protein)}g · C {Math.round(meal.carbs)}g · F {Math.round(meal.fat)}g</Text>
      </View>)}
      {plan.cautions.map((c, i) => <Text key={i} style={ui.caption}>{c}</Text>)}
      <Text style={ui.caption}>Meal ideas are not saved to your diary automatically. Use Add food after reviewing them.</Text>
    </>}
  </View>;
}
