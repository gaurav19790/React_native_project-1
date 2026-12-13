# GymCoach completion and incremental release report

**Report date: 13 December 2026.**
**Current decision: continue internal testing; the new Firebase app is not yet approved for a public production release.**

## 1. What is completed

The main Android MVP has substantial implementation: accounts, onboarding, workout planning/logging, an exercise library, manual nutrition, progress and private account storage. Monetization integrations are also implemented, but their real store/ad journeys are not yet verified. Code completion and production approval are separate milestones.

The reviewed application source is pushed to `codex/firebase-foundation-20261209`, commit `b7f9d992c8701fd46bd40e0eeee0a87dbfc43964`. Its [GitHub quality workflow passed](https://github.com/gaurav19790/React_native_project-1/actions/runs/48974237169). No new production Play release was submitted by this work. The existing Play listing is separate from this new candidate.

| Area | Implemented | Evidence and remaining work |
| --- | --- | --- |
| Firebase foundation | Separate staging/production projects, Mumbai databases, Spark/free configuration | Staging customer rules deployed and tested. Production customer cutover is unfinished; production rules were deliberately locked. |
| Google login | Firebase authentication, account linking, verified-account access | First minified APK login worked on the owner's phone. Latest identity/autofill/account-selection fixes passed automated checks and have a completed replacement APK; that replacement still needs installation and device testing. |
| Email accounts | Signup, verification gate, login, password recovery | Code and mocked browser checks pass. Real verification/reset delivery and complete device journeys remain to be checked. |
| Onboarding and goals | Birth date, measurements, preferences, experience, equipment, goals including lean muscle | Browser flows pass; owner reached the app after onboarding. Confirm real-device editing and persistence. Google supplies identity, not fitness measurements. |
| Workouts and exercises | Goal-based starter plans, manual selection, 868 published exercises with instructions and two reference images per entry | Set logging, previous-set copying and rest timer have automated coverage. Full native logging/reopening, image availability and content review remain. The catalog is bundled for offline use; a Firebase catalog administration system is not implemented. |
| Manual nutrition | Food library, manual meals, portions, editing, daily calories/macros and history | Browser tracking flows pass. Physical-device save/reopen and offline recovery still need verification. Photo calorie estimation and barcode scanning are not part of the current working launch feature set. |
| Progress and private sync | Weight/history tracking, encrypted app-managed native fitness caches, revision/conflict handling | Unit/browser checks pass. A private staging fitness snapshot exists. Customer cross-device reconciliation, account switching and recovery need a complete device test. |
| Export and deletion | Export, reauthentication, private snapshot deletion, Firebase identity deletion | Security-rule tests cover deletion replay protection. Complete real-account deletion and external support/provider-cleanup procedures remain. A minimal deletion marker is retained; retention terms need confirmation. |
| RevenueCat | Ad-free entitlement checks, paywall, restore/manage wiring, account identity handling | Real monthly/annual offerings, Play purchases, pending/expiry/restore and paid-user ad removal need main-package Play internal testing. Fixture purchases are intentionally disabled. |
| AdMob | Banner, interstitial and optional rewarded-ad logic | Policy/controller tests pass. Real test-ad loading, consent, earned 30-minute ad-free period, expiry and paid-user suppression need device proof. Account readiness/app-ads.txt setup remains. |
| Form guidance | Limited on-device movement guidance and instructional content | Browser guidance checks pass. Native camera/permissions, supported movements, low-confidence behavior and qualified technique review remain. This is not a completed all-exercise form coach or an injury-prevention guarantee. |
| Monitoring/security hardening | Opt-in Crashlytics and inactive App Check integration; verified-owner rules and session guards | Need a received test crash report, staged App Check validation and dependency review. |
| Android packaging | Main package `com.gaurav19790.gymcoach`, API36 configuration and preserved upload-key plan | First test APK passed signature/package/API36, 16KB ZIP alignment and all 74 packaged 64-bit ELF-library checks. A final main-package AAB needs its own verification and Play-installed device test. |
| Legal/store setup | Privacy, terms and deletion drafts; operator Gaurav Singh; support email | Retention/handling periods, publication URLs, Play disclosures and final configuration remain. Drafts are not live policies. |

## 2. Verification completed

- TypeScript, lint and **62 source/unit tests passed** for the login follow-up.
- Full GitHub pipeline passed, including security-rule suites, browser checks and Android/iOS JavaScript exports.
- Six focused desktop/mobile authentication checks passed, including Google-name prefilling, visible signed-in email and blocking unverified accounts.
- Earlier complete browser suite passed 20 desktop/mobile executions before the additional Google identity test was added. Do not add these overlapping counts together as unique coverage.
- Three customer Firestore emulator suites passed. Native foundation tests also previously confirmed private write/read and cross-user/entitlement-write denial.
- First minified customer APK `f28f0bd6-067a-4b8c-90e9-9dc5738b4a80` was installed, cold-launched without startup exceptions and used successfully for Google sign-in.
- Replacement login-fix APK `e632380d-51bf-4a9f-a2cb-4e50baec2f3a` finished building on 12 December. It is **not yet downloaded, locally verified, installed or device-approved**.
- Read-only Firebase Auth verification on **13 December** found one verified Google user with name/email in staging and zero users in production. View [staging Authentication users](https://console.firebase.google.com/project/gymcoach-19790-staging/authentication/users).
- Prior private cloud check confirmed one fitness snapshot at revision 1 using metadata only; it did not inspect the health payload.

These checks do not establish complete camera accuracy, real subscription delivery, production sync or all-device compatibility. A single completion percentage would hide those release blockers; the feature and verification statuses above are the useful measure.

## 3. Launch scope and limits

- Android first. iOS has JavaScript export checks, but no completed Apple registration/signing, native device or App Store purchase validation.
- Paid cloud AI stays off under the agreed ₹0 budget. Coach Plus sells ad removal only. No AI quota should be advertised.
- Free users can receive ads; verified paid users must receive no ads. Earned rewarded ads provide 30 minutes without banners/interstitials on the current account/device.
- Current private cloud storage uses a bounded 200,000-character fitness snapshot per account. Plan normalized history/retention before promising unlimited tracking.
- Firebase manages its native authentication persistence; GymCoach encrypts its own native fitness/onboarding caches. Browser storage has different protections.
- The latest recorded dependency audit found three moderate SVG/CSS-parser findings and no high/critical findings. Expo doctor also recommended package updates. Review a compatible update or document the risk decision before public release; do not apply its suggested major downgrade blindly.
- The old 1.0.6/code8 artifact failed native startup and must not be published.

## 4. Work required before the first public update

1. Install the replacement APK and confirm account chooser, signed-in name/email, logout/switching, cancellation and saved profile restoration. Validate real email verification/recovery and account deletion on staging.
2. Establish a small usable public feature set. The current app contains several features together; release flags and hidden/disabled unfinished routes still need deliberate configuration for incremental releases.
3. Finish production Firebase configuration: correct release/Play app-signing certificates, Google provider, customer rules/indexes and explicit account-backend configuration. Current source production settings do not yet explicitly select the new Firebase backend. Keep staging and production isolated.
4. Publish reviewed privacy, terms and external deletion pages; confirm retention periods and support handling. Configure real URLs. Account creation requires both an in-app deletion path and an external request resource under [Play's deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111).
5. Receive a real crash report; review App Check rollout and known dependency findings. Rotate the previously shared RevenueCat secret and keep private server credentials out of the app/repository.
6. Build a signed **main-package** AAB with a version code above the latest uploaded Play artifact. Test it through Play internal testing, including startup, permissions, offline recovery, upgrade behavior and data persistence.
7. Complete matching Play Data safety, Health apps, ads/app-access and store-listing information. Describe only features enabled in that release.

RevenueCat and AdMob do not need to delay an otherwise ready free workout release if their unfinished UI/requests are properly gated off. Their setup, disclosures and real tests must be complete before enabling each monetization feature. Do not expose a purchase flow for an unverified benefit.

## 5. Recommended small-release sequence

Each public update should deliver one complete user journey. A login-only milestone belongs in internal testing; the first public update should already help someone train.

| Step | Release | Required acceptance before moving on |
| --- | --- | --- |
| 0 | Internal: accounts and safe foundation | Correct Google/email identity, verification, switching, private save/reopen, export/deletion, monitoring and baseline legal setup. |
| 1 | First public workout MVP | Login/profile + goal selection + exercise instructions + workout/set logging + saved progress work on a Play-installed build. Gate unfinished nutrition/form/monetization features appropriately. |
| 2 | Manual nutrition and progress update | Add/edit portions, correct daily totals/history, weigh-ins and offline/reopen/cloud reconciliation work. |
| 3a | Banner ads and consent | AdMob readiness, relevant consent/privacy choices and approved setup verified. No accidental clicks or broken workout flow. |
| 3b | Interstitial and rewarded ads | Interstitials only at suitable breaks; earned reward exactly once; 30-minute expiry, reopening and account switching verified. |
| 4 | Coach Plus ad-free subscriptions | Actual localized monthly/annual offers, Play purchase/restore/pending/expiry/cancellation and complete ad suppression verified. |
| 5 | Limited form-guidance beta | Native camera/denial paths, supported movements, low-confidence handling and qualified content review complete. Label limitations clearly. |
| Later | Cloud AI, barcode tools, iOS and larger-scale history | Separate scope/budget decisions and platform-specific validation. Cloud AI remains off until funding/provider access is approved. |

```mermaid
flowchart LR
  A[One complete feature] --> B[Staging and phone tests]
  B --> C[Play internal testing]
  C --> D[Small production rollout]
  D --> E[Observe real use and errors]
  E --> F{Release stable?}
  F -->|Yes| G[Expand rollout, then next feature]
  F -->|No| H[Halt expansion and ship a fix]
  H --> B
  G --> A
```

Use [Play internal testing](https://support.google.com/googleplay/android-developer/answer/9845334) first, then closed testing where useful. For this existing app's production updates, a suggested rollout is **5% → 20% → 50% → 100%**, with manual increases after enough successful sessions and no known blocking issues. This is our proposed release policy, not a Google-mandated percentage or waiting period. With few users, direct tester evidence matters more than percentages.

Stop expansion for crashes, wrong-account access, lost records, broken purchases or ads shown to paid users. [Halting a rollout](https://support.google.com/googleplay/android-developer/answer/6346149) stops additional users receiving it; it does not remove the version from devices already updated. Prepare a corrected release with a higher version code and keep backend/schema changes compatible with versions already in use.

Source pushes to GitHub can be small and frequent. A production app update is a separately tested AAB release. Do not treat a GitHub push as Play production deployment.

## 6. Immediate next action and owner inputs

**Next development milestone: finish the account/profile release on the replacement APK and Play internal track. No additional advanced features should be added before this is signed off.**

Owner inputs for public launch: actual published legal URLs and retention/support decisions, internal tester accounts, and later active RevenueCat packages/base plans and AdMob readiness. Operator/support identity, the ₹0 budget and both supplied public signing-certificate pairs are already recorded; reuse them instead of requesting the same files again. Production certificates are now registered, Google sign-in is enabled and its client configuration refreshed. A Play-installed sign-in test is still required.

Latest verification: the timed-workout APK is installed and native duration logging/restart checks passed. Offline simulation exposed a test-control defect; its source fix and a repeat device check are tracked in [feature cycles](FEATURE_CYCLES.md). This does not change the public-release hold.

The report is a readiness assessment and release plan. It does not authorize or claim a new public rollout.
