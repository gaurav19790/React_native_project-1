# Incremental Android release controls

`EXPO_PUBLIC_RELEASE_MODE` is compiled into each app build. It is not a remote kill switch. Changing it requires a new tested build and Play update.

| Mode | Core tracking | Ads | New purchases | Camera form guidance |
| --- | --- | --- | --- | --- |
| core | Yes | Off | Off | Off |
| ads | Yes | On | Off | Off |
| monetized | Yes | On | On | Off |
| full | Yes | On | On | On |

The production EAS profile explicitly selects core. The isolated customer preview explicitly selects full for testing. The firebase-core-preview profile inherits that isolated configuration and selects core for the next native release-control test. Undefined mode preserves historical developer preview behavior; unknown values fail closed for optional features. Do not remove the explicit production setting.

Core mode blocks AdMob SDK initialization/request paths, hides the form entry point and redirects direct form routes before the camera screen mounts. New-plan loading and purchase calls are guarded in the native billing layer, and the paywall does not open/load offerings. Onboarding does not queue a hidden paywall. Account export/deletion and all core tracking remain usable.

Subscription verification, restore and manage remain available in every mode. A paid customer's entitlement must still suppress ads when an ad-only release is enabled. New-purchase disabling is not entitlement revocation. Membership network requests may still occur in core mode for this reason.

## Fastest revenue sequence

1. Finish shared production gates: published legal pages, native deletion UI, production Firebase customer cutover, main-package internal testing and final AAB verification.
2. Test banner/interstitial/rewarded ads with Google test units, consent, 30-minute reward expiry, foreground/account changes and paid-user suppression. Then create an ads-mode candidate. Ads mode must not ship live ads before this evidence exists.
3. Owner confirms Play products are attached to RevenueCat default/coach_plus. Test real Play sandbox monthly/annual purchases, cancellation/pending, restore, expiry and entitlement-based ad removal on the main package. Then create a monetized-mode candidate with actual store prices.
4. Enable form guidance separately after its native camera/content checks. Cloud AI stays disabled under the agreed zero-cost budget.

These modes do not unlock production Firestore, populate legal URLs, configure store offerings or authorize Play submission. The current production backend selection must still be cut over from the legacy backend deliberately. Do not publish the current generic release profile blindly.

Validation: run `npm run check`, `npm run check:foundation`, `npm run check:store`; export a core web build, then run `tests/e2e/core-release.spec.ts` against that export with `EXPO_PUBLIC_RELEASE_MODE=core`. Existing full-mode journeys run separately so one mode cannot hide regressions in another.
