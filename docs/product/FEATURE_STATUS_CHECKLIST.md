# GymCoach feature inventory and launch status

This consolidates the requests in the project conversation into 64 trackable items. Implemented means code/assets exist, not that every production scenario has passed. Partial means a limited implementation or outstanding integration/device verification. Pending means the requested capability is not available. This is not a percentage-based production assurance.

Inventory totals: **31 implemented, 25 partial, 8 pending (64 total)**. Browser dashboard inspection is currently blocked: both browser and Windows automation helpers fail to start with `The directory name is invalid (os error 267)`. No RevenueCat dashboard changes were made in this review.

Subsequent Gemini preparation: see `../setup/GEMINI_FIREBASE.md`. Firebase-authenticated Gemini backend code, request limits, client routing and a meal-ideas screen have since been prepared locally. These are not deployed/live; original inventory counts above describe the prior review snapshot. MediaPipe was confirmed already present in the native pose dependency. User explicitly requested code preparation only, with no billing change. Do not mark cloud AI complete or include it in the current AAB claims.

Subsequent Analytics update: native Firebase Analytics dependency, consent control, screen views, foreground/background and explicit auth-event logging are now implemented in source. See `../setup/GOOGLE_ANALYTICS.md`. Native rebuilding, GA property linkage and real-device DebugView delivery remain unverified. Admin-portal analytics reporting is still separate pending work; inventory totals above remain the earlier snapshot.

## Accounts and onboarding

| # | Discussed feature | Status | Evidence or remaining work |
|---|---|---|---|
| 1 | Native Android app using existing Play package | Implemented | com.gaurav19790.gymcoach; isolated test package uses .foundation. |
| 2 | iOS app and App Store readiness | Partial | Cross-platform source exists; iOS identity, signing, purchases and device QA are not complete. |
| 3 | Firebase authentication and database, separate environments | Implemented | Production/staging configuration and Firestore integration exist; retain release regression checks. |
| 4 | Google sign-in | Implemented | User confirmed login and saved profile return in Android Test. Production Play-signed login needs verification. |
| 5 | Email signup, verification and password reset | Implemented | Auth flows exist; earlier email delivery/link tests required retries. Recheck release flow. |
| 6 | Login persistence after swiping app away | Implemented | User confirmed the corrected test app retained login/data. |
| 7 | Logout and switching account | Implemented | Account controls and identity isolation exist. |
| 8 | Account deletion, including public request route | Partial | Code/legal route exist; repeat production deletion with a separate QA account. Requested response window: up to 30 days. |
| 9 | Remove customer demo login | Implemented | Customer preview guard and account-required flow exist. |
| 10 | Friendly onboarding: identity, measurements, experience, equipment, schedule | Implemented | Personal onboarding and profile validation exist. |
| 11 | Date-of-birth calendar | Implemented | Shared birth-date picker exists. |
| 12 | Lean muscle, muscle gain, fat loss and general fitness goals | Implemented | Distinct goals and planner rules exist. |
| 13 | Correct mixed goal: 83 kg to 70 kg with lean physique | Implemented | Goal/weight conflict handling and regression test exist. |

## Training and exercise library

| # | Discussed feature | Status | Evidence or remaining work |
|---|---|---|---|
| 14 | Personalized beginner-to-advanced workout generation | Implemented | Local planner uses profile, equipment, schedule and time. This is rules-based, not cloud AI. |
| 15 | Different weekdays and muscle splits | Implemented | Weekly-focus and rotating plan logic exist. |
| 16 | Six/seven exercise sessions, ordered warm-up/compound/accessory work | Implemented | Equipped session templates and planner tests exist; exercise count also respects time/equipment/recovery. |
| 17 | Custom routines, activate routines, swaps and exercise search | Implemented | Workout builder/picker and swap controls exist. |
| 18 | Exercise database, guidance and multiple reference images | Implemented | Catalog and photo-reference validation exist. Not a database of every possible exercise. |
| 19 | Full tracking coverage across all 25 form catalog exercises | Partial | Reference catalog covers 25; live automatic tracking does not support all 25. |
| 20 | Log sets, reps, weight, units, warm-ups and notes | Implemented | Working-set log, validation and session model exist. |
| 21 | Workout diary, saved history and progress/volume trends | Implemented | Diary and progress screens exist. |
| 22 | Rest timer that handles app background time | Partial | Wall-clock logic is tested; requested physical background/resume check was previously deferred. |
| 23 | Plate-loading calculator | Implemented | kg/lb and symmetric plate logic exist. |

