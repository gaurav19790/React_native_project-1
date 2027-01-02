> Historical checklist: Supabase-era items below are not the current Firebase acceptance report. See [current session and membership checks](SESSION_MEMBERSHIP_RELEASE_CHECK.md).

# Historical release checks — 3 December 2026

> Superseded by [PRODUCTION_AUDIT.md](PRODUCTION_AUDIT.md). This document describes the old Supabase build, not the Firebase customer release. Do not use its AI setup instructions, dependency counts or artifact paths for the current launch. The 1.0.6/code8 build failed startup testing and must not be published.

> **Native startup blocker discovered on 3 December 2026:** do not publish the 1.0.6/code8 AAB or APK. A physical Samsung Android14 test installed successfully, then crashed in WorkManager initialization because R8 removed reflective no-argument constructors. Its earlier signature/API/ELF checks did not establish startup viability. Source 1.0.7 adds explicit WorkDatabase/WorkDatabase_Impl and InputMerger keep rules. A replacement minified device-preview APK is being built and must pass device startup before release use. The preview uses test ads; production provider/legal setup remains a separate requirement.


The Android API-level violation is addressed in source. The signed 1.0.6/code8 AAB is downloaded and verified at `artifacts/releases/GymCoach-1.0.6-8.aab`. It targets API36, matches the confirmed upload certificate, passes bundle validation, and passes checks for all 64 packaged 64-bit native libraries plus 16KB packaging. The extracted bundled launcher icon was visually checked. It has not been uploaded to Google Play. Final distribution still requires internal-track device tests and the owner-managed services below. This document is not a certification that Google will approve the app or that AI guidance prevents injury.

## Implemented and checked

- Android package `com.gaurav19790.gymcoach`; current source 1.0.6 and candidate build code 8. API 36 explicitly pinned through `expo-build-properties`.
- Upload key verified against the owner-confirmed SHA-256 ending `ED:41:A2:F2`. The new 1.0.6/code8 AAB passed signature, bundle validation, API36, 16KB ELF/package alignment, backup and broad-permission checks.
- New lime/charcoal dumbbell launcher/adaptive icon and separate 512px Play listing icon in `assets/brand/`.
- Supabase project `ucxicncnjzunsopgmcjz` connected locally and in EAS production public configuration. Six migrations deployed; shared catalog contains 868 exercises; all nine Edge Functions deployed.
- Native sessions, fitness cache, onboarding drafts and ad ledgers use AES-GCM encryption with a device key in SecureStore. Legacy plaintext entries migrate after encrypted writes commit. Android cloud/device backup disabled for app data.
- Unneeded broad media/storage, microphone and overlay permissions blocked. Photos use the system picker; camera is requested for camera features.
- AI response reporting added to goal assistance, coach explanations, workout suggestions, meal estimates and photo form feedback. Reports are account-linked, limited to five/hour, user-readable only for their own account, and deleted with that account. Photos are not included. Review submitted reports through Supabase's `ai_reports` table using authorized admin access; restrict reviewer access and establish a deletion/retention procedure.
- Supabase default function grants corrected explicitly. Report submission and quota/billing changes are server-only; fitness saves authenticate their caller. Live PostgREST access tests also reject unauthorized RPC calls. The remaining advisor notice for signed-in `save_fitness_state` execution is intentional: it binds writes to `auth.uid()` and enforces optimistic revisions.
- 36 unit/database tests, type checks and lint passed. Android/iOS JS/Hermes exports passed. Public production access checks reject anonymous RPCs and missing/invalid tokens across seven user endpoints. All 10 browser tests passed against the exported production build. The final native build passed its signature/manifest/bundle/native-alignment checks; its report is alongside the AAB in artifacts.
- Dependency fixes applied without downgrading Expo; `npm audit` reported zero known vulnerabilities after the scoped fingerprint/minimatch override. EAS fingerprint calculation succeeded with that override.

## Owner setup still required

