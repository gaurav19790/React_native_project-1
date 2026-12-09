import AsyncStorage from '../lib/device-storage';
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
import type { InterstitialAd } from 'react-native-google-mobile-ads';
import config from '../data/admob.json';
import { getLocalDateKey } from '../data/default-profile';
import {
  canShowWorkoutAd,
  emptyAdLedger,
  mayRequestAds,
  recordAdCompletion,
  recordAdShown,
  restoreAdLedger,
  shouldUseTestAds,
  type AdLedger,
} from '../lib/ads-policy';
import { useMembership } from './membership-provider';
import { AdsContext, useWorkoutAds } from './ads-context';
import { ui } from './ui';
import { isFoundationProbe } from '../lib/foundation-mode';

type SDK = typeof import('react-native-google-mobile-ads');
type Consent = Awaited<ReturnType<SDK['AdsConsent']['gatherConsent']>>;
const enabled =
  Platform.OS === 'android' && !isRunningInExpoGo() && !isFoundationProbe;
const testAds = shouldUseTestAds(__DEV__, process.env.EXPO_PUBLIC_ADMOB_USE_TEST_ADS);
const ledgerKey = 'gymcoach:ads:frequency:v1';
const Runtime = createContext<{
  sdk: SDK | null;
  ready: boolean;
  privacyRequired: boolean;
  openPrivacy: () => Promise<void>;
}>({ sdk: null, ready: false, privacyRequired: false, openPrivacy: async () => {} });

export function AdsProvider({ children }: { children: ReactNode }) {
  const { status } = useMembership();
  const [screenActive, setScreenActive] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');
  const [runtime, setRuntime] = useState<{ sdk: SDK; consent: Consent } | null>(null);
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
    mayRequestAds(status, consentReady && Boolean(runtime?.consent.canRequestAds), foreground);
  useLayoutEffect(() => {
    allowedRef.current = ready;
  }, [ready]);
  useEffect(() => {
    const event = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active');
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
        const info =
          consent.current ??
          (await sdk.AdsConsent.gatherConsent({ tagForUnderAgeOfConsent: false }));
        consent.current = info;
        if (!alive) return;
        if (!info.canRequestAds) {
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
      } catch {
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
    };
  }, [ready, runtime]);
  const workoutCompleted = useCallback(async () => {
    if (!allowedRef.current || !ledgerReady.current || actionBusy.current || showing.current)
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
          privacyRequired: runtime?.consent.privacyOptionsRequirementStatus === 'REQUIRED',
          openPrivacy,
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
export function FreeUserAdBanner({ visible }: { visible: boolean }) {
  const { sdk, ready } = useContext(Runtime);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!failed || !visible || !ready) return;
    const retry = setTimeout(() => setFailed(false), 45000);
    return () => clearTimeout(retry);
  }, [failed, visible, ready]);
  if (!visible || !ready || !sdk || failed) return null;
  const Banner = sdk.BannerAd;
  return (
    <View
      style={{
        alignItems: 'center',
        marginTop: 24,
        paddingTop: 20,
        paddingBottom: 20,
        borderTopWidth: 1,
        borderColor: '#dce2d5',
        gap: 8,
      }}
    >
      <Text style={ui.caption}>{testAds ? 'Advertisement · Test ad' : 'Advertisement'}</Text>
      <Banner
        unitId={testAds ? sdk.TestIds.BANNER : config.android.banner}
        size={sdk.BannerAdSize.BANNER}
        requestOptions={{ requestNonPersonalizedAdsOnly: true }}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
export function AdsPrivacyControl() {
  const { privacyRequired, openPrivacy } = useContext(Runtime);
  if (!privacyRequired) return null;
  return (
    <Pressable accessibilityRole="button" style={ui.secondary} onPress={() => void openPrivacy()}>
      <Text style={ui.secondaryText}>Ad privacy choices</Text>
    </Pressable>
  );
}
