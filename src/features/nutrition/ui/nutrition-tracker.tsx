import { AI_ENABLED, AI_DISABLED_MESSAGE, AI_PROVIDER_LABEL } from '../../../config/capabilities';
import ReportAI from '../../../shared/ui/report-ai';
import SavedMeals from './saved-meals';
import type { SavedMeal } from '../nutrition';
import { useEffect, useMemo, useRef, useState } from 'react';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text as NativeText,
  TextInput,
  View,
} from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';
import foods from '../../../data/foods.json';
import {
  getLocalDateKey,
  getNutritionTargets,
  LoggedMeal,
  UserProfile,
} from '../../../data/default-profile';
import {
  createMeal,
  editMealDraft,
  MealDraft,
  MealGroup,
  mealDraftSchema,
  mealGroups,
  mealTotals,
} from '../nutrition';
import { ReviewPhoto } from '../../../shared/photo';
import { callService } from '../../../services/supabase';
import { useSession } from '../../account/session-provider';
import PhotoInput from '../../../shared/ui/photo-input';
import { useTheme } from '../../../shared/ui/theme';
import { goalLabel, goalNutritionGuide } from '../../profile/fitness-goals';
import { useMembership } from '../../membership/membership-provider';

function Text({ style, ...props }: ComponentProps<typeof NativeText>) {
  return (
    <NativeText
      {...props}
      style={[Platform.OS === 'web' && { fontFamily: 'system-ui, sans-serif' }, style]}
    />
  );
}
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
  savedMeals,
  onSavedMeals,
  today,
  onSave,
  onRemove,
  mealIdeas = [],
  onEntryOpenChange,
  scannerOnly = false,
  onUpgrade,
}: {
  profile: UserProfile;
  meals: LoggedMeal[];
  savedMeals: SavedMeal[];
  onSavedMeals: (update: (items: SavedMeal[]) => SavedMeal[]) => Promise<void>;
  today: string;
  onSave: (meal: LoggedMeal) => void | Promise<void>;
  onRemove: (id: string) => Promise<void>;
  mealIdeas?: { meal: string; options: string[] }[];
  onEntryOpenChange?: (open: boolean) => void;
  scannerOnly?: boolean;
  onUpgrade?: () => void;
}) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const { status: membershipStatus } = useMembership();
  // Follow the current local day unless the user explicitly chose a past day.
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const date = selectedDay ?? today;
  const [entryOpen, setEntryOpen] = useState(false);
  const [savingMeal, setSavingMeal] = useState(false);
  const savingRef = useRef(false);
  const draftId = useRef<string | undefined>(undefined);
  const [guideOpen, setGuideOpen] = useState(false);
  useEffect(() => {
    onEntryOpenChange?.(entryOpen);
    return () => onEntryOpenChange?.(false);
  }, [entryOpen, onEntryOpenChange]);
  const openEntry = (mode: 'manual' | 'ai' | 'library', mealGroup?: MealGroup) => {
    if (scannerOnly&&mode!=='ai') { onUpgrade?.(); return; }
    draftId.current = undefined;
    setEntryMode(mode);
    setEntryOpen(true);
    setMessage('');
    setEditing(null);
    setForm(empty);
    setSource('manual');
    setEditorNote('');
    if (mealGroup) setGroup(mealGroup);
  };
  const closeEntry = () => {
    if (savingRef.current) return;
    draftId.current = undefined;
    setEntryOpen(false);
    setPhoto(null);
    setEstimate(null);
    setConsent(false);
    setEditing(null);
    setForm(empty);
    setEditorNote('');
  };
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
  const analysisPending = useRef(false);
  const [estimate, setEstimate] = useState<Estimate | null>(null);
  type Allowance = {remaining:number;limit:number;period:'day'|'month';resetsAt:string};
  const [scanStatus, setScanStatus] = useState<{owner:string;value:Allowance|null;error:string}|null>(null);
  const scanOwner = session ? `${session.user.id}:${membershipStatus}` : '';
  const allowance = scanStatus?.owner === scanOwner ? scanStatus?.value : null;
  const allowanceError = scanStatus?.owner === scanOwner ? scanStatus?.error : '';
  const refreshAllowance = async () => {
    const uid = session?.user.id;
    if (!AI_ENABLED || !uid) return;
    try {
      const value = await callService<Allowance>('scan-allowance', {});
      setScanStatus({owner:scanOwner,value,error:''});
    } catch (error) {
      setScanStatus({owner:scanOwner,value:null,error:error instanceof Error ? error.message : 'Could not check scan allowance.'});
    }
  };
  useEffect(() => {
    if (!AI_ENABLED || !scanOwner || !entryOpen || entryMode !== 'ai') return;
    let active = true;
    void callService<Allowance>('scan-allowance', {}).then(value => {
      if (active) setScanStatus({owner:scanOwner,value,error:''});
    }, error => {
      if (active) setScanStatus({owner:scanOwner,value:null,error:error instanceof Error ? error.message : 'Could not check scan allowance.'});
    });
    return () => { active = false; };
  }, [entryOpen, entryMode, scanOwner]);
  const [editorNote, setEditorNote] = useState('');
  const target = getNutritionTargets(profile);
  const totals = mealTotals(meals, date);
  const dayMeals = meals.filter((m) => m.date === date);
  const recent = useMemo(
    () => [...new Map(meals.map((m) => [m.name, m])).values()].reverse().slice(0, 5),
    [meals],
  );
  const changeDate = (next: string) => {
    setSelectedDay(next === today ? null : next);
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
    if (scannerOnly) { onUpgrade?.(); return; }
    draftId.current = undefined;
    setEntryMode('manual');
    setEntryOpen(true);
    setForm(toForm(draft));
    setGroup(draft.mealGroup);
    setEditing(existing ?? null);
    setSource(kind);
    setEditorNote(note);
    setMessage(existing ? '' : 'Review the meal fields below, then choose Log meal.');
  };
  const remove = async (id: string) => {
    if (scannerOnly) { onUpgrade?.(); return; }
    setMessage('');
    try {
      await onRemove(id);
    } catch {
      setMessage('Meal could not be removed. Check device storage and try again.');
    }
  };
  const log = async () => {
    if (scannerOnly) { onUpgrade?.(); return; }
    if (savingRef.current) return;
    const parsed = mealDraftSchema.safeParse({
      ...form,
      calories: form.calories.trim() ? Number(form.calories.replace(',', '.')) : NaN,
      protein: Number(form.protein.replace(',', '.')),
      carbs: Number(form.carbs.replace(',', '.')),
      fat: Number(form.fat.replace(',', '.')),
      servings: Number(form.servings.replace(',', '.')),
      mealGroup: group,
    });
    if (!parsed.success) {
      setMessage(parsed.error.issues[0].message);
      return;
    }
    const meal = createMeal(parsed.data, editing?.date ?? date, source, editing?.id ?? draftId.current);
    draftId.current = meal.id;
    savingRef.current = true;
    setSavingMeal(true);
    try {
      await onSave({ ...meal, createdAt: editing?.createdAt ?? meal.createdAt });
      savingRef.current = false;
      setSource('manual');
      closeEntry();
      setMessage('Meal saved on this device. Account sync may still be pending.');
    } catch {
      setMessage('Meal was not saved to device storage. Keep this editor open and retry.');
    } finally {
      savingRef.current = false;
      setSavingMeal(false);
    }
  };
  const analyze = async () => {
    if (!AI_ENABLED) {
      setMessage(AI_DISABLED_MESSAGE);
      return;
    }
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
    if (analysisPending.current || !allowance || allowance.remaining === 0) return;
    analysisPending.current = true;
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
        e instanceof Error ? e.message : scannerOnly?'Could not estimate this meal. Please try later.':'Could not estimate this meal. You can enter it manually.',
      );
    } finally {
      await refreshAllowance();
      analysisPending.current = false;
      setBusy(false);
    }
  };
  const radius = 47;
  const circumference = 2 * Math.PI * radius;
  const ratio = Math.max(0, Math.min(1, totals.calories / target.calories));
  return (
    <View style={{ gap: 17, width: '100%', maxWidth: 850, alignSelf: 'center' }}>
      {scannerOnly?<>
        <View style={[ui.card,{gap:12}]}>
          <Feather name="lock" size={28} color={colors.green}/>
          <Text style={ui.title}>Nutrition with Coach Plus</Text>
          <Text style={ui.body}>Unlock your calorie and macro dashboard, meal diary, food library and saved meals.</Text>
          <Pressable accessibilityRole="button" style={ui.button} onPress={onUpgrade}><Text style={ui.buttonText}>Choose a membership</Text></Pressable>
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={onUpgrade}><Text style={ui.secondaryText}>Already subscribed? Restore purchases</Text></Pressable>
        </View>
        <View style={[ui.card,{gap:10}]}>
          <Feather name="camera" size={24} color={colors.green}/>
          <Text style={ui.title}>Try food scanning</Text>
          <Text style={ui.body}>{AI_ENABLED?'3 successful food estimates per month, free. Photos and meal descriptions share this allowance.':'AI scanning is currently unavailable. When enabled, free accounts get 3 successful food estimates per month.'}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Scan food" disabled={!AI_ENABLED} style={[ui.button,!AI_ENABLED&&{opacity:0.5}]} onPress={()=>openEntry('ai')}><Text style={ui.buttonText}>{AI_ENABLED?'Try a free food scan':'Food scanning unavailable'}</Text></Pressable>
          <Text style={ui.caption}>Review the estimate here. Saving meals and daily nutrition tracking require Coach Plus.</Text>
        </View>
      </>:<>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ gap: 5 }}>
          <Text style={ui.eyebrow}>FUEL YOUR PROGRESS</Text>
          <Text style={[ui.title, { fontSize: 30 }]}>Your nutrition</Text>
          <Text style={ui.caption}>{goalLabel(profile.fitnessGoal)}</Text>
        </View>
        <View style={{ backgroundColor: colors.softGreen, borderRadius: 16, padding: 12 }}>
          <Feather name="coffee" size={24} color={colors.green} />
        </View>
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
      <View style={[ui.card, { backgroundColor: colors.hero, gap: 18 }]}>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text style={[ui.eyebrow, { color: colors.heroMuted }]}>CALORIES LOGGED</Text>
            <Text
              accessibilityLabel={`${Math.round(totals.calories)} calories logged`}
              style={{ color: colors.lime, fontSize: 42, fontWeight: '800', marginTop: 8 }}
            >
              {Math.round(totals.calories).toLocaleString()}
              <Text style={{ fontSize: 15 }}> kcal</Text>
            </Text>
            <Text style={{ color: colors.heroMuted, fontSize: 12, marginTop: 5 }}>
              Current estimated target {target.calories.toLocaleString()} kcal
            </Text>
            <Text style={{ color: colors.heroMuted, fontSize: 12, marginTop: 7 }}>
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
            <SvgText
              x="56"
              y="62"
              textAnchor="middle"
              fill="#d9f36a"
              fontSize="22"
              fontWeight="800"
            >
              {Math.round(ratio * 100)}%
            </SvgText>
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
              <Text style={{ color: colors.onHero, fontSize: 16, fontWeight: '800' }}>
                {Math.round(value)}g
              </Text>
              <View
                style={{ height: 4, backgroundColor: '#3b4a34', borderRadius: 2, marginTop: 8 }}
              >
                <View
                  style={{
                    height: 4,
                    borderRadius: 2,
                    backgroundColor: colors.lime,
                    width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`,
                  }}
                />
              </View>
              <Text style={{ color: colors.heroMuted, fontSize: 11, marginTop: 4 }}>
                {label} / {max}g est.
              </Text>
            </View>
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {(
          [
            ['ai', 'Scan food', 'camera', AI_ENABLED ? 'Photo estimate' : 'Photo review · AI off'],
            ['library', 'Food library', 'search', 'Find ingredients'],
            ['manual', 'Quick log', 'plus', 'Enter nutrition'],
          ] as const
        ).map(([mode, label, icon, hint]) => (
          <Pressable
            key={mode}
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => openEntry(mode)}
            style={{
              flex: 1,
              minHeight: 104,
              borderRadius: 19,
              padding: 12,
              backgroundColor: mode === 'ai' ? colors.lime : colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
              gap: 8,
            }}
          >
            <Feather name={icon} size={23} color={mode === 'ai' ? colors.onLime : colors.green} />
            <Text style={{ fontSize: 13, fontWeight: '800', color: mode === 'ai' ? colors.onLime : colors.ink }}>{label}</Text>
            <Text style={{ fontSize: 10, color: mode === 'ai' ? colors.onLime : colors.muted }}>{hint}</Text>
          </Pressable>
        ))}
      </View>
      <SavedMeals key={date} meals={dayMeals} saved={savedMeals} onChange={onSavedMeals}
        onUse={item => review(item.draft, item.source, 'Check the portion size before logging.')} />
      <View style={ui.card}>
        <Text style={ui.title}>Your meals · {date}</Text>
        {mealGroups.map((label) => {
          const entries = dayMeals.filter((m) => (m.mealGroup ?? 'Snack') === label);
          return (
            <View
              key={label}
              style={{ gap: 8, backgroundColor: colors.field, borderRadius: 16, padding: 14 }}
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
                        onPress={() => void remove(m.id)}
                      >
                        <Text style={[ui.link, { color: colors.red }]}>Remove</Text>
                      </Pressable>
                    </View>
                  </View>
                ))
              ) : (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${label}`}
                  onPress={() => openEntry('manual', label)}
                  style={{ paddingVertical: 10 }}
                >
                  <Text style={ui.link}>+ Add {label.toLowerCase()}</Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: guideOpen }}
        onPress={() => setGuideOpen(!guideOpen)}
        style={[ui.secondary, { flexDirection: 'row', justifyContent: 'space-between' }]}
      >
        <Text style={ui.secondaryText}>Nutrition guide</Text>
        <Feather name={guideOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.green} />
      </Pressable>
      {guideOpen && (
        <View style={ui.card}>
          <Text style={ui.label}>{goalLabel(profile.fitnessGoal)}</Text>
          <Text style={ui.body}>{goalNutritionGuide(profile)}</Text>
          <Text style={ui.caption}>
            Targets are starting estimates. Review your trend, energy and recovery before changing
            intake.
          </Text>
        </View>
      )}
      </>}
      {!entryOpen && message ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {message}
        </Text>
      ) : null}
      <Modal
        visible={entryOpen}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeEntry}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.paper }}>
          <View
            style={{
              padding: 20,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={ui.title}>
              {entryMode === 'ai'
                ? 'Scan food'
                : entryMode === 'library'
                  ? 'Find your food'
                  : editing
                    ? 'Edit meal'
                    : 'Add a meal'}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close meal editor"
              onPress={closeEntry}
              style={{ padding: 10 }}
            >
              <Feather name="x" size={24} color={colors.ink} />
            </Pressable>
          </View>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              key={entryMode}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{
                padding: 20,
                gap: 14,
                width: '100%',
                maxWidth: 650,
                alignSelf: 'center',
              }}
            >
              {entryMode === 'ai' && (
                <View style={ui.card}>
                  <Text style={ui.eyebrow}>✦ PHOTO OR DESCRIPTION</Text>
                  <Text style={ui.title}>What’s on your plate?</Text>
                  {!AI_ENABLED && (
                    <View
                      style={{ backgroundColor: colors.softGreen, borderRadius: 14, padding: 16, gap: 10 }}
                    >
                      <Text style={ui.body}>
                        Automatic food recognition is unavailable in this release. Your photo stays
                        on this device for review. Enter nutrition from the label or find an
                        ingredient in the food library.
                      </Text>
                      <Pressable accessibilityRole="button" onPress={() => openEntry('library')}>
                        <Text style={ui.link}>Find food in library</Text>
                      </Pressable>
                      <Pressable accessibilityRole="button" onPress={() => openEntry('manual')}>
                        <Text style={ui.link}>Enter nutrition manually</Text>
                      </Pressable>
                    </View>
                  )}
                  <Text style={ui.body}>
                    {AI_ENABLED
                      ? 'Add a meal photo or description, including portions, oils, sauces and drinks.'
                      : 'Review a photo, then add the foods and portions you ate.'}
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
                  {AI_ENABLED && (
                    <>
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
                        placeholderTextColor={colors.muted}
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
                          {consent ? '☑' : '☐'} I agree to send this photo/description to {AI_PROVIDER_LABEL} for
                          an estimate. The photo will not be saved in my food diary.
                        </Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        style={ui.button}
                        disabled={busy || !allowance || allowance.remaining === 0}
                        onPress={analyze}
                      >
                        {busy ? (
                          <ActivityIndicator color={colors.lime} />
                        ) : (
                          <Text style={ui.buttonText}>Estimate this meal with AI</Text>
                        )}
                      </Pressable>
                      <Text style={ui.caption}>{allowance ? `${allowance.remaining} of ${allowance.limit} estimates remaining this ${allowance.period}. Resets ${new Date(allowance.resetsAt).toLocaleString()} (India time boundary).` : allowanceError || 'Checking scan allowance…'}</Text>
                      <Pressable accessibilityRole="button" onPress={()=>void refreshAllowance()}><Text style={ui.link}>Refresh allowance</Text></Pressable>
                      <Text style={ui.caption}>
                        Successful food estimates use one credit. Photos and descriptions share your allowance. Failed or nonfood estimates use none. Photos cannot reveal exact portions, all ingredients,
                        or allergens. Review and correct the result.
                      </Text>
                    </>
                  )}
                  {estimate && (
                    <View style={{ gap: 10 }}>
                      <Text style={ui.body}>{estimate.summary}</Text>
                      <ReportAI source="meal" content={JSON.stringify(estimate)} />
                      {estimate.assumptions.map((a, i) => (
                        <Text key={i} style={ui.caption}>
                          • {a}
                        </Text>
                      ))}
                      {!scannerOnly && estimate.usable && estimate.items.length > 1 && (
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
                            style={{
                              gap: 6,
                              borderTopWidth: 1,
                              borderTopColor: colors.line,
                              paddingTop: 10,
                            }}
                          >
                            <Text style={ui.body}>
                              {item.name} · ~{Math.round(item.calories)} kcal
                            </Text>
                            <Text style={ui.caption}>{item.portion}</Text>
                            <Text style={ui.caption}>Protein {Math.round(item.protein)}g · Carbs {Math.round(item.carbs)}g · Fat {Math.round(item.fat)}g</Text>
                            {!scannerOnly&&<>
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
                              <Text style={ui.secondaryText}>
                                Review {item.name} before logging
                              </Text>
                            </Pressable>
                            </>}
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
                    USDA reference values per 100g. These are basic ingredients, not exact values
                    for your recipe.
                  </Text>
                  <TextInput
                    accessibilityLabel="Search food library"
                    style={ui.input}
                    value={search}
                    onChangeText={setSearch}
                    placeholderTextColor={colors.muted}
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
                          borderBottomColor: colors.line,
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
                          <Pressable
                            accessibilityRole="link"
                            onPress={() => void Linking.openURL(f.url)}
                          >
                            <Text style={ui.link}>Source</Text>
                          </Pressable>
                        </View>
                      </View>
                    ))}
                </View>
              )}
              {entryMode === 'manual' && (
                <View style={[ui.card, { borderColor: colors.heroMuted }]}>
                  <Text style={ui.title}>{editing ? 'Edit your meal' : 'Log your own meal'}</Text>
                  {editorNote ? <Text style={ui.message}>{editorNote}</Text> : null}
                  <Text style={ui.caption}>
                    Enter values for ONE portion. The diary multiplies them by the number of
                    portions.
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
                      {
                        key: 'protein',
                        label: 'Meal protein',
                        placeholder: 'g per portion (optional)',
                      },
                      {
                        key: 'carbs',
                        label: 'Meal carbs',
                        placeholder: 'g per portion (optional)',
                      },
                      { key: 'fat', label: 'Meal fat', placeholder: 'g per portion (optional)' },
                    ] as const
                  ).map((f) => (
                    <View key={f.key} style={{ gap: 6 }}>
                      <Text style={ui.label}>{f.label}</Text>
                      <TextInput
                        accessibilityLabel={f.label}
                        style={ui.input}
                        keyboardType={
                          ['name', 'portion'].includes(f.key) ? 'default' : 'decimal-pad'
                        }
                        value={form[f.key]}
                        onChangeText={(text) => patch(f.key, text)}
                        placeholder={f.placeholder}
                        placeholderTextColor={colors.muted}
                        maxLength={f.key === 'name' ? 160 : 200}
                      />
                    </View>
                  ))}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ disabled: savingMeal, busy: savingMeal }}
                    disabled={savingMeal}
                    style={ui.button}
                    onPress={() => void log()}
                  >
                    <Text style={ui.buttonText}>
                      {savingMeal ? 'Saving meal…' : editing ? 'Save meal changes' : 'Log meal'}
                    </Text>
                  </Pressable>
                  {editing && (
                    <Pressable
                      accessibilityRole="button"
                      disabled={savingMeal}
                      onPress={() => openEntry('manual')}
                    >
                      <Text style={ui.link}>Cancel edit</Text>
                    </Pressable>
                  )}
                </View>
              )}
              {entryMode === 'manual' && recent.length > 0 && (
                <View style={ui.card}>
                  <Text style={ui.title}>Log it again</Text>
                  {recent.map((m) => (
                    <Pressable
                      key={m.id}
                      accessibilityRole="button"
                      disabled={savingMeal}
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
                    These are ideas, not nutrition estimates. Add your actual portions and recipe
                    values before logging.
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
                            <Text style={[ui.link, { textAlign: 'left' }]}>
                              {option} → enter portions
                            </Text>
                          </Pressable>
                        ))}
                      </View>
                    ))}
                </View>
              )}
              {message ? (
                <Text accessibilityRole="alert" style={ui.message}>
                  {message}
                </Text>
              ) : null}
              <Text style={ui.caption}>
                {scannerOnly?'Food values are estimates. No photo is sent until you consent and request an estimate. Nutrition logging requires Coach Plus.':'Targets and food values are estimates. Blank macros are recorded as 0 for totals; fill them from the label if you need a complete macro log. No photo is sent unless you choose AI estimation and consent.'}
              </Text>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </View>
  );
}
