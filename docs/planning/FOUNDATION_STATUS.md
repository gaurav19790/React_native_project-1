# Steps 0 and 1 execution status

Updated 10 December 2026. This is an execution report, not a production approval.

## Step 0

The free-first foundation scope is established. The owner authorized new projects, selected Mumbai, and set a zero paid-service budget until revenue justifies a later upgrade. The architecture document, workflow and [free-first decision record](FIREBASE_FOUNDATION.md) define the implementation order. Prices, trials, launch languages and legal operator details remain later product decisions.

## Step 1

| Foundation item | Evidence and status |
| --- | --- |
| Separate projects | Staging and production created; Android package registered in both. |
| Free plan | Cloud Billing returned `billingEnabled: false` for both active projects and the unused recovery project. No billing account linked. |
| Databases | Standard edition, `(default)`, Mumbai; API readback reports the free tier enabled. |
| Email authentication | Enabled in staging and production; this does not migrate existing Supabase users. |
| Public native configuration | Downloaded through the Firebase CLI, with project/package guards. Separate Foundation test app registration permits side-by-side installation. |
| Source control | Backed up to the owner's public `gaurav19790/React_native_project-1` repository on `codex/firebase-foundation-20261209`. Existing remote history is preserved; `master` and `main` were not changed. Secrets and build output are excluded. |
| CI | Hosted GitHub Actions run `48481031898` passed for commit `12e81e407b1482eb4ff232654c61718126ecb670`: source checks, rules suites, web export and Android/iOS JavaScript exports. Expo Doctor also passed all 20 checks locally. This does not certify a native build or device behavior. |
| Local source checks | TypeScript, lint and 41 unit/database tests passed, including staging-only isolation. |
| Security tests | Two Firebase emulator suites passed, including cross-user rejection, malformed writes, entitlement escalation and production denial. |
| Live staging | Temporary authentication and private write/read passed. Cross-user, guest and entitlement-write requests were denied. Temporary records and accounts were cleaned up. |
| Production rules | **Passed on 10 December:** the CLI retry published the locked rules and indexes successfully. API readback confirms the release. A temporary authenticated account was denied reads and writes (HTTP 403) and removed successfully. |
| Native runtime proof | First cloud build failed because Firebase Auth 25 carries Kotlin 2.4 metadata, while Expo 58 compiles with Kotlin 2.2.10. All three Firebase modules are aligned to 26.4.2, which ships Android BoM 34.18.0. Replacement EAS build `03b30d90-dd6a-4395-8240-309a8b944ca8` succeeded. Its APK was inspected (separate package `com.gaurav19790.gymcoach.foundation`, target API 36) and installed on the connected Samsung phone. Native Firebase result remains pending; installation alone is not runtime proof. |

## Recovery resource

One replacement production candidate was created to test whether the rules error was project-specific. It failed at the same ruleset-creation step. It is named **GymCoach Recovery Unused**, project ID `gymcoach-19790-live`; billing is disabled. It is not selected by `.firebaserc`, the app or the active foundation manifest. No existing project was deleted.

## What remains before Step 1 can be closed

1. Complete the separate native test build, install it on the connected phone, verify Firebase initialization/auth/private data access, and record cleanup.
2. Disable temporary staging anonymous sign-in after the native check. Customer Google sign-in and account migration remain Step 2.

App Check enforcement and crash monitoring must be established before customer rollout; they are not claimed by the current tests. Paid Cloud Functions, Storage and AI remain disabled. The existing Supabase app and Play release have not been migrated or replaced.

## Dependency review

The 10 December audit reports three moderate entries in the `react-native-svg` → `css-select` → `css-what` chain. The app renders authored SVG primitives and does not use the XML/CSS SVG loaders for untrusted input. A compatible upstream fix is still required before the release dependency review can be closed; forcing the newer ESM selector engine into an older CommonJS consumer is not treated as a verified fix.

## Rules service investigation

The same locked rules source was accepted as an unreleased ruleset in staging, while production and the recovery project rejected ruleset creation. API enablement and cloud resource existence were checked; project-number addressing, explicit database attachment and source simplification did not resolve the error. The account has the required ruleset-create and release-create/update permissions. The owner account and Spark plan were also inspected in Chrome. No wider data access was published as a workaround.

The retry on 10 December succeeded without changing the rules or upgrading billing. This service issue is now resolved. No support message was sent.

## Current working folder

The owner relocated the project to `D:\fitness`. Git HEAD matches the verified foundation source (`12e81e4` before this report update). Continue development there. An earlier verified copy at `D:\Projects\GymCoach` is retained; its local Android bundle returned HTTP 200. Do not maintain two active source copies. The phone test server for `D:\fitness` is still starting; owner screen feedback was requested.

