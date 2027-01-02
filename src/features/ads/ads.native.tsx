import { RELEASE_FEATURES } from '../../config/release-features';
import AsyncStorage from '../../services/storage/device-storage';
import { isRunningInExpoGo } from 'expo';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState, Platform, Pressable, Text, View } from 'react-native';
import type { InterstitialAd, RewardedAd } from 'react-native-google-mobile-ads';
import config from '../../data/admob.json';
import { getLocalDateKey } from '../../data/default-profile';
import {
  canShowWorkoutAd,
  emptyAdLedger,
  mayRequestAds,
  recordAdCompletion,
  recordAdShown,
  restoreAdLedger,
  shouldUseTestAds,
  earnedAdFreeUntil,
  restoreAdFreeUntil,
  type AdLedger,
} from './ads-policy';
import { useMembership } from '../membership/membership-provider';
import { AdsContext, useWorkoutAds } from './ads-context';
import { useTheme } from '../../shared/ui/theme';
import { isFoundationProbe, isSandboxUI, isStagingApp } from '../../config/foundation-mode';
import { useSession } from '../account/session-provider';
import { watchRewardedAd } from './rewarded-ad';
import { gatherAdsConsent } from './gather-consent';

type SDK = typeof import('react-native-google-mobile-ads');
type Consent = Awaited<ReturnType<SDK['AdsConsent']['gatherConsent']>>;
const enabled =
  RELEASE_FEATURES.ads && Platform.OS === 'android' && !isRunningInExpoGo() && !isFoundationProbe;
const testAds = shouldUseTestAds(
  __DEV__ || isSandboxUI || isStagingApp,
  process.env.EXPO_PUBLIC_ADMOB_USE_TEST_ADS,
);
// The isolated package requests only Google's sample units and collects no
// production consent. Real ad requests always require UMP eligibility below.
const isolatedTestAds = isStagingApp && testAds;
const ledgerKey = 'gymcoach:ads:frequency:v1';
const Runtime = createContext<{
  sdk: SDK | null;
  ready: boolean;
  privacyRequired: boolean;
  openPrivacy: () => Promise<void>;
  rewardEligible: boolean;
  rewardUntil: number;
  rewardBusy: boolean;
  rewardMessage: string;
  requestReward: () => void;
}>({
  sdk: null,
  ready: false,
  privacyRequired: false,
  openPrivacy: async () => {},
  rewardEligible: false,
  rewardUntil: 0,
  rewardBusy: false,
  rewardMessage: '',
  requestReward: () => {},
});

