import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Ellipse, Line, Path, Rect } from 'react-native-svg';
import { DietPreference, FitnessGoal, UserProfile, getNutritionTargets } from '../data/default-profile';

const C = { ink: '#111310', muted: '#74786f', line: '#e6e8e2', paper: '#f5f6f2', white: '#fff', lime: '#d9f36a', green: '#345620', softGreen: '#eff5df', error: '#a33b34' };
const pages = [
  { title: 'Let’s make a plan', subtitle: 'What would you like to work toward?' },
  { title: 'A little about you', subtitle: 'We use this to estimate a safe starting point.' },
  { title: 'Your training routine', subtitle: 'We’ll shape the schedule around your week.' },
  { title: 'Food that fits you', subtitle: 'Your plan starts with meals you can actually eat.' },
];
const introSlides = [
  { title: 'Welcome to GymCoach', body: 'Your simple, personal guide to training, nutrition, and steady progress.' },
  { title: 'Track meals with ease', body: 'Log what you eat and follow estimated calories and macros throughout your day.' },
  { title: 'Build toward your goals', body: 'Set your target and bring your workouts, food, and progress together.' },
];

function IntroIllustration({ page }: { page: number }) {
  return <Svg width="100%" height="100%" viewBox="0 0 320 260" preserveAspectRatio="xMidYMid meet">
    <Path d="M0 196 C58 216 93 215 145 202 C215 184 256 225 320 192 L320 260 L0 260 Z" fill="#c9f2eb" />
    <Circle cx="45" cy="63" r="4" fill="#8ed8d3" /><Circle cx="274" cy="42" r="5" fill="#a8e4dd" />
    {page === 0 ? <>
      <Circle cx="160" cy="130" r="55" fill="#b8eee4" />
      <Circle cx="160" cy="85" r="23" fill="#f4c9a8" stroke="#182b3b" strokeWidth="2" />
      <Path d="M137 84 Q137 55 161 58 Q184 59 183 84 Q175 72 164 71 Q151 78 137 84" fill="#182b3b" />
      <Path d="M128 194 Q130 122 160 119 Q190 122 192 194 Z" fill="#38a8af" stroke="#182b3b" strokeWidth="2" />
      <Rect x="24" y="113" width="55" height="39" rx="12" fill="#fff" stroke="#182b3b" strokeWidth="1.5" /><Path d="M36 127h30M36 137h20" stroke="#45b79a" strokeWidth="4" strokeLinecap="round" />
      <Rect x="235" y="124" width="58" height="43" rx="10" fill="#fff" stroke="#182b3b" strokeWidth="1.5" /><Path d="M244 155l11-12 9 5 15-16" fill="none" stroke="#45b79a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx="56" cy="70" r="20" fill="#fff" stroke="#182b3b" strokeWidth="1.5" /><Circle cx="56" cy="70" r="9" fill="#f26e63" /><Path d="M54 58l2-6 5 5" fill="none" stroke="#345620" strokeWidth="2" />
      <Circle cx="261" cy="75" r="21" fill="#fff" stroke="#182b3b" strokeWidth="1.5" /><Path d="M251 78q10-24 20 0q-10 15-20 0" fill="#70b85a" stroke="#345620" strokeWidth="1.5" /><Circle cx="261" cy="76" r="4" fill="#795633" />
    </> : null}
    {page === 1 ? <>
      <Ellipse cx="133" cy="144" rx="84" ry="68" fill="#fff" stroke="#182b3b" strokeWidth="2" />
      <Ellipse cx="133" cy="144" rx="71" ry="55" fill="#def2df" />
      <Circle cx="103" cy="128" r="15" fill="#ee765e" /><Circle cx="143" cy="119" r="13" fill="#f1c758" /><Circle cx="161" cy="152" r="17" fill="#f1a05f" /><Path d="M84 156q18-26 37 0q-18 21-37 0" fill="#78b55b" /><Path d="M127 159q16-20 31 0q-16 18-31 0" fill="#4e9c6d" />
      <Rect x="213" y="81" width="65" height="118" rx="12" fill="#203047" /><Rect x="218" y="92" width="55" height="91" rx="7" fill="#fff" /><Circle cx="246" cy="137" r="20" fill="#dff3eb" /><Circle cx="238" cy="132" r="7" fill="#ed735d" /><Circle cx="251" cy="128" r="7" fill="#f1c758" /><Path d="M236 143q12-17 22 0q-10 12-22 0" fill="#70ad55" />
      <Rect x="222" y="49" width="80" height="29" rx="14" fill="#38aeb6" /><Circle cx="237" cy="63" r="6" fill="#fff" /><Path d="M237 58l-3 6h6z" fill="#ed795d" /><Path d="M249 63h39" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <Path d="M63 61l-8-13M77 54l-2-14M192 57l7-12" stroke="#45b79a" strokeWidth="3" strokeLinecap="round" />
    </> : null}
    {page === 2 ? <>
      <Path d="M27 179 L88 125 L139 150 L213 83 L281 53" fill="none" stroke="#4aa9c2" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M266 51l18 1-7 18" fill="none" stroke="#45c9a1" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
      <Line x1="47" y1="174" x2="47" y2="93" stroke="#45c9a1" strokeWidth="5" /><Path d="M37 104l10-16 10 16" fill="none" stroke="#45c9a1" strokeWidth="5" strokeLinejoin="round" />
      <Circle cx="155" cy="78" r="17" fill="#f4c9a8" stroke="#182b3b" strokeWidth="1.5" /><Path d="M138 77q2-25 25-20q12 4 9 22l-7-10-17 1z" fill="#182b3b" />
      <Path d="M136 97q18-10 36 0l10 49-9 4-1 49h-13l-4-43-6 43h-13l3-49-10-3z" fill="#38b992" stroke="#182b3b" strokeWidth="2" />
      <Path d="M139 108l-19 22M169 108l13-19M141 198l-10 15h24M171 198l12 15h-24" fill="none" stroke="#182b3b" strokeWidth="5" strokeLinecap="round" />
      <Rect x="93" y="207" width="106" height="14" rx="7" fill="#e7f6f2" stroke="#182b3b" strokeWidth="1.5" /><Rect x="132" y="195" width="28" height="11" rx="3" fill="#45a8bb" />
      <Circle cx="250" cy="109" r="25" fill="#fff" stroke="#182b3b" strokeWidth="1.5" /><Path d="M238 109h24M250 97v24" stroke="#45b79a" strokeWidth="4" strokeLinecap="round" />
    </> : null}
  </Svg>;
}

