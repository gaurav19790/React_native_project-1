# GymCoach product and architecture

## Purpose and evidence

Build a clear fitness app for adults from beginner to advanced. Users can choose a goal, follow or build a workout, record actual sets and food, and review progress. The launch budget remains free-tier. Cloud AI remains disabled until provider access and a budget are approved.

This review covers ten relevant products. It is a representative comparison rather than an inventory of every fitness app. Official feature descriptions explain customer workflows. They do not establish a competitor's private code, model, infrastructure, cost or measured accuracy. Gym Lens observations come from the earlier authorized device review in GYM_LENS_FEATURE_REVIEW.md. GymCoach uses its own implementation and licensed exercise material.

## Competitor findings and implementation decisions

| Product and source | Documented workflow or earlier observation | GymCoach status and decision |
| --- | --- | --- |
| [Hevy](https://www.hevyapp.com/features/) | Routines, set logging, previous performance, notes, warm-ups, progress and social tools | Diary, previous sets, notes, warm-ups and kg/lb are implemented. Next add explicit workout sessions and per-exercise trends. Social tools are a later scope requiring consent and moderation. |
| [Strong](https://www.strong.app/) | Best sets, strength and body metrics, cross-device access and export | Best working sets, private sync, weigh-ins and export exist. Add clearer strength trends and more body measurements. |
| [Fitbod](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout) | Goals, equipment, experience, duration and history inform editable workouts | Goal/equipment/experience planning exists. History-based adaptation is a gap. Start with transparent rules and editable suggestions. |
| [Freeletics](https://help.freeletics.com/hc/en-us/articles/115004675229-Get-started-with-Freeletics-Training) | A training journey uses schedule and equipment, then responds to performance and feedback | Collect session feedback before claiming adaptive coaching. Keep recovery and substitution controls visible. |
| [MyFitnessPal](https://www.myfitnesspal.com/features/free-vs-premium) | Food and exercise diary, custom foods/meals/recipes, progressively richer nutrition tools | Manual calories/macros and recent meals exist. Recipes, reliable barcode lookup and meal planning need separate implementation and data rights review. |
| [Cronometer](https://cronometer.com/features/track-food.html) | Calories, macros and detailed nutrients with several entry methods | Focus launch on trustworthy manual macros and clear serving quantities. Broader nutrients need a suitable food data source with attribution and units. |
| [Cal AI](https://www.calai.app/) | Photo, barcode and text food entry with calorie/macro and progress views | Calorie/macro dashboard exists. Cloud photo estimation remains off. Previewing a photo must never imply calories were measured. |
| [Onform](https://onform.com/video-analysis-for-coaches/) | Import/capture, replay, slow motion, annotation and comparison for coaching | Local photo/video movement review exists experimentally for three movements. Replay, annotation and clip comparison remain gaps. Numeric practice comparison exists. |
| [Kemtai](https://kemtai.com/fitness/) | Vendor offers camera rep counting, movement feedback and coach dashboards | Local pose detection exists. A universal recognizer and validated counting model do not. Do not assume commercial SDK access fits the free budget. |
| Gym Lens, earlier installed-app review | Guided onboarding, exercise selection, scan entry, result cards, history and subscription flow | Own onboarding and 25-reference Form Studio exist. Full scan grading and 25-exercise recognition remain incomplete. Two references have explicitly limited coverage. |

A feature absent from a source above is not proof that the competitor lacks it. Vendor accuracy and outcome claims have not been independently tested.

## Framework and boundaries

The current app uses React Native 0.88, React 19, Expo 58, TypeScript and Expo Router. Native Firebase modules provide authentication, Firestore and optional diagnostics. RevenueCat connects Google Play subscriptions. Google Mobile Ads supplies banner, interstitial and rewarded ads. The existing native pose module uses MediaPipe for local body tracking. Zod validates restored records and user entries. Node tests and Playwright cover logic and browser workflows. GitHub Actions compiles the Android release, followed by local signing with the existing upload key.

```mermaid
flowchart TB
  UI[Expo Router and React Native screens] --> Auth[Account and session provider]
  UI --> State[One fitness store per signed-in account]
  State --> Cache[Encrypted native device cache]
  State --> Sync[Revision-aware sync and conflict handling]
  Sync --> DB[Private Firestore account documents]
  Auth --> FA[Firebase Authentication]
  UI --> Plan[Planner and exercise catalog]
  UI --> Diary[Workout and nutrition domains]
  UI --> Camera[Local camera pipeline]
  Camera --> Pose[MediaPipe pose model]
  Pose --> Movement[Movement recognition and repetition engines]
  Movement --> Review[User review before saving]
  Review --> State
  UI --> Entitlement[Membership provider]
  Entitlement --> RC[RevenueCat and Google Play]
  Entitlement --> AdGate[Free membership and consent gate]
  AdGate --> Ads[AdMob]
```

Provider code remains outside screens. Screens should render domain state and invoke validated commands. Camera frames and media stay outside the fitness store. Membership decisions come from verified store state, never an editable profile flag. If membership is unknown, ads remain paused.

## Customer workflows

```mermaid
flowchart LR
  Open[Open app] --> Session{Saved verified account?}
  Session -- No --> Login[Google or email sign-in]
  Login --> Profile{Onboarding complete?}
  Session -- Yes --> Profile
  Profile -- No --> Setup[Goal, equipment, experience and schedule]
  Setup --> Preview[Editable plan preview]
  Preview --> Home[Today]
  Profile -- Yes --> Home
  Home --> Workout[Plan or custom workout]
  Workout --> Log[Record sets, load, duration and notes]
  Log --> Save[Save locally and synchronize]
  Save --> Progress[History and progress]
  Home --> Food[Log meals and portions]
  Food --> Save
```

Use five bottom tabs, Today, Workout, Food, Progress and Profile. The Challenge tab is removed from navigation in the current source change. Buttons have clear labels and suitable touch targets. Android bottom insets must protect the navigation from system buttons. Dark mode is a separate palette-driven implementation with checks for text, input, keyboard, error and disabled-state contrast.

## Offline camera architecture

MediaPipe estimates body landmarks from images, video or a live camera. It does not itself output a gym exercise name or a trustworthy form score. See [Google Pose Landmarker documentation](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?hl=en).

```mermaid
flowchart TD
  Camera[User starts local camera] --> Frame[Resize and orient frame]
  Frame --> Pose[Pose inference on phone]
  Pose --> Visible{Required person and joints clear?}
  Visible -- No --> Pause[Pause and explain framing]
  Visible -- Yes --> Window[Normalized temporal landmark window]
  Window --> Classifier[Exercise classifier with unknown outcome]
  Classifier --> Confirm[Show detected movement for confirmation]
  Confirm --> Cycle[Movement-specific complete-cycle counter]
  Cycle --> Review[Review count and actual weight]
  Review --> Diary[Append one set and summary record]
```

The existing recognizer is a conservative heuristic for squat, push-up and curl. A trained broader classifier is future work. Before choosing one, verify its license, exercise classes, training provenance, mobile runtime support, model size and validation evidence. Training a model needs appropriately licensed labeled movement sequences. Split training and evaluation by participant, not by adjacent frames. Test unfamiliar movements, stationary users and occlusion as negative cases. Recognition must abstain when uncertain and must not silently change an exercise mid-set.

After recognition, count complete movement cycles. Define the cycle separately for each supported variation. Stop counting after tracking loss, backgrounding or camera changes until a new start position is established. A neutral movement counter can be considered, but it must label its output as repeated motion until exercise-specific validation exists. No model or heuristic can establish injury prevention from a single phone view.

Store reviewed rep count, duration, aggregate tracking data and source. Retain no raw frames, landmarks or selected media in the cloud by default. Physical count validation must compare against a human count and record false and missed reps across devices, lighting, viewpoints and body types. Synthetic tests alone do not validate exercise accuracy.

## Data model and migration

| Domain | Current storage | Next change |
| --- | --- | --- |
| Account | Firebase Auth and private accounts/{uid} metadata | Keep provider identities separate from fitness details. Preserve reauthentication for deletion. |
| Fitness state | accounts/{uid}/fitness/current with schema version, revision and bounded JSON payload | Preserve current users. Introduce a versioned migration before splitting documents. |
| Workout logs | One exercise record per local date, sets, kg storage, display unit, notes and effort mode | Add a workoutSessionId so two sessions on the same day can remain distinct. |
| Form practice | Latest 60 summary records | Keep technique scores unset until a justified assessment exists. |
| Food | Meal records and portions/macros | Add recipes and favorites with explicit serving units and data source. |
| Subscription | Verified recurring store entitlement | Confirm offering products, purchase, restore, cancellation and expiry. |
| Advertising | Consent eligibility and local frequency/reward ledger | Keep paid users ad-free and exclude active camera/logging screens. |

A mature workout schema should have sessions, exercise entries and sets. Sessions contain start/end times, status and optional feedback. Sets contain exercise reference, order, warm-up/working type, reps or seconds, canonical kg, optional effort and completion time. Preserve original historical values. Suggestions should not overwrite completed sets. For future Firestore splitting, use owner-scoped session/meal collections with security-rule tests and a reversible migration. The current 200,000-character snapshot limit must remain visible to users until that migration is complete.

## Feature delivery sequence

```mermaid
flowchart TD
  A[1. Verify current build and preserve account data] --> B[2. Clear navigation and readable forms]
  B --> C[3. Finish workout session lifecycle and history]
  C --> D[4. Add session feedback and editable progression suggestions]
  D --> E[5. Improve serving entry, recipes and nutrition data]
  E --> F[6. Validate broader offline recognition]
  F --> G[7. Add optional integrations and coaching tools]
  A --> H[Fix offering and publish approved legal pages]
  H --> I[Play purchase and paid ad-removal tests]
  C --> J[Verify signed API 36 update]
  I --> J
```

Each cycle should include the working UI, persisted domain data, meaningful regression checks, Android verification where relevant, and a concise release report. Paid provider features remain gated by the owner's provider and budget decisions. Social sharing, coach access, steps/GPS, wearables and cloud AI add new data and permission requirements and need dedicated cycles.

## Implementation progress after the first feature cycle

| Area | Implemented in GymCoach Test | Remaining work |
| --- | --- | --- |
| Workout diary | Start and finish separate sessions on the same date, record effort, reuse a previous set, review totals and compare the last eight entries in Progress. Older daily entries appear as quick logs. | Routine-specific comparisons, supersets, detailed body measurements and workout editing for earlier dates. |
| Planning | The set editor uses the last session’s effort and recorded reps in reserve to show optional guidance. Completed sets retain their original values. | Adapt the weekly plan to performance and recovery across multiple sessions. |
| Food | Favorites and recipes built from logged ingredients. A recipe stores nutrition per portion and ingredient descriptions. New logs scale by the selected portion count. | Barcode lookup, broader nutrient coverage, meal planning and photo estimates. |
| Camera | One automatic counter uses local joint angles. It locks onto the first joint that completes a cycle. Users can correct the count and select a catalog exercise when reviewing. Guided mode remains available. | Test with real movements, broaden exercise identification and validate technique feedback. Camera estimates can miss short movements or count unrelated motion. |
| Interface | Five tabs, safe-area spacing and stronger contrast for input text and placeholders. | Full dark theme and device contrast testing. |

Current session records use a stable ID, local date, start time, optional finish time and optional effort. A log is unique by date, workout session ID and exercise. Legacy logs have no session ID. Both camera and manual sets use the active session for the current local date. The account snapshot includes the new records and saved meals.

## Current release findings

### Workout and camera update

The workout screen now offers temporary exercise swaps by equipment, experience and muscle group. The change lasts until the app closes. Barbell sets include a kg/lb calculator that uses the available plate sizes, assumes enough matching pairs and rounds down to an achievable load.

The automatic counter waits for a steady starting position and shows when to return. Form Studio can save a photo angle or a video rep estimate with tracking coverage. Comparisons use the same exercise, side and medium. Only measurements sync. Actual movement accuracy still needs device testing.

### Earlier release checks

The workout diary, notes, warm-ups, kg/lb, previous performance, local practice history and three-movement media review are in source commit a406836. Its 100 unit tests, both GitHub quality checks and unsigned Android compilation passed. Physical exercise accuracy remains unverified. Latest navigation edits are newer source changes and require their own checked build.

Direct Play Console inspection showed production code 10 targets API 36. Open-testing code 4 targets API 31 and remains active. Address the older track and recheck Policy status. Code 11 compiled successfully from the earlier commit. Local signing failed because the original backup path was missing and the alternate keystore rejected the stored credentials. The new features require a fresh release build.

The live RevenueCat Android offering returned no packages. Monthly and annual purchases therefore cannot be declared ready. New GymCoach-specific legal pages are prepared locally and await publication approval. The current generic blog pages do not document the app adequately. Complete these concrete service gaps alongside product work.
