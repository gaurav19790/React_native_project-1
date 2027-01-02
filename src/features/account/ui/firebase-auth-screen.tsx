import { LOCAL_PREVIEW_ALLOWED } from '../../../config/local-preview';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import Svg, { Path, Rect } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '../../../services/storage/device-storage';
import {
  createAccount,
  googleAccountLogin,
  loginAccount,
  logoutAccount,
  resendAccountVerification,
  resetAccountPassword,
} from '../account-auth';
import { firebaseErrorMessage } from '../../../services/firebase/firebase-errors';
import { isStagingApp } from '../../../config/foundation-mode';
import { SUPPORT_EMAIL, supportUrl } from '../../../config/support';
import { useSession } from '../account-context';
import WelcomeScreen from '../../onboarding/ui/welcome-screen';
import { useTheme, themed } from '../../../shared/ui/theme';
import { analyticsAvailable } from '../../../services/analytics/analytics';
import { useUsageAnalytics } from '../../../services/analytics/analytics-provider';

export default function FirebaseAuthScreen() {
  const { ui, colors } = useTheme();
  const s = useStyles();
  const { openChoices } = useUsageAnalytics();
  const { setDemo, authError, verificationEmail, reloadAccount } = useSession();
  const [welcome, setWelcome] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [message, setMessage] = useState('');
  const [resendAt, setResendAt] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const passwordInput = useRef<ComponentRef<typeof TextInput>>(null);
  const wide = useWindowDimensions().width >= 900;
  useEffect(() => {
    void AsyncStorage.getItem('gymcoach:welcome:v1')
      .then((value) => setWelcome(value !== 'seen'))
      .catch(() => setWelcome(true));
  }, []);
  const leaveWelcome = () => {
    setWelcome(false);
    void AsyncStorage.setItem('gymcoach:welcome:v1', 'seen').catch(() => {});
  };
  const run = async (action: () => Promise<unknown>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(firebaseErrorMessage(error));
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };
  const submit = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setMessage('Enter a valid email address.');
      return;
    }
    if (mode !== 'reset' && (!password || (mode === 'signup' && password.length < 8))) {
      setMessage(
        mode === 'signup' ? 'Use at least 8 characters for your password.' : 'Enter your password.',
      );
      return;
    }
    void run(async () => {
      if (mode === 'signup') {
        await createAccount(email, password);
        setPassword('');
      } else if (mode === 'login') {
        await loginAccount(email, password);
        setPassword('');
      } else {
        await resetAccountPassword(email);
        setMessage(
          'If this email can receive a reset, check its inbox. Open the link, choose a new password, then return to sign in.',
        );
      }
    });
  };
  if (welcome === null)
    return (
      <SafeAreaView style={ui.safe}>
        <ActivityIndicator />
      </SafeAreaView>
    );
  if (welcome && !verificationEmail)
    return (
      <WelcomeScreen
        showTour={!LOCAL_PREVIEW_ALLOWED}
        startLabel={LOCAL_PREVIEW_ALLOWED ? 'Build my plan →' : 'Create account →'}
        onStart={() => {
          leaveWelcome();
          if (LOCAL_PREVIEW_ALLOWED) setDemo(true);
          else setMode('signup');
        }}
        onSignIn={() => {
          leaveWelcome();
          setMode('login');
        }}
      />
    );
  const title = verificationEmail
    ? 'Confirm your email.'
    : mode === 'signup'
      ? 'Create your account.'
      : mode === 'reset'
        ? 'Reset your password.'
        : 'Welcome back.';
  const submitLabel =
    mode === 'signup'
      ? 'Create account →'
      : mode === 'reset'
        ? 'Send password reset email'
        : 'Sign in →';
  const changeMode = (next: 'login' | 'signup' | 'reset') => {
    setMode(next);
    setMessage('');
    setShowPassword(false);
  };
  return (
    <SafeAreaView style={s.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[s.container, wide && s.containerWide]}
        >
          <View style={[s.hero, !wide && s.heroCompact, wide && s.heroWide]}>
            <View style={[s.brandRow, !wide && { marginBottom: 14 }]}>
              <View style={s.brandMark}>
                <Svg
                  width={26}
                  height={26}
                  viewBox="0 0 24 24"
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Path
                    d="M7 12h10M3 8v8M6 5v14M18 5v14M21 8v8"
                    stroke="#17231b"
                    strokeWidth={2.8}
                    strokeLinecap="round"
                  />
                </Svg>
              </View>
              <Text style={s.wordmark}>
                gymcoach<Text style={{ color: colors.lime }}>.</Text>
              </Text>
            </View>
            <Text style={s.heroEyebrow}>YOUR ROUTINE. YOUR PACE.</Text>
            <Text style={[s.headline, !wide && s.headlineCompact]}>
              {wide ? 'A stronger\neveryday.' : 'Train. Track. Grow.'}
            </Text>
            <Text style={[s.heroCopy, !wide && { marginTop: 8 }]}>
              {wide
                ? 'Training, meals and progress.\nOne place to make it yours.'
                : 'Workouts, food and progress — together.'}
            </Text>
            <View style={[s.heroBottom, !wide && { marginTop: 12 }]}>
              <View style={s.pills}>
                {['Workouts', 'Food', 'Progress'].map((label) => (
                  <View key={label} style={s.pill}>
                    <Text style={s.pillText}>{label}</Text>
                  </View>
                ))}
              </View>
              {wide && (
                <View
                  style={s.heroArt}
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                >
                  <Svg width={88} height={70} viewBox="0 0 88 70">
                    <Rect x={6} y={43} width={15} height={22} rx={5} fill="#536443" />
                    <Rect x={29} y={26} width={15} height={39} rx={5} fill="#91a65c" />
                    <Rect x={52} y={7} width={15} height={58} rx={5} fill="#d9f36a" />
                    <Path
                      d="M11 30L34 15l20-10"
                      stroke="#d9f36a"
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                  </Svg>
                </View>
              )}
            </View>
          </View>
          <View style={[s.formColumn, wide && s.formWide]}>
            {isStagingApp && <Text style={s.testBadge}>Test environment · No real purchases</Text>}
            <View style={s.card}>
              {!verificationEmail && mode !== 'reset' && (
                <View style={s.modeRow}>
                  {(['signup', 'login'] as const).map((value) => (
                    <Pressable
                      key={value}
                      accessibilityRole="button"
                      accessibilityState={{ selected: mode === value }}
                      disabled={busy}
                      onPress={() => changeMode(value)}
                      style={[s.mode, mode === value && s.modeActive]}
                    >
                      <Text style={[s.modeText, mode === value && s.modeTextActive]}>
                        {value === 'signup' ? 'Create account' : 'Sign in'}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}
              <Text style={s.formEyebrow}>GYMCOACH ACCOUNT</Text>
              <Text style={s.title}>{title}</Text>
              {verificationEmail ? (
                <>
                  <Text style={s.hint}>
                    Open the verification link sent to {verificationEmail}. Return here after
                    confirming it. Check spam if needed.
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    style={s.primary}
                    onPress={() =>
                      void run(async () => {
                        await reloadAccount();
                        setMessage(
                          'If the link is confirmed, your account will open. Otherwise check your email and try again.',
                        );
                      })
                    }
                  >
                    <Text style={s.primaryText}>I confirmed my email</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    style={s.google}
                    onPress={() => {
                      if (Date.now() < resendAt) {
                        setMessage('Wait a minute before requesting another verification email.');
                        return;
                      }
                      void run(async () => {
                        await resendAccountVerification();
                        setResendAt(Date.now() + 60000);
                        setMessage('Verification email requested. Check your inbox.');
                      });
                    }}
                  >
                    <Text style={s.googleText}>Resend verification email</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => void run(logoutAccount)}
                  >
                    <Text style={s.link}>Use another email</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={s.hint}>
                    {mode === 'signup'
                      ? 'Use your email and create a password for GymCoach.'
                      : mode === 'reset'
                        ? 'Enter your registered email. We’ll send a password reset link.'
                        : 'Use the email and password you registered with GymCoach.'}
                  </Text>
                  {mode !== 'reset' && (
                    <>
                      <Pressable
                        accessibilityRole="button"
                        disabled={busy}
                        style={s.google}
                        accessibilityLabel="Continue with Google"
                        onPress={() => void run(googleAccountLogin)}
                      >
                        <Text style={s.googleSymbol} accessibilityElementsHidden>
                          G
                        </Text>
                        <Text style={s.googleText}>Continue with Google</Text>
                      </Pressable>
                      <Text style={s.googleHint}>
                        Choose your Google account. No GymCoach password needed.
                      </Text>
                      <View style={s.divider}>
                        <View style={s.dividerLine} />
                        <Text style={s.dividerText}>or use email</Text>
                        <View style={s.dividerLine} />
                      </View>
                    </>
                  )}
                  <View style={s.field}>
                    <Text nativeID="gymcoach-email-label" style={s.label}>
                      Email address
                    </Text>
                    <TextInput
                      accessibilityLabel="Email address"
                      accessibilityLabelledBy="gymcoach-email-label"
                      autoCapitalize="none"
                      autoCorrect={false}
                      spellCheck={false}
                      keyboardType="email-address"
                      autoComplete="email"
                      textContentType="emailAddress"
                      editable={!busy}
                      style={s.input}
                      value={email}
                      onChangeText={setEmail}
                      placeholder="you@example.com"
                      placeholderTextColor={colors.muted}
                      returnKeyType={mode === 'reset' ? 'done' : 'next'}
                      onSubmitEditing={() =>
                        mode === 'reset' ? submit() : passwordInput.current?.focus()
                      }
                    />
                    <Text style={s.fieldHelp}>
                      Use your full email address. No username required.
                    </Text>
                  </View>
                  {mode !== 'reset' && (
                    <View style={s.field}>
                      <View style={s.passwordLabelRow}>
                        <Text nativeID="gymcoach-password-label" style={s.label}>
                          GymCoach password
                        </Text>
                        {mode === 'login' && (
                          <Pressable
                            accessibilityRole="button"
                            disabled={busy}
                            onPress={() => changeMode('reset')}
                          >
                            <Text style={s.forgot}>Forgot password?</Text>
                          </Pressable>
                        )}
                      </View>
                      <View style={s.passwordRow}>
                        <TextInput
                          ref={passwordInput}
                          accessibilityLabel="Password"
                          secureTextEntry={!showPassword}
                          style={[s.input, s.passwordInput]}
                          editable={!busy}
                          autoCapitalize="none"
                          autoCorrect={false}
                          autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                          textContentType={mode === 'signup' ? 'newPassword' : 'password'}
                          value={password}
                          onChangeText={setPassword}
                          placeholder={
                            mode === 'signup' ? 'Create a password' : 'Enter your GymCoach password'
                          }
                          placeholderTextColor={colors.muted}
                          returnKeyType="done"
                          onSubmitEditing={submit}
                        />
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                          disabled={busy}
                          onPress={() => setShowPassword((value) => !value)}
                          style={s.showPassword}
                        >
                          <Text style={s.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
                        </Pressable>
                      </View>
                      <Text style={s.fieldHelp}>
                        {mode === 'signup'
                          ? 'At least 8 characters. Choose a new password for GymCoach.'
                          : 'Signed up with Google? Use Continue with Google above.'}
                      </Text>
                    </View>
                  )}
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={submitLabel}
                    disabled={busy}
                    style={[s.primary, busy && { opacity: 0.65 }]}
                    onPress={submit}
                  >
                    {busy ? (
                      <ActivityIndicator color={colors.ink} />
                    ) : (
                      <Text style={s.primaryText}>{submitLabel}</Text>
                    )}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => changeMode(mode === 'login' ? 'signup' : 'login')}
                  >
                    <Text style={s.link}>
                      {mode === 'login'
                        ? 'New here? Create an account'
                        : mode === 'reset'
                          ? 'Back to sign in'
                          : 'Already a member? Sign in'}
                    </Text>
                  </Pressable>
                </>
              )}
              {message || authError ? (
                <View style={s.alert}>
                  <Text accessibilityRole="alert" style={s.alertText}>
                    {message || authError}
                  </Text>
                </View>
              ) : null}
            </View>
            {LOCAL_PREVIEW_ALLOWED && (
              <Pressable
                accessibilityRole="button"
                style={s.demo}
                disabled={busy}
                onPress={() => {
                  leaveWelcome();
                  setDemo(true);
                }}
              >
                <Text style={s.demoText}>Explore local demo</Text>
                <Text style={s.demoArrow} accessibilityElementsHidden>
                  ↗
                </Text>
              </Pressable>
            )}
              {analyticsAvailable && <Pressable accessibilityRole="button" onPress={openChoices}>
                <Text style={s.support}>Privacy choices</Text>
              </Pressable>}
              <Pressable
                accessibilityRole="link"
              onPress={() =>
                void Linking.openURL(supportUrl()).catch(() =>
                  setMessage(`Email ${SUPPORT_EMAIL} for help.`),
                )
              }
            >
              <Text style={s.support}>Contact GymCoach support</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const useStyles = themed(colors => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  container: {
    flexGrow: 1,
    padding: 18,
    gap: 20,
    width: '100%',
    maxWidth: 560,
    alignSelf: 'center',
  },
  containerWide: {
    flexDirection: 'row',
    maxWidth: 1040,
    padding: 36,
    gap: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { backgroundColor: colors.hero, borderRadius: 28, padding: 26, overflow: 'hidden' },
  heroCompact: { padding: 20 },
  headlineCompact: { fontSize: 30, lineHeight: 35, letterSpacing: -1 },
  heroWide: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    maxHeight: 720,
    minHeight: 560,
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 28 },
  brandMark: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wordmark: { fontSize: 24, fontWeight: '800', color: colors.onHero, letterSpacing: -1 },
  heroEyebrow: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: colors.heroMuted,
    marginBottom: 10,
  },
  headline: { color: colors.onHero, fontSize: 40, lineHeight: 43, fontWeight: '800', letterSpacing: -1.6 },
  heroCopy: { color: colors.heroMuted, fontSize: 14, lineHeight: 22, marginTop: 14 },
  heroBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: 24,
    gap: 10,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, flex: 1 },
  pill: {
    borderColor: colors.muted,
    borderWidth: 1,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  pillText: { color: colors.heroMuted, fontSize: 10, fontWeight: '600' },
  heroArt: { width: 72, height: 70 },
  formColumn: { gap: 12 },
  formWide: { flex: 1 },
  testBadge: { color: colors.warning, fontSize: 11, fontWeight: '600', textAlign: 'center' },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 28,
    padding: 22,
    gap: 12,
    borderWidth: 1,
    borderColor: colors.line,
  },
  modeRow: {
    flexDirection: 'row',
    backgroundColor: colors.softGreen,
    borderRadius: 13,
    padding: 4,
    marginBottom: 8,
  },
  mode: { flex: 1, paddingVertical: 11, borderRadius: 10, alignItems: 'center' },
  modeActive: { backgroundColor: colors.hero },
  modeText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  modeTextActive: { color: colors.onHero },
  formEyebrow: { color: colors.muted, fontSize: 10, fontWeight: '800', letterSpacing: 1.4 },
  title: { color: colors.ink, fontSize: 29, lineHeight: 34, fontWeight: '800', letterSpacing: -0.9 },
  hint: { color: colors.muted, fontSize: 13, lineHeight: 20 },
  google: {
    minHeight: 52,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    gap: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    marginTop: 5,
  },
  googleSymbol: { fontSize: 21, fontWeight: '800', color: '#4285f4' },
  googleText: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  googleHint: { color: colors.muted, fontSize: 11, lineHeight: 17, textAlign: 'center' },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 3 },
  dividerLine: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { color: colors.muted, fontSize: 11 },
  field: { gap: 7 },
  label: { color: colors.ink, fontWeight: '700', fontSize: 12 },
  input: {
    backgroundColor: colors.field,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    minHeight: 52,
    paddingHorizontal: 14,
    paddingVertical: 13,
    fontSize: 14,
    color: colors.ink,
  },
  fieldHelp: { fontSize: 11, lineHeight: 17, color: colors.muted },
  passwordLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  forgot: { color: colors.green, fontSize: 11, fontWeight: '700', paddingVertical: 10 },
  passwordRow: { flexDirection: 'row', alignItems: 'stretch' },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
    borderRightWidth: 0,
  },
  showPassword: {
    minWidth: 53,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.field,
    borderColor: colors.line,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderTopRightRadius: 12,
    borderBottomRightRadius: 12,
  },
  showText: { fontSize: 11, fontWeight: '700', color: colors.green },
  primary: {
    minHeight: 53,
    borderRadius: 13,
    backgroundColor: colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
    paddingHorizontal: 14,
  },
  primaryText: { color: colors.onLime, fontWeight: '800', fontSize: 14 },
  link: {
    color: colors.green,
    fontWeight: '700',
    fontSize: 12,
    textAlign: 'center',
    paddingVertical: 10,
  },
  alert: {
    backgroundColor: colors.warningBg,
    borderColor: '#efd5b4',
    borderWidth: 1,
    padding: 12,
    borderRadius: 12,
  },
  alertText: { color: colors.warning, fontSize: 12, lineHeight: 19 },
  demo: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  demoText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  demoArrow: { color: colors.muted, fontSize: 18 },
  support: { color: colors.muted, fontSize: 11, textAlign: 'center', paddingVertical: 9 },
}));
