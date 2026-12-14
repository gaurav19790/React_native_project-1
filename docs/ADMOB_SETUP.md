# AdMob and ad-free membership

## Implemented

Android uses `react-native-google-mobile-ads` 17.4.0 with the supplied AdMob App ID and ad unit IDs. App ID is in `app.json`; public unit IDs are in `src/data/admob.json`. Paid Coach Plus membership from either RevenueCat or Stripe removes ads. Auth loading, failed membership verification and pending paid purchases suppress ads; an account switch cannot reuse the previous account's tier. Membership is checked on sign-in/foreground, purchase/restore and periodically against the user's RLS-protected backend records. A failed network request does not turn a paid user into a free user.

Banners appear below content on Today and Progress, away from navigation and tracking controls. An interstitial can appear only when a free user explicitly completes a strength workout with every exercise checked. It must already be loaded; the action never waits for an ad to load. Frequency state is kept on-device: at least two distinct completed workout days, ten minutes in the current app session, ten minutes since any previous ad, and at most one interstitial per local calendar day. Repeated complete/undo taps cannot create another qualifying completion that day. Storage errors skip interstitials. Ad/network errors do not block tracking.

There are no ads during onboarding, sign-in, checkout, profile/account management, exercise detail, working-set entry, custom workout editing or the form-checker camera. There are no launch ads. A voluntary rewarded-ad control on banner screens grants 30 minutes without banners/interstitials only after the SDK earn event. Closing early earns nothing. The benefit is account/device scoped, stored through encrypted native storage and expires by wall time. It does not grant paid membership or AI quota. Paid/unknown memberships and pending purchases cannot request rewarded ads.

## Consent and data

The Google UMP flow runs for eligible free users before Mobile Ads initialization or ad loading. Ads wait until `canRequestAds` is true. Foreground consent is refreshed after returning from background. Native app measurement is delayed on Android and iOS; a local Expo plugin keeps UMP classes during Android shrinking. Profile exposes **Ad privacy choices** when Google requires that entry point. Changing choices pauses ads while the form is open. Consent failures suppress ads and can be retried by returning to the app/screen.

Ad requests explicitly request non-personalized ads with a PG maximum content rating. This does not replace consent requirements. The integration does not send names, Supabase UUIDs, birth dates, health notes, goals, photos, calorie/weight values or workout records to Google. The local frequency record is technical device state and is not sent as advertising targeting data. Google's SDK can still process device/network identifiers, ad interactions and diagnostics; disclose actual practices using Google's [SDK disclosure guide](https://developers.google.com/admob/android/privacy/play-data-disclosure). Do not claim that non-personalized ads collect no data.

In AdMob → Privacy & messaging, create and publish the appropriate European and US-state privacy messages for this app, with the actual privacy-policy URL and your data practices. Verify consent accept/decline/withdrawal scenarios on test devices. See [Google UMP setup](https://developers.google.com/admob/android/privacy).

## Test and live modes

- Debug builds always use Google's demo banner/interstitial units, even when the live-mode environment variable is false.
- When `EXPO_PUBLIC_ADMOB_USE_TEST_ADS` is missing, the default is test ads.
- The EAS preview profile explicitly uses test ads. Production and its release-candidate child use the supplied live units.
- Use test devices registered in AdMob for internal QA of a live-unit build. Emulators are configured as test devices. Do not click your live ads to test revenue. [Google test-ad instructions](https://developers.google.com/admob/android/test-ads).
- Expo Go and the web build do not run the native ad SDK. Android requires a newly rebuilt development/release app. The previous version-code-5 AAB does not contain this integration.

Only Android monetization is enabled. The iOS config uses Google's sample App ID to keep native configuration valid, but the provider does not initialize or request iOS ads. Add actual iOS app/unit IDs and complete the platform's privacy/ATT/SKAdNetwork setup before enabling iOS ads. No Apple tracking permission is requested by this implementation.

## Remaining account/store setup

1. In AdMob, link this app to the existing Google Play listing `com.gaurav19790.gymcoach`, complete app readiness/ownership verification and resolve any Policy Center restrictions.
2. Publish privacy messages as above; update the public privacy policy to describe ads and membership-based ad removal.
3. Host the supplied `public/app-ads.txt` at `https://YOUR_DEVELOPER_DOMAIN/app-ads.txt`. Confirm the seller line matches the personalized snippet in your AdMob account. Add that developer website to the Play listing and wait for verification. The repository file alone is not a published website. [Google's app-ads.txt setup](https://support.google.com/admob/answer/9363762?hl=en).
4. In Play Console, declare **Contains ads**, review the Advertising ID declaration and update Data Safety using your actual SDK behavior. Keep the app's adult target audience and health disclosures accurate.
5. Deploy the existing Supabase subscription migrations/functions and connect RevenueCat/Stripe before paid users can receive verified ad-free membership. Restore purchases and re-open the app to verify entitlement transitions. Test a provider outage, account switching, pending purchase, renewal cancellation and expiry.
6. On real Android devices, test banner placement, no-fill/offline behavior, consent, privacy options, background/resume, complete/undo workout behavior and caps. Confirm the SDK sends no ad requests for a verified paid user or while status is unknown. Browser and policy unit tests do not execute the native Google SDK.
7. Complete AdMob payments/identity/tax requirements as applicable to your account. Revenue depends on approval, ad availability, eligible impressions, traffic and geography; the integration does not guarantee earnings.

The AAB is a release candidate, not a statement that consent messages, AdMob approval, live ad serving or purchase behavior have been verified on a physical device. Nothing is automatically submitted to Google Play.
