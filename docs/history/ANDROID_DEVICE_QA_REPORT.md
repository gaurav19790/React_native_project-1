# GymCoach connected Android QA report

## Current result

Core tracking journeys passed on the connected Samsung Android phone. This is not a whole-product production approval. Two UI/permission issues were found and fixed in source; a replacement APK still needs native verification. Real Play purchases, ad delivery/rewards and live-camera accuracy are not certified by this sweep.

## Build under test

- Installed package: `com.gaurav19790.gymcoach.foundation` (GymCoach Test), version 1.0.7, version code 1, target API36.
- Main Play package `com.gaurav19790.gymcoach` was not installed on this phone. Therefore this was an isolated staging test, not a test of a Play-installed update.
- Installed APK SHA-256: `85af69ec8f1a4875460dba684944e380f3aae13b71ceb2a14fe75febab5d5506`, matching the previously verified offline-fix test APK.
- The installed full-feature test APK predates the latest release-mode and UI fixes. Existing Play signing and billing behavior require the main-package internal-track candidate.
- Used generated, verified staging-only accounts with fictional fitness information. No owner Google account or personal fitness record was modified. Generated passwords stayed in memory.

## Verified on the phone

| Area | Observed result |
| --- | --- |
| Startup | Cold launches completed in approximately 3.3–3.6 seconds in this sweep. No fatal/JavaScript error matches in the captured app-only log. This is one-device observation, not an all-device performance benchmark. |
| Verified email login / account isolation | Disposable account signed in and displayed its own profile; live staging denied unverified/cross-account access. |
| Onboarding | Completed all six steps. Lean muscle, home, four days/week and 45-minute sessions reached Firestore. |
| Advanced preference | Changed training level to advanced, saved, and verified that level in the same cloud profile. This does not establish that the starter planner meets every advanced athlete's needs. |
| Exercise library | Searched Plank, built a custom routine, opened instructions and visually confirmed two loaded reference photos. Sample coverage does not establish availability/accuracy of every catalog image. |
| Timed set logging | Two-set Plank routine; one cloud training log containing 90/80 seconds. |
| Workout / challenge | Before a meal/workout, check-in showed “One small action first.” Completing a workout allowed one current-day challenge check-in; UI showed checked in and cloud had one entry. |
| Food portions | 225 kcal × 2 portions displayed 450 kcal and 24 g protein. |
| Diary dates | Previous day showed 0 kcal and current day kept its own meal. |
| Weight | Saved 74.5 kg; one daily entry survived cold restart and reached Firestore. Same-day logs replace that day's earlier weight by design. |
| Offline / reconnect | Confirmed a saved 600-kcal edit on-screen, restarted with test database access disabled, and retained 600 locally while cloud remained 450. Restoring the test connection synced one 600-kcal meal with existing workout/weight/challenge data preserved. |
| Account deletion | On a fresh disposable account, wrong-password reauthentication displayed the expected error and preserved its cloud snapshot. Correct reauthentication returned to sign-in after deletion; test identity and documents were cleaned. |
| Google cancellation | Final sign-in screen displayed “Sign-in canceled.” and no private dashboard. No Google account was selected or changed by this test; a successful new Google sign-in was not repeated in this sweep. |
| Export | Opened Android's share sheet containing the disposable JSON export; dismissed without selecting a destination. This verifies the export/share handoff, not delivery to a file or another app. |

The first attempted offline edit showed 450 after restart and was not counted as a pass. A repeat explicitly observed the input and saved 600 total before restart, then passed. The first attempt cannot establish a data-loss defect because its UI save was not confirmed; immediate process termination during an unfinished save remains an edge case to test separately.

## Issues found and source fixes

1. **Camera permission appeared on opening the form guide.** The installed pose library requests permission on mount by default. Changed the hook to `useCameraPermission({ ask: false })`; the existing explicit Start live camera action still requests it. The unexpected prompt was canceled; camera access was not approved or recorded by this test.
2. **Unavailable AI onboarding actions remained visible with AI disabled.** Hid the AI consent/action/suggestion controls when AI is off, displayed an honest goal-selection message, and prevented the final review from promising optional AI when globally unavailable. Desktop/mobile lean-muscle regression checks passed after this change.

Both fixes require a newly installed APK before they can be called device-verified. TypeScript, lint and 70 unit tests passed; Android bundle verification is tracked in the final results below.

## Unverified or separately gated

- Real monthly/annual Play purchase, pending/cancel/expiry/restore and paid-user ad suppression. The fixture explicitly disables real purchases and displayed unavailable pricing; that is expected in this build.
- Banner/interstitial delivery, consent flow, earned 30-minute reward and expiry. No successful native ad/reward delivery was established in this sweep; absence of log errors is not proof that ads work.
- Live camera startup, pose tracking and technique accuracy. Opening the guide exposed the permission issue; no camera grant or exercise recording was performed. The form guide supports limited movements and cannot certify safe technique or prevent injuries.
- Actual Wi-Fi/mobile-data loss: this sweep used deterministic app/database simulation. The phone's real network settings were not changed.
- Intentional Crashlytics crash and cloud report receipt: not run without the pending owner approval.
- New release-control behavior in an installed replacement APK, production Firestore cutover, published legal pages, main-package Play-installed Google login and final signed AAB verification.

## Evidence

Local ignored artifacts contain fictional test-account results only: `native-cycle-onboarding-cloud.json`, `native-cycle-challenge-cloud.json`, `native-cycle-before-reconnect-cloud.json`, `native-cycle-offline-confirmed-cloud.json`, `native-cycle-advanced-cloud.json`, `phone-qa-reference.png`, `phone-sweep-app.log`, and `phone-sweep-onboarding-browser.log`. These are local QA artifacts, not public releases.

