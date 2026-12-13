# GymCoach feature completion cycles

Updated 13 December 2026. A completed feature test cycle is evidence for a release candidate; public release also requires the shared legal, security, build and Play gates.

| Cycle | Feature | Status | Evidence / remaining scope |
| --- | --- | --- | --- |
| 1 | Google identity, account selection and profile recovery | Verified on staging/device | Replacement APK installed and cold-launched. Verified account name/email visible, logout returns to login, Google chooser appears, cancellation grants no access, and owner confirmed the same account restores its saved profile. |
| 1a | Private account storage/deletion backend | Verified on live staging with disposable data | Unverified/cross-account access denied; revision conflict rejected; profile/food/workout survived re-login; wrong reauthentication rejected; deleted identity cannot sign in; stale token cannot recreate deleted fitness data. Disposable account and test documents cleaned. Real email delivery and native deletion UI are separate checks. |
| 2 | Workout logging/history/restart | Repetition and timed logging verified; offline simulation needs replacement candidate | Original native CRUD checks passed. New APK displayed a two-set, 90-second Plank routine correctly; 90/80-second logs reached Firestore, later edits and a cold restart preserved seconds. Native offline control incorrectly allowed transactions; source now guards the data boundary. Repeat offline/reconnect on the next candidate before signing off recovery. |
| 3 | Manual nutrition/progress | Queued | Verify portions, date separation, editing, weight entries and persistence on the phone. |
| 4 | First-public-release configuration | Queued | Add feature gates, finish legal/operations, production Firebase configuration, verified crash reporting and main-package Play internal testing. |
| Later | Ads, ad-free purchases and supported form guidance | Queued | Each requires its own device/store/content checks before enabling publicly. Cloud AI remains off. |

## Cycle 1 evidence

- APK: EAS `e632380d-51bf-4a9f-a2cb-4e50baec2f3a`, separate staging package `com.gaurav19790.gymcoach.foundation`.
- Signature matches the installed fixture; API36 and ZIP 16KB packaging verified. All 37 packaged ARM64 ELF libraries passed 16KB alignment checks.
- Cold startup completed in approximately 3.5 seconds on the connected Samsung phone. Main published package was not replaced.
- Google account choice remained manual. No passwords or verification codes were requested from the owner.
- Live staging lifecycle report: `artifacts/firebase-staging-lifecycle-result.json`; no verification emails sent and no owner account modifications.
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
- Added fixture-only database-network simulation, including persistence across test-app restarts. Production configuration rejects these controls. The first native test found its SDK switch did not prevent cloud transactions despite an offline label. This is a failed test, not proof of offline recovery. Added explicit read/transaction guards; replacement-candidate verification remains pending. This simulation does not replace a physical loss-of-connectivity test.
- Precise physical background-timer timing is not confirmed; the owner could not perform that manual check. Basic start/completion was observed and browser wall-clock/background checks pass.

## Replacement workout candidate evidence

- Installed EAS `a27dcbd8-1882-4c91-acd8-780e5b87d3f1` over the isolated test package. Signature, API36, ZIP alignment and all 37 ARM64 libraries passed. Cold startup took approximately 3.8 seconds; no matching fatal/startup JavaScript errors appeared in the captured app log.
- Custom Plank routine: two sets, 90-second prescription; logs stored 90/80 seconds. Subsequent edits to 100/80 and 110/80 survived restart and updated the same log. Cloud revision reached 5 with one routine, one training log and two sets.
- Disposable native account signed out; that run's Auth identity, fitness snapshot and account document were removed. Owner Google account was not modified.
- GitHub quality run [49112330917](https://github.com/gaurav19790/React_native_project-1/actions/runs/49112330917) passed on `8cc22bb`. Later connection-guard changes require their own checks.
- Connection-guard follow-up: TypeScript, lint and all 67 unit tests passed; repository secret scan passed. The new source has not yet been verified in an installed APK.

## Staging email verification/reset — verified

- Owner received the reset email. An older link correctly returned an expired/already-used message; fresh requests were then sent for the approved disposable QA identity.
- Opened the newest message in the support mailbox and reached a valid reset form. Owner entered/submitted the new test password privately.
- Firebase confirmed `emailVerified: true`, and the original randomly generated password was rejected. The QA Auth identity was removed; inbox messages and the owner's Google account were not modified.
- Evidence: `artifacts/firebase-staging-email-result.json`, with verification/reset request acceptance, verification confirmation, old-password rejection and cleanup all true. No credentials exported.

## Production signing configuration

- Registered all four previously supplied public SHA-1/SHA-256 fingerprints in the production Firebase Android app for `com.gaurav19790.gymcoach`.
- The upload certificate pair had already been verified against the signing material. The second owner-provided pair is registered, but has not been independently verified as the current Play distribution signer.
- Live provider check now confirms production Google sign-in enabled, email enabled and Anonymous disabled. Refreshed production Android client configuration contains the Google OAuth web client. Play-installed sign-in testing remains a separate gate. No database unlock, billing upgrade or public rollout occurred.
- Follow-up quality run [49137534442](https://github.com/gaurav19790/React_native_project-1/actions/runs/49137534442) passed on `c7f46d8`, including the connection guard. Android candidate `7ecafae1-cc56-4b3c-b244-168446b46ee8` is building; device recovery verification is pending.
