import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import type { ComponentProps, ReactNode } from 'react';
import type { AppState } from '../../../data/default-profile';
import AsyncStorage from '../../../services/storage/device-storage';
import { currentAccount, deleteAccountIdentity, linkGoogleAccount, reauthenticateAccount } from '../account-auth';
import { removeAccountFitness } from '../account-deletion';
import { firebaseFitness } from '../../../services/firebase/firebase-fitness';
import { firebaseErrorMessage } from '../../../services/firebase/firebase-errors';
import { exportFitnessData } from '../../../state/export-fitness';
import { SUPPORT_EMAIL, supportUrl } from '../../../config/support';
import { usePolicyLinks } from '../../../shared/use-policy-links';
import { useSession } from '../account-context';
import { useMembership } from '../../membership/membership-provider';
import { AdsPrivacyControl } from '../../ads/ads';
import { useTheme } from '../../../shared/ui/theme';
import StagingTestControls from '../../../services/diagnostics/staging-test-controls';
import { analyticsAvailable } from '../../../services/analytics/analytics';
import { useUsageAnalytics } from '../../../services/analytics/analytics-provider';

export default function FirebaseAccountPanel({ state, syncStatus, onSync }: {
  state: AppState; save: (state: AppState) => void; syncStatus: string; onSync: () => Promise<void>;
}) {
  const { ui, colors } = useTheme();
  const { openChoices } = useUsageAnalytics();
  const { session, setDemo } = useSession();
  const { refresh } = useMembership();
  const links = usePolicyLinks(true);
  const [providers, setProviders] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const [message, setMessage] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [deleteOpen, setDeleteOpen] = useState(false);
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
    await removeAccountFitness(uid, () => firebaseFitness().remove(uid));
    await deleteAccountIdentity(uid);
    await AsyncStorage.multiRemove([`gymcoach:user:${uid}:v2`, `gymcoach:onboarding:${uid}`]);
  });
  return (
    <View style={{ gap: 16 }}>
      <Text style={ui.title}>Account & privacy</Text>
      <AccountSection icon="user-check" title="Sign-in & sync">
        <Text style={[ui.body, { fontWeight: '700' }]}>{session?.user.displayName || 'Your account'}</Text>
        <Text style={ui.caption}>{session?.user.email ?? 'Sign in to sync your fitness data'}</Text>
        {session && <View style={{ alignSelf: 'flex-start', backgroundColor: colors.softGreen, paddingVertical: 6, paddingHorizontal: 10, borderRadius: 12 }}><Text style={[ui.caption, { color: colors.green }]}>Verified{providers.includes('google.com') ? ' · Google' : ' · Email'}</Text></View>}
        <View style={{ padding: 12, borderRadius: 12, backgroundColor: colors.paper }}><Text style={ui.caption}>{syncStatus}</Text></View>
        {session && <AccountAction icon="refresh-cw" label="Sync & refresh" disabled={busy} onPress={() => void run(async () => { await onSync(); await refresh(); setMessage('Refresh requested. Check your sync status above.'); })} />}
        {session && !providers.includes('google.com') && <AccountAction icon="link" label="Link Google account" disabled={busy} onPress={() => void run(async () => { await linkGoogleAccount(); setProviders((await currentAccount())?.providers ?? []); setMessage('Google linked. Your data stays in the same account.'); })} />}
      </AccountSection>
      {!session && <>
        <Text style={ui.body}>Sign in to sync your fitness data.</Text>
        <Pressable accessibilityRole="button" style={ui.button} onPress={() => setDemo(false)}><Text style={ui.buttonText}>Go to account setup →</Text></Pressable>
      </>}
      <AdsPrivacyControl />
      <AccountSection icon="download" title="Your data">
      <AccountAction icon="download" label="Export my fitness data" disabled={busy} onPress={() => void run(() => exportFitnessData(state))} />
      {session && <>
        <AccountAction icon="trash-2" label={deleteOpen ? 'Close account deletion' : 'Delete account'} danger disabled={busy} expanded={deleteOpen} onPress={() => { setPassword(''); setConfirmation(''); setDeleteOpen(v => !v); }} />
        {deleteOpen && <View style={{ gap: 12, borderWidth: 1, borderColor: colors.red, borderRadius: 14, padding: 16 }}>
        <Text style={[ui.body, { color: colors.red, fontWeight: '700' }]}>Delete account and cloud fitness data</Text>
        <Text style={ui.caption}>Cancel any subscription separately in Google Play first. Deletion removes your fitness snapshot and login. A minimal security deletion marker prevents old tokens from recreating data; payment providers retain records under their policies. This cannot be undone.</Text>
        {providers.includes('password') && <TextInput accessibilityLabel="Password to confirm deletion" secureTextEntry
          style={ui.input} value={password} onChangeText={setPassword} placeholderTextColor={colors.muted} placeholder="Account password" />}
        {providers.includes('google.com') && <Text style={ui.caption}>Google can verify your identity when no password is entered.</Text>}
        <TextInput accessibilityLabel="Type DELETE to delete account" style={ui.input} autoCapitalize="characters" value={confirmation} onChangeText={setConfirmation} />
        <Pressable accessibilityRole="button" disabled={busy || confirmation !== 'DELETE' || !providers.length} onPress={erase}>
          <Text style={[ui.link, { color: colors.red }]}>Permanently delete account</Text>
        </Pressable>
        </View>}
      </>}
      </AccountSection>
      <AccountSection icon="help-circle" title="Help & legal">
      {analyticsAvailable && <AccountAction icon="shield" label="Privacy choices" onPress={openChoices} />}
      <AccountAction icon="mail" label="Contact GymCoach support" onPress={() => void Linking.openURL(supportUrl()).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`))} />
      <Text selectable style={ui.caption}>{SUPPORT_EMAIL}</Text>
      {([['Privacy policy', links.privacy], ['Subscription terms', links.terms], ['Delete account without the app', links.deletion]] as const)
        .map(([label, url]) => url?.startsWith('https://') ? (
          <AccountAction key={label} icon="file-text" label={label} onPress={() => void Linking.openURL(url).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`))} />
        ) : null)}
      </AccountSection>
      <StagingTestControls />
      {busy && <Text style={ui.caption}>Working…</Text>}
      {message ? <Text accessibilityRole="alert" style={ui.message}>{message}</Text> : null}
    </View>
  );
}

