import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Text, TextInput } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import AsyncStorage from '../lib/device-storage';
import { createAccount, googleAccountLogin, loginAccount, logoutAccount, resendAccountVerification, resetAccountPassword } from '../lib/account-auth';
import { firebaseErrorMessage } from '../lib/firebase-errors';
import { isStagingApp } from '../lib/foundation-mode';
import { SUPPORT_EMAIL, supportUrl } from '../lib/support';
import { useSession } from './account-context';
import WelcomeScreen from './welcome-screen';
import { ui } from './ui';

export default function FirebaseAuthScreen() {
  const { setDemo, authError, verificationEmail, reloadAccount } = useSession();
  const [welcome, setWelcome] = useState<boolean | null>(null);
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [message, setMessage] = useState('');
  const [resendAt, setResendAt] = useState(0);
  useEffect(() => {
    void AsyncStorage.getItem('gymcoach:welcome:v1').then((value) => setWelcome(value !== 'seen')).catch(() => setWelcome(true));
  }, []);
  const leaveWelcome = () => {
    setWelcome(false);
    void AsyncStorage.setItem('gymcoach:welcome:v1', 'seen').catch(() => {});
  };
  const run = async (action: () => Promise<unknown>) => {
    if (busyRef.current) return;
    busyRef.current = true; setBusy(true); setMessage('');
    try { await action(); } catch (error) { setMessage(firebaseErrorMessage(error)); }
    finally { busyRef.current = false; setBusy(false); }
  };
  const submit = () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setMessage('Enter a valid email address.'); return; }
    if (mode !== 'reset' && (!password || (mode === 'signup' && password.length < 8))) {
      setMessage(mode === 'signup' ? 'Use at least 8 characters for your password.' : 'Enter your password.'); return;
    }
    void run(async () => {
      if (mode === 'signup') { await createAccount(email, password); setPassword(''); }
      else if (mode === 'login') { await loginAccount(email, password); setPassword(''); }
      else { await resetAccountPassword(email); setMessage('If this email can receive a reset, check its inbox. Open the link, choose a new password, then return to sign in.'); }
    });
  };
  if (welcome === null) return <SafeAreaView style={ui.safe}><ActivityIndicator /></SafeAreaView>;
  if (welcome && !verificationEmail) return <WelcomeScreen onStart={() => { leaveWelcome(); setDemo(true); }}
    onSignIn={() => { leaveWelcome(); setMode('login'); }} />;
  return (
    <SafeAreaView style={ui.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={ui.authContainer}>
          <Text style={ui.eyebrow}>GYMCOACH ACCOUNT</Text>
          {isStagingApp && <Text style={ui.caption}>Test environment · No real purchases</Text>}
          <Text style={ui.largeTitle}>{verificationEmail ? 'Confirm your email.' : mode === 'signup' ? 'Your next chapter.' : mode === 'reset' ? 'Reset your password.' : 'Welcome back.'}</Text>
          {verificationEmail ? (
            <>
              <Text style={ui.body}>Open the verification link sent to {verificationEmail}. Return here after confirming it. Check spam if needed.</Text>
              <Pressable accessibilityRole="button" disabled={busy} style={ui.button} onPress={() => void run(async () => {
                await reloadAccount(); setMessage('If the link is confirmed, your account will open. Otherwise check your email and try again.');
              })}><Text style={ui.buttonText}>I confirmed my email</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={() => {
                if (Date.now() < resendAt) { setMessage('Wait a minute before requesting another verification email.'); return; }
                void run(async () => { await resendAccountVerification(); setResendAt(Date.now() + 60000); setMessage('Verification email requested. Check your inbox.'); });
              }}><Text style={ui.secondaryText}>Resend verification email</Text></Pressable>
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(logoutAccount)}><Text style={ui.link}>Use another email</Text></Pressable>
            </>
          ) : (
            <>
              <TextInput accessibilityLabel="Email address" autoCapitalize="none" keyboardType="email-address" autoComplete="email"
                style={ui.input} value={email} onChangeText={setEmail} placeholder="Email address" />
              {mode !== 'reset' && <TextInput accessibilityLabel="Password" secureTextEntry style={ui.input}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChangeText={setPassword} placeholder="Password" />}
              <Pressable accessibilityRole="button" disabled={busy} style={ui.button} onPress={submit}>
                <Text style={ui.buttonText}>{mode === 'signup' ? 'Create account →' : mode === 'reset' ? 'Send password reset email' : 'Sign in →'}</Text>
              </Pressable>
              {mode !== 'reset' && <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={() => void run(googleAccountLogin)}>
                <Text style={ui.secondaryText}>Continue with Google</Text>
              </Pressable>}
              {mode !== 'reset' && <Text style={ui.caption}>Choose the Google account you want to use. Google handles its authentication securely.</Text>}
              <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setMode(mode === 'login' ? 'signup' : 'login'); setMessage(''); }}>
                <Text style={ui.link}>{mode === 'login' ? 'New here? Create an account' : 'Already a member? Sign in'}</Text>
              </Pressable>
              {mode === 'login' && <Pressable accessibilityRole="button" disabled={busy} onPress={() => { setMode('reset'); setMessage(''); }}>
                <Text style={ui.link}>Forgot password?</Text>
              </Pressable>}
            </>
          )}
          {busy && <ActivityIndicator color="#345620" />}
          {(message || authError) ? <Text accessibilityRole="alert" style={ui.message}>{message || authError}</Text> : null}
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => { leaveWelcome(); setDemo(true); }}>
            <Text style={ui.secondaryText}>Explore local demo</Text>
          </Pressable>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(supportUrl()).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`))}>
            <Text style={ui.link}>Contact GymCoach support</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
