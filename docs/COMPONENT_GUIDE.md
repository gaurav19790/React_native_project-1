# GymCoach component guide

[Project overview](../README.md) / [Source](../src/) / [Tests](../tests/)

Use this guide to find the file behind a screen, understand which part handles the rules and follow a change through to saved data. Each filename opens its source.

## Find a change

| Change | Start here | Follow through |
| --- | --- | --- |
| Move the avatar below today's targets | [Today screen](../src/features/home/today-screen.tsx) | [Body regions](../src/features/home/ui/muscle-picker.tsx) and [artwork](../assets/muscle-guide.png) |
| Change onboarding questions or goal weight | [Onboarding](../src/features/onboarding/ui/personal-onboarding.tsx) | [Validation](../src/features/profile/profile.ts) and [goal choices](../src/features/profile/fitness-goals.ts) |
| Change the suggested exercises | [Planner](../src/features/workouts/planner.ts) | [Workout screen](../src/features/workouts/workout-screen.tsx) and [catalog](../src/data/exercises.json) |
| Edit what a lifter records for a set | [Set editor](../src/features/workouts/ui/working-set-log.tsx) | [Training log](../src/features/workouts/training-log.ts) and [diary](../src/features/workouts/ui/workout-diary.tsx) |
| Investigate missed camera reps | [Pose session](../src/features/form-tracking/use-pose-session.ts) | [Automatic counter](../src/features/form-tracking/automatic-counter.ts) and [form rules](../src/features/form-tracking/form-analysis.ts) |
| Change meal cards, calorie totals or recipes | [Nutrition tracker](../src/features/nutrition/ui/nutrition-tracker.tsx) | [Nutrition calculations](../src/features/nutrition/nutrition.ts) |
| Change dark mode or bottom navigation | [Theme](../src/shared/ui/theme.ts) | [Tab styles](../src/shared/ui/tab-styles.ts) and [navigation](../src/navigation/main-tabs.tsx) |
| Change what Plus unlocks or when ads appear | [Free and Plus rules](../src/features/membership/feature-access.ts) | [Ad eligibility](../src/features/ads/ads-policy.ts) |
| Investigate missing data after reopening | [Session provider](../src/features/account/firebase-session-provider.tsx) | [Account-specific store](../src/state/use-fitness-store.ts) and [recovery](../src/state/state-recovery.ts) |

## How the app opens

```mermaid
flowchart TD
  A[App startup] --> B[Restore session]
  B --> C{Signed in?}
  C -- No --> D[Welcome and login]
  D --> B
  C -- Yes --> E[Load this account's fitness records]
  E --> F{Onboarding complete?}
  F -- No --> G[Personal details and goals]
  G --> H[Main tabs]
  F -- Yes --> H
  H --> I[Today]
  H --> J[Workout]
  H --> K[Food]
  H --> L[Progress]
  H --> M[Profile]
  I --> N[Muscle picker]
  N --> J
  J --> O[Set log or Form Studio]
  O --> P[Review and save]
  P --> Q[Device storage and configured sync]
```

The diagram shows the customer flow. The staging web preview can be configured separately. Challenge opens from Today. It does not occupy a sixth tab.

## Reading the folders

- **[app](../src/app/)** holds Expo Router entry points. **[navigation](../src/navigation/)** connects the tabs and shared dialogs. The active tab can change without losing shared drafts.
- **[features](../src/features/)** groups code by user task. Start with the screen, open its `ui/` folder for individual controls, then read neighboring TypeScript files for calculations or policies.
- **[state](../src/state/)** owns fitness records across screens. **[services](../src/services/)** connects device storage, network and backend SDKs. **[data](../src/data/)** holds initial values and catalogs.
- **[shared](../src/shared/)** contains reusable controls and formatting. **[config](../src/config/)** decides which capabilities a build can expose.
- A file ending in `.native.ts` or `.native.tsx` is the mobile implementation. Its plain sibling can serve the browser or provide a fallback. Import the base name so Metro chooses the right one.

## Follow one saved set

1. The user selects an exercise on **Workout**. Navigation opens the set editor for that exercise and day.
2. The editor collects the load, repetitions or duration. Training log and session helpers associate the set with the right exercise and session.
3. The save operation updates the current account's store. Local persistence and cloud synchronization have separate error and recovery paths.
4. The diary shows the saved entry. Progress reads the history for trends. If the entry appears in the diary but a chart looks wrong, inspect the chart's date range and filtering first.

## File index

