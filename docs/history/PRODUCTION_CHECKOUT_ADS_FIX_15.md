# Production checkout and AdMob diagnosis — release 15

## Reproduced on the actual Play-installed application

The connected Galaxy A04e has production package com.gaurav19790.gymcoach version 1.0.9/code 14, installed by com.android.vending. Its staging .foundation package remains separate. Production Profile reports Free. No sign-out, data wipe, purchase or live-ad click was performed.

Opened Profile → Choose a membership plan. Monthly and annual Google Play prices load. The action labelled Pricing currently unavailable is disabled, while the screen states that Privacy Policy and Terms must be accessible. This is a misleading label, not a failed price lookup. The configured production privacy.html, terms.html and delete-account.html URLs returned HTTP 404 in the live recheck. The legal-page guard blocks checkout before any Google Play payment sheet opens. Evidence: artifacts/qa/gymcoach-prod-offer-bottom.xml and revenuecat-checkout-legal-recheck.json.

The app showed our custom screen because version 14 never rendered RevenueCatUI.Paywall. Publishing a dashboard design does not independently add that component to an existing binary.

## AdMob confirmed blocker

Production UserMessagingPlatform logs repeatedly report: Publisher misconfiguration: Failed to read publisher's account configuration; no form(s) configured for the input app ID. App ID matches the configured production value ca-app-pub-1350477690991328~5738616255. This was reproduced again in a later app process, not inferred only from old staging logs.

The owner's open AdMob dashboard was inspected read-only. Its embedded message page identifies publisher_code=pub-1350477690991328, matching the app. Privacy & messaging → European regulations → Messages showed the initial Create a European regulations message screen, with no existing messages listed. No consent choices, publisher settings, keys, permissions or messages were changed. The AdMob browser window was subsequently closed; app-review/ad-serving readiness was not independently inspected. There is no claim that clearing this consent blocker guarantees inventory or resolves every possible publisher-side issue.

Owner setup: in that publisher account, create the European regulations message, select the GymCoach Android app matching the App ID above, provide the published privacy-policy URL, review the choices and publish. Google guide: https://support.google.com/admob/answer/10113207 . Then reopen the production app and recheck UMP eligibility and ad loading. Do not replace production ads with test ads or bypass consent to hide this failure. A server-side message configuration change does not by itself require a new AAB.

## Source changes in 1.0.10/code 15

- Added platform-specific membership-offer.native.tsx using the published offering through RevenueCatUI.Paywall. Android's source map includes that native component and excludes the old membership-offer.tsx; web keeps its existing implementation.
- Retained verified app-account identity, serialized store operations, package validation and signed entitlement checks. Purchase, cancellation and restore use the existing billing service through custom paywall purchase/restore handlers.
- Missing policy pages show an explicit no-payment-started message instead of a misleading price error. The new screen includes loading, retry, close, support and restore controls. Restoring remains independent of checkout legal-page availability. A successful verified purchase refreshes membership and ad gating; UI-refresh failure does not falsely turn a completed verified payment into a failed purchase.
- Consent-update failures now consult Google's own current canRequestAds eligibility before deciding whether previously eligible users can continue receiving ads. No app-cached consent string is trusted. Fresh denial, missing forms and unavailable eligibility still fail closed. Google guidance: https://developers.google.com/admob/android/privacy . This recovery does not fix the currently missing publisher message.
- Updated app version/build defaults to 1.0.10/code 15. Parameterized the detached release wrapper, and avoid rewriting build.gradle when its contents already match.

## Validation and delivery

TypeScript passed; targeted ESLint passed; all 135 unit tests passed. New tests cover unavailable policies, cancellation, failed and empty restoration, verified and unverified purchases, duplicate actions, UI-refresh failure, and SDK-approved consent recovery without bypassing denial. Android production JavaScript export:embed passed with 2149 modules, with native paywall selection confirmed from the indexed source map.

Signed AAB: artifacts/GymCoach-1.0.10-15-Production.aab. Verification: artifacts/GymCoach-1.0.10-15-Production.verification.json. Package, version, upload certificate, bundletool structure, target API 36, native 16 KB alignment and non-debuggable manifest were verified. No Play upload or rollout was performed. It is a signed release candidate; legal pages and AdMob message setup remain external blockers.

This new release was not installed over the owner's Play-signed production app. Play-delivered updates use the app-signing certificate; local upload-key signing is a separate certificate. The installed version 14 and its saved account/data were preserved. The new native paywall still needs on-device verification through the Play-delivered update. No real or sandbox purchase/restore/renewal or post-purchase ad removal was performed in this check. RevenueCat RTDN/Pub/Sub setup from the earlier report also remains separate follow-up work.

## Follow-up AdMob repair preparation

Fresh Play reinstall still reports 1.0.9/code 14 from com.android.vending. Android package metadata confirms MobileAdsInitProvider is present; fresh process logs again show missing-form publisher misconfiguration for the configured App ID. SDK installation is confirmed, live ad eligibility is not.

Created and verified a saved AdMob message named GymCoach — European consent, associated only with com.gaurav19790.gymcoach. The AdMob message list shows Status Draft and Publish off. Prepared Consent, Do not consent and Manage options. No live message was published, no global partner/personalization settings were edited, and no other app was included. The app has no privacy-policy URL in AdMob and the editor flags that missing information.

Prepared docs/legal/site and firebase.legal.json for static privacy/terms/deletion/support pages and the existing app-ads.txt publisher record. The supplied Blogspot URL is HTTP 200 but does not describe GymCoach, AdMob or RevenueCat, so it was not substituted for a GymCoach policy. Current production Hosting root and configured legal URLs are HTTP 404. A read-only Firebase CLI Hosting preflight succeeded and found the default gymcoach-19790-prod site. Generated pages pass the app's title/package checks and contain no unresolved placeholders or scripts. They have not been deployed. Retention wording describes actual manual retention rather than inventing an automatic purge schedule. See docs/legal/ADMob_PUBLICATION_REVIEW.md for the concrete publication review.

Final saved-draft preview was visually checked: Consent, Do not consent and Manage options; targeting selected Countries subject to GDPR (EEA, UK and Switzerland), not Everywhere. Publish remains disabled because the app privacy-policy URL is missing. The saved message is still Draft, not active. Local publication review: docs/legal/ADMob_PUBLICATION_REVIEW.md. Public publication/activation has not been performed pending owner review/confirmation.

## Publication completed and production retest passed

Following the owner's explicit approval, the static pages were deployed to production Hosting version e09641dbae0112f8. Privacy, Terms and Deletion endpoints return 200 and pass the installed app's policy validation. The support root and publisher app-ads.txt return 200 too. The AdMob app policy URL was updated and GymCoach — European consent was published, with Published status visually verified.

The existing Play version 14 was reopened without wiping data. UMP returned a successful response and the Mobile Ads SDK made requests; a live production banner was visibly observed. The membership Continue control became enabled with the existing localized price and both legal links visible. No purchase, restore, live-ad click or rewarded completion was performed. Phone returned to Today. See docs/legal/ADMob_PUBLICATION_REVIEW.md and artifacts/qa/screenshots/production-live-banner-after-consent.png. The earlier missing-form and legal-page blockers are resolved. Version 15's separate code changes are still not claimed as installed in Play.