function AccountSection({ icon, title, children }: { icon: ComponentProps<typeof Feather>['name']; title: string; children: ReactNode }) {
  const { ui, colors } = useTheme();
  return <View style={[ui.card, { gap: 14 }]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ backgroundColor: colors.softGreen, padding: 10, borderRadius: 12 }}><Feather name={icon} size={20} color={colors.green} /></View>
      <Text style={[ui.body, { fontSize: 17, fontWeight: '800' }]}>{title}</Text>
    </View>
    {children}
  </View>;
}
function AccountAction({ icon, label, onPress, disabled = false, danger = false, expanded }: {
  icon: ComponentProps<typeof Feather>['name']; label: string; onPress: () => void; disabled?: boolean; danger?: boolean; expanded?: boolean;
}) {
  const { ui, colors } = useTheme();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled, ...(expanded === undefined ? {} : { expanded }) }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 54, borderWidth: 1, borderColor: colors.line, backgroundColor: pressed ? colors.softGreen : colors.surface, padding: 14, borderRadius: 14, opacity: disabled ? 0.5 : 1 })}>
    <Feather name={icon} size={19} color={danger ? colors.red : colors.green} />
    <Text style={[ui.body, { flex: 1, fontSize: 14, fontWeight: '600', color: danger ? colors.red : colors.ink }]}>{label}</Text>
    <Feather name={expanded ? 'chevron-up' : 'chevron-right'} size={18} color={colors.muted} />
  </Pressable>;
}
