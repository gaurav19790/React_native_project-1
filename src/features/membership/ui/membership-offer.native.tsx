import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import RevenueCatUI, { PURCHASE_LOGIC_RESULT, type PurchaseLogic } from 'react-native-purchases-ui';
import type { PurchasesOffering } from 'react-native-purchases';
import { RELEASE_FEATURES } from '../../../config/release-features';
import { supportUrl } from '../../../config/support';
import { usePolicyLinks } from '../../../shared/use-policy-links';
import { useTheme } from '../../../shared/ui/theme';
import { useSession } from '../../account/session-provider';
import { useMembership } from '../membership-provider';
import { checkoutPolicyUnavailable, createPaywallActions } from '../paywall-actions';
import TesterAccessNotice from './tester-access-notice';
import {
  isStoreTestMode, loadStoreOffering, manageStoreSubscription,
  purchaseStorePlan, restoreStorePurchases, syncStoreMembership,
} from '../store-billing';

type Props = { visible: boolean; onClose: () => void; onAccount: () => void; name?: string };

export default function MembershipOffer(props: Props) {
  const { session } = useSession();
  const { status } = useMembership();
  const [attempt, setAttempt] = useState(0);
  if (!props.visible || !RELEASE_FEATURES.newPurchases) return null;
  if (status === 'tester') return <TesterAccessNotice visible onClose={props.onClose} />;
  return <NativeMembership key={`${session?.user.id ?? 'guest'}:${attempt}`} {...props} retry={() => setAttempt(value => value + 1)} />;
}

function NativeMembership({ onClose, onAccount, retry }: Props & { retry: () => void }) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const { refresh } = useMembership();
  const links = usePolicyLinks(true);
  const legalReady = Boolean((links.privacy && links.terms) || isStoreTestMode);
  const legalRef = useRef(legalReady);
  useEffect(() => { legalRef.current = legalReady; }, [legalReady]);
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [loading, setLoading] = useState(Boolean(session));
  const [alreadyPaid, setAlreadyPaid] = useState(false);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const owner = session?.user.id;
  const mounted = useRef(true);
  const verifiedActive = useRef(false);
  useEffect(() => {
    mounted.current = true;
    let active = true;
    if (owner) void (async () => {
      try {
        const next = await loadStoreOffering(owner);
        const membership = await syncStoreMembership(owner);
        if (active) { setOffering(next); setAlreadyPaid(Boolean(membership?.active)); }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Membership could not be loaded.');
      } finally { if (active) setLoading(false); }
    })();
    return () => { active = false; mounted.current = false; };
  }, [owner]);

  const actions = useRef<ReturnType<typeof createPaywallActions> | null>(null);
  useEffect(() => { actions.current = createPaywallActions({
    legalReady: () => legalRef.current,
    purchase: packageId => purchaseStorePlan(owner ?? '', packageId),
    restore: () => restoreStorePurchases(owner ?? ''),
    refresh,
    resolved: membership => {
      verifiedActive.current = membership.active;
      if (mounted.current) setNotice(membership.active
        ? 'Coach Plus is active. Ads are removed for this account.'
        : 'No active subscription was found. Check your Google Play account.');
    },
  }); }, [owner, refresh]);
  const currentActions = () => {
    if (!actions.current) throw new Error('Membership is still loading. Please try again.');
    return actions.current;
  };

  async function storeAction<T>(action: () => Promise<T>): Promise<T> {
    if (busyRef.current) throw new Error('A store request is already in progress.');
    busyRef.current = true; setBusy(true); setError(''); setNotice('');
    try { return await action(); }
    catch (e) {
      if (mounted.current) setError(e instanceof Error ? e.message : 'The store request failed.');
      throw e;
    } finally {
      busyRef.current = false;
      if (mounted.current) setBusy(false);
    }
  }
  const purchaseLogic: PurchaseLogic = {
    performPurchase: async ({ packageToPurchase }) => {
      const result = await storeAction(() => currentActions().purchase(packageToPurchase.identifier));
      return { result: result ? PURCHASE_LOGIC_RESULT.SUCCESS : PURCHASE_LOGIC_RESULT.CANCELLATION };
    },
    performRestore: async () => {
      await storeAction(() => currentActions().restore());
      return { result: PURCHASE_LOGIC_RESULT.SUCCESS };
    },
  };
  const close = () => { if (!busyRef.current) onClose(); };
  return <Modal visible onRequestClose={close} animationType="slide" presentationStyle="fullScreen">
    <SafeAreaView style={[ui.safe, { flex: 1 }]}>
      <View style={{ paddingHorizontal: 20, paddingVertical: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={ui.label}>Coach Plus</Text>
          <Pressable accessibilityRole="button" disabled={busy} onPress={close} hitSlop={12}><Text style={ui.link}>Close</Text></Pressable>
        </View>
        {isStoreTestMode && <Text style={ui.caption}>Test Store — simulated purchases; no real charge.</Text>}
        {offering && !alreadyPaid && !legalReady && <Text accessibilityRole="alert" style={ui.caption}>{links.checking ? 'Checking Privacy Policy and Terms…' : checkoutPolicyUnavailable}</Text>}
        {error ? <Text accessibilityRole="alert" style={ui.message}>{error}</Text> : null}
        {notice ? <Text accessibilityRole="alert" style={ui.message}>{notice}</Text> : null}
      </View>
      {loading ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}><ActivityIndicator color={colors.green} /><Text style={ui.caption}>Loading membership…</Text></View>
        : !session ? <View style={[ui.card, { margin: 20 }]}><Text style={ui.body}>Sign in to choose or restore a membership.</Text><Pressable accessibilityRole="button" style={ui.button} onPress={() => { onClose(); onAccount(); }}><Text style={ui.buttonText}>Sign in</Text></Pressable></View>
        : alreadyPaid ? <View style={[ui.card, { margin: 20, gap: 16 }]}><Text style={ui.title}>Coach Plus is active</Text><Text style={ui.body}>Your ad-free membership is active.</Text><Pressable accessibilityRole="button" disabled={busy} style={ui.button} onPress={() => void storeAction(() => manageStoreSubscription(session.user.id)).catch(() => {})}><Text style={ui.buttonText}>Manage subscription</Text></Pressable></View>
        : offering ? <RevenueCatUI.Paywall style={{ flex: 1 }} options={{ offering, displayCloseButton: true }} purchaseLogic={purchaseLogic} onDismiss={close} onPurchaseCompleted={() => { if (verifiedActive.current) close(); }} onRestoreCompleted={() => { if (verifiedActive.current) close(); }} onPurchaseError={({ error: storeError }) => setError(storeError.message)} onRestoreError={({ error: storeError }) => setError(storeError.message)} />
        : <View style={{ flex: 1, padding: 20, gap: 14 }}><Text style={ui.body}>Membership is unavailable right now. Your free tracking tools remain available.</Text></View>}
      <View style={{ padding: 16, gap: 12 }}>
        {session && <Pressable accessibilityRole="button" disabled={busy || loading} onPress={() => void storeAction(() => currentActions().restore()).catch(() => {})}><Text style={ui.link}>Restore purchases</Text></Pressable>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" disabled={busy || loading} onPress={retry}><Text style={ui.link}>Retry connection</Text></Pressable>
          <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(supportUrl('GymCoach membership help')).catch(() => setError('Email gauravlaunchroom@gmail.com for help.'))}><Text style={ui.link}>Get help</Text></Pressable>
        </View>
      </View>
    </SafeAreaView>
  </Modal>;
}