## Final verification and cleanup

- Native deletion retry passed after improving the test helper's scrolling. The first automation attempt could not find a control and was not counted as an application pass/failure; its disposable account was also cleaned.
- Reports `phone-sweep-tracking-result.json` and `phone-sweep-deletion-result.json` both confirm successful staging-only cleanup and no owner Google account modifications. Deletion UI steps are recorded in `native-deletion-ui-retry.log`.
- App left signed out on the test-environment login screen. Test database connection was restored. Real Wi-Fi/mobile-data settings, camera permission grants and diagnostic consent were not enabled for the pending optional tests.
- Final app-only log capture had zero matches for unexpected fatal/JavaScript errors. The expected wrong-password rejection was a handled UI result.
- Source fixes passed TypeScript, lint, 70 unit tests, both desktop/mobile focused lean-muscle onboarding checks, and Android Hermes bundle export (`artifacts/phone-sweep-native`). This does not replace installing a new APK and repeating the permission/UI checks on the phone.

## Next action

Build/install the next isolated candidate containing the permission and AI-off fixes. Verify that opening the guide makes no permission request and that Start live camera prompts only when explicitly chosen. After the shared legal/production gates, use the signed main-package Play internal candidate for subscriptions and ad-removal tests. Public release remains on hold.

## Approved follow-up checks

The owner subsequently approved camera startup, real-network interruption and an intentional diagnostic crash. These replace the earlier pending-approval status for those limited checks:

- Owner repeated Google sign-in and confirmed the saved profile returned. Live staging SHA-1/Android OAuth/Web OAuth checks passed; production provider/fingerprint checks passed. See [login audit](LOGIN_CREDENTIALS_AND_GOOGLE_AUDIT.md).
- Wi-Fi and mobile data were briefly disabled, then restored to their original enabled states in a finally block. A 100-kcal test meal was edited offline to 200 kcal; it remained after restart and synced to one cloud meal after reconnect. A separate offline cold start explicitly observed usable cached Workout/Food navigation after an eight-second settling interval. Reports: `phone-real-network-state.json`, `phone-real-offline-startup.json`, `native-cycle-real-network-restored-cloud.json`.
- The owner confirmed the live camera preview opened after permission was granted. No photo/video was uploaded. This checks startup only, not exercise accuracy or safe form. The test app was restarted to stop camera activity; camera permission was restored to its original ungranted state afterward.
- Opted in to diagnostics for the approved test, ran the intentional native Crash Test and relaunched successfully. Its 200-kcal meal remained. Firebase staging Crashlytics was checked in the logged-in browser and showed one `java.lang.RuntimeException - Crash Test` event for `com.gaurav19790.gymcoach.foundation`, version 1.0.7. Server receipt is verified; the intentional exception is expected test evidence. Diagnostics were switched back off afterward.
- The owner approved temporary USB-only keep-awake while waiting for the replacement APK. Its original setting is stored locally and must be restored after native verification. This setting is not permanent launch configuration.

The redesigned login passed 10 desktop/mobile authentication checks and 70 unit tests. The replacement build includes the earlier AI-off/camera-permission fixes; new native UI verification is still pending its installation. RevenueCat real Play purchase and native ad/reward proof remain open, together with legal/production release gates.


### Follow-up cleanup and counter build boundary

The temporary USB keep-awake setting was restored to 0 and verified by ADB. One leftover generated staging test identity and its fixture documents were cleaned after the interrupted test session; no owner Google data was modified. The login-redesign build `e3ba3a5a-b8fd-4d54-82d7-38b535b995ca` finished but has not been installed. The subsequent dedicated rep-counter changes are source/browser-tested and require a newer native build plus manually observed movement testing. Previous camera-startup evidence does not validate these new counters.


### Optimized pose model startup and subsequent UX changes

On the optimized `ac1ce15` APK (`a6411970-4847-468f-9fae-8207007f69b3`), native logs confirmed TensorFlow Lite initialized, XNNPACK CPU delegates were created and a GPU-unavailable notification was recoverable. The fatal MediaPipe Graph initializer failure was resolved by retaining Flogger caller-lookup classes/metadata. No camera frames were captured or uploaded by the test tools. This confirms model initialization, not exercise-count accuracy.

The owner requested camera-first layout, dropdown movement selection and a less text-heavy workout view, rather than providing an observed five-rep count. The subsequent source/web update is described in [UI simplification](../product/UI_SIMPLIFICATION.md); its native APK check is pending. Original camera permission and USB keep-awake settings were restored after the interrupted staging session; the disposable staging identity/documents were removed. Do not infer a passed count-accuracy test from the model-startup or UI results.

### Workout grid and camera selection native verification

Build `ec47421b-a0b9-4f74-a236-ce7cd4044556` (app source `06a6b5e`) installed successfully in the separate staging package. Signer, API 36 and ZIP/37-library ELF 16 KB alignment checks passed. Initial workout exercises/tools were visible without scrolling; native dropdown search, empty results, cancel, selection and optional help worked. Live tracking startup was observed, and exercise selection paused the camera. Two manually reviewed sets (5 and 8) synced as one log/two sets and reopened with exact values after cold restart. The matching form-screen dropdown and beginner technique guidance worked.

The generated staging identity/documents were cleaned and sign-out completed. Camera permission and USB keep-awake were restored to their original ungranted/0 values and verified. No camera media was recorded/uploaded. See [UI report](../product/UI_SIMPLIFICATION.md) for scope and evidence. These checks do not establish real movement counting or form-feedback accuracy.
