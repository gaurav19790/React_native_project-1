import { AI_ENABLED, AI_DISABLED_MESSAGE } from '../lib/capabilities';
import ReportAI from './report-ai';
import BirthDatePicker from './birth-date-picker';
import AsyncStorage from '../lib/device-storage';
import { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { UserProfile, getNutritionTargets } from '../data/default-profile';
import { ageFromBirthDate, profileSchema } from '../lib/profile';
import { buildPlan } from '../lib/planner';
import {
  FITNESS_GOALS,
  goalLabel,
  goalNutritionGuide,
  trainingGuide,
} from '../lib/fitness-goals';
import { callService } from '../lib/supabase';
import { useSession } from './session-provider';
import { prefillAccountName } from '../lib/account-profile';
import { useTheme, themed } from './ui';

const steps = [
  'The introduction',
  'Your direction',
  'Your starting point',
  'Your routine',
  'Food & wellbeing',
  'Your personal plan',
];
const titles = [
  'First, let’s meet.',
  'What are you working toward?',
  'Every journey has a starting point.',
  'Make room for you.',
  'A plan for real life.',
  'Meet your next chapter.',
];
const subtitles = [
  'A few details to make this feel a little more personal.',
  'Tell us in your own words, or choose a goal below.',
  'These details help estimate your daily energy needs.',
  'The best routine is the one that fits your week.',
  'Your preferences matter as much as your goals.',
  'Review your details. You can change your plan whenever life changes.',
];

export default function PersonalOnboarding({
  initialProfile,
  onComplete,
  onAccount,
  preview = false,
}: {
  initialProfile: UserProfile;
  onComplete: (p: UserProfile) => void;
  onAccount?: () => void;
  preview?: boolean;
}) {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const { session } = useSession();
  const draftKey = `gymcoach:onboarding:${session?.user.id ?? 'demo'}`;
  const [draft, setDraft] = useState(() =>
    prefillAccountName(initialProfile, session?.user.displayName),
  );
  const [measurements, setMeasurements] = useState<Partial<Record<'heightCm' | 'weightKg' | 'targetWeightKg', string>>>({});
  const [step, setStep] = useState(0);
  const [loaded, setLoaded] = useState(preview);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [suggestion, setSuggestion] = useState<{
    fitnessGoal: UserProfile['fitnessGoal'];
    explanation: string;
  } | null>(null);
  const { width, height } = useWindowDimensions();
  const wide = width >= 850;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [step]);
  useEffect(() => {
    let active = true;
    if (preview) {
      return () => {
        active = false;
      };
    }
    AsyncStorage.getItem(draftKey)
      .then((raw) => {
        if (raw && active) {
          try {
            const saved = JSON.parse(raw);
            setDraft(
              prefillAccountName(
                { ...initialProfile, ...saved.profile },
                session?.user.displayName,
              ),
            );
            setMeasurements(saved.measurements ?? {});
            setStep(Math.max(0, Math.min(5, Number(saved.step) || 0)));
          } catch {}
        }
      })
      .finally(() => {
        if (active) {
          setDraft((current) => prefillAccountName(current, session?.user.displayName));
          setLoaded(true);
        }
      });
    return () => {
      active = false;
    };
  }, [draftKey, initialProfile, session?.user.displayName, preview]);
  useEffect(() => {
    if (loaded && !preview)
      AsyncStorage.setItem(draftKey, JSON.stringify({ profile: draft, step, measurements })).catch(() => {});
  }, [draft, step, loaded, draftKey, preview, measurements]);
  const patch = (p: Partial<UserProfile>) => {
    setDraft((current) => ({ ...current, ...p }));
    setError('');
  };
  const text = (
    label: string,
    key: 'name' | 'dateOfBirth' | 'city' | 'country' | 'goalDescription' | 'healthNotes',
    placeholder: string,
    multiline = false,
  ) => (
    <View key={key} style={{ gap: 8, marginBottom: 12 }}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[ui.input, multiline && { minHeight: 100, textAlignVertical: 'top' }]}
        value={draft[key]}
        onChangeText={(value) => patch({ [key]: value })}
        placeholderTextColor={colors.muted}
        placeholder={placeholder}
        multiline={multiline}
        maxLength={multiline ? 1000 : key === 'name' ? 80 : 100}
      />
    </View>
  );
  const number = (label: string, key: 'heightCm' | 'weightKg' | 'targetWeightKg') => (
    <View style={{ flex: 1, minWidth: 130 }} key={key}>
      <Text style={ui.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={ui.input}
        keyboardType="decimal-pad"
        value={measurements[key] ?? String(draft[key] ?? '')}
        onChangeText={(value) => {
          setMeasurements(current => ({ ...current, [key]: value }));
          patch({ [key]: value.trim() ? Number(value.replace(',', '.')) : NaN });
        }}
      />
    </View>
  );
  const chips = <T extends string | number>(
    values: { value: T; label: string }[],
    selected: T,
    onChange: (value: T) => void,
  ) => (
    <View style={ui.row}>
      {values.map((v) => (
        <Pressable
          key={v.value}
          accessibilityRole="button"
          aria-pressed={selected === v.value}
          accessibilityState={{ selected: selected === v.value }}
          onPress={() => onChange(v.value)}
          style={[ui.chip, selected === v.value && ui.chipActive]}
        >
          <Text style={[ui.chipText, selected === v.value && ui.chipTextActive]}>{v.label}</Text>
        </Pressable>
      ))}
    </View>
  );
  const check = (label: string, checked: boolean, action: () => void) => (
    <Pressable
      key={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={s.checkRow}
      onPress={action}
    >
      <View style={[s.checkbox, checked && { backgroundColor: colors.hero }]}>
        <Text style={{ color: colors.lime }}>{checked ? '✓' : ''}</Text>
      </View>
      <Text style={[ui.body, { flex: 1 }]}>{label}</Text>
    </Pressable>
  );
  const next = () => {
    const candidate = { ...draft, age: ageFromBirthDate(draft.dateOfBirth) };
    const result = profileSchema.safeParse(candidate);
    const fields =
      step === 0
        ? ['name', 'dateOfBirth', 'city', 'country']
        : step === 1
          ? ['goalDescription']
          : step === 2
            ? ['heightCm', 'weightKg', 'targetWeightKg']
            : step === 3
              ? ['workoutDaysPerWeek', 'sessionDurationMinutes']
              : step === 4
                ? ['foodAllergies', 'healthNotes']
                : null;
    if (!result.success) {
      const issue = result.error.issues.find((i) => !fields || fields.includes(String(i.path[0])));
      if (issue) {
        setError(issue.message);
        return;
      }
    }
    setError('');
    if (step === 5 && result.success) {
      onComplete(result.data);
      if (!preview) void AsyncStorage.removeItem(draftKey);
    } else {
      setDraft(candidate);
      setStep(step + 1);
    }
  };
  const interpret = async () => {
    if (preview) { setError('AI requests are unavailable in this preview.'); return; }
    if (!AI_ENABLED) {
      setError(AI_DISABLED_MESSAGE);
      return;
    }
    if (busy) return;
    if (!session) {
      setError('Sign in to use AI. You can still choose your goal below in the demo.');
      return;
    }
    if (!draft.aiConsent) {
      setError('Enable AI assistance below before sending your goal.');
      return;
    }
    if (draft.goalDescription.trim().length < 10) {
      setError('Tell us a little more about your goal first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      setSuggestion(
        await callService('ai-coach', {
          action: 'interpret',
          goal: draft.goalDescription,
          consent: true,
        }),
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'AI is unavailable. Choose a goal below.');
    } finally {
      setBusy(false);
    }
  };
  const targets = getNutritionTargets(draft);
  const plan = buildPlan(draft);
  return (
    <SafeAreaView style={ui.safe}>
      {onAccount && (
        <Pressable
          accessibilityRole="button"
          style={{ alignSelf: 'flex-end', padding: 14 }}
          onPress={onAccount}
        >
          <Text style={ui.link}>Account & privacy</Text>
        </Pressable>
      )}
      <View style={s.shell}>
        {wide && (
          <View style={s.sidebar}>
            <View style={s.brand}>
              <View style={ui.logo}>
                <Text style={ui.logoText}>g.</Text>
              </View>
              <Text style={s.brandName}>gymcoach</Text>
            </View>
            <Text style={s.sidebarTitle}>
              Your body.{'\n'}Your goals.{'\n'}Your coach.
            </Text>
            <Text style={s.sidebarBody}>
              A little about you. A whole new way to show up for yourself.
            </Text>
            <View style={{ gap: 17, marginTop: 26 }}>
              {steps.map((label, i) => (
                <View key={label} style={s.stepRow}>
                  <View style={[s.stepCircle, i <= step && s.stepCircleActive]}>
                    <Text style={[s.stepNumber, i <= step && { color: colors.onLime }]}>
                      {i < step ? '✓' : `0${i + 1}`}
                    </Text>
                  </View>
                  <Text style={{ color: i <= step ? '#f2f6ed' : '#899485', fontSize: 13 }}>
                    {label}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ flex: 1 }} />
            {height > 880 && (
              <View style={s.quote}>
                <Text style={s.quoteText}>Small steps.{'\n'}Stronger every day.</Text>
                <Text style={s.sidebarBody}>BUILT FOR YOUR EVERYDAY</Text>
              </View>
            )}
          </View>
        )}
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[s.content, wide && { paddingHorizontal: 64 }]}
          >
            <View style={s.top}>
              <Text style={s.wordmark}>
                gymcoach<Text style={{ color: colors.green }}>.</Text>
              </Text>
              <Text style={ui.caption}>YOUR PERSONAL BLUEPRINT</Text>
            </View>
            <View style={s.progress}>
              {steps.map((v, i) => (
                <View
                  key={v}
                  style={[s.progressSegment, i <= step && { backgroundColor: colors.green }]}
                />
              ))}
            </View>
            <Text style={[ui.eyebrow, { marginTop: 30 }]}>
              STEP 0{step + 1} / 06 · {steps[step].toUpperCase()}
            </Text>
            <Text
              style={[
                ui.largeTitle,
                { marginTop: 12, fontSize: wide ? 38 : 31, lineHeight: wide ? 44 : 37 },
              ]}
            >
              {titles[step]}
            </Text>
            <Text style={[ui.subtitle, { marginTop: 12, marginBottom: 26 }]}>
              {subtitles[step]}
            </Text>
            {step === 0 && (
              <>
                {session?.user.email && (
                  <Text style={ui.caption}>Signed in as {session.user.email}</Text>
                )}
                {text('What should we call you?', 'name', 'Your name')}
                <Text style={ui.caption}>
                  Google can supply your name and email. Enter your birth date and fitness details
                  below.
                </Text>
                <View style={{ gap: 8, marginBottom: 12 }}>
                  <Text style={ui.label}>Date of birth</Text>
                  <BirthDatePicker value={draft.dateOfBirth} onChange={(dateOfBirth) => patch({ dateOfBirth, age: ageFromBirthDate(dateOfBirth) })} />
                </View>
                <Text style={ui.caption}>For adults aged 18 and over.</Text>
                <View style={ui.row}>
                  <View style={{ flex: 1 }}>{text('City', 'city', 'e.g. Bengaluru')}</View>
                  <View style={{ flex: 1 }}>{text('Country', 'country', 'e.g. India')}</View>
                </View>
                <View style={s.note}>
                  <Text style={ui.body}>
                    Your plan starts with your life. Your name, birth date, and city are kept out of
                    AI requests.
                  </Text>
                </View>
              </>
            )}
            {step === 1 && (
              <>
                {text(
                  'Describe your ideal outcome',
                  'goalDescription',
                  'I want to get stronger and gain muscle while training three days a week…',
                  true,
                )}
                {AI_ENABLED && (
                  <>
                    {check(
                      'Use AI to interpret my goal and explain my plan. My goal and selected fitness details will be sent to OpenAI when I request assistance.',
                      draft.aiConsent,
                      () => patch({ aiConsent: !draft.aiConsent }),
                    )}
                    <Pressable
                      disabled={busy}
                      accessibilityRole="button"
                      style={ui.secondary}
                      onPress={interpret}
                    >
                      {busy ? (
                        <ActivityIndicator color={colors.muted} />
                      ) : (
                        <Text style={ui.secondaryText}>✦ Help me choose with AI</Text>
                      )}
                    </Pressable>
                  </>
                )}
                {!AI_ENABLED && (
                  <Text style={ui.caption}>
                    Choose a goal below. AI assistance is off in this release.
                  </Text>
                )}
                {AI_ENABLED && suggestion && (
                  <View style={s.note}>
                    <Text style={ui.body}>{suggestion.explanation}</Text>
                    <ReportAI source="goal" content={suggestion.explanation} />
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => {
                        patch({ fitnessGoal: suggestion.fitnessGoal });
                        setSuggestion(null);
                      }}
                    >
                      <Text style={ui.link}>
                        Use this goal: {goalLabel(suggestion.fitnessGoal)} →
                      </Text>
                    </Pressable>
                  </View>
                )}
                <Text style={ui.label}>Choose your focus</Text>
                {FITNESS_GOALS.map((g) => (
                  <Pressable
                    key={g.value}
                    accessibilityRole="button"
                    aria-pressed={draft.fitnessGoal === g.value}
                    accessibilityState={{ selected: draft.fitnessGoal === g.value }}
                    onPress={() => patch({ fitnessGoal: g.value })}
                    style={[s.goal, draft.fitnessGoal === g.value && s.goalSelected]}
                  >
                    <Text style={s.goalIcon}>{g.symbol}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={s.goalTitle}>{g.label}</Text>
                      <Text style={ui.caption}>{g.detail}</Text>
                    </View>
                    <Text style={ui.secondaryText}>{draft.fitnessGoal === g.value ? '●' : '○'}</Text>
                  </Pressable>
                ))}
                <Text style={ui.caption}>
                  These are training goals, not fixed body types. You can change your focus as you
                  progress.
                </Text>
                <View style={s.note}>
                  <Text style={ui.body}>{draft.fitnessGoal === 'lean_muscle'
                    ? 'You can choose a lower, equal or higher target weight. Your next step sets the direction of your plan.'
                    : goalNutritionGuide(draft)}</Text>
                </View>
              </>
            )}
            {step === 2 && (
              <>
                <View style={ui.row}>
                  {number('Height · cm', 'heightCm')}
                  {number('Current weight · kg', 'weightKg')}
                  {number('Target weight · kg', 'targetWeightKg')}
                </View>
                {draft.fitnessGoal === 'lean_muscle' &&
                  [draft.weightKg, draft.targetWeightKg].every(weight => weight >= 25 && weight <= 350) && (
                    <View style={s.note}>
                      <Text style={ui.label}>{draft.weightKg} kg → {draft.targetWeightKg} kg</Text>
                      <Text style={ui.body}>{goalNutritionGuide(draft)}</Text>
                    </View>
                  )}
                <Text style={ui.label}>Sex used for energy estimate</Text>
                {chips(
                  [
                    { value: 'male', label: 'Male' },
                    { value: 'female', label: 'Female' },
                  ],
                  draft.gender,
                  (v) => patch({ gender: v }),
                )}
                <Text style={ui.caption}>
                  Used only as an input to the calorie formula. Targets are estimates.
                </Text>
                <Text style={ui.label}>Training experience</Text>
                {chips(
                  ['beginner', 'intermediate', 'advanced'].map((v) => ({
                    value: v as UserProfile['experienceLevel'],
                    label: v[0].toUpperCase() + v.slice(1),
                  })),
                  draft.experienceLevel,
                  (v) => patch({ experienceLevel: v }),
                )}
                <View style={s.note}>
                  <Text style={ui.body}>
                    Focus on habits and strength alongside the scale. Your target is a direction,
                    with no promised deadline.
                  </Text>
                  <Text style={ui.caption}>
                    You can review or change your target weight in Profile.
                  </Text>
                  <Text style={ui.caption}>{trainingGuide(draft).recovery}</Text>
                </View>
              </>
            )}
            {step === 3 && (
              <>
                <Text style={ui.label}>Where will you train?</Text>
                {chips(
                  [
                    { value: 'gym', label: 'At the gym' },
                    { value: 'home', label: 'At home' },
                  ],
                  draft.workoutLocation,
                  (v) =>
                    patch({
                      workoutLocation: v,
                      availableEquipment:
                        v === 'home' ? [] : ['dumbbells', 'barbell', 'cable_machine', 'machines'],
                    }),
                )}
                <Text style={ui.label}>Days of movement per week</Text>
                {chips(
                  [2, 3, 4, 5, 6, 7].map((v) => ({ value: v, label: String(v) })),
                  draft.workoutDaysPerWeek,
                  (v) => patch({ workoutDaysPerWeek: v }),
                )}
                <Text style={ui.caption}>
                  Six- and seven-day routines include gentle recovery sessions.
                </Text>
                <Text style={ui.label}>Time per session</Text>
                {chips(
                  [15, 30, 45, 60, 75, 90].map((v) => ({ value: v, label: `${v} min` })),
                  draft.sessionDurationMinutes,
                  (v) => patch({ sessionDurationMinutes: v }),
                )}
                <Text style={ui.label}>Available equipment</Text>
                {['dumbbells', 'barbell', 'cable_machine', 'machines'].map((v) =>
                  check(
                    v === 'machines' ? 'Gym machines' : v.replace('_', ' '),
                    draft.availableEquipment.includes(v),
                    () =>
                      patch({
                        availableEquipment: draft.availableEquipment.includes(v)
                          ? draft.availableEquipment.filter((x) => x !== v)
                          : [...draft.availableEquipment, v],
                      }),
                  ),
                )}
                <Text style={ui.caption}>
                  No equipment? Leave all options unchecked for bodyweight training.
                </Text>
                <Text style={ui.label}>Outside training, my days are…</Text>
                {chips(
                  [
                    { value: 'sedentary', label: 'Mostly sitting' },
                    { value: 'lightly_active', label: 'Lightly active' },
                    { value: 'moderately_active', label: 'Moderately active' },
                    { value: 'very_active', label: 'Very active' },
                  ],
                  draft.activityLevel,
                  (v) => patch({ activityLevel: v }),
                )}
              </>
            )}
            {step === 4 && (
              <>
                <Text style={ui.label}>Food preference</Text>
                {chips(
                  [
                    { value: 'vegetarian', label: 'Vegetarian' },
                    { value: 'omnivore', label: 'No preference' },
                  ],
                  draft.dietPreference,
                  (v) => patch({ dietPreference: v }),
                )}
                <Text style={ui.label}>Food allergies · optional</Text>
                <TextInput
                  accessibilityLabel="Food allergies"
                  style={ui.input}
                  placeholderTextColor={colors.muted}
                  placeholder="Separate with commas, e.g. peanuts, milk"
                  value={draft.foodAllergies.join(',')}
                  onChangeText={(v) =>
                    patch({
                      foodAllergies: v
                        .split(',')
                        .map((x) => x.trim())
                        .slice(0, 20),
                    })
                  }
                  onEndEditing={() => patch({ foodAllergies: draft.foodAllergies.filter(Boolean) })}
                />
                <Text style={ui.caption}>
                  When allergies are listed, unverified meal suggestions are hidden.
                </Text>
                {text(
                  'Anything that affects your training? · optional',
                  'healthNotes',
                  'Injuries, limitations, or movements you avoid…',
                  true,
                )}
                <View style={s.note}>
                  <Text style={ui.body}>
                    If an injury or health condition affects exercise or nutrition, get a qualified
                    professional’s guidance before following a starter plan. The app does not assess
                    medical suitability.
                  </Text>
                </View>
              </>
            )}
            {step === 5 && (
              <>
                <View style={s.planHero}>
                  <Text style={[ui.eyebrow, { color: colors.lime }]}>
                    {draft.name.toUpperCase()}’S STARTER PLAN
                  </Text>
                  <Text style={s.planTitle}>
                    {draft.fitnessGoal === 'lean_muscle' && draft.targetWeightKg < draft.weightKg
                      ? 'Fat loss & strength'
                      : draft.fitnessGoal === 'lean_muscle'
                      ? 'Grow at your own pace.'
                      : draft.fitnessGoal === 'bulking'
                        ? 'Build with purpose.'
                        : draft.fitnessGoal === 'cutting'
                          ? 'Find your stronger.'
                          : 'Keep showing up.'}
                  </Text>
                  <Text style={s.sidebarBody}>
                    {draft.workoutDaysPerWeek} days / week · {draft.sessionDurationMinutes} min ·{' '}
                    {draft.workoutLocation}
                  </Text>
                  <View style={[ui.row, { marginTop: 22 }]}>
                    <View style={{ flex: 1 }}>
                      <Text style={s.planMetric}>
                        {Number.isFinite(targets.calories)
                          ? targets.calories.toLocaleString()
                          : '—'}
                      </Text>
                      <Text style={s.sidebarBody}>estimated kcal / day</Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.planMetric}>{targets.protein}g</Text>
                      <Text style={s.sidebarBody}>estimated protein / day</Text>
                    </View>
                  </View>
                </View>
                <Text style={ui.label}>Your week at a glance</Text>
                <Text style={ui.caption}>
                  {goalLabel(draft.fitnessGoal)} ·{' '}
                  {plan.workout.split.filter((day) => day.focus !== 'Active recovery').length}{' '}
                  strength sessions ·{' '}
                  {plan.workout.split.filter((day) => day.focus === 'Active recovery').length}{' '}
                  recovery sessions
                </Text>
                {plan.workout.split.map((day) => (
                  <View key={day.day} style={s.reviewRow}>
                    <Text style={ui.body}>{day.day}</Text>
                    <Text style={[ui.body, { fontWeight: '700' }]}>{day.focus}</Text>
                  </View>
                ))}
                <View style={s.note}>
                  <Text style={ui.body}>
                    A profile-based starter plan, with{' '}
                    {AI_ENABLED && draft.aiConsent
                      ? 'optional AI guidance when you request it'
                      : 'AI assistance turned off'}
                    . Adjust exercise intensity to your ability. Nutrition targets and meal values
                    are estimates.
                  </Text>
                </View>
                <Text style={ui.caption}>
                  {draft.city}, {draft.country} · {draft.weightKg} kg → {draft.targetWeightKg} kg ·{' '}
                  {draft.dietPreference}
                </Text>
              </>
            )}
            {error ? (
              <Text accessibilityRole="alert" style={[ui.message, { marginTop: 16 }]}>
                {error}
              </Text>
            ) : null}
            <View style={s.footer}>
              {step > 0 && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setStep(step - 1);
                    setError('');
                  }}
                  style={[ui.secondary, { minWidth: 80 }]}
                >
                  <Text style={ui.secondaryText}>Back</Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={!loaded || busy}
                onPress={next}
                style={[ui.button, { flex: 1 }]}
              >
                <Text style={ui.buttonText}>
                  {step === 5
                    ? preview
                      ? 'Close walkthrough →'
                      : 'Start my journey →'
                    : 'Continue →'}
                </Text>
              </Pressable>
            </View>
            <Text style={[ui.caption, { textAlign: 'center', marginTop: 16 }]}>
              {session
                ? 'Your draft is saved on this device. Your completed profile syncs to your account.'
                : 'Local demo · Your progress stays on this device.'}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </SafeAreaView>
  );
}
const useStyles = themed(colors => StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 340, backgroundColor: colors.hero, padding: 35 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  brandName: { color: colors.onHero, fontSize: 23, fontWeight: '800', letterSpacing: -1 },
  sidebarTitle: {
    color: '#f6f8f0',
    fontSize: 36,
    lineHeight: 42,
    fontWeight: '800',
    letterSpacing: -1.8,
    marginTop: 28,
  },
  sidebarBody: { color: colors.heroMuted, fontSize: 12, lineHeight: 20, marginTop: 8 },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: 15 },
  stepCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: { backgroundColor: colors.lime, borderColor: colors.lime },
  stepNumber: { color: '#9eab95', fontSize: 10, fontWeight: '800' },
  quote: { marginTop: 35, borderTopColor: colors.muted, borderTopWidth: 1, paddingTop: 22 },
  quoteText: { color: colors.heroMuted, fontSize: 24, lineHeight: 30, fontWeight: '600' },
  content: {
    flexGrow: 1,
    width: '100%',
    maxWidth: 850,
    alignSelf: 'center',
    padding: 26,
    paddingBottom: 40,
    gap: 8,
  },
  top: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 18,
  },
  wordmark: { fontSize: 23, fontWeight: '900', color: colors.ink, letterSpacing: -1 },
  progress: { flexDirection: 'row', gap: 5 },
  progressSegment: { height: 4, flex: 1, backgroundColor: colors.line, borderRadius: 3 },
  note: { padding: 17, backgroundColor: colors.softGreen, borderRadius: 14, marginVertical: 12 },
  checkRow: { flexDirection: 'row', gap: 12, alignItems: 'center', paddingVertical: 11 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: colors.heroMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  goal: {
    backgroundColor: colors.surface,
    borderRadius: 17,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginTop: 7,
  },
  goalSelected: { borderColor: colors.green, backgroundColor: colors.softGreen },
  goalIcon: { color: colors.muted, fontSize: 28 },
  goalTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', marginBottom: 4 },
  footer: { flexDirection: 'row', gap: 14, marginTop: 24 },
  planHero: { backgroundColor: colors.hero, borderRadius: 22, padding: 25, marginBottom: 16 },
  planTitle: { color: colors.onHero, fontSize: 27, fontWeight: '800', marginTop: 14 },
  planMetric: { color: colors.lime, fontSize: 30, fontWeight: '800' },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: colors.line,
  },
}));