export function AdsProvider({ children }: { children: ReactNode }) {
  const { ui } = useTheme();
  const { status } = useMembership();
  const { session } = useSession();
  const owner = session?.user.id ?? 'guest';
  const ownerRef = useRef(owner);
  const statusRef = useRef(status);
  const [reward, setReward] = useState({ owner: '', until: 0, loaded: false });
  const [clock, setClock] = useState(Date.now);
  const [rewardBusy, setRewardBusy] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');
  const rewardInFlight = useRef(false);
  const disposeReward = useRef<(() => void) | null>(null);
  const rewardKey = `gymcoach:ads:reward:v1:${owner}`;
  const rewardLoaded = reward.owner === owner && reward.loaded;
  const rewardUntil = reward.owner === owner && reward.until > clock ? reward.until : 0;
  const [screenActive, setScreenActive] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [runtime, setRuntime] = useState<{ sdk: SDK; consent: Consent | null } | null>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [consentReady, setConsentReady] = useState(false);
  const [privacyError, setPrivacyError] = useState('');
  const [consentVersion, setConsentVersion] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const initialization = useRef<Promise<unknown> | null>(null);
  const consent = useRef<Consent | null>(null);
  const interstitial = useRef<InterstitialAd | null>(null);
  const adLoaded = useRef(false);
  const showing = useRef(false);
  const ledger = useRef<AdLedger>({ ...emptyAdLedger });
  const ledgerReady = useRef(false);
  const allowedRef = useRef(false);
  const actionBusy = useRef(false);
  const allowed = enabled && screenActive && foreground && status === 'free' && !privacyOpen;
  const ready =
    allowed &&
    rewardLoaded &&
    !rewardUntil &&
    mayRequestAds(status, consentReady && Boolean(isolatedTestAds || runtime?.consent?.canRequestAds), foreground);
  useEffect(() => {
    if (__DEV__) console.info('[GymCoach ads] eligibility', { enabled, screenActive, foreground, status, rewardLoaded, rewardUntil: Boolean(rewardUntil), consentReady, ready });
  }, [screenActive, foreground, status, rewardLoaded, rewardUntil, consentReady, ready]);
  useLayoutEffect(() => {
    allowedRef.current = ready;
    ownerRef.current = owner;
    statusRef.current = status;
  }, [ready, owner, status]);
  useEffect(() => {
    let alive = true;
    void AsyncStorage.getItem(rewardKey)
      .then((raw) => {
        if (alive) {
          setRewardMessage('');
          setReward({ owner, loaded: true, until: restoreAdFreeUntil(raw, Date.now()) });
        }
      })
      .catch(() => {
        if (alive) setRewardMessage('Ads paused while device storage is unavailable.');
      });
    return () => {
      alive = false;
      disposeReward.current?.();
    };
  }, [owner, rewardKey]);
  useEffect(() => {
    if (!rewardUntil) return;
    const timer = setTimeout(() => setClock(Date.now()), Math.max(0, rewardUntil - Date.now()));
    return () => clearTimeout(timer);
  }, [rewardUntil]);
  useEffect(() => {
    const event = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
      setClock(Date.now());
      if (state !== 'active') {
        allowedRef.current = false;
        consent.current = null;
        setConsentReady(false);
      }
    });
    void AsyncStorage.getItem(ledgerKey)
      .then((raw) => {
        try {
          ledger.current = restoreAdLedger(raw ? JSON.parse(raw) : null);
          ledgerReady.current = true;
        } catch {
          /* Missing/invalid storage disables interstitials. */
        }
      })
      .catch(() => {});
    return () => event.remove();
  }, []);
  useEffect(() => {
    if (!allowed) return;
    let alive = true;
    void (async () => {
      try {
        const sdk = await import('react-native-google-mobile-ads');
        if (!alive) return;
        const info = isolatedTestAds ? null :
          consent.current ??
          (await gatherAdsConsent(
            () => sdk.AdsConsent.gatherConsent({ tagForUnderAgeOfConsent: false }),
            () => sdk.AdsConsent.getConsentInfo(),
          ));
        consent.current = info;
        if (!alive) return;
        if (!isolatedTestAds && !info?.canRequestAds) {
          setRuntime({ sdk, consent: info });
          setConsentReady(false);
          return;
        }
        if (!initialization.current)
          initialization.current = (async () => {
            await sdk.default().setRequestConfiguration({
              maxAdContentRating: sdk.MaxAdContentRating.PG,
              tagForChildDirectedTreatment: false,
              tagForUnderAgeOfConsent: false,
              testDeviceIdentifiers: ['EMULATOR'],
            });
            return sdk.default().initialize();
          })().catch((error) => {
            initialization.current = null;
            throw error;
          });
        await initialization.current;
        if (alive) {
          setRuntime({ sdk, consent: info });
          setConsentReady(true);
        }
      } catch (error) {
        if (__DEV__) console.warn('[GymCoach ads] initialization failed', error);
        if (alive) setConsentReady(false);
      }
    })();
    return () => {
      alive = false;
      allowedRef.current = false;
    };
  }, [allowed, consentVersion]);
  useEffect(() => {
    if (!ready || !runtime) return;
    const { sdk } = runtime;
    const ad = sdk.InterstitialAd.createForAdRequest(
      testAds ? sdk.TestIds.INTERSTITIAL : config.android.interstitial,
      { requestNonPersonalizedAdsOnly: true },
    );
    interstitial.current = ad;
    const events = [
      ad.addAdEventListener(sdk.AdEventType.LOADED, () => {
        adLoaded.current = true;
      }),
      ad.addAdEventListener(sdk.AdEventType.CLOSED, () => {
        showing.current = false;
        adLoaded.current = false;
        if (allowedRef.current) ad.load();
      }),
      ad.addAdEventListener(sdk.AdEventType.ERROR, () => {
        showing.current = false;
        adLoaded.current = false;
      }),
    ];
    ad.load();
    return () => {
      events.forEach((remove) => remove());
      adLoaded.current = false;
      interstitial.current = null;
      showing.current = false;
      ad.destroy();
    };
  }, [ready, runtime]);
  const workoutCompleted = useCallback(async () => {
    if (
      !allowedRef.current ||
      !ledgerReady.current ||
      actionBusy.current ||
      showing.current ||
      rewardInFlight.current
    )
      return;
    actionBusy.current = true;
    try {
      const day = getLocalDateKey();
      const next = recordAdCompletion(ledger.current, day);
      const isNew = next !== ledger.current;
      ledger.current = next;
      await AsyncStorage.setItem(ledgerKey, JSON.stringify(next));
      if (
        !isNew ||
        !allowedRef.current ||
        !adLoaded.current ||
        !interstitial.current ||
        !canShowWorkoutAd(next, day, Date.now(), startedAt)
      )
        return;
      // Reserve the cap before showing; a storage failure skips the ad instead of allowing an uncapped retry.
      ledger.current = recordAdShown(next, day, Date.now());
      await AsyncStorage.setItem(ledgerKey, JSON.stringify(ledger.current));
      if (!allowedRef.current || !interstitial.current) return;
      showing.current = true;
      adLoaded.current = false;
      await interstitial.current.show();
    } catch {
      showing.current = false;
    } finally {
      actionBusy.current = false;
    }
  }, [startedAt]);
  const requestReward = () => {
    if (!ready || !runtime || !allowedRef.current || rewardInFlight.current || showing.current)
      return;
    rewardInFlight.current = true;
    showing.current = true;
    setRewardBusy(true);
    setRewardMessage('');
    const { sdk } = runtime;
    let ad: RewardedAd;
    try {
      ad = sdk.RewardedAd.createForAdRequest(
        testAds ? sdk.TestIds.REWARDED : config.android.rewarded,
        { requestNonPersonalizedAdsOnly: true },
      );
    } catch {
      rewardInFlight.current = false;
      showing.current = false;
      setRewardBusy(false);
      setRewardMessage('Rewarded ad unavailable. Try again later.');
      return;
    }
    disposeReward.current = watchRewardedAd({
      ad: {
        listen: (event, callback) => {
          if (event === 'loaded')
            return ad.addAdEventListener(sdk.RewardedAdEventType.LOADED, callback);
          if (event === 'earned')
            return ad.addAdEventListener(sdk.RewardedAdEventType.EARNED_REWARD, callback);
          return ad.addAdEventListener(
            event === 'closed' ? sdk.AdEventType.CLOSED : sdk.AdEventType.ERROR,
            callback,
          );
        },
        load: () => ad.load(),
        show: () => ad.show(),
        destroy: () => ad.destroy(),
      },
      mayShow: () =>
        allowedRef.current && ownerRef.current === owner && statusRef.current === 'free',
      onEarn: () => {
        const until = earnedAdFreeUntil(statusRef.current, owner, ownerRef.current, Date.now());
        if (!until) return;
        setClock(Date.now());
        setReward({ owner, until, loaded: true });
        void AsyncStorage.setItem(rewardKey, String(until)).catch(() => {
          if (ownerRef.current === owner)
            setRewardMessage('Ad-free time is active for this session; saving it failed.');
        });
      },
      onFinish: (result) => {
        rewardInFlight.current = false;
        showing.current = false;
        setRewardBusy(false);
        disposeReward.current = null;
        if (ownerRef.current !== owner || result === 'canceled') return;
        if (result === 'unavailable')
          setRewardMessage('Rewarded ad unavailable. Try again later; tracking stays free.');
        if (result === 'closed')
          setRewardMessage('No reward earned. Complete the ad to unlock 30 minutes without ads.');
      },
    });
  };
  const openPrivacy = async () => {
    if (!runtime || privacyOpen) return;
    allowedRef.current = false;
    setPrivacyOpen(true);
    setPrivacyError('');
    setConsentReady(false);
    try {
      const next = await runtime.sdk.AdsConsent.showPrivacyOptionsForm();
      consent.current = next;
      setRuntime({ sdk: runtime.sdk, consent: next });
    } catch {
      consent.current = null;
      setPrivacyError(
        'Could not update ad privacy choices. Ads are paused. Try again after reconnecting.',
      );
    } finally {
      setPrivacyOpen(false);
      setConsentVersion((v) => v + 1);
    }
  };
  return (
    <AdsContext.Provider value={{ setScreenActive, workoutCompleted }}>
      <Runtime.Provider
        value={{
          sdk: runtime?.sdk ?? null,
          ready,
          privacyRequired: runtime?.consent?.privacyOptionsRequirementStatus === 'REQUIRED',
          openPrivacy,
          rewardEligible:
            allowed && rewardLoaded && consentReady && Boolean(isolatedTestAds || runtime?.consent?.canRequestAds),
          rewardUntil,
          rewardBusy,
          rewardMessage,
          requestReward,
        }}
      >
        {children}
        {privacyError ? (
          <Text accessibilityRole="alert" style={[ui.message, { padding: 12 }]}>
            {privacyError}
          </Text>
        ) : null}
      </Runtime.Provider>
    </AdsContext.Provider>
  );
}
export function AdScreenGate({ active }: { active: boolean }) {
  const { setScreenActive } = useWorkoutAds();
  useEffect(() => {
    setScreenActive(active);
    return () => setScreenActive(false);
  }, [active, setScreenActive]);
  return null;
}
export function FreeUserAdBanner({
  visible,
  compact = false,
}: {
  visible: boolean;
  compact?: boolean;
}) {
  const { ui, colors } = useTheme();
  const { sdk, ready } = useContext(Runtime);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed || !visible || !ready) return;
    const retry = setTimeout(() => setFailed(false), 45000);
    return () => clearTimeout(retry);
  }, [failed, visible, ready]);
  if (!visible) return null;
  if (!ready || !sdk || failed) return <RewardedAdControl compact={compact} />;
  const Banner = sdk.BannerAd;
  return (
    <View
      style={{
        alignItems: 'center',
        marginTop: compact ? 0 : 24,
        paddingTop: compact ? 8 : 20,
        paddingBottom: compact ? 8 : 20,
        borderTopWidth: 1,
        borderColor: colors.line,
        gap: 8,
      }}
    >
      <Text style={ui.caption}>{testAds ? 'Advertisement · Test ad' : 'Advertisement'}</Text>
      <Banner
        unitId={testAds ? sdk.TestIds.BANNER : config.android.banner}
        size={sdk.BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdLoaded={() => { if (__DEV__) console.info('[GymCoach ads] banner loaded'); }}
        onAdFailedToLoad={(error) => {
          if (__DEV__) console.warn('[GymCoach ads] banner failed', error);
          setFailed(true);
        }}
      />
      <RewardedAdControl compact={compact} />
    </View>
  );
}
function RewardedAdControl({ compact }: { compact: boolean }) {
  const { ui } = useTheme();
  const { rewardEligible, rewardUntil, rewardBusy, rewardMessage, requestReward } =
    useContext(Runtime);
  if (!rewardEligible) return null;
  return (
    <View
      style={
        compact
          ? { paddingHorizontal: 12, paddingVertical: 4, alignItems: 'center' }
          : [ui.card, { marginTop: 12 }]
      }
    >
      {rewardUntil ? (
        <Text accessibilityRole="text" style={ui.body}>
          Ads paused until{' '}
          {new Date(rewardUntil).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.
        </Text>
      ) : (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Optional. Finish the ad to pause banner and interstitial ads for this account on this device."
            disabled={rewardBusy}
            style={[ui.secondary, compact && { marginTop: 0, paddingVertical: 8 }]}
            onPress={requestReward}
          >
            <Text style={ui.secondaryText}>
              {rewardBusy ? 'Loading rewarded ad…' : 'Watch an ad · 30 minutes ad-free'}
            </Text>
          </Pressable>
          {!compact && (
            <Text style={ui.caption}>
              Optional. Complete the ad to pause banner and interstitial ads on this account and
              device for 30 minutes.
            </Text>
          )}
        </>
      )}
      {rewardMessage ? (
        <Text accessibilityRole="alert" style={ui.message}>
          {rewardMessage}
        </Text>
      ) : null}
    </View>
  );
}
export function AdsPrivacyControl() {
  const { ui } = useTheme();
  const { privacyRequired, openPrivacy } = useContext(Runtime);
  if (!privacyRequired) return null;
  return (
    <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => void openPrivacy()}>
      <Text style={ui.secondaryText}>Ad privacy choices</Text>
    </Pressable>
  );
}