## Camera, rep counting and form review

| # | Discussed feature | Status | Evidence or remaining work |
|---|---|---|---|
| 24 | Free offline rep counter on phone | Partial | Local pose pipeline exists; supported scope and accuracy need broader movement validation. |
| 25 | Beginner-friendly live form corrections | Partial | Movement-specific cues exist; not a validated injury-prevention or medical assessment. |
| 26 | Faster local model and responsive cues | Partial | Native pipeline/recovery exists; slow/missed reps were reported. Benchmark current release on target phones. |
| 27 | Automatically identify exercise and visible body side | Partial | Side selection is automated; recognition is limited to supported patterns, not arbitrary exercises. |
| 28 | Cleaner camera layout and exercise selection | Implemented | Counter/Form Studio interfaces exist; retain phone usability review. |
| 29 | Selected-photo and recorded-clip review | Partial | Local pose/media review exists; this is not full cloud vision analysis. |
| 30 | General AI image/video exercise analysis | Pending | Cloud provider/backend/budget not configured. |
| 31 | Reliable scan score for all supported exercises | Pending | No validated universal scoring model; do not invent a score from incomplete tracking. |
| 32 | Scan history and comparable before/after results | Partial | Local summary history/comparison exists; broad AI scan scoring comparison remains unavailable. |
| 33 | Validate counting accuracy across people/exercises/conditions | Partial | Synthetic/unit tests exist; real movement validation remains incomplete. |

## Nutrition, AI and activity

| # | Discussed feature | Status | Evidence or remaining work |
|---|---|---|---|
| 34 | Cal AI-inspired calorie ring, macros and meal cards | Implemented | Food dashboard exists with original UI. |
| 35 | Manual food logging, portions, editing, saved meals and daily totals | Implemented | Nutrition model and regression tests exist. |
| 36 | AI food-photo calorie/portion estimation | Pending | Provider access and backend budget needed; manual confirmation must remain available. |
| 37 | AI coach chat and personalized explanations | Pending | Cloud AI remains disabled. |
| 38 | AI-generated/adaptive workout recommendations | Pending | Local rule-based plans exist; cloud AI adaptation is not live. |
| 39 | Learn workout preferences locally | Partial | Prior logged workouts influence focus suggestions; not a general trained recommendation model. |
| 40 | Daily step counter | Pending | Discussed as a potential later release; not implemented. |
| 41 | Start/stop walk session with steps and distance | Pending | Sensors/location, permissions, battery behavior and distance testing remain. |

## UI, subscriptions, ads and release

