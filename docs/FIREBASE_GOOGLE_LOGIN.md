# Google login and Firebase account visibility

Verified 12 December 2026. The installed test app uses **GymCoach staging**, not the production project.

## What was verified

- The owner completed Google login on the minified Android test APK.
- Firebase Authentication API reports one verified Google user with name/email in `gymcoach-19790-staging` and zero users in `gymcoach-19790-prod`.
- A separate Firestore metadata check found one private fitness snapshot at revision 1. It did not read the fitness payload.
- View [staging Authentication → Users](https://console.firebase.google.com/project/gymcoach-19790-staging/authentication/users). Firestore is the fitness database; Authentication is the user directory.

## Why email entry may not appear

Google sign-in uses Google's account selection and authentication. It does not require typing a Google email/password into GymCoach's email form. An existing valid Firebase session is restored when the app reopens. Before the follow-up fix, the Google SDK could also retain the account previously used after Firebase logout.

The follow-up source requests account selection on an explicit Google login and clears the Google SDK session on logout. The account card identifies the signed-in user. A valid Firebase session remains signed in between app launches; disabled/revoked sessions are ended when detected during account refresh. Network errors preserve offline access.

```mermaid
flowchart TD
  A[Open GymCoach] --> B{Valid saved Firebase session?}
  B -->|Yes| C[Show account's saved fitness data]
  B -->|No| D[Sign-in screen]
  D --> E[Continue with Google]
  E --> F[Select Google account]
  F --> G[Google credential verified by Firebase]
  G --> H{Verified account?}
  H -->|Yes| I[Load private Firestore data by Firebase UID]
  H -->|No| J[Verification screen; private data blocked]
  I --> K{Saved onboarding complete?}
  K -->|Yes| C
  K -->|No| L[Prefill blank name; collect fitness details]
```

## Which details are available

Google supplies basic identity, including name and email. This integration does not request birthdays, location or fitness information from Google. A blank onboarding name can be prefilled; existing chosen fitness names and saved measurements take precedence. The app displays the authenticated email. Date of birth, measurements, goals and preferences still need user input.

Fitness details belong to the GymCoach account identified by Firebase UID. Staging, production, local demo and the legacy Supabase app have separate stores. Starting a new Firebase test account does not import the old app's records automatically. Local-demo import is explicit.

## Verify the replacement APK

1. Open Profile and check the Google name/email. An existing session should remain signed in after upgrading.
2. Select **Sign out / switch account**, then **Continue with Google**. Confirm the account selection flow and choose the intended account.
3. Check that the selected email appears in Profile and in staging Authentication users. Reusing the same account should retain its fitness records.
4. Add a sample workout set or meal, wait for **All changes saved to your account**, then reopen and verify the entry remains.
5. Cancel account selection and confirm it does not grant account access. Different users must remain isolated; security-rule emulator suites cover cross-user denial.

The first customer APK does not contain the follow-up identity/account-selection changes. Use the replacement build for those checks. Production cutover, App Check rollout, real Play subscriptions, ad rewards, crash receipt and published legal pages remain separate release gates.
