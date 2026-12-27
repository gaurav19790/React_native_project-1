import { RELEASE_FEATURES } from '../lib/release-features';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { annualSavings, formatPrice, MembershipPrice } from '../lib/pricing';
import { callService } from '../lib/supabase';
import { FIREBASE_ACCOUNTS } from '../lib/account-mode';
import {
  loadStorePlans,
  manageStoreSubscription,
  purchaseStorePlan,
  restoreStorePurchases,
  syncStoreMembership,
  isStoreTestMode,
} from '../lib/store-billing';
import type { StorePlan } from '../lib/store-billing-types';
import { useSession } from './session-provider';
import { useTheme } from './ui';
import { useMembership } from './membership-provider';
import { usePolicyLinks } from '../hooks/use-policy-links';

export default function MembershipOffer({
  visible,
  onClose,
  onAccount,
  name,
}: {
  visible: boolean;
  onClose: () => void;
  onAccount: () => void;
  name?: string;
}) {
  const { ui, colors } = useTheme();
  const { session } = useSession();
  const { refresh: refreshMembership } = useMembership();
  const [selected, setSelected] = useState<'monthly' | 'annual'>('monthly');
  const [prices, setPrices] = useState<MembershipPrice[]>([]);
  const [storePlans, setStorePlans] = useState<StorePlan[]>([]);
  const [subscribed, setSubscribed] = useState(false);
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!visible || !session || !RELEASE_FEATURES.newPurchases) return;
    let active = true;
    void Promise.resolve().then(async () => {
      setLoading(true);
      setError('');
      setNotice('');
      setPrices([]);
      setStorePlans([]);
      setSubscribed(false);
      try {
        if (FIREBASE_ACCOUNTS && Platform.OS === 'web') {
          if (active)
            setNotice(
              'Subscriptions are available in the Android app. Core tracking stays free here.',
            );
          return;
        }
        if (Platform.OS !== 'web') {
          const plans = await loadStorePlans(session.user.id);
          const membership = await syncStoreMembership(session.user.id);
          if (active) {
            setStorePlans(plans);
            setSelected(plans.some((p) => p.plan === 'monthly') ? 'monthly' : 'annual');
            setSubscribed(Boolean(membership?.active));
          }
          return;
        }
        const result = await callService<{ plans: MembershipPrice[] }>('billing', {
          action: 'prices',
        });
        if (active) {
          setPrices(result.plans);
          setSelected(result.plans.some((p) => p.plan === 'monthly') ? 'monthly' : 'annual');
        }
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : 'Could not load membership options.');
      } finally {
        if (active) setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, [visible, session]);
  const currentPrice = prices.find((p) => p.plan === selected);
  const currentStorePlan = storePlans.find((p) => p.plan === selected);
  const native = Platform.OS !== 'web';
  const { privacy: privacyUrl, terms: termsUrl } = usePolicyLinks(visible);
  const legalConfigured = Boolean(
    privacyUrl?.startsWith('https://') && termsUrl?.startsWith('https://'),
  );
  const canPurchase = native
    ? Boolean(currentStorePlan && (legalConfigured || isStoreTestMode) && !subscribed)
    : Boolean(currentPrice);
  const savings = annualSavings(prices);
  const checkout = async () => {
    if (!session) {
      onClose();
      onAccount();
      return;
    }
    if (!canPurchase || busy) return;
    setBusy(true);
    setError('');
    try {
      if (native && currentStorePlan) {
        const membership = await purchaseStorePlan(session.user.id, currentStorePlan.packageId);
        if (membership?.active) {
          await refreshMembership();
          setSubscribed(true);
          setNotice('Coach Plus is active. Ads are removed for this account.');
        }
        return;
      }
      const result = await callService<{ url: string }>('billing', {
        action: 'checkout',
        plan: selected,
      });
      await Linking.openURL(result.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Checkout could not be opened.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <Modal
      visible={visible && RELEASE_FEATURES.newPurchases}
      onRequestClose={onClose}
      animationType="slide"
      presentationStyle="fullScreen"
    >
      <SafeAreaView style={ui.safe}>
        <ScrollView
          contentContainerStyle={{
            width: '100%',
            maxWidth: 600,
            alignSelf: 'center',
            padding: 26,
            paddingBottom: 50,
            gap: 18,
          }}
        >
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={ui.eyebrow}>GYMCOACH / COACH PLUS</Text>
            <Pressable accessibilityRole="button" onPress={onClose}>
              <Text style={ui.link}>Not now</Text>
            </Pressable>
          </View>
          {isStoreTestMode && (
            <Text accessibilityRole="alert" style={ui.message}>
              RevenueCat Test Store · Purchases are simulated. No real money is charged.
            </Text>
          )}
          <View style={{ backgroundColor: colors.hero, borderRadius: 25, padding: 26, gap: 16 }}>
            <View style={[ui.logo, { backgroundColor: colors.muted }]}>
              <Text style={ui.logoText}>✦</Text>
            </View>
            <Text style={[ui.largeTitle, { color: colors.onHero, fontSize: 36, lineHeight: 42 }]}>
              {name ? `${name.split(' ')[0]}, your` : 'Your'} plan is ready.{'\n'}Keep your coach
              close.
            </Text>
            <Text style={[ui.body, { color: colors.heroMuted }]}>
              Coach Plus removes banner and workout-completion ads. Core workout and nutrition
              tracking stays free.
            </Text>
          </View>
          <Text style={ui.title}>Your routine, with more room.</Text>
          {[
            [
              'Core tools stay free',
              'Workout plans, exercise instructions and manual food tracking stay available on Starter.',
            ],
            [
              'An ad-free routine',
              'Coach Plus removes banner and workout-completion ads while your membership is active.',
            ],
            [
              'More room to plan',
              'Save up to 50 custom routines. Starter includes 3, and existing routines remain available after a downgrade.',
            ],
            [
              'Longer activity summaries',
              'Review recorded training and food entries across 30 or 90 days. Starter includes a 7-day summary.',
            ],
            [
              'You stay in control',
              'Manage or cancel your subscription anytime. Coach Plus includes these planning tools and removes ads; it does not include AI services.',
            ],
          ].map(([title, detail]) => (
            <View key={title} style={{ flexDirection: 'row', gap: 13 }}>
              <Text style={{ color: colors.muted, fontSize: 20 }}>✓</Text>
              <View style={{ flex: 1 }}>
                <Text style={[ui.body, { fontWeight: '800', color: colors.ink }]}>{title}</Text>
                <Text style={ui.caption}>{detail}</Text>
              </View>
            </View>
          ))}
          <Text style={ui.label}>Choose a membership</Text>
          {loading && <ActivityIndicator color={colors.muted} />}
          {(['monthly', 'annual'] as const).map((plan) => {
            const price = prices.find((p) => p.plan === plan);
            const storePlan = storePlans.find((p) => p.plan === plan);
            const available = native ? Boolean(storePlan) : Boolean(price);
            return (
              <Pressable
                key={plan}
                accessibilityRole="radio"
                aria-checked={selected === plan}
                aria-disabled={Boolean(session && (!available || busy || loading))}
                disabled={Boolean(session && (!available || busy || loading))}
                accessibilityState={{
                  checked: selected === plan,
                  disabled: Boolean(session && (!available || busy || loading)),
                }}
                onPress={() => setSelected(plan)}
                style={{
                  padding: 20,
                  borderRadius: 17,
                  borderWidth: selected === plan ? 2 : 1,
                  borderColor: selected === plan ? colors.green : colors.line,
                  backgroundColor: selected === plan ? colors.softGreen : colors.surface,
                  gap: 6,
                }}
              >
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                  <Text style={[ui.body, { fontWeight: '800', color: colors.ink }]}>
                    {plan === 'annual' ? 'Annual' : 'Monthly'}{' '}
                    {plan === 'annual' && savings ? `· Save ${savings}%` : ''}
                  </Text>
                  <Text style={ui.secondaryText}>
                    {native && storePlan
                      ? `${storePlan.price} / ${plan === 'annual' ? 'year' : 'month'}`
                      : price
                        ? `${formatPrice(price)} / ${price.interval}`
                        : 'Pricing unavailable'}
                  </Text>
                </View>
                <Text style={ui.caption}>
                  {native && storePlan
                    ? `${storePlan.price} billed ${plan === 'annual' ? 'once per year' : 'each month'}. Renews until canceled. Any eligible offer and its terms appear in the store confirmation.`
                    : price
                      ? `${formatPrice(price)} billed ${plan === 'annual' ? 'once per year' : 'each month'}. Renews until canceled.`
                      : session
                        ? 'This option is not available right now.'
                        : 'Sign in to see current pricing and availability.'}
                </Text>
              </Pressable>
            );
          })}
          {error ? (
            <Text accessibilityRole="alert" style={ui.message}>
              {error}
            </Text>
          ) : null}
          {notice ? (
            <Text accessibilityRole="alert" style={ui.message}>
              {notice}
            </Text>
          ) : null}
          {native && session && !legalConfigured && !isStoreTestMode && (
            <Text style={ui.caption}>
              Purchases require access to GymCoach’s Privacy Policy and Terms. Check your connection and reopen this screen if the links do not appear.
            </Text>
          )}
          {
            <Pressable
              accessibilityRole="button"
              disabled={busy || loading || Boolean(session && !canPurchase)}
              onPress={checkout}
              style={[
                ui.button,
                (busy || loading || Boolean(session && !canPurchase)) && { opacity: 0.5 },
              ]}
            >
              {busy ? (
                <ActivityIndicator color={colors.lime} />
              ) : (
                <Text style={ui.buttonText}>
                  {subscribed
                    ? 'Coach Plus is active'
                    : session && native && currentStorePlan && (legalConfigured || isStoreTestMode)
                      ? `Continue · ${currentStorePlan.price} / ${selected === 'annual' ? 'year' : 'month'}`
                      : session && currentPrice
                        ? `Continue · ${formatPrice(currentPrice)} / ${currentPrice.interval}`
                        : session
                          ? 'Pricing currently unavailable'
                          : 'Sign in to explore Coach Plus →'}
                </Text>
              )}
            </Pressable>
          }
          {native && session && (
            <>
              <Pressable
                accessibilityRole="button"
                disabled={busy || loading}
                onPress={async () => {
                  setBusy(true);
                  setError('');
                  setNotice('');
                  try {
                    const membership = await restoreStorePurchases(session.user.id);
                    await refreshMembership();
                    setSubscribed(membership.active);
                    setNotice(
                      membership.active
                        ? 'Coach Plus restored for this account.'
                        : 'No active Coach Plus purchase was found for this account.',
                    );
                  } catch (e) {
                    setError(e instanceof Error ? e.message : 'Could not restore purchases.');
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Text style={ui.link}>Restore purchases</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={busy || loading}
                onPress={async () => {
                  setBusy(true);
                  setError('');
                  try {
                    await manageStoreSubscription(session.user.id);
                  } catch (e) {
                    setError(
                      e instanceof Error ? e.message : 'Could not open subscription settings.',
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                <Text style={ui.link}>Manage subscription</Text>
              </Pressable>
            </>
          )}
          <Pressable accessibilityRole="button" style={ui.secondary} onPress={onClose}>
            <Text style={ui.secondaryText}>Continue with Starter — free</Text>
          </Pressable>
          <Text style={ui.caption}>
            Starter includes workout and meal tracking, the exercise library and saved workouts. Cloud AI
            is off in this release.{' '}
            {native
              ? 'Store confirmation shows any eligible introductory offer and renewal terms.'
              : 'No free trial is included in this offer.'}{' '}
            Payment methods and applicable taxes appear at checkout.
          </Text>
          <View style={ui.row}>
            {privacyUrl?.startsWith('https://') && (
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(privacyUrl).catch(() =>
                    setError('Could not open Privacy Policy.'),
                  )
                }
              >
                <Text style={ui.link}>Privacy Policy</Text>
              </Pressable>
            )}
            {termsUrl?.startsWith('https://') && (
              <Pressable
                accessibilityRole="link"
                onPress={() =>
                  void Linking.openURL(termsUrl).catch(() => setError('Could not open Terms.'))
                }
              >
                <Text style={ui.link}>Terms of Use</Text>
              </Pressable>
            )}
          </View>
          {session && Platform.OS === 'web' && (
            <Pressable
              accessibilityRole="button"
              disabled={busy}
              onPress={async () => {
                try {
                  const result = await callService<{ url: string }>('billing', {
                    action: 'portal',
                  });
                  await Linking.openURL(result.url);
                } catch (e) {
                  setError(e instanceof Error ? e.message : 'Could not open billing.');
                }
              }}
            >
              <Text style={ui.link}>Already subscribed? Manage membership</Text>
            </Pressable>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
