import { RELEASE_FEATURES } from '../lib/release-features';
import { useEffect, useRef, useState } from 'react';
import { Linking, Platform, Pressable, Text, TextInput, View } from 'react-native';
import type { AppState } from '../data/default-profile';
import AsyncStorage from '../lib/device-storage';
import { currentAccount, deleteAccountIdentity, linkGoogleAccount, logoutAccount, reauthenticateAccount } from '../lib/account-auth';
import { markAccountDeleting } from '../lib/account-deletion';
import { firebaseFitness } from '../lib/firebase-fitness';
import { firebaseErrorMessage } from '../lib/firebase-errors';
import { exportFitnessData } from '../lib/export-fitness';
import { manageStoreSubscription, restoreStorePurchases } from '../lib/store-billing';
import { SUPPORT_EMAIL, supportUrl } from '../lib/support';
import { usePolicyLinks } from '../hooks/use-policy-links';
import { useSession } from './account-context';
import { useMembership } from './membership-provider';
import { AdsPrivacyControl } from './ads';
import MembershipOffer from './membership-offer';
import { useTheme } from './ui';
import DiagnosticsControl from './diagnostics-control';
import StagingTestControls from './staging-test-controls';

export default function FirebaseAccountPanel({ state, syncStatus, onSync }: {
  state: AppState; save: (state: AppState) => void; syncStatus: string; onSync: () => Promise<void>;
}) {
  const { ui, colors } = useTheme();
  const { session, setDemo } = useSession();
  const { status, refresh } = useMembership();
  const [offer, setOffer] = useState(false);
  const links = usePolicyLinks(true);
  const [providers, setProviders] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  useEffect(() => {
    let alive = true;
    if (session) void currentAccount().then((user) => { if (alive) setProviders(user?.providers ?? []); }).catch(() => {});
    return () => { alive = false; };
  }, [session?.user.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const run = async (action: () => Promise<void>) => {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setMessage('');
    try { await action(); } catch (error) { setMessage(firebaseErrorMessage(error)); }
    finally { setBusy(false); inFlight.current = false; }
  };
  const erase = () => void run(async () => {
    if (!session || confirmation !== 'DELETE') return;
    if (!password && !providers.includes('google.com')) { setMessage('Enter your account password to confirm deletion.'); return; }
    await reauthenticateAccount(password);
    const uid = session.user.id;
    if ((await currentAccount())?.id !== uid) throw new Error('Account changed.');
    markAccountDeleting(uid);
    await firebaseFitness().remove(uid);
    await deleteAccountIdentity(uid);
    await AsyncStorage.multiRemove([`gymcoach:user:${uid}:v2`, `gymcoach:onboarding:${uid}`]);
  });
  return (
    <View style={{ gap: 16 }}>
      <MembershipOffer visible={offer} onClose={() => setOffer(false)} name={state.profile.name}
        onAccount={() => { setOffer(false); setDemo(false); }} />
      <Text style={ui.title}>Your account</Text>
      {session?.user.displayName && <Text style={ui.label}>{session.user.displayName}</Text>}
      <Text style={ui.body}>{session?.user.email ?? 'Local demo'}</Text>
      {session && <Text style={ui.caption}>Verified account{providers.includes('google.com') ? ' · Google sign-in' : ''}</Text>}
      <Text style={ui.caption}>{syncStatus}</Text>
      <AdsPrivacyControl />
      <DiagnosticsControl />
      <StagingTestControls />
      {session ? <>
        <Text style={ui.body}>{status === 'paid' ? 'Coach Plus · Ad-free membership active' : status === 'free'
          ? RELEASE_FEATURES.ads ? 'Starter · Free with ads' : 'Starter · Core tracking' : 'Checking membership · Ads paused'}</Text>
        <Text style={ui.caption}>{RELEASE_FEATURES.newPurchases ? 'Workout plans and manual nutrition tracking stay free. Coach Plus removes ads. Cloud AI is off.' : 'Workout plans and manual nutrition tracking are available. New subscriptions are not offered in this release.'}</Text>
        {Platform.OS !== 'web' && <>
          {RELEASE_FEATURES.newPurchases && <Pressable accessibilityRole="button" disabled={busy} style={ui.button} onPress={() => setOffer(true)}>
            <Text style={ui.buttonText}>{status === 'paid' ? 'View membership' : 'Explore Coach Plus options'}</Text>
          </Pressable>}
          <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={() => void run(async () => {
            const membership = await restoreStorePurchases(session.user.id);
            await refresh(); setMessage(membership.active ? 'Ad-free membership restored.' : 'No active purchase found for this account.');
          })}><Text style={ui.secondaryText}>Restore purchases</Text></Pressable>
          <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(() => manageStoreSubscription(session.user.id))}>
            <Text style={ui.link}>Manage subscription</Text>
          </Pressable>
        </>}
        <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={() => void run(async () => {
          await onSync(); await refresh(); setMessage('Refresh requested. Check your sync status above.');
        })}><Text style={ui.secondaryText}>Sync & refresh</Text></Pressable>
        {!providers.includes('google.com') && <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(async () => {
          await linkGoogleAccount(); setProviders((await currentAccount())?.providers ?? []); setMessage('Google linked to this account. Your data stays in the same account.');
        })}><Text style={ui.link}>Link Google account</Text></Pressable>}
        <Pressable accessibilityRole="button" disabled={busy} onPress={() => void run(logoutAccount)}><Text style={ui.link}>Sign out / switch account</Text></Pressable>
      </> : <>
        <Text style={ui.body}>Create an account to sync across devices. Your local plan can be imported after sign-in.</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => setDemo(false)}><Text style={ui.buttonText}>Go to account setup →</Text></Pressable>
        {RELEASE_FEATURES.newPurchases && <Pressable accessibilityRole="button" onPress={() => setOffer(true)}><Text style={ui.link}>Explore Coach Plus options</Text></Pressable>}
      </>}
      <Pressable accessibilityRole="button" disabled={busy} style={ui.secondary} onPress={() => void run(() => exportFitnessData(state))}>
        <Text style={ui.secondaryText}>Export my fitness data</Text>
      </Pressable>
      {session && <>
        <Text style={ui.label}>Delete account and cloud fitness data</Text>
        <Text style={ui.caption}>Cancel any subscription separately in Google Play first. Deletion removes your fitness snapshot and login. A minimal security deletion marker prevents old tokens from recreating data; payment providers retain records under their policies. This cannot be undone.</Text>
        {providers.includes('password') && <TextInput accessibilityLabel="Password to confirm deletion" secureTextEntry
          style={ui.input} value={password} onChangeText={setPassword} placeholderTextColor={colors.muted} placeholder="Account password" />}
        {providers.includes('google.com') && <Text style={ui.caption}>Google can verify your identity when no password is entered.</Text>}
        <TextInput accessibilityLabel="Type DELETE to delete account" style={ui.input} autoCapitalize="characters" value={confirmation} onChangeText={setConfirmation} />
        <Pressable accessibilityRole="button" disabled={busy || confirmation !== 'DELETE' || !providers.length} onPress={erase}>
          <Text style={[ui.link, { color: colors.red }]}>Permanently delete account</Text>
        </Pressable>
      </>}
      <Pressable accessibilityRole="link" style={ui.secondary} onPress={() => void Linking.openURL(supportUrl()).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`))}>
        <Text style={ui.secondaryText}>Contact GymCoach support</Text>
      </Pressable>
      <Text selectable style={ui.caption}>{SUPPORT_EMAIL}</Text>
      {([['Privacy policy', links.privacy], ['Subscription terms', links.terms], ['Delete account without the app', links.deletion]] as const)
        .map(([label, url]) => url?.startsWith('https://') ? (
          <Pressable key={label} accessibilityRole="link" onPress={() => void Linking.openURL(url).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`))}>
            <Text style={ui.link}>{label}</Text>
          </Pressable>
        ) : null)}
      {busy && <Text style={ui.caption}>Working…</Text>}
      {message ? <Text accessibilityRole="alert" style={ui.message}>{message}</Text> : null}
    </View>
  );
}
