# GymCoach feature completion cycles

Updated 14 December 2026, with device evidence collected on 13 December. A completed feature test cycle is evidence for a release candidate; public release also requires the shared legal, security, build and Play gates.

| Cycle | Feature | Status | Evidence / remaining scope |
| --- | --- | --- | --- |
| 1 | Google identity, account selection and profile recovery | Verified on staging/device | Replacement APK installed and cold-launched. Verified account name/email visible, logout returns to login, Google chooser appears, cancellation grants no access, and owner confirmed the same account restores its saved profile. |
| 1a | Private account storage/deletion backend | Verified on live staging with disposable data | Unverified/cross-account access denied; revision conflict rejected; profile/food/workout survived re-login; wrong reauthentication rejected; deleted identity cannot sign in; stale token cannot recreate deleted fitness data. Disposable account and test documents cleaned. Real email delivery and native deletion UI are separate checks. |
| 2 | Workout logging/history/restart | Native logging, background timing and simulated recovery verified | Repetitions/durations, CRUD and restart checked. Replacement connection guard blocked cloud writes while simulated offline; shared fitness state recovered after restart and synced once reconnected. A 120-second timer showed 1:50 after approximately 10 seconds on Home. Physical network loss and broader device coverage remain separate checks. |
| 3 | Manual nutrition/progress | Core native journeys verified | Portions correctly scaled to 450 kcal/24g protein; edit produced one 600 kcal meal, survived offline restart and synced without duplication. Previous day stayed at 0 kcal. Weight 74.5 kg persisted in one daily entry through restart and Firestore. Meal deletion returned the day to 0 kcal and removed its cloud record. |
| 4 | First-public-release configuration | Release controls implemented; shared gates pending | Core/ads/monetized/full modes added. Core browser checks passed on desktop/mobile. Metadata draft validated. Published legal pages, native deletion UI, monitoring, production customer cutover and main-package Play internal tests still block public release. |
| Later | Ads, ad-free purchases and supported form guidance | Queued | Each requires its own device/store/content checks before enabling publicly. Cloud AI remains off. |

## Cycle 1 evidence

- APK: EAS `e632380d-51bf-4a9f-a2cb-4e50baec2f3a`, separate staging package `com.gaurav19790.gymcoach.foundation`.
- Signature matches the installed fixture; API36 and ZIP 16KB packaging verified. All 37 packaged ARM64 ELF libraries passed 16KB alignment checks.
- Cold startup completed in approximately 3.5 seconds on the connected Samsung phone. Main published package was not replaced.
- Google account choice remained manual. No passwords or verification codes were requested from the owner.
- Live staging lifecycle report: `artifacts/history/reports/firebase-staging-lifecycle-result.json`; no verification emails sent and no owner account modifications.
- Existing automated baseline: 62 source/unit tests, focused authentication browser checks and successful GitHub quality pipeline.

## Owner decisions retained

- Spark/free cloud budget; paid AI off.
- Public operator: Gaurav Singh; support: gauravlaunchroom@gmail.com.
- External account-deletion requests need up to 30 days. Retention periods for security markers/provider/support records still require a concrete policy and operating procedure before publication.
- Disposable staging accounts may be created/deleted for testing. Preserve the owner's existing Google account and fitness data.

## Workout follow-up source checks

- Fixed timed exercise captions that appended “reps” to seconds. Manual routines now select repetitions or seconds explicitly, with bounded validation.
- Existing routines without a unit retain repetitions. Existing same-day logged repetitions are never silently converted to seconds when a plan changes.
- TypeScript/lint and 65 unit tests passed. All three new desktop timed-workout checks and seven mobile workout/recovery checks passed. Four pre-existing desktop workout/recovery checks also passed before the new tests.
- Added fixture-only database-network simulation, including persistence across test-app restarts. Production rejects these controls. The first native test failed because its SDK switch did not prevent transactions. Explicit read/transaction guards were added and the replacement candidate passed the deterministic outage/reconnect test below. This does not replace a physical loss-of-connectivity test.
- The owner initially could not perform the background timer check. Later ADB-assisted device testing started a 120-second rest, pressed Home for 10 seconds and returned: the screenshot showed 1:50. The log was closed afterward. This does not establish survival after OS process termination. Added explicit UI wording that closing the set log stops its timer.

## Replacement workout candidate evidence

