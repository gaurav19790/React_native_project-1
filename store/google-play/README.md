# GymCoach Play listing handoff

Prepared for the existing Android package `com.gaurav19790.gymcoach`. Draft only; nothing has been submitted to Play Console. Use English (India) first. A locale listing does not establish that the app UI is translated.

## Copy-ready fields

Use [en-IN/listing.json](en-IN/listing.json) as the source for title, short/full description and release notes. Matching text files are provided for copy/paste. Run `npm run check:store` to verify limits and keep the files consistent.

The core description covers workout planning, exercise references, working-set logs, manual nutrition and weight history. It intentionally does not advertise live AI, barcode scanning, camera accuracy, guaranteed transformations or a coach-reviewed program for advanced athletes. Existing starter routines are starting guidance; experienced users can build custom routines.

The monetized suffix is prepared separately. Enable it and update the ads/in-app-purchases declarations only when the matching release has passed actual ad and Play purchase testing. The owner confirmed both subscription products are attached to the RevenueCat default offering and coach_plus entitlement; purchase, restore, expiry and paid-user ad suppression still require Play internal testing.

## Keyword placement

Google Play has no separate hidden keyword field in the normal store listing. Use terms naturally in these visible fields; do not paste a comma-separated keyword block.

| Search intent | Placement |
| --- | --- |
| workout planner, gym log | Opening description and workout sections |
| calorie tracker, food diary | Opening and food section |
| lean muscle, muscle building, fat loss | Goals paragraph |
| exercise library, home workout, gym routine | Exercise/planning copy where supported |
| sets, reps, rest timer, weight tracker | Concrete feature descriptions |

These are relevance hypotheses based on implemented features, not measured keyword volume or ranking promises. Review acquisition/search-term data after launch before changing copy. Do not use competitor brands as keywords.

## Screenshots to capture from the final release

1. Workout overview: “Your routine. Your schedule.”
2. Exercise instructions with two loaded reference images: “Learn each movement.”
3. Repetition/duration set log: “Record every working set.”
4. Food diary with sample portions/macros: “Track meals and daily calories.”
5. Weight progress: “See your training journey.”
6. If enabled and verified: ad-free membership screen with actual localized store pricing.

Use fictional sample profiles. Capture the actual final build; do not advertise disabled features or show staging controls. Keep screenshots readable on a phone. Prepare 512×512 app icon and 1024×500 feature graphic from the approved GymCoach assets, then confirm Play Console accepts the final files. A screenshot plan is not finished artwork.

## Where to enter the fields

Play Console → GymCoach → Grow users → Store presence → Main store listing (labels may vary). Enter title, descriptions, graphics and support details. App category/tags are under Store settings; choose only relevant available tags, such as fitness, workout or nutrition where offered. Privacy URL, account deletion, Data safety, app access, health, ads and purchase declarations are separate release tasks.

Limits: title 30 characters, short description 80, full description 4,000. See [Google listing setup](https://support.google.com/googleplay/android-developer/answer/9859152) and [metadata policy](https://support.google.com/googleplay/android-developer/answer/9898842). Keyword repetition and unsupported claims can violate policy. See [preview asset guidance](https://support.google.com/googleplay/android-developer/answer/9866151).

## Existing-app update target

Owner reports active Play release **5 (1.0.4)**. Keep package `com.gaurav19790.gymcoach` and the existing upload signer. The next uploaded version code must exceed 5 and must not reuse a code from any testing/draft upload. `release-target.json` records this floor; it is not an assertion that code 6 is unused. EAS release-candidate auto-increments its remote counter, which must also be checked against Play before the final build. Current source version name is 1.0.7.

## Remaining owner inputs

- Published HTTPS URLs for the GymCoach privacy policy, terms and external account-deletion page. The earlier website privacy URL has not been accepted as an app-specific policy.
- Concrete retention/support operations for the reviewed legal drafts. Operator Gaurav Singh, support email and the 30-day external deletion response commitment are already recorded.
- Any version codes newer than active code 5 in testing or drafts, checked at final upload.

Already known: Android package, upload signer fingerprint, second supplied signer pair, AdMob app/three unit IDs, support identity, zero paid-AI budget and owner confirmation that both RevenueCat packages are attached. Do not ask for these again or request private keys in chat.
