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

## Production signing preparation — 13 December 2026

Reused the owner's existing certificate records. Production Firebase now has these four public fingerprints registered for `com.gaurav19790.gymcoach`:

| Certificate record | SHA-1 | SHA-256 |
| --- | --- | --- |
| Confirmed upload certificate | `4F:51:DA:AD:1C:1F:87:B1:B8:2D:E2:DB:5E:C5:A7:7C:BD:BC:4E:4F` | `79:A7:C4:DA:51:F9:B3:F0:67:69:25:AE:73:48:A4:AF:52:DC:F1:A7:CE:F1:07:8F:AF:03:30:73:ED:41:A2:F2` |
| Second owner-provided certificate; current Play distribution signer still to be verified | `5C:49:38:CF:10:1E:81:5F:A6:E9:AC:AD:59:A1:B1:F8:E0:E5:48:0B` | `71:26:B1:09:CA:50:62:4D:D3:8E:CB:F6:D7:7C:09:11:50:F1:FA:65:6E:68:3F:6D:28:CB:A8:E4:83:EF:72:2E` |

The live Auth API confirms Google and email sign-in enabled and Anonymous disabled in production. The refreshed `firebase/config/production.google-services.json` contains a Google OAuth web client. No private signing key/password was needed for this registration.

Firebase requires the relevant signing fingerprint and an updated client configuration for Google sign-in; see [Firebase Android Google authentication](https://firebase.google.com/docs/auth/android/google-signin) and [Google client authentication](https://developers.google.com/android/guides/client-auth). Registration is preparation, not a successful Play-installed login test. Production Firestore remains locked until the customer cutover is reviewed.
