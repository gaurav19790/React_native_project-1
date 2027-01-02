# GymCoach free first foundation

Implementation record for Steps 0 and 1, started 9 December 2026. This supplements the architecture document; the owner's free-only instruction takes precedence over its longer-term Cloud Functions and Storage design.

## Decisions now established

| Decision | Result |
| --- | --- |
| Infrastructure budget | Zero paid cloud spend until a later explicit owner decision. |
| Firebase environments | Separate staging and production projects, newly created. |
| Database location | Mumbai, `asia-south1`, explicitly selected by the owner. |
| Database | Firestore Standard edition, one default database per project; free tier enabled. |
| Authentication foundation | Email/password configured. Staging anonymous accounts are temporary test identities only. Customer auth migration is Step 2. |
| Android identity | Preserve `com.gaurav19790.gymcoach`, existing store listing and upload key. |
| Existing customers | Keep Supabase sessions, records and billing identities in place until a rehearsed migration. |
| First release baseline | Android first; adult audience and existing four goals. Prices, trials and commercial benefits remain deferred decisions. |

Android-first and adult-only are the planning baseline, not newly verified market/legal decisions. No subscription price, AI allowance increase, guaranteed outcome, or paid service has been approved by the free-tier instruction.

## Created resources

| Environment | Firebase project | Android Firebase App ID |
| --- | --- | --- |
| Staging | [gymcoach-19790-staging](https://console.firebase.google.com/project/gymcoach-19790-staging/overview) | `1:282223196272:android:48cae3d7c9d1327c2a5cb5` |
| Production | [gymcoach-19790-prod](https://console.firebase.google.com/project/gymcoach-19790-prod/overview) | `1:980714449844:android:ec7fdf3447d0b05dc4a0e1` |

Both default databases were read back as Standard edition, Mumbai, with `freeTier: true`. A separate Cloud Billing check returned `billingEnabled: false` for both projects. Public Android configuration is versioned under `firebase/config`; it contains client identifiers, not service-account credentials.

## Free plan boundaries

Firebase Authentication and Firestore can support the first migration within their no-cost allowances. Quotas are finite and availability may stop at the free limits. Do not promise unlimited users, storage, reads or email delivery.

Cloud Functions deployments and Cloud Storage for Firebase require paid-plan eligibility under the current service requirements. They are deliberately absent from the deploy targets. Paid AI calls, phone OTP, extensions and automatic plan upgrades are also excluded. No billing account was linked.

RevenueCat and AdMob already have app-side work. Trusted subscription reconciliation, authenticated deletion/export and AI calls still need a server. Decide whether to retain the existing Supabase backend within its free allowance or adopt another reviewed server arrangement before customer cutover. Never replace server verification with an editable Firestore `paid` field. A fully Firebase-hosted paid backend remains a later budget decision.

Sources: [Firebase plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans), [Storage billing requirements](https://firebase.google.com/docs/storage/faqs-storage-changes-announced-sept-2024), [Firestore quotas](https://firebase.google.com/docs/firestore/quotas).

## Local foundation

- Git repository on `main`, with a local baseline commit. No remote repository or hosted CI run is claimed.
- Node 22 version files and a GitHub Actions workflow for source checks, secret scanning, free-tier configuration checks, emulator rules tests, web export and Android/iOS JavaScript exports. No automatic cloud deployments.
- Private environment files, credentials, keystores, build output and service-account files excluded from version control. A repository guard reports locations/categories without printing secret values.
- Firebase App, Auth and Firestore native packages installed at matching versions. Expo selects project configuration through `GYMCOACH_FIREBASE_ENV`; Android defaults to production, internal probes require staging.
- A staging-only native probe verifies anonymous test login, a private probe write/read, cross-user rejection and entitlement-write rejection, then removes its temporary record and user. It does not sign the customer into Firebase or alter their Supabase session.
- A dedicated `firebase-foundation` internal build profile uses staging and test ads. Production builds do not run the probe.
- The internal probe uses `com.gaurav19790.gymcoach.foundation`, registered separately in staging, so it can be installed alongside the existing Play app. The real Android package remains `com.gaurav19790.gymcoach`.
- The explicit staging probe mode disables the Supabase client, RevenueCat startup and AdMob requests even if public production settings are present in the developer environment. It never enables for a production project. The normal customer app keeps its existing behavior.

## Security rules

Production rules deny all client reads and writes until Step 2 defines validated customer paths. Staging rules allow only `foundationChecks/{uid}` owned by the signed-in test user with an exact field allowlist and server timestamp. Customer collections and entitlement writes remain forbidden.

I've set up prototype Security Rules to keep the data in Firestore safe. They are designed to be secure for this foundation because production denies all client access and staging permits only validated owner-bound test records. However, you should review and verify them before broadly sharing your app. If you'd like, I can help you harden these rules.

The local emulator suite tests the rules actually loaded by the emulator. It verifies ownership, anonymous denial, required fields, extra-field rejection, owner tampering, entitlement escalation and production denial even for a simulated admin claim. These tests are not evidence that a cloud rules release has succeeded; cloud deployment is checked separately.

## Developer commands

```powershell
npm ci
npm run check:secrets
npm run check:foundation
npm run check
# Java 25+ is required for the pinned Firebase CLI 16.0.1 emulators.
# This emulator runtime is separate from the Android build JDK.
npm run test:firebase-rules
```

Staging test infrastructure only:

```powershell
npx -y firebase-tools@16.0.1 deploy --only firestore,auth --config firebase.staging.json --project staging
$env:GYMCOACH_FIREBASE_ENV='staging'
$env:GYMCOACH_FOUNDATION_CHECK='1'
npx expo prebuild --platform android --no-install
```

The native probe needs a fresh staging test installation and an internet connection. Anonymous sign-in is disabled in both committed deployment configurations. To rerun the live probe, temporarily enable anonymous sign-in in staging only, run the probe, then disable it in Firebase Console and verify the cloud setting. The current CLI deployment only enabled selected providers; false in the deployment file did not switch off an already enabled provider. Do not commit the temporary enablement. Do not enable the probe on an installation with a real Firebase user; it deliberately refuses that case.

Production locking configuration:

```powershell
npx -y firebase-tools@16.0.1 deploy --only firestore,auth --project production
```

This deploy target contains no Functions, Storage, Hosting, or paid extensions. Run the free-tier guard first. There is intentionally no default Firebase CLI project alias; specify the target explicitly.

## Remaining later work

Step 2 must add actual Firebase customer login (including Google), account linking/import, a customer schema, owner-only data access, sync/conflicts, App Check rollout and subscription identity reconciliation. Production migrations remain disabled in the foundation manifest. iOS registration, Apple configuration and native iOS validation remain outside this Android foundation.

Keep legal pages, store product activation, expert content review, crash monitoring and final release validation in their own later gates. Existing app features and passing source tests are not a certification that a store release is production-ready.

## Execution status

Current cloud deployment and native-build evidence is recorded in `FOUNDATION_STATUS.md` beside this file. Do not infer completion from configuration files alone.
