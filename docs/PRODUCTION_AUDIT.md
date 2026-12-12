# GymCoach production audit

Updated 12 December 2026. **Release status: not approved for production.** This report separates source tests from real store, device and cloud verification.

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
| Updated source | Final 12 December TypeScript, lint and all 59 tests passed with the Firebase customer implementation and diagnostics integration. |
| Production web browser flows | 20 desktop/mobile-layout tests passed against the Firebase staging web export; final export rerun pending. Auth endpoints were mocked, so these do not establish real Google login or email delivery. |
| Customer security rules | Three emulator suites passed, including ownership, unverified access, revisions and deletion replay. Customer rules deployed only to staging. |
| Existing backend access | 20 public access checks passed; anonymous/invalid-token user endpoints rejected. Does not prove signed-in journeys. |
| Firebase native foundation | Physical Android auth, private write/read, cross-user denial, entitlement-write denial and cleanup passed. |
| Production Firestore boundary | Locked rules deployed and authenticated read/write denial verified. New customer paths must be tested before opening them. |
| Rewarded ads | Event/controller and policy tests pass. Actual Google SDK impression/reward and native paid-user suppression still need device proof. |

## Remaining release gates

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
