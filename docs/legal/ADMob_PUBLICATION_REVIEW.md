# GymCoach legal pages and AdMob — publication completed

The owner approved publication of the prepared privacy, terms and account-deletion pages and activation of the GymCoach consent message. Static Firebase Hosting deployment succeeded to the existing default site, with no previous versions/files to overwrite. Release version: e09641dbae0112f8. No database/auth/function deployment or billing-plan change was performed.

## Live pages

- https://gymcoach-19790-prod.web.app/privacy.html
- https://gymcoach-19790-prod.web.app/terms.html
- https://gymcoach-19790-prod.web.app/delete-account.html
- https://gymcoach-19790-prod.web.app/
- https://gymcoach-19790-prod.web.app/app-ads.txt

All return HTTP 200. The three policy pages pass the exact package/title checks used by the app. app-ads.txt contains the configured publisher record. Static security headers are present. Evidence: artifacts/qa/legal-pages-live.json and legal-hosting-deployment.log. The pages disclose the existing manual retention of security/support records; publication did not add automatic purging or alter provider retention settings.

## AdMob

Added the live privacy-policy URL to GYM Coach for Beginner / com.gaurav19790.gymcoach in publisher pub-1350477690991328. Published GymCoach — European consent; visually verified Status Published and its enabled publication switch. Only GymCoach was selected. English; Consent, Do not consent and Manage options. Targeting remains GDPR regions (EEA, UK and Switzerland). Global ad-partner/personalization settings and other apps were not changed.

The Play-installed production app is still version 1.0.9/code 14. After backgrounding/reopening it, UMP successfully returned a new response for this device (gdprApplies=0), followed by Mobile Ads SDK initialization and ad requests. A real production banner was visibly displayed, not a Test Ad. Screenshot: artifacts/qa/screenshots/production-live-banner-after-consent.png. No live ad was clicked or reward earned during this test.

## Checkout recheck

Profile → Choose a membership plan now shows an enabled Continue · ₹1,500.00 / month control, plus live Privacy Policy and Terms links. The earlier legal-page blocker and misleading disabled pricing state are cleared in the installed version 14 without a reinstall. Evidence: artifacts/qa/gymcoach-policy-live-offer-bottom.xml. No purchase or restore was initiated; subscription activation, billing, renewals and post-purchase ad removal are not claimed as end-to-end tested.

## Remaining boundaries

The current successful ad observation covers a production banner on this phone. It does not independently validate rewarded/interstitial completion, every device/region, publisher-wide inventory, or paid-user behavior. Version 15's RevenueCat UI/ad-consent recovery code remains in its separate verified AAB and was not installed/uploaded by this publication work. Version 14 keeps its custom membership screen. RevenueCat RTDN/Pub/Sub follow-up remains separate. Play Console listing URLs were not changed in this task; use the live pages above when updating those fields.
