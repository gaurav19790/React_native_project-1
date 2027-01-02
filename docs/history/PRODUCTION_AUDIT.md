# GymCoach production audit

Updated 13 December 2026. **Release status: not approved for production.** This report separates source tests from real store, device and cloud verification. See [the current completion and incremental release plan](INCREMENTAL_RELEASE_REPORT.md) for the owner-facing delivery sequence.

## Confirmed launch decisions

- Android first, package `com.gaurav19790.gymcoach`; preserve the existing Play listing and upload key.
- No real customer accounts or paid subscribers yet; a fresh Firebase account system is authorized.
- Firebase Spark, Mumbai, no billing activation. Paid AI remains off.
- Starter includes workout plans, exercise instructions, manual food logging and progress tracking with ads.
- Coach Plus removes all ads. No AI allowance is advertised or sold.
- Optional rewarded ads unlock 30 minutes without banners/interstitials on the current account and device. Closing early earns nothing.
- Public support: `gauravlaunchroom@gmail.com`.

## Competitor comparison and implementation targets

| Reference | Published strength | GymCoach target and evidence |
| --- | --- | --- |
| [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) | Plans use preferences and logged performance | Current plans consider goal, experience, equipment and available time. Automatic load/recovery adaptation is not claimed; improvements need qualified review. |
| [Hevy](https://www.hevyapp.com/features/) | Fast set logging, previous values and rest timers | Previous-session copying and a wall-clock rest timer added. Set history preserves earlier dates. |
| [Cal AI](https://www.calai.app/) | Photo, barcode and text meal capture | Manual portions, food library, editing and daily totals work. AI capture stays off under the owner's zero paid-service budget; barcode scanning is not implemented. |

These are feature comparisons, not evidence of greater accuracy, results or customer satisfaction.

## Changes in this pass

- Validate and recover saved state field by field. Malformed rows cannot poison nutrition totals or crash workout planning. Keep valid diary records, recompute age and avoid an invented baseline weight.
- Bound database/account requests and give long-running functions their own timeout.
- Add previous-session set copying and a rest timer that reconciles elapsed time after backgrounding.
- Add support links to sign-in and Profile, and update contact information in legal drafts.
- Remove paid AI promises. Client AI calls are gated off; backend guards are prepared but production deployment requires Supabase CLI confirmation.
- Implement voluntary rewarded-ad lifecycle, exact-once reward granting, account checks, expiry and persistence. Reuse verified membership and consent gates for every ad format.
- Add isolated Android UI test mode: separate package, no customer backend/purchases, Google test ads only.
- Implement fresh Firebase accounts, verified-email access, Google sign-in/linking, password recovery, export, private revision-checked sync and reauthenticated deletion. Staging Google is enabled and anonymous sign-in is disabled; production remains unchanged.
- Add opt-in native crash diagnostics and an inactive App Check integration. No App Check enforcement or live crash-report proof is claimed.
- Restrict the customer-preview app to staging with Google test ads and real purchases disabled.

## Verification

| Check | Result / scope |
| --- | --- |
| Initial source baseline | TypeScript, lint and 41 tests passed. |
| Updated source | Follow-up 12 December TypeScript, lint and all 62 tests passed, including Google profile prefilling and invalid-session handling. |
| Production web browser flows | Final 12 December export passed all 20 desktop/mobile-layout tests. Auth endpoints were mocked, so these do not establish real Google login or email delivery. |
| Login follow-up browser checks | All six focused desktop/mobile auth checks passed after Google profile and account-selection changes. Verified identity prefills a blank name and shows email; birth date remains empty for the user to supply. Google popup/account-picker behavior still requires the replacement native APK. |
| Customer security rules | Three emulator suites passed, including ownership, unverified access, revisions and deletion replay. Customer rules deployed only to staging. |
| Existing backend access | 20 public access checks passed; anonymous/invalid-token user endpoints rejected. Does not prove signed-in journeys. |
| Firebase native foundation | Physical Android auth, private write/read, cross-user denial, entitlement-write denial and cleanup passed. |
| Minified customer APK | EAS build `f28f0bd6-067a-4b8c-90e9-9dc5738b4a80` succeeded. Signature/package/API36, 16KB ZIP alignment and 74 packaged 64-bit ELF libraries passed. Installed fixture on the physical Samsung phone; cold launch showed the customer login screen, process stayed alive, and scoped logs showed no startup exceptions. Actual Google login, customer sync, ad rewards and crash-report receipt remain separate checks. |
| Google user and cloud presence | Owner confirmed Google login reaches onboarding on the minified APK. Read-only Auth API check found one verified Google user with name/email in staging and zero production users. Firestore field-mask check confirmed one account and one fitness snapshot at revision 1 without reading the health payload. Later workout/food persistence still needs verification. |
| Production Firestore boundary | Locked rules deployed and authenticated read/write denial verified. New customer paths must be tested before opening them. |
| Rewarded ads | Event/controller and policy tests pass. Actual Google SDK impression/reward and native paid-user suppression still need device proof. |

## Remaining release gates

Apply these gates to the features enabled in each incremental release. Accounts, privacy/deletion, secure storage, monitoring and a usable fitness journey form the public baseline. Monetization and camera/form gates apply before enabling those features; they need not delay a properly gated free workout MVP. The incremental release report defines the current delivery order.

Dependency audit on 12 December reports three moderate findings (`react-native-svg` → `css-select` → `css-what`), with no high/critical findings. The suggested automatic fix downgrades `react-native-svg` to 10.0.0 and is not safe to apply blindly to this Expo/RN stack. The application does not load user-supplied SVG/CSS selectors; review reachability and a compatible upstream fix before release. EAS doctor also recommends five newer Expo package versions; the installed versions match the locked Expo 58.1.2 bundled manifest. Evaluate that patch set as a separate validated change.

The fixture showed low-contrast status-bar icons on its light background. A dark status-bar style is now set in source; this small visual correction is not included in the downloaded fixture and must be checked in the next candidate. R8 reported Google Play Services Auth stack-map warnings without failing the build. Owner confirmed Google sign-in worked on that minified fixture; retain the warnings for follow-up when updating the native stack.

Owner feedback identified missing Google-name autofill and confusing account reuse. Source now carries the Google display name into a blank onboarding name, displays signed-in email/identity, requests account selection on fresh Google login, clears Google SDK state on logout, and ends disabled/revoked sessions while retaining offline access on network errors. A valid persisted Firebase session remains signed in when reopening the app. These follow-up changes need their own updated APK/device verification; the previous APK does not contain them.

13 December status check: replacement build `e632380d-51bf-4a9f-a2cb-4e50baec2f3a` finished successfully, but has not been locally verified or installed. GitHub quality run `48974237169` is successful for commit `b7f9d99`. Fresh Auth API readback still shows one verified Google user in staging and zero users in production. No new Play production release has been submitted by this work.

Later 13 December cycle verification supersedes the pending-install note above: replacement APK signature/API36/ZIP alignment and 37 ARM64 libraries passed. It was installed and cold-started successfully; account identity, logout, chooser and cancellation were verified. Owner confirmed the chosen account restores its saved profile. A disposable live staging account passed private persistence, conflict, reauthentication and deletion/replay checks and was cleaned up. See [feature cycles](FEATURE_CYCLES.md). Real email delivery, native deletion UI and subsequent feature cycles remain separate work.

The current Firebase design uses a bounded 200,000-character private JSON snapshot per account, with revisions and an encrypted native offline cache. It does not provide unlimited history. Deletion removes authentication and the fitness snapshot while retaining a minimal UID/deletion tombstone to block stale-session recreation. RevenueCat and store financial records are not automatically erased by this client flow. Public legal drafts must match these behaviors before publication. Production still selects the legacy backend and locked Firestore rules until staging validation and an explicit cutover.

1. Complete and verify fresh Firebase customer signup, email verification, Google sign-in, password recovery, private sync and deletion. Do not silently cut over an unfinished backend.
2. Publish reviewed app-specific privacy, terms and external deletion pages; configure their actual HTTPS URLs. Draft files are not published policies.
3. Verify RevenueCat monthly/annual offerings, Play base plans, actual localized prices, purchase/restore, pending/expiry/cancellation and ad removal using Play internal testing.
4. Complete AdMob readiness, consent messages, developer website/app-ads.txt and live-unit approval. Use test units throughout development.
5. Test a minified release build: startup, camera permission/denial, supported movement guidance, foreground/background, offline recovery and account switching. An exported JavaScript bundle is not a native release test.
6. Set up crash monitoring and a staged App Check rollout; review the known SVG parser dependency advisories and expert-review exercise/form content.
7. Update Play Data safety, Health apps declaration, ads, app access, screenshots and deletion links to match the final release. iOS needs its own registration, signing and device validation later.

## Delivery order

```mermaid
flowchart TD
  A[Verified free Firebase foundation] --> B[Fresh customer accounts and private sync]
  B --> C[Ad-free RevenueCat membership]
  C --> D[Banner + interstitial + voluntary rewarded ads]
  D --> E[Device and internal Play purchase tests]
  E --> F[Reviewed legal pages + store declarations]
  F --> G[Minified build + crash monitoring + security review]
  G --> H[Small production rollout]
```

No build is automatically submitted to Play. Production approval requires closing the gates above; passing tests alone cannot establish that every possible device or exercise is supported.
