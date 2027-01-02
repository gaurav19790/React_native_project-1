# Firebase customer staging handoff

Updated 12 December 2026. Android release remains blocked pending real-device and Play internal-track tests.

## Completed

- Staging: `gymcoach-19790-staging`, Mumbai, Spark. Email/password and Google sign-in enabled; anonymous sign-in disabled by explicit API patch and read back as disabled.
- Production: `gymcoach-19790-prod`, Mumbai, Spark. Anonymous sign-in disabled, Google still disabled, Firestore deny-all boundary retained.
- Downloaded staging test Android SDK configuration after enabling Google, including the public web OAuth client. No private OAuth secrets belong in the app.
- Customer auth, verified-email gate, private sync, export, reauthentication and deletion implemented behind `EXPO_PUBLIC_ACCOUNT_BACKEND=firebase`.
- Three customer security-rule emulator suites passed. Staging rules deployed; no production customer access opened.
- Final 12 December checks: TypeScript, lint and 59 tests passed. Fresh staging web export passed all 20 browser checks with mocked auth requests.
- Minified Android customer-preview build `f28f0bd6-067a-4b8c-90e9-9dc5738b4a80` succeeded within the included free EAS allowance. Download: `artifacts/history/builds/GymCoach-Firebase-Customer-Test.apk`. Signature/package/API36, ZIP alignment and 74 64-bit ELF libraries passed. Physical Samsung cold-start reached the account screen without startup exceptions; no Metro connection is needed. Real Google login and customer journeys still need owner testing. Source also corrects low-contrast status-bar icons for the next candidate.
- `firebase-customer-preview` builds the separate `com.gaurav19790.gymcoach.foundation` test package. Google test ads only; production RevenueCat purchases disabled.

## Test order

Owner confirmed Google sign-in on the minified fixture. Read-only API verification found one verified Google account in **staging**, with name/email, and none in production. View [staging Authentication users](https://console.firebase.google.com/project/gymcoach-19790-staging/authentication/users). One private fitness snapshot exists at revision 1; only metadata was read. Follow-up source fixes improve Google identity autofill, fresh account selection, sign-out and invalid-session handling. Do not expect those fixes in the first fixture APK.

```mermaid
flowchart TD
  A[Staging provider and rules readback] --> B[Minified customer-preview APK]
  B --> C[Owner Google login and email verification]
  C --> D[Private sync and offline recovery]
  D --> E[Account switching and deletion replay]
  E --> F[Banner, interstitial and earned 30-minute reward]
  F --> G[Opt-in crash report received in Firebase]
  G --> H[Reviewed legal pages and production configuration]
  H --> I[Main-package Play internal billing tests]
  I --> J[Production cutover and small rollout]
```

## Limits and owner inputs

- Paid AI is off. Coach Plus sells ad removal only. No paid cloud resources were enabled.
- Each fitness snapshot is limited to 200,000 characters; growth needs a history/retention design before promising unlimited tracking.
- Deletion retains a minimal UID tombstone against stale-session recreation. Financial provider records remain subject to provider retention. Support must handle external deletion requests and provider cleanup; no automatic RevenueCat deletion is claimed for Firebase accounts.
- Crash diagnostics default off and need an actual staging crash report. App Check remains off until platform registration, metrics and staged validation are complete.
- Needed for production: reviewed public privacy/terms/deletion URLs, Play-installed sign-in verification, active RevenueCat packages/base plans, internal testers and matching Play/AdMob disclosures. All four previously supplied public certificate fingerprints are registered; production Google is enabled and its client configuration refreshed. The second certificate pair's role as the current Play distribution signer remains to be independently checked.
- Legal HTML drafts now describe this Firebase design and owner-confirmed operator Gaurav Singh. Confirm retention periods, deletion-request handling times, effective dates and provider-cleanup procedures before publication. Actual public page URLs are still needed.
- Legacy Supabase production guard deployment is blocked by CLI confirmation. No production secret/function mutation has occurred. Decide between guarding or retiring that backend after Firebase staging passes.

Source and test results are review evidence, not a production certification.
