import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import foods from '../data/foods.json';
import {
  getLocalDateKey,
  getNutritionTargets,
  LoggedMeal,
  UserProfile,
} from '../data/default-profile';
import {
  createMeal,
  editMealDraft,
  MealDraft,
  MealGroup,
  mealDraftSchema,
  mealGroups,
  mealTotals,
} from '../lib/nutrition';
import { ReviewPhoto } from '../lib/photo';
import { callService } from '../lib/supabase';
import { useSession } from './session-provider';
import PhotoInput from './photo-input';
import { ui } from './ui';
import { goalLabel, goalNutritionGuide } from '../lib/fitness-goals';

type Estimate = {
  usable: boolean;
  summary: string;
  assumptions: string[];
  items: {
    name: string;
    portion: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  }[];
};
const empty = {
  name: '',
  calories: '',
  protein: '',
  carbs: '',
  fat: '',
  servings: '1',
  portion: '',
};
const toForm = (p: MealDraft) => ({
  name: p.name,
  portion: p.portion,
  servings: String(p.servings),
  calories: String(p.calories),
  protein: String(p.protein),
  carbs: String(p.carbs),
  fat: String(p.fat),
});
function shift(key: string, n: number) {
  const [y, m, d] = key.split('-').map(Number);
  return getLocalDateKey(new Date(y, m - 1, d + n));
}

