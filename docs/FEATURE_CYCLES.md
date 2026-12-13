# GymCoach feature completion cycles

Updated 13 December 2026. A completed feature test cycle is evidence for a release candidate; public release also requires the shared legal, security, build and Play gates.

| Cycle | Feature | Status | Evidence / remaining scope |
| --- | --- | --- | --- |
| 1 | Google identity, account selection and profile recovery | Verified on staging/device | Replacement APK installed and cold-launched. Verified account name/email visible, logout returns to login, Google chooser appears, cancellation grants no access, and owner confirmed the same account restores its saved profile. |
| 1a | Private account storage/deletion backend | Verified on live staging with disposable data | Unverified/cross-account access denied; revision conflict rejected; profile/food/workout survived re-login; wrong reauthentication rejected; deleted identity cannot sign in; stale token cannot recreate deleted fitness data. Disposable account and test documents cleaned. Real email delivery and native deletion UI are separate checks. |
| 2 | Workout logging/history/restart | Core native checks verified; timed-unit candidate pending | Disposable phone profile: empty input rejected, two sets saved, same-day edit did not duplicate a record, values survived cold restart, removing one set and deleting today's log reached Firestore. Two Pushups reference photos loaded. Source now fixes timed routines; replacement-candidate device verification remains. |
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
- Added fixture-only database-network simulation, including persistence across test-app restarts. It changes only Firestore traffic for the isolated test app; authentication/media can remain online. Production configuration rejects these controls. Native offline/reconnect checks remain pending the next candidate.
- Precise physical background-timer timing is not confirmed; the owner could not perform that manual check. Basic start/completion was observed and browser wall-clock/background checks pass.
