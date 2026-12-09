# Steps 0 and 1 execution status

Updated 9 December 2026. This is an execution report, not a production approval.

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
| Source control | Local `main` branch with baseline commit; secrets and build output excluded. No remote has been created or pushed. |
| CI | Read-only GitHub Actions workflow prepared with pinned action revisions, Node 22, Java 21 and no deployment credentials. Hosted execution awaits a repository remote. |
| Local source checks | TypeScript, lint and 41 unit/database tests passed, including staging-only isolation. |
| Security tests | Two Firebase emulator suites passed, including cross-user rejection, malformed writes, entitlement escalation and production denial. |
| Live staging | Temporary authentication and private write/read passed. Cross-user, guest and entitlement-write requests were denied. Temporary records and accounts were cleaned up. |
| Production rules | **Unresolved:** compiler validation succeeds, but ruleset creation returns HTTP 400 `INVALID_ARGUMENT`. The Console shows the database on Spark while its Rules panel remains loading. A temporary authenticated account was denied reads and writes (HTTP 403) and removed successfully, confirming current default access is closed. |
| Native runtime proof | Separate Android Foundation build and physical-device test are being prepared. Do not count this as passed until a successful device result is recorded. |

## Recovery resource

One replacement production candidate was created to test whether the rules error was project-specific. It failed at the same ruleset-creation step. It is named **GymCoach Recovery Unused**, project ID `gymcoach-19790-live`; billing is disabled. It is not selected by `.firebaserc`, the app or the active foundation manifest. No existing project was deleted.

## What remains before Step 1 can be closed

1. Resolve the production Security Rules upload and verify the released rules through the API and an authenticated negative-access test.
2. Complete the separate native test build, install it on the connected phone, verify Firebase initialization/auth/private data access, and record cleanup.
3. Disable temporary staging anonymous sign-in after the native check. Customer Google sign-in and account migration remain Step 2.

App Check enforcement and crash monitoring must be established before customer rollout; they are not claimed by the current tests. Paid Cloud Functions, Storage and AI remain disabled. The existing Supabase app and Play release have not been migrated or replaced.

## Rules service investigation

The same locked rules source was accepted as an unreleased ruleset in staging, while production and the recovery project rejected ruleset creation. API enablement and cloud resource existence were checked; project-number addressing, explicit database attachment and source simplification did not resolve the error. The account has the required ruleset-create and release-create/update permissions. The owner account and Spark plan were also inspected in Chrome. No wider data access was published as a workaround.

If the service error persists, give Firebase support the project ID, CLI version `15.38.1`, the small production rules file, the failing endpoint and the UTC failure time from the private deployment log. Do not include OAuth tokens, password-hash configuration, API secrets or account exports. No support message has been sent automatically.
