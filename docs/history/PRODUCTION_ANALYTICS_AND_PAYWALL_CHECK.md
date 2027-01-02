# Production Analytics and membership diagnosis

## Confirmed on the connected Play Store installation

The installed production app is 1.0.9, version code 14. Firebase Management reports that gymcoach-19790-prod is linked to Google Analytics property 572028078 and Android stream 16656766323. Staging uses a different property, 572049049.

Production device logs explicitly report `App measurement disabled by setAnalyticsCollectionEnabled(false)` and `Analytics storage consent denied; will not get app instance id`. This is a collection/consent issue, not a missing Firebase project link. The removed opt-in interface left users without a visible way to enable optional collection. Staging's saved permission can differ from production.

## Source repair

- Added a themed Privacy choices dialog and an entry under Profile → Account & privacy → Help & legal, plus the authentication screen.
- Fresh installations are asked to choose; closing leaves collection off. Existing explicit allow/deny choices are preserved, and users can change them manually.
- Startup no longer writes a false user choice or resets Analytics identifiers every time collection is off.
- Neither login nor fitness tools require opting in. Advertising consent remains separate. No email, fitness record, photo or prompt is attached by the usage-event layer.

This repair is source code, not part of the existing version-15 AAB. It needs a new versioned build and an on-device opt-in/upload check before calling production Analytics verified. No consent was silently enabled on the owner's production installation.

## Membership findings

RevenueCat's Android offerings endpoint returns default with Monthly ($rc_monthly → gymcoach_plus:gymcoach-monthly) and Annual ($rc_annual → gymcoach_plus:gymcoach-yearly). The installed version 14 still renders the old custom membership UI. A custom UI alone does not mean RevenueCat billing is disconnected.

Version 15's prepared AAB includes RevenueCatUI.Paywall; it is not the version observed on the phone. Publishing a RevenueCat dashboard paywall does not change the component compiled into version 14. Current public GymCoach legal endpoints respond successfully, and version 14's Continue control is enabled.

The latest production SDK checkout log returned USER_CANCELED / PurchaseCancelledError. The subsequent inspected screen belongs to GymCoach, not a pending Play payment confirmation. No successful charge, entitlement activation, restore or paid-user ad removal was verified. Do not classify cancellation as a proven billing configuration failure or a proven successful purchase. Google Play supplies the final purchase confirmation.

## Verification still needed

Install a new build containing both repairs, explicitly allow Analytics on the test device, navigate several screens and inspect production Realtime/DebugView in the correct property. Realtime measures recent activity, not a count of authenticated accounts. Complete a controlled Play subscription test, verify coach_plus access and ad removal, then test restore. Do not charge the owner's account without approval.

Evidence: artifacts/qa/firebase-analytics-project-linkage.json, revenuecat-live-recheck.json, analytics-consent-tests.log, analytics-consent-types.log and analytics-consent-lint.log. All 140 unit tests, TypeScript and targeted ESLint passed. Native installation and production Analytics delivery of this source repair remain unverified.