export default function NutritionTracker({
  profile,
  meals,
  today,
  onSave,
  onRemove,
  mealIdeas = [],
}: {
  profile: UserProfile;
  meals: LoggedMeal[];
  today: string;
  onSave: (meal: LoggedMeal) => void;
  onRemove: (id: string) => void;
  mealIdeas?: { meal: string; options: string[] }[];
}) {
  const { session } = useSession();
  const [date, setDate] = useState(today);
  const [entryMode, setEntryMode] = useState<'manual' | 'ai' | 'library'>('manual');
  const [form, setForm] = useState(empty);
  const [group, setGroup] = useState<MealGroup>('Breakfast');
  const [editing, setEditing] = useState<LoggedMeal | null>(null);
  const [source, setSource] = useState<LoggedMeal['source']>('manual');
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');
  const [photo, setPhoto] = useState<ReviewPhoto | null>(null);
  const [description, setDescription] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  const [editorNote, setEditorNote] = useState('');
  const target = getNutritionTargets(profile);
  const totals = mealTotals(meals, date);
  const dayMeals = meals.filter((m) => m.date === date);
  const recent = useMemo(
    () => [...new Map([...meals].reverse().map((m) => [m.name, m])).values()].slice(0, 5),
    [meals],
  );
  const changeDate = (next: string) => {
    setDate(next);
    setEditing(null);
    setForm(empty);
    setSource('manual');
    setEditorNote('');
    setMessage('');
  };
  const patch = (key: keyof typeof form, text: string) => setForm((f) => ({ ...f, [key]: text }));
  const review = (
    draft: MealDraft,
    kind: LoggedMeal['source'],
    note: string,
    existing?: LoggedMeal,
  ) => {
    setEntryMode('manual');
    setForm(toForm(draft));
    setGroup(draft.mealGroup);
    setEditing(existing ?? null);
    setSource(kind);
    setEditorNote(note);
    setMessage('Review the meal fields below, then choose Log meal.');
  };
  const log = () => {
    const parsed = mealDraftSchema.safeParse({
      ...form,
      calories: form.calories.trim() ? Number(form.calories.replace(',', '.')) : NaN,
      protein: Number(form.protein || 0),
      carbs: Number(form.carbs || 0),
      fat: Number(form.fat || 0),
      servings: Number(form.servings.replace(',', '.')),
      mealGroup: group,
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }
    const meal = createMeal(parsed.data, date, source, editing?.id);
    onSave({ ...meal, createdAt: editing?.createdAt ?? meal.createdAt });
    setForm(empty);
    setEditing(null);
    setEditorNote('');
    setSource('manual');
    setMessage(editing ? 'Meal updated.' : 'Meal logged. Your daily totals are updated.');
  };
  const analyze = async () => {
    if (!AI_ENABLED) { setMessage(AI_DISABLED_MESSAGE); return; }
    if (!session) {
      setMessage(
        'Sign in to use AI estimates. Manual logging and the food library work without an account.',
      );
      return;
    }
    if (!consent) {
      setMessage('Confirm consent below before sending your photo or meal description.');
      return;
    }
    if (!photo && description.trim().length < 10) {
      setMessage('Choose a food photo or describe your meal and portion.');
      return;
    }
    if (busy) return;
    setBusy(true);
    setMessage('');
    setEstimate(null);
    try {
      const result = await callService<Estimate>('vision-assistant', {
        action: 'meal',
        consent: true,
        photo: photo?.dataUrl ?? null,
        description,
      });
      setEstimate(result);
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : 'Could not estimate this meal. You can enter it manually.',
      );
    } finally {
      setBusy(false);
    }
  };
  const radius = 47;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, totals.calories / target.calories));
  return (
    <View style={{ gap: 17, width: '100%', maxWidth: 850, alignSelf: 'center' }}>
      <Text style={ui.eyebrow}>YOUR FOOD DIARY</Text>
      <Text style={ui.largeTitle}>A clearer picture{'\n'}of your day.</Text>
      <Text style={ui.subtitle}>
        Log a meal, adjust the portion, and see your full day in one place.
      </Text>
      <View style={ui.card}>
        <Text style={ui.label}>{goalLabel(profile.fitnessGoal)}</Text>
        <Text style={ui.body}>{goalNutritionGuide(profile.fitnessGoal)}</Text>
        <Text style={ui.caption}>
          These starting estimates are not a prescription. Review your trend, energy, and training
          recovery before changing intake. A dietitian can help with individual needs.
        </Text>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Previous food diary day"
          onPress={() => {
            changeDate(shift(date, -1));
          }}
          style={ui.secondary}
        >
          <Text style={ui.secondaryText}>← Previous</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => changeDate(today)}>
          <Text style={ui.link}>{date === today ? 'Today' : date}</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next food diary day"
          disabled={date >= today}
          onPress={() => {
            changeDate(shift(date, 1));
          }}
          style={[ui.secondary, date >= today && { opacity: 0.35 }]}
        >
          <Text style={ui.secondaryText}>Next →</Text>
        </Pressable>
      </View>
      <View style={[ui.card, { backgroundColor: '#19251c', gap: 18 }]}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[ui.eyebrow, { color: '#bace99' }]}>CALORIES LOGGED</Text>
            <Text
              accessibilityLabel={`${Math.round(totals.calories)} calories logged`}
              style={{ color: '#d9f36a', fontSize: 42, fontWeight: '800', marginTop: 8 }}
            >
              {Math.round(totals.calories).toLocaleString()}
              <Text style={{ fontSize: 15 }}> kcal</Text>
            </Text>
            <Text style={{ color: '#d3dcc9', fontSize: 12, marginTop: 5 }}>
              Current estimated target {target.calories.toLocaleString()} kcal
            </Text>
            <Text style={{ color: '#aebda3', fontSize: 12, marginTop: 7 }}>
              {totals.calories <= target.calories
                ? `${Math.round(target.calories - totals.calories)} kcal to your estimate`
                : `${Math.round(totals.calories - target.calories)} kcal above your estimate`}
            </Text>
          </View>
          <Svg
            width={112}
            height={112}
            viewBox="0 0 112 112"
            accessibilityLabel={`${Math.round(ratio * 100)} percent of estimated calorie target`}
          >
            <Circle cx={56} cy={56} r={radius} fill="none" stroke="#3b4a34" strokeWidth={9} />
            <Circle
              cx={56}
              cy={56}
              r={radius}
              fill="none"
              stroke="#d9f36a"
              strokeWidth={9}
              strokeDasharray={`${circumference * ratio} ${circumference}`}
              transform="rotate(-90 56 56)"
              strokeLinecap="round"
            />
          </Svg>
        </View>
        <View style={ui.row}>
          {(
            [
              ['Protein', totals.protein, target.protein],
              ['Carbs', totals.carbs, target.carbs],
              ['Fat', totals.fat, target.fat],
            ] as const
          ).map(([label, value, max]) => (
            <View key={label} style={{ flex: 1 }}>
              <Text style={{ color: '#fff', fontSize: 16, fontWeight: '800' }}>
                {Math.round(value)}g
              </Text>
              <Text style={{ color: '#aebda3', fontSize: 11, marginTop: 4 }}>
                {label} / {max}g est.
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={ui.card}>
        <Text style={ui.title}>Your meals · {date}</Text>
        {mealGroups.map((label) => {
          const entries = dayMeals.filter((m) => (m.mealGroup ?? 'Snack') === label);
          return (
            <View
              key={label}
              style={{ gap: 8, borderTopWidth: 1, borderTopColor: '#e1e5dc', paddingTop: 12 }}
            >
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[ui.body, { fontWeight: '800' }]}>{label}</Text>
                <Text style={ui.caption}>
                  {Math.round(entries.reduce((s, m) => s + m.calories, 0))} kcal
                </Text>
              </View>
              {entries.length ? (
                entries.map((m) => (
                  <View key={m.id} style={{ gap: 5, paddingVertical: 7 }}>
                    <Text style={ui.body}>
                      {m.name} · {Math.round(m.calories)} kcal
                    </Text>
                    <Text style={ui.caption}>
                      {m.servings ?? 1} portion(s){m.portion ? ` · ${m.portion}` : ''} ·{' '}
                      {m.source === 'ai'
                        ? 'AI estimate, reviewed'
                        : m.source === 'database'
                          ? 'Food database estimate'
                          : m.source === 'manual'
                            ? 'Manual entry'
                            : 'Legacy entry · may be estimated'}
                    </Text>
                    <View style={ui.row}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Edit ${m.name}`}
                        onPress={() =>
                          review(
                            editMealDraft(m),
                            m.source ?? 'manual',
                            'Editing the original entry. Values below are per portion.',
                            m,
                          )
                        }
                      >
                        <Text style={ui.link}>Edit</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove ${m.name}`}
                        onPress={() => onRemove(m.id)}
                      >
                        <Text style={[ui.link, { color: '#a33b34' }]}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              ) : (
                <Text style={ui.caption}>No {label.toLowerCase()} entries yet.</Text>
              )}
            </View>
          );
        })}
      </View>
      <View style={ui.row}>
        {(
          [
            { value: 'manual', label: 'Quick log' },
            { value: 'ai', label: 'Photo / AI' },
            { value: 'library', label: 'Food library' },
          ] as const
        ).map((tab) => (
          <Pressable
            key={tab.value}
            accessibilityRole="button"
            aria-pressed={entryMode === tab.value}
            style={[ui.chip, entryMode === tab.value && ui.chipActive]}
            onPress={() => setEntryMode(tab.value)}
          >
            <Text style={[ui.chipText, entryMode === tab.value && ui.chipTextActive]}>
              {tab.label}
            </Text>
          </Pressable>
        ))}
      </View>
      {entryMode === 'ai' && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>✦ PHOTO OR DESCRIPTION</Text>
          <Text style={ui.title}>What’s on your plate?</Text>
          <Text style={ui.body}>
            Add a meal photo or describe what you ate. Include quantities, cooking oil, sauces, and
            drinks for a more useful estimate.
          </Text>
          <PhotoInput
            disabled={busy}
            photo={photo}
            onChange={(p) => {
              setPhoto(p);
              setEstimate(null);
              setConsent(false);
            }}
          />
          <TextInput
            accessibilityLabel="Describe your meal"
            style={[ui.input, { minHeight: 80 }]}
            value={description}
            editable={!busy}
            onChangeText={(v) => {
              setDescription(v);
              setEstimate(null);
              setConsent(false);
            }}
            multiline
            placeholder="Two rotis, a cup of dal, and vegetables cooked with a teaspoon of oil…"
            maxLength={1000}
          />
          <Pressable
            accessibilityRole="checkbox"
            aria-checked={consent}
            accessibilityState={{ checked: consent }}
            onPress={() => setConsent(!consent)}
          >
            <Text style={ui.body}>
              {consent ? '☑' : '☐'} I agree to send this photo/description to OpenAI for an
              estimate. The photo will not be saved in my food diary.
            </Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={ui.button} disabled={busy} onPress={analyze}>
            {busy ? (
              <ActivityIndicator color="#d9f36a" />
            ) : (
              <Text style={ui.buttonText}>Estimate this meal with AI</Text>
            )}
          </Pressable>
          <Text style={ui.caption}>
            Uses one AI request. Photos cannot reveal exact portions, all ingredients, or allergens.
            Review and correct the result.
          </Text>
          {estimate && (
            <View style={{ gap: 10 }}>
              <Text style={ui.body}>{estimate.summary}</Text>
              <ReportAI source="meal" content={JSON.stringify(estimate)} />
              {estimate.assumptions.map((a, i) => (
                <Text key={i} style={ui.caption}>
                  • {a}
                </Text>
              ))}
              {estimate.usable && estimate.items.length > 1 && (
                <Pressable
                  accessibilityRole="button"
                  style={ui.secondary}
                  onPress={() =>
                    review(
                      {
                        name: estimate.items
                          .map((i) => i.name)
                          .join(', ')
                          .slice(0, 160),
                        portion: 'Whole described meal',
                        servings: 1,
                        mealGroup: group,
                        ...estimate.items.reduce(
                          (s, i) => ({
                            calories: s.calories + i.calories,
                            protein: s.protein + i.protein,
                            carbs: s.carbs + i.carbs,
                            fat: s.fat + i.fat,
                          }),
                          { calories: 0, protein: 0, carbs: 0, fat: 0 },
                        ),
                      },
                      'ai',
                      'Review the combined estimate for the entire meal. Include missed oils, sauces, and drinks.',
                    )
                  }
                >
                  <Text style={ui.secondaryText}>Review whole meal before logging</Text>
                </Pressable>
              )}
              {estimate.usable &&
                estimate.items.map((item, index) => (
                  <View
                    key={index}
                    style={{ gap: 6, borderTopWidth: 1, borderTopColor: '#e1e5dc', paddingTop: 10 }}
                  >
                    <Text style={ui.body}>
                      {item.name} · ~{Math.round(item.calories)} kcal
                    </Text>
                    <Text style={ui.caption}>{item.portion}</Text>
                    <Pressable
                      accessibilityRole="button"
                      style={ui.secondary}
                      onPress={() =>
                        review(
                          { ...item, servings: 1, mealGroup: group },
                          'ai',
                          'AI estimate for the whole described portion. Correct the numbers and portion before logging.',
                        )
                      }
                    >
                      <Text style={ui.secondaryText}>Review {item.name} before logging</Text>
                    </Pressable>
                  </View>
                ))}
            </View>
          )}
        </View>
      )}
      {entryMode === 'library' && (
        <View style={ui.card}>
          <Text style={ui.title}>Food library</Text>
          <Text style={ui.caption}>
            USDA reference values per 100g. These are basic ingredients, not exact values for your
            recipe.
          </Text>
          <TextInput
            accessibilityLabel="Search food library"
            style={ui.input}
            value={search}
            onChangeText={setSearch}
            placeholder="Rice, oats, banana, chickpeas…"
          />
          {foods
            .filter((f) => f.name.toLowerCase().includes(search.toLowerCase()))
            .map((f) => (
              <View
                key={f.id}
                style={{
                  gap: 5,
                  paddingVertical: 8,
                  borderBottomWidth: 1,
                  borderBottomColor: '#e1e5dc',
                }}
              >
                <Text style={ui.body}>{f.name}</Text>
                <Text style={ui.caption}>{f.calories} kcal / 100g</Text>
                <View style={ui.row}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Use food ${f.id}`}
                    onPress={() =>
                      review(
                        {
                          name: f.name,
                          calories: f.calories,
                          protein: f.protein,
                          carbs: f.carbs,
                          fat: f.fat,
                          portion: '100g',
                          servings: 1,
                          mealGroup: group,
                        },
                        'database',
                        'For 200g, use 2 portions. For 50g, use 0.5 portions. Match the cooked/raw state shown.',
                      )
                    }
                  >
                    <Text style={ui.link}>Use & adjust portion</Text>
                  </Pressable>
                  <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(f.url)}>
                    <Text style={ui.link}>Source</Text>
                  </Pressable>
                </View>
              </View>
            ))}
        </View>
      )}
      {entryMode === 'manual' && recent.length > 0 && (
        <View style={ui.card}>
          <Text style={ui.title}>Log it again</Text>
          {recent.map((m) => (
            <Pressable
              key={m.id}
              accessibilityRole="button"
              onPress={() =>
                review(
                  editMealDraft(m),
                  m.source ?? 'manual',
                  'Review this previous meal before adding it to the selected day.',
                )
              }
            >
              <Text style={ui.link}>{m.name} → review</Text>
            </Pressable>
          ))}
        </View>
      )}
      {entryMode === 'library' && mealIdeas.some((idea) => idea.options.length > 0) && (
        <View style={ui.card}>
          <Text style={ui.title}>Meal ideas for your preferences</Text>
          <Text style={ui.caption}>
            These are ideas, not nutrition estimates. Add your actual portions and recipe values
            before logging.
          </Text>
          {mealIdeas
            .filter((idea) => idea.options.length > 0)
            .map((idea) => (
              <View key={idea.meal} style={{ gap: 6 }}>
                <Text style={ui.label}>{idea.meal}</Text>
                {idea.options.map((option) => (
                  <Pressable
                    key={option}
                    accessibilityRole="button"
                    onPress={() => {
                      setEntryMode('manual');
                      setForm({ ...empty, name: option });
                      setEditing(null);
                      setSource('manual');
                      setEditorNote(
                        'Enter the portion and nutrition for your actual recipe. This meal idea has no assumed calorie count.',
                      );
                    }}
                  >
                    <Text style={[ui.link, { textAlign: 'left' }]}>{option} → enter portions</Text>
                  </Pressable>
                ))}
              </View>
            ))}
        </View>
      )}
      {entryMode === 'manual' && (
        <View style={[ui.card, { borderColor: '#a8bc8a' }]}>
          <Text style={ui.title}>{editing ? 'Edit your meal' : 'Log your own meal'}</Text>
          {editorNote ? <Text style={ui.message}>{editorNote}</Text> : null}
          <Text style={ui.caption}>
            Enter values for ONE portion. The diary multiplies them by the number of portions.
          </Text>
          <Text style={ui.label}>Meal</Text>
          <View style={ui.row}>
            {mealGroups.map((g) => (
              <Pressable
                key={g}
                accessibilityRole="button"
                aria-pressed={group === g}
                style={[ui.chip, group === g && ui.chipActive]}
                onPress={() => setGroup(g)}
              >
                <Text style={[ui.chipText, group === g && ui.chipTextActive]}>{g}</Text>
              </Pressable>
            ))}
          </View>
          {(
            [
              { key: 'name', label: 'Meal name', placeholder: 'What did you eat?' },
              {
                key: 'portion',
                label: 'Portion description',
                placeholder: 'One bowl, 100g, one glass…',
              },
              { key: 'servings', label: 'Number of portions', placeholder: '1' },
              { key: 'calories', label: 'Meal calories', placeholder: 'kcal per portion' },
              { key: 'protein', label: 'Meal protein', placeholder: 'g per portion (optional)' },
              { key: 'carbs', label: 'Meal carbs', placeholder: 'g per portion (optional)' },
              { key: 'fat', label: 'Meal fat', placeholder: 'g per portion (optional)' },
            ] as const
          ).map((f) => (
            <View key={f.key} style={{ gap: 6 }}>
              <Text style={ui.label}>{f.label}</Text>
              <TextInput
                accessibilityLabel={f.label}
                style={ui.input}
                keyboardType={['name', 'portion'].includes(f.key) ? 'default' : 'decimal-pad'}
                value={form[f.key]}
                onChangeText={(text) => patch(f.key, text)}
                placeholder={f.placeholder}
                maxLength={f.key === 'name' ? 160 : 200}
              />
            </View>
          ))}
          <Pressable accessibilityRole="button" style={ui.button} onPress={log}>
            <Text style={ui.buttonText}>{editing ? 'Save meal changes' : 'Log meal'}</Text>
          </Pressable>
          {editing && (
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setEditing(null);
                setForm(empty);
                setEditorNote('');
              }}
            >
              <Text style={ui.link}>Cancel edit</Text>
            </Pressable>
          )}
        </View>
      )}
      {message ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {message}
        </Text>
      ) : null}
      <Text style={ui.caption}>
        Targets and food values are estimates. Blank macros are recorded as 0 for totals; fill them
        from the label if you need a complete macro log. No photo is sent unless you choose AI
        estimation and consent.
      </Text>
    </View>
  );
}
