# GymCoach login credentials and Google sign-in audit

## Which credentials users enter

| How the user created the account | How to sign in |
| --- | --- |
| Email signup | Enter the full registered email address and the password created for GymCoach. No username is required. Confirm the email link after signup. |
| Continue with Google | Press Continue with Google and choose the same Google account. A separate GymCoach password is not required. |
| Forgot an email-account password | Use Forgot password, enter the registered email, open the reset link, then return to sign in with the new GymCoach password. |

The profile's name is a display name, not a login identifier. Firebase public SDK configuration and app-signing fingerprints are application configuration; users do not type them into the login form. For Google login, Google handles the account's authentication.

GymCoach Test uses Firebase staging. The main Play app will use the production customer backend after cutover. Records in these projects are separate; seeing an empty profile in another environment is not evidence that a Google password or signing certificate is wrong.

## What was checked live

- Both Firebase staging and production: Google and email/password providers enabled; Anonymous disabled.
- Test Android package `com.gaurav19790.gymcoach.foundation`: the installed fixture signer's SHA-1 is registered in staging, its Android OAuth client matches that certificate, a Web OAuth client is present and the SDK configuration matches the staging project. No private key was needed for this audit.
- The owner repeated Continue with Google on the phone and confirmed that the saved profile returned.
- Production Android package `com.gaurav19790.gymcoach`: all four previously supplied public SHA-1/SHA-256 fingerprints remain registered, and the refreshed SDK configuration contains the Google Web OAuth client.
- The second owner-provided certificate pair has not been independently checked against a current Play-delivered APK. Main-package Play-installed Google sign-in remains a release gate. No further copy of the already supplied key files is needed.

Google Android sign-in uses SHA signing-certificate fingerprints, rather than SSH keys. Firebase documents the fingerprint, provider-enable and updated-client-file requirements in [Android Google authentication](https://firebase.google.com/docs/auth/android/google-signin); Play signing details are explained in [Google client authentication](https://developers.google.com/android/guides/client-auth).

## Login UI changes

- Persistent Email address and GymCoach password labels, high-contrast placeholders and clear explanation of the two credential paths.
- Google-first button, email divider, signup/sign-in switch, Show/Hide password, Forgot password and keyboard progression.
- Dark-green/lime GymCoach branding with a compact mobile header and a separate wide-screen composition. Local vector artwork adds no image-download dependency.
- Signup validation, wrong-password messages, verification gate and session handling retained.

TypeScript/lint, 70 unit tests and all 10 desktop/mobile Firebase authentication checks passed. Preview files: `artifacts/history/screenshots/login-preview-mobile.png` and `artifacts/history/screenshots/login-preview-desktop.png`, with empty credential fields.

The replacement APK is EAS build `e3ba3a5a-b8fd-4d54-82d7-38b535b995ca`, source `1a538a0`, isolated staging package only. Its native result is recorded separately after installation. The build request initially exposed an EAS profile-depth limit; the core preview now inherits within the supported five-profile depth and the configuration checker guards all profile chains.

## Remaining owner inputs

The owner says the privacy, terms and deletion pages are published and will provide their URLs. They are not yet validated/configured. The existing verified staging Google account was inferred locally for Play tester preparation at the owner's request; license-testing/internal-track configuration still needs verification. No password or private key needs to be sent in chat.
