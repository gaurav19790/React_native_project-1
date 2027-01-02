import { LOCAL_PREVIEW_ALLOWED } from '../../../config/local-preview';
import { RELEASE_FEATURES } from '../../../config/release-features';
import AsyncStorage from '../../../services/storage/device-storage';
import { useEffect, useState } from 'react';
import { Linking, Platform, Pressable, Share, Text, TextInput, View } from 'react-native';
import { AppState } from '../../../data/default-profile';
import { restoreState } from '../../../state/use-fitness-store';
import { callService, supabase } from '../../../services/supabase';
import { useSession } from '../session-provider';
import { useTheme } from '../../../shared/ui/theme';
import MembershipOffer from '../../membership/ui/membership-offer';
import { manageStoreSubscription, syncStoreMembership } from '../../membership/store-billing';
import type { StoreMembership } from '../../membership/store-billing-types';
import { AdsPrivacyControl } from '../../ads/ads';
import { SUPPORT_EMAIL, supportUrl } from '../../../config/support';
import { FIREBASE_ACCOUNTS } from '../account-mode';
import FirebaseAccountPanel from './firebase-account-panel';

type Membership = {
  status: string;
  current_period_end: string;
  cancel_at_period_end: boolean;
  stripe_subscription_id: string | null;
};
export default function AccountPanel(props: { state: AppState; save: (state: AppState) => void;
  syncStatus: string; onSync: () => Promise<void> }) {
  return FIREBASE_ACCOUNTS ? <FirebaseAccountPanel {...props} /> : <LegacyAccountPanel {...props} />;
}
function LegacyAccountPanel({
  state,
  save,
  syncStatus,
  onSync,
}: {
  state: AppState;
  save: (s: AppState) => void;
  syncStatus: string;
  onSync: () => Promise<void>;
}) {
  const { ui, colors } = useTheme();
  const { session, setDemo } = useSession();
  const [membership, setMembership] = useState<Membership | null>(null);
  const [membershipAccount, setMembershipAccount] = useState<string | null>(null);
  const [storeMembership, setStoreMembership] = useState<StoreMembership | null>(null);
  const [checkedAt, setCheckedAt] = useState(() => Date.now());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [deleteWord, setDeleteWord] = useState('');
  const [confirmImport, setConfirmImport] = useState(false);
  const [offerOpen, setOfferOpen] = useState(false);
  const refresh = async () => {
    if (!session || !supabase) return;
    let syncError = '';
    if (Platform.OS !== 'web') {
      try {
        await syncStoreMembership(session.user.id);
      } catch (e) {
        syncError = e instanceof Error ? e.message : 'Store verification is pending.';
      }
    }
    const [sub, store] = await Promise.all([
      supabase
        .from('subscriptions')
        .select('status,current_period_end,cancel_at_period_end,stripe_subscription_id')
        .eq('user_id', session.user.id)
        .maybeSingle(),
      supabase
        .from('store_memberships')
        .select('active,expires_at,will_renew')
        .eq('user_id', session.user.id)
        .maybeSingle(),
    ]);
    if (sub.error || store.error)
      throw new Error('Could not load membership. Check your connection.');
    setMembership(sub.data);
    setMembershipAccount(session.user.id);
    setStoreMembership(store.data);
    setCheckedAt(Date.now());
    if (syncError) setMessage(syncError);
  };
  useEffect(() => {
    void Promise.resolve()
      .then(refresh)
      .catch((e) => setMessage(e.message));
  }, [session?.user.id, offerOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  const accountMatches = Boolean(session && membershipAccount === session.user.id);
  const storeActive =
    accountMatches &&
    Boolean(
      storeMembership?.active &&
      storeMembership.expires_at &&
      Date.parse(storeMembership.expires_at) > checkedAt,
    );
  const pro =
    storeActive ||
    Boolean(
      accountMatches &&
      membership &&
      ['active', 'trialing'].includes(membership.status) &&
      Date.parse(membership.current_period_end) > checkedAt,
    );
  const hasSubscription =
    storeActive ||
    Boolean(
      accountMatches &&
      membership?.stripe_subscription_id &&
      !['canceled', 'incomplete_expired'].includes(membership.status),
    );
  const run = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'This action failed. Try again.');
    } finally {
      setBusy(false);
    }
  };
  const billing = (action: 'checkout' | 'portal') =>
    run(async () => {
      const result = await callService<{ url: string }>('billing', { action });
      await Linking.openURL(result.url);
    });
  const exportData = () =>
    run(async () => {
      const contents = JSON.stringify(
        { exportedAt: new Date().toISOString(), data: state },
        null,
        2,
      );
      if (Platform.OS === 'web' && typeof document !== 'undefined') {
        const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
        const link = document.createElement('a');
        link.href = url;
        link.download = 'gymcoach-export.json';
        link.click();
        URL.revokeObjectURL(url);
      } else await Share.share({ title: 'GymCoach data export', message: contents });
    });
  return (
    <View style={ui.card}>
      <MembershipOffer
        visible={offerOpen}
        onClose={() => setOfferOpen(false)}
        onAccount={() => setDemo(false)}
        name={state.profile.name}
      />
      <Text style={ui.eyebrow}>{session ? 'YOUR ACCOUNT' : 'LOCAL DEMO'}</Text>
      <Text style={[ui.title, { fontSize: 21 }]}>
        {session?.user.email ?? 'Make this journey yours.'}
      </Text>
      <Text style={ui.caption}>{syncStatus}</Text>
      <AdsPrivacyControl />
      {session ? (
        <>
          <Text style={ui.body}>
            {pro ? 'Coach Plus · Ad-free membership active' : RELEASE_FEATURES.ads ? 'Starter · Free with ads' : 'Starter · Core tracking'}
          </Text>
          <Text style={ui.caption}>
            {RELEASE_FEATURES.newPurchases ? 'Starter includes tracking and profile-based plans. Coach Plus removes ads. AI features are off. Pricing is shown at checkout.' : 'Workout plans and manual tracking are available. New subscriptions are not offered in this release.'}
          </Text>
          {accountMatches && membership?.cancel_at_period_end && (
            <Text style={ui.caption}>
              Subscription ends {new Date(membership.current_period_end).toLocaleDateString()}.
            </Text>
          )}
          {storeActive && !storeMembership?.will_renew && storeMembership?.expires_at && (
            <Text style={ui.caption}>
              Store membership ends {new Date(storeMembership.expires_at).toLocaleDateString()}.
            </Text>
          )}
          {(hasSubscription || RELEASE_FEATURES.newPurchases) &&
            <Pressable
              disabled={busy}
              accessibilityRole="button"
              style={ui.button}
              onPress={() =>
                storeActive
                  ? Platform.OS === 'web'
                    ? setMessage(
                        'Manage this subscription in the App Store or Google Play account used to purchase it.',
                      )
                    : void run(() => manageStoreSubscription(session.user.id))
                  : hasSubscription
                    ? void billing('portal')
                    : setOfferOpen(true)
              }
            >
              <Text style={ui.buttonText}>
                {hasSubscription ? 'Manage subscription' : 'Explore Coach Plus →'}
              </Text>
            </Pressable>
          }
          <View style={ui.row}>
            <Pressable
              disabled={busy}
              accessibilityRole="button"
              onPress={() =>
                void run(async () => {
                  await onSync();
                  await refresh();
                })
              }
            >
              <Text style={ui.link}>Sync & refresh</Text>
            </Pressable>
            <Pressable
              disabled={busy}
              accessibilityRole="button"
              onPress={() =>
                void run(async () => {
                  const { error } = await supabase!.auth.signOut({ scope: 'local' });
                  if (error) throw error;
                })
              }
            >
              <Text style={ui.link}>Sign out</Text>
            </Pressable>
          </View>
          {LOCAL_PREVIEW_ALLOWED && (
            <>
              <Pressable
                disabled={busy}
                accessibilityRole="button"
                onPress={() => setConfirmImport(!confirmImport)}
              >
                <Text style={ui.link}>Import this device’s demo data</Text>
              </Pressable>
              {confirmImport && (
                <View>
                  <Text style={ui.message}>
                    This replaces your current account’s fitness data with the demo copy.
                  </Text>
                  <Pressable
                    disabled={busy}
                    accessibilityRole="button"
                    onPress={() =>
                      void run(async () => {
                        const raw = await AsyncStorage.getItem('fitform:mvp-state:v1');
                        if (!raw) throw new Error('No demo data found on this device.');
                        save(restoreState(JSON.parse(raw)));
                        setConfirmImport(false);
                        setMessage('Demo copy imported. Sync to save it to your account.');
                      })
                    }
                  >
                    <Text style={ui.link}>Confirm replacement</Text>
                  </Pressable>
                </View>
              )}
            </>
          )}
        </>
      ) : (
        <>
          <Text style={ui.body}>
            Create an account to sync your workout and nutrition data across devices. Your demo data can be
            imported from your account later.
          </Text>
          <Pressable accessibilityRole="button" style={ui.button} onPress={() => setDemo(false)}>
            <Text style={ui.buttonText}>Go to account setup →</Text>
          </Pressable>
          {RELEASE_FEATURES.newPurchases && <Pressable accessibilityRole="button" onPress={() => setOfferOpen(true)}>
            <Text style={ui.link}>Explore Coach Plus options</Text>
          </Pressable>}
        </>
      )}
      <Pressable
        disabled={busy}
        accessibilityRole="button"
        style={ui.secondary}
        onPress={exportData}
      >
        <Text style={ui.secondaryText}>Export my fitness data</Text>
      </Pressable>
      {session && (
        <>
          <Text style={ui.label}>Delete account and cloud fitness data</Text>
          <Text style={ui.caption}>
            Cancel any paid subscription first in its store or billing portal. Deleting an account
            does not cancel store billing. Type DELETE to permanently remove your account and this
            account’s local cache.
          </Text>
          <TextInput
            accessibilityLabel="Type DELETE to delete account"
            style={ui.input}
            value={deleteWord}
            onChangeText={setDeleteWord}
            autoCapitalize="characters"
          />
          <Pressable
            disabled={busy || deleteWord !== 'DELETE'}
            accessibilityRole="button"
            onPress={() =>
              void run(async () => {
                await callService('delete-account', { confirmation: deleteWord });
                await AsyncStorage.multiRemove([
                  `gymcoach:user:${session.user.id}:v2`,
                  `gymcoach:onboarding:${session.user.id}`,
                ]);
                await supabase!.auth.signOut({ scope: 'local' });
              })
            }
          >
            <Text style={[ui.link, { color: deleteWord === 'DELETE' ? colors.red : colors.muted }]}>
              Permanently delete account
            </Text>
          </Pressable>
        </>
      )}
      <Text style={ui.label}>Need help?</Text>
      <Pressable accessibilityRole="link" style={ui.secondary} onPress={() => {
        void Linking.openURL(supportUrl()).catch(() => setMessage(`Email ${SUPPORT_EMAIL} for help.`));
      }}>
        <Text style={ui.secondaryText}>Contact GymCoach support</Text>
      </Pressable>
      <Text selectable style={ui.caption}>{SUPPORT_EMAIL}</Text>
      {busy && <Text style={ui.caption}>Working…</Text>}
      {message ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {message}
        </Text>
      ) : null}
    </View>
  );
}