- Installed EAS `a27dcbd8-1882-4c91-acd8-780e5b87d3f1` over the isolated test package. Signature, API36, ZIP alignment and all 37 ARM64 libraries passed. Cold startup took approximately 3.8 seconds; no matching fatal/startup JavaScript errors appeared in the captured app log.
- Custom Plank routine: two sets, 90-second prescription; logs stored 90/80 seconds. Subsequent edits to 100/80 and 110/80 survived restart and updated the same log. Cloud revision reached 5 with one routine, one training log and two sets.
- Disposable native account signed out; that run's Auth identity, fitness snapshot and account document were removed. Owner Google account was not modified.
- GitHub quality run [49112330917](https://github.com/gaurav19790/React_native_project-1/actions/runs/49112330917) passed on `8cc22bb`. Later connection-guard changes require their own checks.
- Connection-guard follow-up: TypeScript, lint and all 67 unit tests passed; repository secret scan passed. Its installed replacement passed the native simulation described below.

## Native recovery, food and weight evidence

- Installed EAS `7ecafae1-cc56-4b3c-b244-168446b46ee8`, source `c7f46d8`. Signature, API36, ZIP alignment and all 37 ARM64 libraries passed. Cold launches completed in approximately 3.4–3.9 seconds; no matching fatal/startup JavaScript errors appeared in the captured app log.
- At cloud revision 2, one meal contained 450 kcal/24g protein. With test database access disabled, edited it to 600 kcal. The phone retained 600 kcal through a cold restart while the server remained at revision 2. Profile correctly reported device-only changes and the simulated-offline setting survived restart.
- Reconnection plus Sync & refresh produced revision 3 with exactly one meal containing 600 kcal/24g protein. Yesterday showed 0 kcal; today retained its separate entry.
- Logged 74.5 kg: revision 4 contained one daily weigh-in at 74.5 kg. A cold restart displayed the same value and one entry. Daily weight logging replaces that day's earlier value by design.
- Removed the meal: revision 5 contained no meals and retained the weight entry. Native daily calories returned to 0.
- Reports: `artifacts/history/reports/native-cycle-reconnected-cloud.json`, `artifacts/history/reports/native-cycle-weight-saved-cloud.json`, `artifacts/history/reports/native-cycle-meal-removed-cloud.json`. Timer proof: `artifacts/history/screenshots/native-rest-return.png` and `artifacts/history/reports/native-rest-timing.json`.
- Disposable native account signed out and its identity, fitness snapshot and account document were removed. Owner Google account/data were not modified. Test database connection was restored. Google’s unrelated security prompt was left unanswered.

## Staging email verification/reset — verified

- Owner received the reset email. An older link correctly returned an expired/already-used message; fresh requests were then sent for the approved disposable QA identity.
- Opened the newest message in the support mailbox and reached a valid reset form. Owner entered/submitted the new test password privately.
- Firebase confirmed `emailVerified: true`, and the original randomly generated password was rejected. The QA Auth identity was removed; inbox messages and the owner's Google account were not modified.
- Evidence: `artifacts/history/reports/firebase-staging-email-result.json`, with verification/reset request acceptance, verification confirmation, old-password rejection and cleanup all true. No credentials exported.

## Production signing configuration

- Registered all four previously supplied public SHA-1/SHA-256 fingerprints in the production Firebase Android app for `com.gaurav19790.gymcoach`.
- The upload certificate pair had already been verified against the signing material. The second owner-provided pair is registered, but has not been independently verified as the current Play distribution signer.
- Live provider check now confirms production Google sign-in enabled, email enabled and Anonymous disabled. Refreshed production Android client configuration contains the Google OAuth web client. Play-installed sign-in testing remains a separate gate. No database unlock, billing upgrade or public rollout occurred.
- Follow-up quality runs [49137534442](https://github.com/gaurav19790/React_native_project-1/actions/runs/49137534442) on `c7f46d8` and [49138476648](https://github.com/gaurav19790/React_native_project-1/actions/runs/49138476648) on `a61ec38` passed. The replacement APK is now installed and its core native recovery checks passed.

## Release controls and Play listing cycle

- Added explicit core, ads, monetized and full build modes. Production selects core; isolated staging keeps full testing. Ads/subscriptions can be enabled in separate later releases without waiting for camera guidance.
- Core disables AdMob request/initialization paths in the JS provider, guards new native plan loading/purchases, hides purchase entry points, and redirects the form route before its screen mounts. Existing membership verification, restore and management remain available so an ad-only release still respects subscribers.
- TypeScript/lint and 70 unit tests passed. Core export passed four browser executions across desktop/mobile: tracking accessible, purchase/form entry points hidden, direct form route redirected without camera access. Native release-control validation remains pending a replacement APK; earlier installed APKs do not contain these new modes.
- Play metadata prepared under `store/google-play/en-IN`: title 28/30, short description 74/80, full description 2202/4000 characters. Keyword placement uses implemented features naturally; no keyword volume/ranking claims. Separate monetization wording stays disabled until the matching release is verified.
- Owner confirms monthly/annual Play products are attached to RevenueCat default offering and coach_plus entitlement. This updates earlier empty-offering observations; actual purchase/restore/expiry/ad-removal evidence is still pending.
- Nothing published to Play. The existing Blogger privacy page could not be re-read with the web tool in this cycle. Actual GymCoach privacy/terms/deletion URLs remain a required owner input; no new URL was invented or enabled.

- Additional regression evidence: 22 full-preview workout/onboarding/nutrition/recovery browser executions and six Firebase authentication executions passed, in addition to the four core-mode checks (32 total executions across modes; not 32 distinct user journeys). CI now includes the metadata checker and a separate core export/browser stage.
- Owner reports active Play release 5 (1.0.4). Recorded a minimum next-code floor of 6; unused codes in testing/drafts still need checking at final upload. Source remains version name 1.0.7.

- Core-mode Android and iOS Hermes JavaScript exports passed (`artifacts/core-native-bundles`). This proves bundling, not an installed Android/iOS release or real store transactions. No new APK/AAB has been uploaded in this increment.

## Connected Android sweep and two fixes

See [the Android device QA report](ANDROID_DEVICE_QA_REPORT.md). Repeated native onboarding with lean muscle, a four-day home schedule and 45-minute sessions; verified advanced-profile changes, Plank 90/80-second logs, challenge prerequisite/check-in, diary portions/date separation, weight/restart, confirmed offline edit/restart/reconnect and export share-sheet opening.

Native account deletion now has device evidence: wrong-password rejection preserved the test account; correct reauthentication returned to login and disposable identity/documents were cleaned. Google cancellation also returned to login. This does not repeat a successful owner Google login or establish real Play billing.

Found and corrected two source issues: AI-off onboarding still offered unavailable AI actions; opening the form guide auto-requested camera permission. The installed pose hook defaults to asking on mount, so it now uses `ask: false` and retains the explicit Start action. Both fixes passed TypeScript/lint, 70 unit tests, focused desktop/mobile onboarding checks and Android Hermes export. A replacement APK is required for native verification of the fixes. No camera grant, real-network toggle or intentional diagnostic crash was performed without the pending owner response. Ads/rewards and Play purchases remain unverified.

## Login clarity, credentials and approved device follow-up

See [login and Google audit](LOGIN_CREDENTIALS_AND_GOOGLE_AUDIT.md). Rechecked both Firebase provider configurations, staging certificate/OAuth matching and all supplied production certificate registrations. Owner confirmed another successful Google profile recovery. Redesigned Firebase login/signup with persistent credential labels, explicit GymCoach-password guidance, password visibility control and branded responsive layout; all 10 desktop/mobile authentication checks and 70 unit tests passed.

The owner approved real network/camera/crash checks. Real offline cached startup and restoration passed, camera preview startup was owner-confirmed, and the intentional test crash was observed in Firebase Crashlytics (one expected Crash Test event, version 1.0.7). All temporary device settings, including USB keep-awake (original value 0), have now been restored. The login test APK from `1a538a0` finished building but is not yet installed; public rollout remains on hold.


## Competitor comparison, form tracking and dedicated rep counters

See [the comparison and workflow](../planning/FITNESS_COMPETITOR_AND_CAMERA_PLAN.md). Reviewed ten relevant products using official pages/developer listings. This is a focused comparison, not an exhaustive market or accuracy audit.

Added direct Workout entries for Push-up counter and Exercise rep counter. The native on-device pose model feeds explicit cycle rules for standard push-ups, bodyweight squats and experimental single-side biceps curls. The counter offers camera pause, side selection, full-cycle gating, a large count, a native preview count overlay, session reset/discard protection, manual correction, external load and reviewed set saving. Saving appends to today's exercise log using the current store snapshot; it preserves previous sets, caps the daily log at ten sets and blocks duplicate button saves. No workout completion is inferred from a camera count.

The form guide now shares the counter's background/unmount/stale-frame lifecycle. Poor-confidence/nonfinite push-up world geometry is rejected before calibration. Uncounted range/timing feedback explains what happened without treating modified range as incorrect. Disabled cloud-photo AI is hidden on this page; local pose inference remains available. Core release mode continues to hide camera features. Counter modals disable the main screen's ad gate and banners.

Validation: 77 unit tests passed; Final TypeScript and lint passed. Eight desktop/mobile browser executions passed, covering counter validation, append/persistence, duplicate-save protection, discard handling and form-guide behavior. All four desktop/mobile core-release checks passed, confirming counters stay hidden and direct form navigation redirects in core mode. Final Android and iOS Hermes JavaScript bundles passed, including the native rep-count overlay. This is JavaScript bundling evidence, not an installed iOS build or verified camera accuracy. See logs under ignored artifacts. Camera movement accuracy and the new native overlay have not yet been validated on a physical phone; do not treat synthetic pose tests or browser tests as camera accuracy evidence.

Interrupted QA cleanup: one exact generated staging-only test identity and its fixture documents were removed; the owner's Google account was not modified. The previous login APK build finished. It does not contain this newer counter increment.


### CI emulator runtime repair

The new GitHub run passed dependency installation, secret/foundation/store checks and TypeScript/lint/all 77 unit tests, then failed before executing Firebase rule tests: Firebase CLI required Java 25 while CI provisioned Java 21. Read the exact failure in the owner's open Chrome session. Updated the CI-only Temurin version to 25 and pinned both emulator test scripts to the observed npm release `firebase-tools@16.0.1` rather than a moving latest version. No deployed rules, database contents, billing settings or Android build JDK were changed. A fresh CI result must confirm both emulator suites and later browser/export stages.


### Native camera recovery correction

Installed and verified the counter APK from `69bbbf5` (build `d70f0d8d-be78-4cf6-b218-db30ddbd8877`). Native email/password test login and form/counter navigation worked. Both screens left camera permission unrequested until Start; the Android camera permission dialog then appeared. Live tracking returned an unavailable message, so no observed-rep accuracy test was counted as passed.

Inspection of the installed SDK's documented `ErrorEvent.fatal` contract found an app integration bug: the handler stopped the camera for every event, even when `fatal:false` means the SDK recovered (including GPU-to-CPU fallback). Updated handling to retain recovered pipelines while invalidating incomplete cycles and clearing old cues. Fatal events still stop; user-facing messages stay bounded and actionable. Staging-only local error diagnostics now retain the SDK code/message without frames or landmarks so the next native attempt can identify any remaining issue. The exact event behind the first device failure was not retained, so this correction must be verified in a replacement APK. No claim of working live counting is made from the first APK.

The Java 25 CI repair passed both full GitHub workflows for `c85ff5a`; the owner can see the green result at https://github.com/gaurav19790/React_native_project-1/actions/runs/50773863662 .


### Confirmed native release model failure

The replacement APK `83cf291b-fc6c-4d14-aa80-11b4ed9ef079` installed and started successfully, but its new diagnostics exposed `DETECTOR_INIT_FAILED`. Retrying within the same process revealed MediaPipe `Graph` static initialization failing with `IllegalStateException: no caller found on the stack`. This matches the release/R8 failure reported in [MediaPipe issue 6138](https://github.com/google-ai-edge/mediapipe/issues/6138).

The SDK already ships keep rules for MediaPipe and protobuf, but not the Flogger stack-lookup dependency. Added an app-level keep rule for `com.google.common.flogger.**` and retained source/line/inner-class metadata. Release minification remains enabled. The previous recoverable-event handler correction remains valid, but did not resolve this separate fatal initializer failure. A further optimized native build and an observed movement check are required. No live rep-count test has passed yet.


### Optimized model initialization verified; workout/camera UX simplified

Build `a6411970-4847-468f-9fae-8207007f69b3` from `ac1ce15` passed signature, API 36 and 16 KB ZIP/ELF checks (37 native libraries), installed and successfully initialized TensorFlow Lite/XNNPACK CPU tracking. The previous fatal MediaPipe Graph initializer failure did not recur. A recoverable GPU-unavailable event was handled as compatible CPU tracking. No quantified five-rep result was supplied; live count accuracy is still not a passed test.

The owner clarified the main problem was camera layout/selection and the text-heavy workout tab. See [the UI update and previews](../product/UI_SIMPLIFICATION.md): searchable dropdowns, compact camera/count display, expandable setup/photos, compact workout tool icons, adjacent exercise action buttons, training guidance on demand and tab scroll reset. Local verification: 80 unit tests, 20 desktop/mobile regression executions plus repeated focused UI checks, and Android/iOS Hermes exports. New native layout verification requires the next APK.

The interrupted disposable staging account was cleaned. After USB reauthorization, the phone's existing ADB key was used and original camera permission/USB keep-awake settings were verified restored (camera denied, keep-awake 0). No owner Google data was changed.

### Completed increment: compact workouts and camera exercise dropdown

Replaced movement chips with a searchable native picker, put camera before optional guidance, and moved long workout tips below a compact tool grid/exercise list. Full-mode browser suite: 40 passed/four core-only skips. Both CI quality runs for `4abea7a` passed. New staging APK installed and native layout, picker, help, camera-start/pause and manual reviewed-set persistence checks passed. Disposable staging data removed; temporary phone settings restored. Automatic exercise recognition and measured movement accuracy are not claimed. Details: [UI simplification](../product/UI_SIMPLIFICATION.md).