| # | Discussed feature | Status | Evidence or remaining work |
|---|---|---|---|
| 42 | Clickable anime-style muscle avatar | Partial | Interactive front/back muscle picker exists; exact requested anime art direction needs acceptance. |
| 43 | Avatar below daily target, always visible, not dropdown | Implemented | Home muscle picker is directly displayed. |
| 44 | Less repeated text/buttons; workout grid/cards | Implemented | Workout-screen simplification exists. |
| 45 | One consistent theme, light/dark modes and readable inputs | Partial | Shared theme is implemented; full device/screen contrast regression still required. |
| 46 | Remove Challenge navigation, enlarge icons, bottom safe area | Implemented | Main navigation has five tabs and safe-area spacing. |
| 47 | Profile redesign and remove View onboarding button | Implemented | Profile components/quick actions exist; repeat release review. |
| 48 | RevenueCat SDK and account-bound entitlement integration | Partial | SDK/configuration/purchase code exists. Live Android default offering currently returns zero packages. |
| 49 | Google Play monthly and annual subscriptions/paywall | Partial | Paywall and localized store-price loading exist; dashboard package mapping and actual store testing remain. |
| 50 | Purchase, restore, management, expiry and account-switch behavior | Partial | Code exists; Play purchase/restore/renewal/refund tests are not signed off. |
| 51 | Free versus premium limits | Implemented | Free: 3 routines and 7-day summaries. Plus: 50 routines, 30/90-day summaries and ad-free use. No cloud AI promise. |
| 52 | Banner ads for free users; none for paid users | Partial | Test banner confirmed on phone. User confirmed consent message publication; live serving/payment suppression still need release verification. |
| 53 | Interstitial ads at workout completion | Partial | Logic exists: from second distinct completed workout day, >=10-minute session, max one/day; actual display not yet signed off. |
| 54 | Optional rewarded ad for 30 minutes ad-free | Partial | Phone logs confirm reward state and paused banners. Production serving still needs checking. |
| 55 | Privacy, terms, deletion pages and store declarations | Partial | Published URLs configured; disclosures must match final behavior and Play declarations need final review. |
| 56 | Android 16 / API 36 target and existing app identity | Implemented | Native release configuration targets API 36 with original package. Validate final bundle too. |
| 57 | Latest signed Play AAB | Partial | Version code 13 prepared. Build interrupted before signed output; resumed build not yet verified. Older code-12 artifact is not proof of current changes. |
| 58 | Updated Play images and 18-second demo/onboarding video | Implemented | Screenshot ZIP, preview MP4 and onboarding video component exist. Final footage should match uploaded release. |
| 59 | Play title/description/keyword metadata | Partial | Store-listing material/checks exist; final live listing review remains. |
| 60 | Architecture, folder cleanup and component guide | Implemented | Feature-based source structure and component guide exist; unrelated user edits remain preserved. |
| 61 | Full security, offline, crash and device QA | Partial | Unit checks and selected phone checks exist; no claim that every production path is tested or perfectly secure. |
| 62 | AI spending limits, quotas and secure provider backend | Pending | No live provider; requested future starting budget around INR 1,000/month. Do not embed provider secrets in app. |
| 63 | CI/source backup and operational monitoring | Partial | GitHub/CI and diagnostics material exists; current CI success, backups, production crash reporting and alert ownership need verification. |
| 64 | Competitor architecture and visual workflow reports | Implemented | Planning/storyboard/report artifacts exist. Feature inspiration does not mean all competitor features are implemented. |

## RevenueCat / Play completion plan

Current read-only API check: HTTP 200, current offering `default`, Android `packages: []`. This is a live configuration blocker, not evidence that purchase code is missing.

1. RevenueCat > Product catalog > Offerings > default: attach the Google Play product/base-plan to Monthly (`$rc_monthly`) and Annual (`$rc_annual`). Both must unlock `coach_plus`. An offering linked only to Test Store products is insufficient for Android Play.
2. Verify the matching app package `com.gaurav19790.gymcoach`, service-account credential status, active Play base plans, country availability and actual prices. Do not invent prices.
3. Repeat public Android offerings check until both packages are returned. SDK also needs Google Play to resolve localized product details on-device.
4. Use a Play-installed build and a license tester. Test monthly and annual purchase, cancel payment, pending payment, restore after reinstall, account switch, management/cancellation, expiry and refund. Use Google's test payment method, not a real charge.
5. Confirm an active verified `coach_plus` entitlement removes banner, interstitial and rewarded-ad controls and unlocks Plus limits. Confirm expired membership reverts safely.
6. Existing `.foundation` package intentionally disables purchases; it cannot prove production Play billing works.
7. Firebase accounts currently verify RevenueCat SDK entitlement signatures. Older Supabase webhook instructions are legacy and must not be presented as the active Firebase deployment path. Server-side entitlement checks will be required before granting paid cloud AI/server resources.
8. Previously pasted secret RevenueCat API key should be revoked/rotated in the dashboard if it has not already been rotated; use only the public Android SDK key in mobile configuration.

## What is needed from the owner

- Access to the open RevenueCat/Play browser session, or help with package mapping if automation cannot connect.
- Actual subscription prices and existing product/base-plan identifiers if changes are needed; do not create duplicate products.
- A Play license tester account and acceptance of the testing-track opt-in. No passwords in chat.
- Help with real movement and production phone checks.
- AI provider and secure backend budget only when enabling optional cloud AI; currently keep AI off.

Release blocker order: offering mapping > Play billing tests > current signed AAB validation > release-app regression > production rollout. User reports the AdMob consent message is published; verify live serving rather than assuming publication has propagated.
