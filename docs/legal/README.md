# GymCoach Blogger publication drafts

These HTML fragments are prepared from the implemented app behavior. They have not been published or enabled as the app's legal URLs. They are drafts for owner review, not confirmation of legal or Google Play approval.

The supplied page at https://myguide2tech.blogspot.com/p/privacy-policy.html loads successfully, but is a website-only Myguide2tech policy. It explicitly excludes other channels and does not describe GymCoach's fitness/health data, cloud accounts, AI processing, store billing or mobile ads. Its public contact address is `gauravlaunchroom@gmail.com`; the drafts use that address. Confirm that this is the correct, monitored GymCoach support contact and that the developer identity matches the Play listing.

## Publish

1. Blogger → Pages → New Page. Create three separately titled pages: GymCoach Privacy Policy; GymCoach Terms and Subscription Information; Delete your GymCoach account and data.
2. Switch the editor to HTML view and paste the matching `<article>...</article>` from each draft. Review its preview and links.
3. Confirm the actual retention periods for service logs, backups, support correspondence and financial records. The code does not establish all provider or operational retention periods. Make those commitments concrete before publishing; do not promise a duration you cannot implement.
4. Confirm the real operator identity, contact address, launch features, provider setup and payment/refund practices; add the publication/effective date and cross-links between the published pages.
5. Publish the pages and copy their actual HTTPS URLs. Slugs are controlled by Blogger; no URL has been assumed from a title.
6. Provide the privacy and terms URLs for app/EAS configuration. Enter the external deletion URL in Play Console. All pages must be accessible without login.

Keep the website policy if the blog still needs it. A dedicated app policy avoids conflicting with its current website-only scope.

## Firebase release review — 12 December 2026

Privacy and deletion HTML still contain legacy Supabase/AI statements and are explicitly marked unsafe to publish. Reconcile them against [the Firebase handoff](../planning/FIREBASE_CUSTOMER_HANDOFF.md): Firebase Auth/Firestore, AI off, optional Crashlytics, retained deletion marker, and no automatic RevenueCat deletion. Confirm provider-deletion support procedures, operator identity, effective date and actual retention periods before publishing. These files are not configured as live policies.

## Remaining payment setup observed

The live Android offering check returned HTTP200 with `current_offering_id=default`, but its Android `packages` array was empty. In RevenueCat Product catalog → Offerings → default, attach Google Play products to the Monthly (`$rc_monthly`) and Annual (`$rc_annual`) package types. Attach both products to `coach_plus`. Test Store products do not populate the Android Google Play offering.

Source checks: [Google Play User Data requirements](https://support.google.com/googleplay/android-developer/answer/10144311), [account deletion requirements](https://support.google.com/googleplay/android-developer/answer/13327111). Final owner decisions and actual provider behavior must agree with the published pages and Play Data safety answers.
