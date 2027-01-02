import { LOCAL_PREVIEW_ALLOWED } from '../../../config/local-preview';
import { useEffect, useState } from 'react';
import AsyncStorage from '../../../services/storage/device-storage';
import WelcomeScreen from '../../onboarding/ui/welcome-screen';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { cloudConfigured, supabase } from '../../../services/supabase';
import { useTheme } from '../../../shared/ui/theme';
import { useSession } from '../session-provider';
import { getAuthRedirect, signInWithGoogle } from '../auth-service';
import { SUPPORT_EMAIL, supportUrl } from '../../../config/support';
import { FIREBASE_ACCOUNTS } from '../account-mode';
import FirebaseAuthScreen from './firebase-auth-screen';

export default function AuthScreen() {
  return FIREBASE_ACCOUNTS ? <FirebaseAuthScreen /> : <LegacyAuthScreen />;
}
function LegacyAuthScreen() {
  const { ui, colors } = useTheme();
  const { setDemo, authError } = useSession();
  const [welcome, setWelcome] = useState<boolean | null>(null);
  useEffect(() => {
    AsyncStorage.getItem('gymcoach:welcome:v1')
      .then((value) => setWelcome(value !== 'seen'))
      .catch(() => setWelcome(true));
  }, []);
  const leaveWelcome = () => {
    setWelcome(false);
    void AsyncStorage.setItem('gymcoach:welcome:v1', 'seen').catch(() => {});
  };
  const [mode, setMode] = useState<'login' | 'signup' | 'confirm' | 'reset' | 'verify'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const submit = async () => {
    if (!supabase || busy) return;
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setMessage('Enter a valid email address.');
      return;
    }
    if ((mode === 'signup' || mode === 'verify') && password.length < 8) {
      setMessage('Use a password with at least 8 characters.');
      return;
    }
    if (mode === 'login' && !password) {
      setMessage('Enter your password.');
      return;
    }
    if ((mode === 'confirm' || mode === 'verify') && !/^\d{6,10}$/.test(token.trim())) {
      setMessage('Enter the confirmation code from your email.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'confirm') {
        const result = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: 'signup',
        });
        if (result.error) throw result.error;
        setMessage('Email confirmed.');
      } else if (mode === 'verify') {
        const result = await supabase.auth.verifyOtp({
          email: email.trim(),
          token: token.trim(),
          type: 'recovery',
        });
        if (result.error) throw result.error;
        const updated = await supabase.auth.updateUser({ password });
        if (updated.error) throw updated.error;
        setMessage('Password updated.');
      } else if (mode === 'reset') {
        const result = await supabase.auth.resetPasswordForEmail(email.trim());
        if (result.error) throw result.error;
        setMode('verify');
        setMessage('Enter the recovery code from your email and your new password.');
      } else {
        const result =
          mode === 'signup'
            ? await supabase.auth.signUp({
                email: email.trim(),
                password,
                options: { emailRedirectTo: getAuthRedirect() },
              })
            : await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (result.error) throw result.error;
        if (!result.data.session) {
          setMode('confirm');
          setToken('');
          setMessage(
            'Check your email and enter its confirmation code here. You can also use the confirmation link, then sign in.',
          );
        }
      }
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Could not connect. Try again.');
    } finally {
      setBusy(false);
    }
  };
  const google = async () => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await signInWithGoogle();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : 'Could not start Google sign-in. Try email instead.',
      );
    } finally {
      setBusy(false);
    }
  };
  if (welcome === null)
    return (
      <SafeAreaView style={ui.safe}>
        <ActivityIndicator style={{ flex: 1 }} color={colors.muted} />
      </SafeAreaView>
    );
  if (welcome)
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
  return (
    <SafeAreaView style={ui.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={ui.authContainer} keyboardShouldPersistTaps="handled">
          <View style={ui.logo}>
            <Text style={ui.logoText}>g.</Text>
          </View>
          <Text style={ui.eyebrow}>GYMCOACH / YOUR NEXT CHAPTER</Text>
          <Text style={ui.largeTitle}>A plan that{'\n'}starts with you.</Text>
          <Text style={ui.subtitle}>
            Your goals, your pace. Training, nutrition, and a little help from AI — all in one
            place.
          </Text>
          <View style={ui.card}>
            <Text style={ui.title}>
              {mode === 'signup'
                ? 'Create your account'
                : mode === 'confirm'
                  ? 'Confirm your email'
                  : mode === 'login'
                    ? 'Welcome back'
                    : 'Reset your password'}
            </Text>
            {cloudConfigured ? (
              <>
                {(mode === 'signup' || mode === 'login') && (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      style={ui.secondary}
                      disabled={busy}
                      onPress={() => void google()}
                    >
                      <Text style={ui.secondaryText}>Continue with Google</Text>
                    </Pressable>
                    <Text style={[ui.caption, { textAlign: 'center' }]}>
                      or continue with email
                    </Text>
                  </>
                )}
                <Text style={ui.label}>Email address</Text>
                <TextInput
                  style={ui.input}
                  accessibilityLabel="Email address"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  value={email}
                  onChangeText={setEmail}
                  placeholderTextColor={colors.muted}
                  placeholder="you@example.com"
                />
                {(mode === 'verify' || mode === 'confirm') && (
                  <>
                    <Text style={ui.label}>
                      {mode === 'confirm' ? 'Confirmation code' : 'Recovery code'}
                    </Text>
                    <TextInput
                      style={ui.input}
                      accessibilityLabel={
                        mode === 'confirm' ? 'Confirmation code' : 'Recovery code'
                      }
                      value={token}
                      onChangeText={setToken}
                      keyboardType="number-pad"
                      autoComplete="one-time-code"
                      maxLength={10}
                    />
                  </>
                )}
                {mode !== 'reset' && mode !== 'confirm' && (
                  <>
                    <Text style={ui.label}>{mode === 'verify' ? 'New password' : 'Password'}</Text>
                    <TextInput
                      style={ui.input}
                      accessibilityLabel="Password"
                      secureTextEntry
                      autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                      value={password}
                      onChangeText={setPassword}
                      placeholderTextColor={colors.muted}
                      placeholder="At least 8 characters"
                    />
                  </>
                )}
                {message || authError ? (
                  <Text accessibilityRole="alert" style={ui.message}>
                    {message || authError}
                  </Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  style={[ui.button, busy && { opacity: 0.5 }]}
                  onPress={submit}
                >
                  {busy ? (
                    <ActivityIndicator color={colors.lime} />
                  ) : (
                    <Text style={ui.buttonText}>
                      {mode === 'signup'
                        ? 'Create account →'
                        : mode === 'confirm'
                          ? 'Confirm email →'
                          : mode === 'login'
                            ? 'Sign in →'
                            : mode === 'reset'
                              ? 'Send recovery email'
                              : 'Update password'}
                    </Text>
                  )}
                </Pressable>
                {mode === 'confirm' && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={async () => {
                      if (!supabase || busy) return;
                      setBusy(true);
                      setMessage('');
                      try {
                        const { error } = await supabase.auth.resend({
                          type: 'signup',
                          email: email.trim(),
                          options: { emailRedirectTo: getAuthRedirect() },
                        });
                        if (error) throw error;
                        setMessage(
                          'A new code was requested. Check your email; allow a minute before requesting another.',
                        );
                      } catch (error) {
                        setMessage(
                          error instanceof Error ? error.message : 'Could not resend. Try again.',
                        );
                      } finally {
                        setBusy(false);
                      }
                    }}
                  >
                    <Text style={ui.link}>Resend confirmation code</Text>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  disabled={busy}
                  onPress={() => {
                    setMode(mode === 'login' ? 'signup' : 'login');
                    setMessage('');
                  }}
                >
                  <Text style={ui.link}>
                    {mode === 'confirm'
                      ? 'Already confirmed? Sign in'
                      : mode === 'reset' || mode === 'verify'
                        ? 'Back to sign in'
                        : mode === 'signup'
                          ? 'Already a member? Sign in'
                          : 'New here? Create an account'}
                  </Text>
                </Pressable>
                {mode === 'login' && (
                  <Pressable accessibilityRole="button" onPress={() => setMode('reset')}>
                    <Text style={ui.link}>Forgot password?</Text>
                  </Pressable>
                )}
              </>
            ) : (
              <Text style={ui.body}>
                Account setup is unavailable in this installation. Contact support or try again
                later.
              </Text>
            )}
            {LOCAL_PREVIEW_ALLOWED && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setDemo(true)}
                style={ui.secondary}
              >
                <Text style={ui.secondaryText}>Explore local demo</Text>
              </Pressable>
            )}
          </View>
          <Text style={ui.caption}>
            Built around consistency. No extreme transformations, just your next step.
          </Text>
          <Pressable
            accessibilityRole="link"
            onPress={() => {
              void Linking.openURL(supportUrl('GymCoach sign-in help')).catch(() =>
                setMessage(`Email ${SUPPORT_EMAIL} for help.`),
              );
            }}
          >
            <Text style={ui.link}>Contact GymCoach support</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