[Routes](#routes) · [Account](#account) · [Onboarding](#onboarding) · [Home](#home) · [Workouts](#workouts) · [Form tracking](#form-tracking) · [Nutrition](#nutrition) · [Progress](#progress) · [Profile](#profile) · [Membership](#membership) · [Ads](#ads) · [State](#state) · [Services](#services) · [Shared UI](#shared-ui) · [Configuration](#configuration) · [Data](#data) · [Verification](#verification)

### Routes

| File | Responsibility |
| --- | --- |
| [app/_layout.tsx](../src/app/_layout.tsx) | Starts appearance, session, membership, ads and fitness providers. Sets safe areas and the route stack. |
| [app/index.tsx](../src/app/index.tsx) | Displays loading, sign-in or the signed-in app. Resets the tab tree when the account changes. |
| [app/auth/callback.tsx](../src/app/auth/callback.tsx) | Handles the return to the app after a supported authentication redirect. |
| [app/form-checker.tsx](../src/app/form-checker.tsx) | Checks release access before opening the form coach. |
| [app/form-studio.tsx](../src/app/form-studio.tsx) | Checks release access before opening the exercise and history studio. |
| [main-tabs.tsx](../src/navigation/main-tabs.tsx) | Shows onboarding when needed and owns the tab bar, dialogs, safe spacing and screen selection. |
| [use-main-tabs.ts](../src/navigation/use-main-tabs.ts) | Connects tab data and actions. Keeps the selected day, workout, filters and profile edits across tab changes. |

### Account

| File | Responsibility |
| --- | --- |
| [ui/auth-screen.tsx](../src/features/account/ui/auth-screen.tsx) | Selects Firebase or the earlier Supabase sign-in flow. |
| [ui/firebase-auth-screen.tsx](../src/features/account/ui/firebase-auth-screen.tsx) | Displays Google and email sign-in, registration, password reset, verification and errors. |
| [ui/account-panel.tsx](../src/features/account/ui/account-panel.tsx) | Selects account settings for the active backend and supports the earlier account flow. |
| [ui/firebase-account-panel.tsx](../src/features/account/ui/firebase-account-panel.tsx) | Provides Firebase account controls, identity checks and deletion actions. |
| [ui/new-account-import.tsx](../src/features/account/ui/new-account-import.tsx) | Offers existing local fitness data to a new account when eligible. |
| [account-mode.ts](../src/features/account/account-mode.ts) | Chooses the account backend using build settings and staging flags. |
| [account-auth.ts](../src/features/account/account-auth.ts) · [account-auth.native.ts](../src/features/account/account-auth.native.ts) | Calls the web or native Firebase SDK for email, Google, session and account actions. |
| [account-context.ts](../src/features/account/account-context.ts) · [account-types.ts](../src/features/account/account-types.ts) | Define the account context and the user and session data shared by consumers. |
| [account-profile.ts](../src/features/account/account-profile.ts) | Prefills a blank profile name from the signed-in identity without overwriting saved details. |
| [account-deletion.ts](../src/features/account/account-deletion.ts) | Coordinates account and fitness data removal. |
| [session-provider.tsx](../src/features/account/session-provider.tsx) | Chooses a session provider, exposes session state and handles the older backend. |
| [firebase-session-provider.tsx](../src/features/account/firebase-session-provider.tsx) | Observes Firebase authentication changes and restores the active account. |
| [session-policy.ts](../src/features/account/session-policy.ts) · [session-refresh.ts](../src/features/account/session-refresh.ts) | Decide when a session is invalid and coordinate refresh attempts. |
| [auth-service.ts](../src/features/account/auth-service.ts) · [auth-callback.ts](../src/features/account/auth-callback.ts) | Start the earlier sign-in redirect and process the returned authentication data. |

### Onboarding

| File | Responsibility |
| --- | --- |
| [ui/welcome-screen.tsx](../src/features/onboarding/ui/welcome-screen.tsx) | Shows the introductory tour and routes people to registration or login. |
| [ui/personal-onboarding.tsx](../src/features/onboarding/ui/personal-onboarding.tsx) | Collects profile details, physical goals, training preferences and schedule for the first plan. |

### Home

| File | Responsibility |
| --- | --- |
| [today-screen.tsx](../src/features/home/today-screen.tsx) | Displays daily targets, training shortcuts, weekly activity and links to other screens. |
| [ui/muscle-picker.tsx](../src/features/home/ui/muscle-picker.tsx) | Handles the tappable body illustration and sends a muscle selection to the workout list. |
| [ui/coach-panel.tsx](../src/features/home/ui/coach-panel.tsx) | Shows coaching prompts and handles requests when that capability is available. |
| [challenge-screen.tsx](../src/features/home/challenge-screen.tsx) | Shows challenge progress, daily tasks and check-ins. |

### Workouts

| File | Responsibility |
| --- | --- |
| [workout-screen.tsx](../src/features/workouts/workout-screen.tsx) | Presents the selected day's training plan and opens the relevant exercise actions. |
| [planner.ts](../src/features/workouts/planner.ts) | Builds workout suggestions using profile, schedule, available equipment and training preferences. |
| [exercises.ts](../src/features/workouts/exercises.ts) | Finds, filters and matches catalog exercises and their image references. |
| [ui/exercise-picker.tsx](../src/features/workouts/ui/exercise-picker.tsx) | Searchable selector reused by workout and form screens. |
| [ui/exercise-detail.tsx](../src/features/workouts/ui/exercise-detail.tsx) | Shows an exercise's reference images and instructions. |
| [ui/workout-builder.tsx](../src/features/workouts/ui/workout-builder.tsx) | Creates and edits personal routines with chosen exercises and targets. |
| [ui/working-set-log.tsx](../src/features/workouts/ui/working-set-log.tsx) | Edits sets, reps, duration and load for the selected exercise. |
| [training-log.ts](../src/features/workouts/training-log.ts) | Validates and organizes set records, previous performances and training history. |
| [workout-session.ts](../src/features/workouts/workout-session.ts) | Separates sessions on the same date, tracks start and finish, and stores effort feedback. |
| [ui/workout-diary.tsx](../src/features/workouts/ui/workout-diary.tsx) | Browses past training and opens individual records for changes. |
| [ui/plate-calculator.tsx](../src/features/workouts/ui/plate-calculator.tsx) · [plate-calculator.ts](../src/features/workouts/plate-calculator.ts) | The dialog fills a selected set. The helper calculates plates for the requested barbell load. |
| [ui/rest-timer.tsx](../src/features/workouts/ui/rest-timer.tsx) · [rest-timer.ts](../src/features/workouts/rest-timer.ts) | The controls start and stop rest. The timer logic reconciles elapsed time after backgrounding. |

### Form tracking

| File | Responsibility |
| --- | --- |
| [ui/form-studio.tsx](../src/features/form-tracking/ui/form-studio.tsx) | Shows the exercise grid, saved reviews, comparisons and deletion controls. |
| [form-catalog.ts](../src/features/form-tracking/form-catalog.ts) | Maps the 25 guide entries to exercise references and coaching cues. |
| [ui/form-coach-screen.tsx](../src/features/form-tracking/ui/form-coach-screen.tsx) | Connects exercise selection, guidance, live input, review and saved results. |
| [ui/live-pose-panel.tsx](../src/features/form-tracking/ui/live-pose-panel.tsx) · [ui/live-pose-panel.native.tsx](../src/features/form-tracking/ui/live-pose-panel.native.tsx) | Displays native camera tracking or the browser fallback. |
| [live-pose-types.ts](../src/features/form-tracking/live-pose-types.ts) · [pose-errors.ts](../src/features/form-tracking/pose-errors.ts) | Define camera data and translate capture problems into feedback. |
| [use-pose-session.ts](../src/features/form-tracking/use-pose-session.ts) | Coordinates tracking state, samples, feedback and resets during a set. |
| [automatic-counter.ts](../src/features/form-tracking/automatic-counter.ts) | Detects repeated movement cycles from visible joints and handles tracking interruptions. |
| [movement-recognition.ts](../src/features/form-tracking/movement-recognition.ts) | Uses joint motion to suggest a supported movement. Suggestions cover squat, push-up and biceps curl. |
| [form-analysis.ts](../src/features/form-tracking/form-analysis.ts) | Checks joint positions and movement phases for exercise-specific form feedback. |
| [ui/media-review.tsx](../src/features/form-tracking/ui/media-review.tsx) · [ui/media-review.native.tsx](../src/features/form-tracking/ui/media-review.native.tsx) · [media-review.ts](../src/features/form-tracking/media-review.ts) | Connects the platform media review UI to photo measurements and short video sampling. |
| [ui/rep-counter.tsx](../src/features/form-tracking/ui/rep-counter.tsx) · [rep-counter.ts](../src/features/form-tracking/rep-counter.ts) | The counter UI supports reviewing a set. Its helper validates and converts counts to training entries. |
| [use-counter-save.ts](../src/features/form-tracking/use-counter-save.ts) | Connects the reviewed count to the workout save operation. |
| [form-history.ts](../src/features/form-tracking/form-history.ts) | Validates saved form reviews and prepares comparison data. |

### Nutrition

| File | Responsibility |
| --- | --- |
| [food-screen.tsx](../src/features/nutrition/food-screen.tsx) | Connects the Food tab to the day's diary, goals and save actions. |
| [ui/nutrition-tracker.tsx](../src/features/nutrition/ui/nutrition-tracker.tsx) | Shows calories, macros, meals, manual entry and available scan controls. |
| [ui/saved-meals.tsx](../src/features/nutrition/ui/saved-meals.tsx) | Manages reusable recipes and servings. |
| [nutrition.ts](../src/features/nutrition/nutrition.ts) | Validates nutrition entries and calculates food quantities and portions. |

### Progress

| File | Responsibility |
| --- | --- |
| [progress-screen.tsx](../src/features/progress/progress-screen.tsx) | Combines progress summaries, body metrics and access to workout history. |
| [ui/progress-insights.tsx](../src/features/progress/ui/progress-insights.tsx) | Displays trends for the chosen reporting period and available membership range. |
| [ui/exercise-trends.tsx](../src/features/progress/ui/exercise-trends.tsx) | Compares past performance for an individual exercise. |

### Profile

| File | Responsibility |
| --- | --- |
| [profile-screen.tsx](../src/features/profile/profile-screen.tsx) | Organizes personal details, preferences, appearance and account controls. |
| [ui/profile-overview.tsx](../src/features/profile/ui/profile-overview.tsx) | Summarizes the current profile and training targets. |
| [ui/profile-quick-actions.tsx](../src/features/profile/ui/profile-quick-actions.tsx) | Provides sign-out and account-switching shortcuts. |
| [profile.ts](../src/features/profile/profile.ts) | Validates profile inputs and calculates age from the selected birth date. |
| [fitness-goals.ts](../src/features/profile/fitness-goals.ts) | Defines physique goals and the guidance associated with each goal. |

### Membership

| File | Responsibility |
| --- | --- |
| [ui/membership-offer.tsx](../src/features/membership/ui/membership-offer.tsx) | Displays Plus benefits, store offers, purchase and restore controls. |
| [membership-provider.tsx](../src/features/membership/membership-provider.tsx) | Shares current membership and refreshes purchase information across screens. |
| [membership.ts](../src/features/membership/membership.ts) | Interprets membership records and expiration dates. |
| [feature-access.ts](../src/features/membership/feature-access.ts) | Sets routine limits and reporting windows. Free allows 3 routines and 7 days. Plus allows 50 routines and 7, 30 or 90 days. |
| [pricing.ts](../src/features/membership/pricing.ts) | Formats offer pricing and billing information. |
| [revenuecat-config.ts](../src/features/membership/revenuecat-config.ts) | Chooses RevenueCat configuration for the platform and build. |
| [store-billing.ts](../src/features/membership/store-billing.ts) · [store-billing.native.ts](../src/features/membership/store-billing.native.ts) · [store-billing-types.ts](../src/features/membership/store-billing-types.ts) | Connects billing operations to the native store and defines the shared interface and fallback. |
| [store-entitlement.ts](../src/features/membership/store-entitlement.ts) | Interprets the store entitlement used to grant paid access. |

### Ads

| File | Responsibility |
| --- | --- |
| [ads.tsx](../src/features/ads/ads.tsx) · [ads.native.tsx](../src/features/ads/ads.native.tsx) | Implements native AdMob banners, interstitials and rewarded ads. The web implementation supplies the fallback. |
| [ads-context.ts](../src/features/ads/ads-context.ts) | Shares ad state and actions with screens. |
| [ads-policy.ts](../src/features/ads/ads-policy.ts) | Checks eligibility, test ads, frequency limits and the 30-minute ad-free reward. |
| [rewarded-ad.ts](../src/features/ads/rewarded-ad.ts) | Handles loading, earning a reward, closing, timeouts and listener cleanup. |

### State

| File | Responsibility |
| --- | --- |
| [fitness-data-provider.tsx](../src/state/fitness-data-provider.tsx) · [fitness-context.ts](../src/state/fitness-context.ts) | Bind the signed-in user to a store and provide access to it from screens. |
| [use-fitness-store.ts](../src/state/use-fitness-store.ts) | Loads, updates and persists fitness records for the selected user. |
| [diary-save.ts](../src/state/diary-save.ts) | Wraps diary updates and handles cases where saving is unavailable. |
| [state-recovery.ts](../src/state/state-recovery.ts) | Restores valid records from stored data and handles incomplete or damaged values. |
| [cloud-fitness.ts](../src/state/cloud-fitness.ts) | Dispatches account reads and writes to the configured cloud backend. |
| [fitness-sync.ts](../src/state/fitness-sync.ts) | Coordinates local changes and cloud revisions, including conflict handling. |
| [fitness-connection.ts](../src/state/fitness-connection.ts) | Guards reads and transactions when the test connection is switched offline. |
| [export-fitness.ts](../src/state/export-fitness.ts) | Exports the current user's fitness data as JSON through a download or share action. |

### Services

| File | Responsibility |
| --- | --- |
| [firebase-client.ts](../src/services/firebase/firebase-client.ts) · [firebase-client.native.ts](../src/services/firebase/firebase-client.native.ts) | Initializes the appropriate native or web Firebase client. |
| [firebase-fitness.ts](../src/services/firebase/firebase-fitness.ts) · [firebase-fitness.native.ts](../src/services/firebase/firebase-fitness.native.ts) | Adapts Firestore reads, transactions and network controls for each platform. |
| [firebase-fitness-service.ts](../src/services/firebase/firebase-fitness-service.ts) | Implements the shared account-level database operations. |
| [firebase-fitness-model.ts](../src/services/firebase/firebase-fitness-model.ts) | Defines how stored fitness records and revisions map to application data. |
| [firebase-errors.ts](../src/services/firebase/firebase-errors.ts) | Converts backend errors into messages users can act on. |
| [app-integrity.ts](../src/services/firebase/app-integrity.ts) · [app-integrity.native.ts](../src/services/firebase/app-integrity.native.ts) | Connects mobile app integrity checks with the corresponding platform fallback. |
| [firebase-foundation.ts](../src/services/firebase/firebase-foundation.ts) · [firebase-foundation.native.ts](../src/services/firebase/firebase-foundation.native.ts) | Supports checks of the staging Firebase connection. |
| [device-storage.ts](../src/services/storage/device-storage.ts) · [device-storage.native.ts](../src/services/storage/device-storage.native.ts) · [encrypted-storage.ts](../src/services/storage/encrypted-storage.ts) | Select device storage per platform and handle encrypted persistence on supported devices. |
| [network.ts](../src/services/network.ts) | Limits how long supported network requests can wait. |
| [supabase.ts](../src/services/supabase.ts) | Keeps the client used by the earlier account and cloud service paths. |
| [diagnostics-initializer.tsx](../src/services/diagnostics/diagnostics-initializer.tsx) · [diagnostics.ts](../src/services/diagnostics/diagnostics.ts) · [diagnostics.native.ts](../src/services/diagnostics/diagnostics.native.ts) | Apply the saved diagnostics preference and initialize available crash reporting services. |
| [diagnostics-control.tsx](../src/services/diagnostics/diagnostics-control.tsx) | Displays diagnostics preferences and eligible staging crash tests. |
| [firebase-foundation-probe.tsx](../src/services/diagnostics/firebase-foundation-probe.tsx) | Runs the optional staging connection check on startup. |
| [staging-test-controls.tsx](../src/services/diagnostics/staging-test-controls.tsx) | Exposes testing controls only in eligible staging builds. |

### Shared UI

| File | Responsibility |
| --- | --- |
| [ui/theme.ts](../src/shared/ui/theme.ts) · [ui/appearance.tsx](../src/shared/ui/appearance.tsx) | Provide the light and dark palettes and save the user's system or explicit appearance choice. |
| [ui/tab-styles.ts](../src/shared/ui/tab-styles.ts) · [ui/tab-elements.tsx](../src/shared/ui/tab-elements.tsx) | Share tab layouts, buttons, cards, metrics, headers and progress bars. |
| [ui/birth-date-picker.tsx](../src/shared/ui/birth-date-picker.tsx) | Calendar used by onboarding and profile editing. |
| [ui/photo-input.tsx](../src/shared/ui/photo-input.tsx) · [photo.ts](../src/shared/photo.ts) | Handle camera or gallery selection, permission checks and image preparation. |
| [ui/report-ai.tsx](../src/shared/ui/report-ai.tsx) | Lets users report a problem with generated feedback. |
| [use-policy-links.ts](../src/shared/use-policy-links.ts) | Connects privacy and terms controls to the configured links. |
| [format.ts](../src/shared/format.ts) | Formats local dates, handles date shifts and prepares numbers for display. |

### Configuration

| File | Responsibility |
| --- | --- |
| [release-features.ts](../src/config/release-features.ts) · [release-policy.ts](../src/config/release-policy.ts) | Decide whether ads, purchases and form guidance are exposed by the selected build. |
| [foundation-mode.ts](../src/config/foundation-mode.ts) · [foundation-policy.ts](../src/config/foundation-policy.ts) | Interpret environment settings and restrict staging tools to the intended project. |
| [local-preview.ts](../src/config/local-preview.ts) · [preview-policy.ts](../src/config/preview-policy.ts) | Limit local preview access to explicitly enabled staging web builds. |
| [staging-test-controls.ts](../src/config/staging-test-controls.ts) | Resolves the staging-only testing switch. |
| [capabilities.ts](../src/config/capabilities.ts) | Reports whether optional AI features are available and supplies disabled-state copy. |
| [support.ts](../src/config/support.ts) | Provides public support contact details and links. |

### Data

| File | Responsibility |
| --- | --- |
| [default-profile.ts](../src/data/default-profile.ts) | Defines initial state, profile values, local date keys and nutrition targets. |
| [exercises.json](../src/data/exercises.json) · [exercise-source.json](../src/data/exercise-source.json) | Store exercise records and their source attribution. |
| [fitness-plans.json](../src/data/fitness-plans.json) | Contains bundled training plan data. |
| [foods.json](../src/data/foods.json) | Provides the built-in food catalog. |
| [admob.json](../src/data/admob.json) | Contains public ad identifiers used by the build and ads configuration. |

## Files outside the app

| Location | What belongs here |
| --- | --- |
| [app.config.js](../app.config.js), [app.json](../app.json), [eas.json](../eas.json) | Build configuration, package identity and release profiles. Keep these at the project root. |
| [plugins](../plugins/) | Native build changes for consent, private storage and RevenueCat. |
| [assets](../assets/) and [public](../public/) | Images, branding and files served by the web export. |
| [firebase](../firebase/) and [supabase](../supabase/) | Backend rules, configuration, tests and earlier backend code. Both have references in this project. |
| [scripts](../scripts/) | Catalog generation, local web serving, Firebase checks, secret scanning, listing validation and Android bundle verification. |
| [store/google-play](../store/google-play/) | Store metadata and publishing material. |
| [setup](setup/), [product](product/), [planning](planning/), [history](history/) | Setup instructions, feature notes, research and historical records. Use this guide for current source paths. |
| `artifacts/` on the build PC | Existing production AAB, universal APK, verification report and Play Store screenshots. `history/` preserves prior builds, logs, reports, screenshots and helper scripts. `qa/` holds current test output. |
| `docs/reference-local/` on the build PC | The original onboarding PDF, spreadsheet and MCP planning PDF. Kept out of source control. |

## Verification

Run `npm run check` for TypeScript, lint and the [unit tests](../tests/unit/). The [browser tests](../tests/e2e/) use desktop and mobile viewport sizes. [Fixtures](../tests/fixtures/) supply test inputs. The [Playwright config](../playwright.config.ts) can start a development server or serve a prepared export through [serve-export.mjs](../scripts/serve-export.mjs).

For a local browser run, use the staging Firebase configuration, test ads and disabled cloud AI. Use a separate export folder for each row. Set the same environment for export and Playwright because the release switches are embedded in the bundle.

| Staging web configuration | Release mode | Local preview | Browser checks |
| --- | --- | --- | --- |
| Full preview | `full` | `true` | `npm run test:e2e` |
| Core release behavior | `core` | `true` | `npm run test:e2e -- core-release.spec.ts` |
| Customer access | `full` | `false` | `npm run test:e2e -- customer-access.spec.ts` |

The corresponding environment variables are `EXPO_PUBLIC_RELEASE_MODE` and `EXPO_PUBLIC_LOCAL_PREVIEW`. Set `E2E_EXPORT_DIR` to the prepared folder for a static run. For native module resolution, run `npm run build:native-bundles`. Device camera accuracy, real purchases and signed packages require separate checks.

## Keeping the structure clear

Add a screen under the feature that owns it. Keep its smaller controls in the same feature's `ui/` directory and calculations alongside the screen. Move a control to [shared UI](../src/shared/ui/) when multiple features use it. Keep only routes under [app](../src/app/). Update this index when adding or renaming a module.

[Back to the file index](#file-index) · [Return to the project overview](../README.md)