| Area | Exact remaining work |
| --- | --- |
| AI | Add `OPENAI_API_KEY`; `OPENAI_MODEL` and image-capable `OPENAI_VISION_MODEL` are already set to the existing example model. Verify their availability on your API account. Existing example model is `gpt-4.1-mini`; verify availability and billing on your API account. Set provider spend limits and complete real request tests. Never put the provider key in an `EXPO_PUBLIC_` variable. |
| RevenueCat | Connect the existing Play package, validate the service-account JSON, activate monthly/annual base plans, attach both to `coach_plus`, set a default offering with `$rc_monthly` and `$rc_annual`. The public `goog_` Android SDK key is configured locally and in EAS production; rebuild after remaining settings are ready. The `test_` key supports debug simulation only. |
| Billing backend | `REVENUECAT_SECRET_API_KEY` is configured in Supabase and verified against RevenueCat REST v1 with a disposable customer read/create and successful cleanup. The deployed secret digest matches the supplied key. Rotate the key shared in chat and replace it directly in Supabase. `REVENUECAT_ENTITLEMENT_ID=coach_plus` and sandbox rejection are configured, along with a strong `REVENUECAT_WEBHOOK_SECRET` (already generated/configured; copy the Authorization value from ignored `artifacts/private/revenuecat-webhook-authorization.txt`). Add the deployed webhook URL below in RevenueCat with the matching Bearer Authorization header. Keep production `REVENUECAT_ALLOW_SANDBOX=false`; test against a separate staging backend. |
| Legal/contact | Supply the real support email and website/domain. Publish accurate privacy, subscription terms and an accessible external account-deletion resource. Configure their HTTPS URLs in EAS; native purchase buttons stay disabled without privacy/terms. The in-app deletion option already exists; store billing must be canceled separately. |
| Auth/email | Configure a production SMTP provider in Supabase, verify its sender/domain, set the correct Site URL/redirect URLs, and put `{{ .Token }}` in the password recovery email template for the app's recovery-code flow. Test signup confirmation, sign-in, recovery and delivery to addresses outside the Supabase team. Default SMTP is not a production sender. |
| AdMob | Android App ID and banner/interstitial IDs configured. Complete AdMob UMP privacy messages, review actual SDK/data disclosures, host `public/app-ads.txt` on the developer website and verify it. Rewarded ID is stored but rewarded benefits are not implemented. |
| Play Console | Upload the new API36 AAB to Internal testing first. Update the 512px listing icon, privacy URL, account-deletion URL, Data safety, Health apps declaration, ads/content rating and app-access instructions as applicable to the final behavior. Follow any asset/AI declarations shown by Console. Resolve other Console findings separately; API36 alone is not all-policy approval. |
| Devices | Test Android 16, 16KB-page devices, camera permission/denial, photo selection, pose feedback, offline/sync conflicts, background/resume, purchases/restores/cancellation/expiry, free-user ads and paid-user ad removal. Validate form feedback with qualified coaches; do not promise injury prevention or a guaranteed physique. iOS still needs Apple credentials and device/TestFlight validation. |

If new public billing/legal settings arrive after a cloud build starts, another native build is needed to include them. Updating EAS variables does not change the installed Play app.

## Endpoints and commands

RevenueCat webhook: `https://ucxicncnjzunsopgmcjz.supabase.co/functions/v1/revenuecat-webhook`

```powershell
npm run check
node scripts/check-production.mjs
npm run build:native-bundles
$env:PLAYWRIGHT_CHANNEL='chrome'; npm run test:e2e
python scripts/verify-android-bundle.py artifacts/releases/GymCoach-1.0.6-8.aab --version-code 8 --version-name 1.0.6
```

Detailed setup: [RevenueCat](../setup/REVENUECAT_SETUP.md), [AdMob](../setup/ADMOB_SETUP.md), [mobile builds](../setup/MOBILE.md), [icon provenance/prompt](../../assets/brand/README.md).

Official requirements: [Google target SDK policy](https://developer.android.com/google/play/requirements/target-sdk), [AI reporting policy](https://support.google.com/googleplay/android-developer/answer/13985936), [Supabase production SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

Build code 7 was canceled while queued so it could be replaced with code 8, including SDK-compatible package updates and the SVG rotation fix. No code-7 binary was published.

## Latest owner setup check

The Android public SDK key is accepted by the RevenueCat offering endpoint (HTTP200). Its `default` offering currently returns zero Android packages, so store plan loading cannot yet succeed. Attach the Google Play monthly and annual products to the appropriate default-offering packages and verify their `coach_plus` entitlement mapping. Google credential status and real purchase execution were not established by this public API check.

The supplied public privacy page loads but is a Myguide2tech website-only policy rather than a GymCoach app policy. It has not been enabled as the app policy. GymCoach-specific privacy, terms and external deletion HTML drafts are prepared under `docs/legal/` for owner review/publication. Support contact was taken from that supplied page and still needs confirmation. Actual backup/log/financial retention commitments need owner verification. Privacy and terms public settings remain unset pending suitable published pages; the current AAB therefore remains unsuitable for live payment rollout.
