# RevenueCat offering and paywall check

Latest status: production legal pages are now published and validated, the installed version-14 Continue button is enabled, and a live banner is confirmed after AdMob consent-message publication. Earlier draft/404 statements below describe previous observations. See ../legal/ADMob_PUBLICATION_REVIEW.md. Real purchase/restore and RevenueCat remote UI in a Play-delivered version 15 remain unverified.

Project: `c5a62d12` (gymcoach_plus). Android store app: `appd22f61bfc0`, package `com.gaurav19790.gymcoach`.

## Confirmed problems and changes

- Default offering `ofrng7f05bad346` contained Monthly and Yearly packages linked only to Test Store. The published Google Play subscription products existed but were not included in an offering.
- App code checks the entitlement identifier `coach_plus`; RevenueCat originally had only `gymcoach_plus`.
- Created `coach_plus` / Coach Plus, ID `entlf3a15a687e`. Final inspected configuration associates the Google Play monthly and yearly products with it. Existing `gymcoach_plus` was preserved.
- Saved `$rc_monthly` → Google Play `gymcoach_plus:gymcoach-monthly`, and `$rc_annual` → `gymcoach_plus:gymcoach-yearly` in the default offering. Existing Test Store package mappings were retained. The yearly base plan is not backwards compatible with old SDKs; no misleading monthly fallback was assigned to the annual package.
- Verified the public Android SDK key matches the previously supplied Play Store key, without exporting its value.
- Android SDK-style API request (`X-Platform: android`) returned HTTP 200, current offering `default`, and both `$rc_monthly` and `$rc_annual`. Requests without the platform header returned an empty package list and are not a valid Android configuration check. Report: `artifacts/qa/revenuecat-android-offering-check.json`.

## Paywall draft

[GymCoach Coach Plus draft](https://app.revenuecat.com/projects/c5a62d12/flows/wf9fb5aad1a52f486e/editor)

Created a single-screen draft using RevenueCat's Gym app template. Inspected the generated charcoal/lime preview: Train without interruptions; ad-free membership; no banner ads, interstitial ads or rewarded prompts while subscribed; monthly and annual package cards; total annual charge; close, restore, terms and privacy controls; renewal and Google Play cancellation text. Removed template trial/discount/AI-benefit claims. Preview prices are not proof of production-localized Google Play pricing.

The dashboard visibly reported Changes saved as a draft. It was not published because configured legal URLs still return 404. No purchase, payment, price change, trial configuration, subscription cancellation or real entitlement grant to a customer was performed.

The app currently renders its own MembershipOffer using RevenueCat package data. A dashboard flow does not automatically replace that custom React Native screen: using the remotely designed UI requires separate app-side presentation integration and device verification. Correcting the offering benefits the existing custom paywall without that integration.

## Device and launch limits

Existing GymCoach Test native build 13 is connected to current staging JavaScript through USB Metro port 8083. Profile and its membership/restore controls were verified visible. The initial Metro watcher failed; restarted with CI mode to disable watching. Keep USB and the local server available for this development preview. No newly built standalone APK was installed in this pass.

The `.foundation` test app intentionally disables real purchases. Real Google Play purchase/restore and ad removal after purchase remain unverified. The three production legal pages remain HTTP 404 and the app's legal-page guard continues to disable new checkout. Cloud AI remains disabled. Single-device sessions have code/rules verification and one-device bootstrap verification, not a completed two-physical-phone test.

Reference: [RevenueCat offerings](https://www.revenuecat.com/docs/offerings/overview) and [displaying products in custom UI](https://www.revenuecat.com/docs/getting-started/displaying-products).

## Follow-up phone check

Opened Profile → Choose a membership plan on the connected Galaxy A04e. The custom app paywall displayed its free/ad-free benefits, monthly and annual cards, Restore purchases and Manage subscription. Pricing was unavailable with an explicit message that purchases are disabled in the isolated Android test app, plus the expected missing legal-page message. No checkout or restore transaction was attempted. Returned the phone to Profile after inspection. Evidence: artifacts/qa/gymcoach-membership-check.xml, gymcoach-plan-check.xml and gymcoach-plan-bottom.xml.

## Live recheck after the Analytics check

Fresh Android offering request returned HTTP 200, default offering, Monthly → gymcoach_plus / gymcoach-monthly and Annual → gymcoach_plus / gymcoach-yearly. Evidence: artifacts/qa/revenuecat-live-recheck.json. Public SDK key was read locally and not logged.

Browser inspection confirmed coach_plus has the two Google Play products. The editor now showed Published version (previously Draft version), and the default offering has GymCoach Coach Plus attached as its Flow. The owner was interacting with the window during the check. No publication or other configuration change was performed by this recheck; report the newly observed state rather than claiming the earlier draft remained unpublished. App-side remote-flow presentation is still absent; version 14 uses its custom membership screen.

Triggered the existing credential-validation action and inspected Credentials Validation Details. All three checks passed: Can validate Google Play subscription purchases; Can read the Google Play in-app product catalog; Can read the Google Play subscription catalog and base plans. This proves the displayed credential checks passed, not a completed purchase or renewal.

A notification-area warning appeared that the service account lacks permissions for the Google Cloud Pub/Sub API. The Google developer notifications section remains unconnected: topic selector Select…, Connect to Google disabled. This is separate from the successful Play purchase-credential checks. Confirm Pub/Sub API enablement and scoped IAM roles before connecting RTDN; no roles, keys, topics or Google Cloud services were changed in this inspection. Official guidance: https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications and https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials/troubleshooting .

All configured production legal pages still return HTTP 404 (privacy.html, terms.html, delete-account.html). Evidence: artifacts/qa/revenuecat-checkout-legal-recheck.json. Existing checkout guard remains active. Only com.gaurav19790.gymcoach.foundation is installed on the connected phone, and its SDK initialization/purchase/restore paths intentionally reject staging. No app setting was relaxed to enable live billing there. A Google Play sandbox purchase/restore and post-purchase ad removal still require verification through the proper package/store test setup. No charge, purchase, subscription change, permission grant, reinstallation or AAB modification occurred.