type Props = { initialProfile: UserProfile; onComplete: (profile: UserProfile) => void };

export default function OnboardingFlow({ initialProfile, onComplete }: Props) {
  const [introPage, setIntroPage] = useState<number | null>(0);
  const [page, setPage] = useState(0);
  const [draft, setDraft] = useState<UserProfile>(initialProfile);
  const [numeric, setNumeric] = useState({ age: String(initialProfile.age), heightCm: String(initialProfile.heightCm), weightKg: String(initialProfile.weightKg), targetWeightKg: String(initialProfile.targetWeightKg) });
  const [error, setError] = useState('');
  const patch = (values: Partial<UserProfile>) => { setDraft((current) => ({ ...current, ...values })); setError(''); };

  const updateNumber = (key: keyof typeof numeric, text: string) => {
    setNumeric((current) => ({ ...current, [key]: text }));
    const value = Number(text.replace(',', '.'));
    if (Number.isFinite(value) && value > 0) patch({ [key]: value } as Partial<UserProfile>);
  };

  const continuePage = () => {
    if (page === 1) {
      const age = Number(numeric.age); const height = Number(numeric.heightCm); const weight = Number(numeric.weightKg); const target = Number(numeric.targetWeightKg);
      if (!Number.isInteger(age) || age < 13 || age > 100) { setError('Enter an age from 13 to 100.'); return; }
      if (height < 100 || height > 250) { setError('Enter a height from 100 to 250 cm.'); return; }
      if (weight < 25 || weight > 350) { setError('Enter a weight from 25 to 350 kg.'); return; }
      if (target < 25 || target > 350) { setError('Enter a target weight from 25 to 350 kg.'); return; }
      patch({ age, heightCm: height, weightKg: weight, targetWeightKg: target });
    }
    if (page < pages.length - 1) setPage((current) => current + 1);
    else onComplete(draft);
  };

  const targets = getNutritionTargets(draft);
  const goalOptions: [FitnessGoal, string, string][] = [
    ['cutting', 'Lose body fat', 'Keep strength while leaning out'],
    ['bulking', 'Build muscle', 'Gain weight with a strength plan'],
    ['lean_muscle', 'Build lean muscle', 'Gradual growth near maintenance'],
    ['normal', 'Stay fit', 'Maintain weight and build consistency'],
  ];
  const choice = (label: string, selected: boolean, action: () => void, detail?: string) => <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={action} style={[styles.choice, selected && styles.choiceSelected]} key={label}><View style={styles.choiceText}><Text style={[styles.choiceLabel, selected && styles.choiceLabelSelected]}>{label}</Text>{detail ? <Text style={[styles.choiceDetail, selected && styles.choiceDetailSelected]}>{detail}</Text> : null}</View><View style={[styles.radio, selected && styles.radioSelected]}>{selected ? <View style={styles.radioDot} /> : null}</View></Pressable>;
  const chip = (label: string, selected: boolean, action: () => void) => <Pressable accessibilityRole="button" accessibilityState={{ selected }} key={label} onPress={action} style={[styles.chip, selected && styles.chipSelected]}><Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text></Pressable>;
  const numberField = (label: string, value: string, onChangeText: (text: string) => void, suffix: string, decimal = false) => <View style={styles.field} key={label}><Text style={styles.fieldLabel}>{label}</Text><View style={styles.inputWrap}><TextInput accessibilityLabel={label} keyboardType={decimal ? 'decimal-pad' : 'number-pad'} value={value} onChangeText={onChangeText} selectTextOnFocus style={styles.input} /><Text style={styles.suffix}>{suffix}</Text></View></View>;

  const { height: screenHeight } = useWindowDimensions();
  if (introPage !== null) {
    const slide = introSlides[introPage];
    const next = () => introPage === introSlides.length - 1 ? setIntroPage(null) : setIntroPage(introPage + 1);
    return <SafeAreaView style={styles.introSafe} edges={['top', 'bottom']}>
      <View style={styles.introScreen}>
        <View style={styles.introTop}><View style={styles.introBrandRow}><View style={styles.introLogo}><Text style={styles.introLogoText}>G</Text></View><Text style={styles.introBrand}>GymCoach</Text></View><Pressable accessibilityRole="button" onPress={() => setIntroPage(null)}><Text style={styles.skipText}>Skip</Text></Pressable></View>
        <Text style={styles.introTitle}>{slide.title}</Text>
        <View style={[styles.illustrationPanel, { height: Math.min(285, Math.max(205, screenHeight * 0.34)) }]}><View style={styles.blobTop} /><View style={styles.blobBottom} /><IntroIllustration page={introPage} /></View>
        <Text style={styles.introBody}>{slide.body}</Text>
        <View style={styles.introFooter}><Pressable accessibilityRole="button" onPress={next} style={({ pressed }) => [styles.introButton, pressed && styles.nextPressed]}><Text style={styles.introButtonText}>{introPage === introSlides.length - 1 ? 'Get Started' : 'Next'}</Text><Text style={styles.introButtonArrow}>{introPage === introSlides.length - 1 ? '→' : '›'}</Text></Pressable><View style={styles.introDots}>{introSlides.map((item, index) => <Pressable key={item.title} accessibilityRole="button" accessibilityLabel={`Go to introduction ${index + 1}`} onPress={() => setIntroPage(index)} style={[styles.introDot, index === introPage && styles.introDotActive]} />)}</View></View>
      </View>
    </SafeAreaView>;
  }

  return <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.top}><View style={styles.brandRow}><Text style={styles.brand}>GymCoach</Text><Text style={styles.stepText}>STEP {page + 1} OF {pages.length}</Text></View><View style={styles.progressRow}>{pages.map((item, index) => <View key={item.title} style={[styles.progress, index <= page && styles.progressActive]} />)}</View></View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Text style={styles.eyebrow}>PERSONAL TRAINING, MADE SIMPLE</Text><Text style={styles.title}>{pages[page].title}</Text><Text style={styles.subtitle}>{pages[page].subtitle}</Text>

        {page === 0 ? <>
          <Text style={styles.section}>Choose your goal</Text>
          {goalOptions.map(([goal, label, detail]) => choice(label, draft.fitnessGoal === goal, () => patch({ fitnessGoal: goal }), detail))}
          <Text style={styles.section}>Your training experience</Text>
          <View style={styles.chipRow}>{(['beginner', 'intermediate', 'advanced'] as const).map((level) => chip(level[0].toUpperCase() + level.slice(1), draft.experienceLevel === level, () => patch({ experienceLevel: level })))}</View>
        </> : null}

        {page === 1 ? <>
          <View style={styles.fieldGrid}>
            {numberField('Age', numeric.age, (text) => updateNumber('age', text), 'years')}
            {numberField('Height', numeric.heightCm, (text) => updateNumber('heightCm', text), 'cm')}
            {numberField('Current weight', numeric.weightKg, (text) => updateNumber('weightKg', text), 'kg', true)}
            {numberField('Target weight', numeric.targetWeightKg, (text) => updateNumber('targetWeightKg', text), 'kg', true)}
          </View>
          <Text style={styles.section}>Gender</Text>
          <View style={styles.chipRow}>{(['male', 'female'] as const).map((gender) => chip(gender === 'male' ? 'Male' : 'Female', draft.gender === gender, () => patch({ gender })))}</View>
          <View style={styles.note}><Text style={styles.noteText}>Your details stay on this device and are used to estimate your starter targets.</Text></View>
        </> : null}

        {page === 2 ? <>
          <Text style={styles.section}>Where do you train?</Text>
          <View style={styles.chipRow}>{(['gym', 'home'] as const).map((place) => chip(place === 'gym' ? 'At the gym' : 'At home', draft.workoutLocation === place, () => patch({ workoutLocation: place })))}</View>
          <Text style={styles.section}>Training days per week</Text>
          <View style={styles.counterCard}><Text style={styles.counterHint}>Choose between 2 and 7 days</Text><View style={styles.counter}><Pressable accessibilityLabel="Reduce training days" onPress={() => patch({ workoutDaysPerWeek: Math.max(2, draft.workoutDaysPerWeek - 1) })} style={styles.counterButton}><Text style={styles.counterSymbol}>−</Text></Pressable><Text style={styles.counterValue}>{draft.workoutDaysPerWeek}</Text><Pressable accessibilityLabel="Add training day" onPress={() => patch({ workoutDaysPerWeek: Math.min(7, draft.workoutDaysPerWeek + 1) })} style={styles.counterButton}><Text style={styles.counterSymbol}>+</Text></Pressable></View></View>
          <Text style={styles.section}>Time per session</Text>
          <View style={styles.chipRow}>{[30, 45, 60, 75, 90].map((minutes) => chip(`${minutes} min`, draft.sessionDurationMinutes === minutes, () => patch({ sessionDurationMinutes: minutes })))}</View>
          <Text style={styles.section}>Daily activity</Text>
          <View style={styles.chipColumn}>{([
            ['sedentary', 'Mostly sitting'], ['lightly_active', 'Lightly active'], ['moderately_active', 'Moderately active'], ['very_active', 'Very active'],
          ] as [UserProfile['activityLevel'], string][]).map(([level, label]) => choice(label, draft.activityLevel === level, () => patch({ activityLevel: level })))}</View>
        </> : null}

        {page === 3 ? <>
          <Text style={styles.section}>Food preference</Text>
          <View style={styles.chipRow}>{([['vegetarian', 'Vegetarian'], ['omnivore', 'No restrictions']] as [DietPreference, string][]).map(([diet, label]) => chip(label, draft.dietPreference === diet, () => patch({ dietPreference: diet })))}</View>
          <Text style={styles.section}>Your estimated starting targets</Text>
          <View style={styles.targetCard}><View style={styles.targetCell}><Text style={styles.targetValue}>{targets.calories.toLocaleString()}</Text><Text style={styles.targetLabel}>calories / day</Text></View><View style={styles.targetDivider} /><View style={styles.targetCell}><Text style={styles.targetValue}>{targets.protein}g</Text><Text style={styles.targetLabel}>protein / day</Text></View></View>
          <View style={styles.note}><Text style={styles.noteText}>Targets are estimates based on your profile, activity, and goal. Meal calorie counts in the app are approximate.</Text></View>
          <View style={styles.readyCard}><Text style={styles.readyTitle}>Your {draft.fitnessGoal === 'lean_muscle' ? 'lean-muscle' : draft.fitnessGoal === 'cutting' ? 'fat-loss' : draft.fitnessGoal === 'bulking' ? 'muscle-building' : 'fitness'} plan is ready.</Text><Text style={styles.readyBody}>{draft.workoutDaysPerWeek} workouts each week, {draft.sessionDurationMinutes} minutes at a time.</Text></View>
        </> : null}

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      </ScrollView>
      <View style={styles.footer}>
        {page > 0 ? <Pressable accessibilityRole="button" onPress={() => { setPage((current) => current - 1); setError(''); }} style={styles.back}><Text style={styles.backText}>Back</Text></Pressable> : <View style={styles.backPlaceholder} />}
        <Pressable accessibilityRole="button" onPress={continuePage} style={({ pressed }) => [styles.next, pressed && styles.nextPressed]}><Text style={styles.nextText}>{page === pages.length - 1 ? 'Build my plan' : 'Continue'}</Text><Text style={styles.nextArrow}>{page === pages.length - 1 ? '✓' : '→'}</Text></Pressable>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  introSafe: { flex: 1, backgroundColor: '#effbf9' }, introScreen: { flex: 1, paddingHorizontal: 24, paddingTop: 8, paddingBottom: 12, justifyContent: 'space-between' }, introTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, introBrandRow: { flexDirection: 'row', alignItems: 'center', gap: 9 }, introLogo: { height: 34, width: 34, borderRadius: 12, backgroundColor: '#bceee4', alignItems: 'center', justifyContent: 'center' }, introLogoText: { color: '#269e9f', fontSize: 22, fontWeight: '900' }, introBrand: { color: '#162130', fontWeight: '800', fontSize: 15 }, skipText: { color: '#687579', fontSize: 13, fontWeight: '700', padding: 8 }, introTitle: { color: '#101827', fontSize: 28, lineHeight: 34, textAlign: 'center', fontWeight: '800', letterSpacing: -0.6, marginTop: 12 }, illustrationPanel: { width: '100%', maxWidth: 390, alignSelf: 'center', borderRadius: 28, overflow: 'hidden', backgroundColor: '#e1f8f4', justifyContent: 'center', marginVertical: 8 }, blobTop: { position: 'absolute', width: 160, height: 160, borderRadius: 80, top: -94, left: -42, backgroundColor: '#f3fffd' }, blobBottom: { position: 'absolute', width: 130, height: 130, borderRadius: 65, right: -65, top: -35, backgroundColor: '#c9f2eb' }, introBody: { color: '#26323c', textAlign: 'center', fontSize: 14, lineHeight: 21, paddingHorizontal: 12, alignSelf: 'center', maxWidth: 330, marginTop: 5, marginBottom: 12 }, introFooter: { gap: 14, paddingBottom: 8 }, introButton: { height: 52, borderRadius: 26, backgroundColor: '#42b895', alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 9, shadowColor: '#2caa8b', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 9, elevation: 3 }, introButtonText: { color: '#fff', fontSize: 14, fontWeight: '800' }, introButtonArrow: { color: '#eafff8', fontSize: 21, fontWeight: '700', marginTop: -2 }, introDots: { flexDirection: 'row', justifyContent: 'center', gap: 7 }, introDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#d4dddc' }, introDotActive: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#40b693', marginTop: -1 },
  safe: { flex: 1, backgroundColor: C.paper }, flex: { flex: 1 }, top: { paddingHorizontal: 22, paddingTop: 12 }, brandRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }, brand: { color: C.ink, fontWeight: '900', fontSize: 22, letterSpacing: -1 }, stepText: { color: C.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1 }, progressRow: { flexDirection: 'row', gap: 6, marginTop: 19 }, progress: { flex: 1, height: 4, borderRadius: 4, backgroundColor: '#dfe2da' }, progressActive: { backgroundColor: C.green },
  content: { paddingHorizontal: 22, paddingTop: 29, paddingBottom: 18 }, eyebrow: { fontSize: 9, color: C.green, fontWeight: '900', letterSpacing: 1.2, marginBottom: 8 }, title: { fontSize: 30, lineHeight: 36, color: C.ink, fontWeight: '800', letterSpacing: -0.8 }, subtitle: { fontSize: 13, lineHeight: 19, color: C.muted, marginTop: 6, marginBottom: 22 }, section: { color: C.ink, fontSize: 15, fontWeight: '800', marginTop: 13, marginBottom: 11 }, choice: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.white, borderColor: C.line, borderWidth: 1, borderRadius: 16, padding: 15, marginBottom: 9 }, choiceSelected: { backgroundColor: C.softGreen, borderColor: '#b9ce8a' }, choiceText: { flex: 1, paddingRight: 12 }, choiceLabel: { color: C.ink, fontSize: 14, fontWeight: '700' }, choiceLabelSelected: { color: C.green }, choiceDetail: { color: C.muted, fontSize: 11, marginTop: 4 }, choiceDetailSelected: { color: '#506540' }, radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: '#c6cbc0', alignItems: 'center', justifyContent: 'center' }, radioSelected: { borderColor: C.green }, radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: C.green },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 }, chip: { borderWidth: 1, borderColor: C.line, backgroundColor: C.white, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 10, marginRight: 8, marginBottom: 8 }, chipSelected: { borderColor: C.ink, backgroundColor: C.ink }, chipText: { color: C.ink, fontWeight: '700', fontSize: 12 }, chipTextSelected: { color: C.white }, fieldGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }, field: { width: '48%', marginBottom: 13 }, fieldLabel: { fontSize: 11, fontWeight: '700', color: C.muted, marginBottom: 6 }, inputWrap: { height: 48, flexDirection: 'row', alignItems: 'center', backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 13, paddingHorizontal: 12 }, input: { flex: 1, color: C.ink, fontSize: 15, fontWeight: '700', paddingVertical: 0 }, suffix: { color: C.muted, fontSize: 10, fontWeight: '600' }, note: { backgroundColor: '#ecefe8', borderRadius: 13, padding: 12, marginTop: 8 }, noteText: { fontSize: 11, color: '#5e6258', lineHeight: 16 }, error: { fontSize: 12, color: C.error, fontWeight: '700', marginTop: 4 },
  counterCard: { backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 16, padding: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }, counterHint: { color: C.muted, fontSize: 11, flex: 1 }, counter: { flexDirection: 'row', alignItems: 'center', gap: 14 }, counterButton: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.paper, alignItems: 'center', justifyContent: 'center' }, counterSymbol: { fontSize: 20, color: C.ink, fontWeight: '700' }, counterValue: { fontSize: 18, fontWeight: '800', color: C.ink }, chipColumn: { marginBottom: 8 }, targetCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.ink, borderRadius: 19, padding: 20, marginTop: 3 }, targetCell: { flex: 1 }, targetValue: { color: C.lime, fontSize: 27, fontWeight: '800' }, targetLabel: { color: '#d0d4cb', fontSize: 11, marginTop: 4 }, targetDivider: { width: 1, height: 42, backgroundColor: '#4b4f45', marginHorizontal: 14 }, readyCard: { backgroundColor: C.softGreen, borderWidth: 1, borderColor: '#dce8c3', borderRadius: 16, padding: 16, marginTop: 12 }, readyTitle: { color: C.ink, fontSize: 15, fontWeight: '800' }, readyBody: { color: C.muted, fontSize: 12, marginTop: 5 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 22, paddingTop: 12, paddingBottom: Platform.OS === 'ios' ? 8 : 14, backgroundColor: C.paper, borderTopColor: C.line, borderTopWidth: 1 }, back: { minWidth: 62, paddingVertical: 13 }, backPlaceholder: { width: 62 }, backText: { color: C.muted, fontWeight: '700', fontSize: 13 }, next: { flex: 1, height: 50, borderRadius: 15, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 10 }, nextPressed: { opacity: 0.75 }, nextText: { color: C.white, fontSize: 13, fontWeight: '800' }, nextArrow: { color: C.lime, fontSize: 17, fontWeight: '900' },
});

