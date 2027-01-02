# Firebase tester accounts

Tester access is implemented in source for both Firebase projects: gymcoach-19790-staging and gymcoach-19790-prod. No account has been assigned: the owner still needs to supply the four or five designated email addresses. Administrative Firebase authorization must also be verified before running the operator tool.

## What it grants

A verified signed-in user with the server-assigned `gymcoachTester: true` claim receives a separate `tester` access status. Premium routine and insight features unlock and ads are suppressed. Profile shows Tester access, and subscription screens show an access notice instead of requesting payment. No Google Play purchase or RevenueCat entitlement is fabricated. Normal free accounts retain their existing limits and ads.

This grants test use of implemented premium tools, not permission to read other users' data or administer Firebase. Login verification, single-device sessions, data validation and consent remain enforced. Globally disabled/undeployed AI features remain unavailable. AI trial allowances and the project spending cap remain enforced; tester claims do not make provider/Firebase usage free.

## Assignment

1. Each designated email must have an enabled, verified Firebase Auth account in each project. Signing in once to each app creates the corresponding account where supported. UIDs can differ between projects.
2. Put only the approved addresses in the ignored local file `.tester-accounts.local.json` as a JSON array. Do not put passwords, keys or tokens in this file.
3. Authenticate the operator environment with Firebase Admin permissions through supported Google Application Default Credentials. Do not add an Admin key to the app.
4. Review each project without changes:

```powershell
node scripts/manage-firebase-testers.mjs --project gymcoach-19790-staging --emails-file .tester-accounts.local.json
node scripts/manage-firebase-testers.mjs --project gymcoach-19790-prod --emails-file .tester-accounts.local.json
```

5. Once the resolved accounts are correct, repeat with `--apply`. The tool resolves all requested accounts first, merges only the tester fields with existing custom claims and reports each completed update. It does not create accounts or subscriptions. Firebase does not offer an atomic multi-account claim update; a network failure can leave a partially applied batch, so review output before retrying.
6. Refresh membership while connected or sign out/in to obtain a fresh Firebase ID token. Existing Play releases do not contain this new role reader: production needs an updated app build before the claim unlocks its UI.

To revoke, use the same reviewed list with `--revoke`; add `--apply` to save. Revocation propagates with a new ID token; cached tokens can retain old claims until refresh/expiry. The mobile reader checks UID, verified email and token expiry and rejects expired optional `gymcoachTesterUntil` values. No email allowlist or profile-stored flag grants access.

Official Firebase reference: https://firebase.google.com/docs/auth/admin/custom-claims .

## Test identification

- Firebase Auth custom claims identify the test accounts independently of subscription purchases.
- Gemini operational logs record `accountType: tester` for verified tester tokens and retain the global allowance cap. No extra cloud deployment or billing change was performed.
- When usage Analytics is enabled by the user, the app sets the non-identifying `account_type` property to tester/user/unknown. This allows a tester comparison/exclusion in reports; tagging alone does not automatically remove these users from default GA totals. Firebase service usage quotas still count their activity.
- Firebase tester access is separate from Google Play license-test accounts. Purchase/ad-flow QA can use a normal app account plus the appropriate store/test-ad configuration.

## Validation

All 158 app unit tests and six backend tests passed, including claim-type/expiry rejection, premium tester gating, ad suppression, goal/target save validation and weekend selection. TypeScript, targeted ESLint and operator-script syntax checks passed. Actual tester sign-in/ad removal requires the account list, privileged role assignment and an updated client; it has not been claimed as verified yet.
