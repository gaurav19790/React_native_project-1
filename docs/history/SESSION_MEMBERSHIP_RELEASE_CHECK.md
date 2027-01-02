# Session, storage and membership verification

This increment is prepared for isolated Android testing. It is not a certification that the whole app is production-ready or free of defects.

## Implemented

- Customer Android/iOS builds require a verified account. Welcome opens signup; login and signup expose no demo button. The root account gate also rejects guest state. A separately flagged web-only staging fixture supports automated tests; it cannot enable Android/iOS guest access.
- Foreground account refresh waits for the first Firebase auth observation. Responses belonging to an earlier account or unmounted session are ignored. Temporary connectivity errors do not sign the user out; revoked credentials still invalidate the session.
- Meal saving waits for the encrypted device-write promise before displaying success. A write failure keeps the editor open and rolls back optimistic meal changes. Retry preserves the entry ID to avoid duplication.
- Starter includes core tracking, 3 saved custom routines and 7-day activity summaries. Verified Coach Plus unlocks up to 50 saved routines and 30/90-day summaries. Existing routines remain readable/usable after downgrade. Unknown membership does not unlock paid tools.
- Compact banner placement now covers Today, Workout, Food and Progress. Existing consent, verified-membership and rewarded-ad gates remain in force. Login, onboarding, account settings, camera and active editor screens do not receive these placements. Interstitial frequency caps are retained. Rewarded ads continue to grant 30 minutes without ads.

- Profile now exposes sign out/switch account and a read-only onboarding replay. Preview edits do not replace the real profile or saved onboarding draft.
- Strength plans contain six ordered movements, or seven for advanced longer sessions, with equipment-aware substitutions and warm-up/recovery guidance. Recovery days intentionally remain lighter. A duplicate fallback found by the equipment matrix was corrected; the matrix passes.
- Original welcome tour and image-led camera picker added following the [Gym Lens review](../planning/GYM_LENS_FEATURE_REVIEW.md). Live cloud scan parity is not claimed.

## Completed verification

- TypeScript, lint and 88 unit tests passed, including startup/stale-account refresh scenarios and paid-feature policy checks.
- Full web staging-fixture suite: 52 passed; six cases intentionally skipped for the separate customer/core exports.
- Actual customer web export with preview disabled: both desktop/mobile login-required checks passed. Four additional core-mode route checks passed (58 browser checks total across separate exports). Signup, login and reload offered no demo route or signed-out dashboard.
- Before installing this increment, the owner's already installed 1.0.7 test app was confirmed to have a verified Google session. A full force-stop/cold restart restored signed-in navigation and three checked profile fields matched the private pre-test signature. No owner data was modified. The owner subsequently confirmed the exact swipe-away/reopen flow worked on that installed baseline. The new increment still requires its own native check.

GitHub [quality run 51530675038](https://github.com/gaurav19790/React_native_project-1/actions/runs/51530675038) passed for `bb617e1`, including both Firebase rule suites, browser tests, Android/iOS bundle exports and customer/core gates.

## Remaining release gates

- Install the newly built APK and repeat Google login, Recent Apps dismissal, cold startup and saved-data checks. The owner also reported an intermittent logout, so one passing baseline restart is not treated as a complete diagnosis.
- Verify real Google Play sandbox purchase/restore/expiry, Coach Plus unlocking and paid-user ad removal. Unit/UI entitlement checks are not a substitute for a store transaction.
- Verify native banner/interstitial/rewarded delivery and consent behavior. Test placements use test ad IDs.
- Validate the production Firebase backend/profile, legal links, Play declarations and an unused version code before creating the public release AAB. Rotate the RevenueCat secret previously shared in chat; do not place private keys in the app. This increment does not publish or merge anything.
- Live cloud AI remains off under the agreed zero-cost budget. Form feedback/rep accuracy is still a separate physical validation task.

## Incremental release order

1. Internal testing: the account, onboarding, manual tracking and workout-plan increment from commit `bb617e1`. Staging Android build: `4a2cac37-6780-483c-bb65-e58f3108d3dd`. Verify native startup and preserved profile before considering a production Firebase core build.
2. Revenue release: validate Google Play license-test purchases, restore, cancellation/expiry, entitlement locking, consent and all three ad formats. Enable monetized listing text only when these checks pass.
3. Camera release: physically evaluate supported movements, tracking loss and unsuitable angles; publish only the validated scope. Automated UI tests do not establish rep-count accuracy.
4. Cloud coaching release: connect an approved provider/backend and benchmark quality, privacy and actual cost within the future INR 1,000/month allocation before selling scan quotas. Keep manual tools usable when AI is unavailable.

No merge, Play publishing, paid provisioning or live AI activation is included in this increment.

Android artifact checks for build `4a2cac37-6780-483c-bb65-e58f3108d3dd` passed: expected staging package and signer, target API 36, 16 KB ZIP alignment and all 37 native-library ELF alignments. The APK installed over GymCoach Test without clearing data. Native behavior results follow separately.
