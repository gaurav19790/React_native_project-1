# Fitness competitor comparison and camera feature plan

This is a focused comparison of ten relevant products, not every fitness app. Findings come from official product/help/privacy pages and developer Play listings, not hands-on accuracy tests. Marketing claims do not establish measured accuracy. Availability can vary by version, platform and region; prices were not assessed.

| Product | Documented strength | Decision for GymCoach |
| --- | --- | --- |
| [Zing Coach](https://zingcoach.zendesk.com/hc/en-us/articles/15325755810332-Fitness-Test) | Camera motion tracking in guided bodyweight fitness tests | Explain positioning and tracking readiness before counting |
| [Freeletics](https://www.freeletics.com/en/pages/Privacy/) | Camera feedback for selected exercises; privacy policy describes local image processing | Support an explicit exercise list, avoid claiming universal form assessment |
| [Kemtai](https://kemtai.com/fitness/) | Vendor describes live corrections, automatic reps and on-device processing with ordinary cameras | Local pose inference, actionable cues, no camera video upload |
| [Tempo](https://support.tempo.fit/support/solutions/articles/151000154714-3d-tempo-vision-form-feedback) | Integrated form feedback and rep counting for supported exercises in its equipment ecosystem | Show supported movement and camera requirements instead of implying every phone/exercise is equal |
| [Onform](https://onform.com/video-analysis-for-coaches/) | Slow motion, annotations and side-by-side coaching review; specialist analysis | Keep observed cues separate from clinical or complete technique judgments |
| [Push Up Buddy](https://play.google.com/store/apps/details?id=com.kudlsoftwork.pushupassistant) | Developer describes hands-free push-up counting and local processing | Give push-ups a direct entry point and a large count |
| [KINETIC](https://play.google.com/store/apps/details?id=com.lencoder.sport.ai) | Developer advertises camera counters for several bodyweight exercises | Expand exercise by exercise only after engine and device validation |
| [Hevy](https://www.hevyapp.com/features/) | Workout logging, progress tracking and social features | Reviewed camera counts must append to existing set history |
| [Fitbod](https://fitbod.me/) | Personalized strength workouts based on goals, equipment and logged history | Preserve editable plans and manual logging alongside camera features |
| [Cal AI](https://www.calai.app/) | Photo-based calorie tracking | Nutrition is a separate workflow; paid cloud photo AI remains off under the current budget |

A feature omitted above is not proof that a competitor lacks it. GymCoach is not yet proven more accurate or better than these products.

## Baseline at the start of this cycle

GymCoach already has local native pose detection, squat/push-up cycle heuristics, framing/confidence checks, a push-up hip-line cue, and two exercise reference pictures. There is no dedicated counter workflow or reviewed counter-to-history saving yet. Live camera startup was confirmed on Android; movement accuracy was not validated. Cloud AI is disabled. Production core mode intentionally hides camera features.

## Implementation sequence

1. Share one lifecycle-safe camera session between form guidance and counting.
2. Add dedicated Push-up counter and Exercise rep counter entries under Workout.
3. Support standard push-ups, bodyweight squats and experimental single-side biceps curls. Select the visible side. No arbitrary catalog movement is auto-counted.
4. Show a large count, current phase and honest tracking/correction states. Pause on background, poor visibility and stale frames. Reacquire the start position after interruption.
5. End a set before review. Let users correct missed/extra reps and enter actual external load; append one reviewed set to today's exercise history. Never mark an entire workout complete automatically.
6. Hide disabled cloud-photo upsells on the form page. Keep on-device inference available without a paid provider.
7. Test full/partial cycles, jitter, confidence loss, frame gaps, session reset, validation and history appending. Test desktop/mobile web workflows without pretending the web has live pose inference.
8. Validate native previews and real movement counts on the connected phone. Compare counted versus manually observed reps under good/bad framing, both sides and lighting; collect misses/false counts. Obtain qualified technique review before broad release claims.
9. Release to Play internal testing first; retain core release gating until native acceptance passes.

```mermaid
flowchart TD
  A[Workout] --> B{Choose tool}
  B --> C[Check my form]
  B --> D[Push-up counter]
  B --> E[Exercise rep counter]
  C --> P[Reference guide and live bounded form cues]
  P --> Q[Pause or reset practice]
  D --> F[Choose movement and visible side]
  E --> F
  F --> G[Read setup and grant camera access on tap]
  G --> H[On-device pose model]
  H --> I{Fresh and clear joints?}
  I -- No --> J[Pause counting and clear old cues]
  J --> H
  I -- Yes --> K[Track full movement cycle and bounded cues]
  K --> H
  K --> L[Finish set and stop camera]
  L --> M[Review count and actual load]
  M --> N[Append set to existing workout history]
  N --> O[Existing local save and account sync]
```

## Launch boundaries

No continuous video is recorded or uploaded by these camera tools. Only reviewed numeric workout data is saved through the existing store. Counts are estimates, not proof of correct form. A single camera cannot assess all joints, loading, pain or injury risk. Modified ranges and movement variants can miss thresholds. Curl support starts experimental; it does not assess load suitability or shoulder movement. No validated accuracy percentage is advertised. No banner/interstitial should appear over an active counter. Existing free/paid advertising rules continue outside camera tools.


## Physical-device acceptance checklist

Use an isolated staging build and a disposable staging account. Do not use live purchases or live ads. A person must perform the movement; scripted/synthetic joints are not ground truth.

| Scenario | Expected behavior | Status |
| --- | --- | --- |
| Open counter before granting camera access | No permission request until Start live camera | Pending new native build |
| Deny camera, then review manually | No crash; reviewed set remains usable | Pending new native build |
| 5 controlled standard push-ups, side view, both sides | Compare the displayed count with a human's count; record misses/extra counts | Pending observed repetitions |
| 5 bodyweight squats, both sides | Same count comparison within comfortable movement range | Pending observed repetitions |
| 5 unloaded curl rehearsals, selected side | Count that arm only; no claim about the other arm | Pending; experimental |
| Hide required joints / leave frame | Clear positives, suspend counting, require a new start pose | Engine tests pass; device pending |
| Pause halfway, resume, then return | Do not complete the interrupted repetition | Engine tests pass; device pending |
| Home/lock/unlock or switch camera | Stop tracking; no hidden counting or automatic restart | Device pending |
| Review 12 reps, save once, start next set, save 8 | One exercise log containing two sets: 12 and 8 | Desktop/mobile browsers passed; device pending |
| Repeated Save taps | One added set per review | Browser lock verified; device pending |
| Existing ten sets / changed date / malformed number | Explain the issue and preserve previous logs | Unit tests pass |
| Free vs paid with active camera | No banner or interstitial over counter; normal ad rules resume after closing | Gate code implemented; native ad verification pending |

Do not advertise a measured accuracy percentage until representative observed sessions across devices, body sizes, lighting and supported variants have been evaluated. Investigate every false count during stationary, partial or occluded movement before widening rollout. If comfortable range is not captured, offer manual correction rather than encouraging extra depth or load.


## Completed source verification

- TypeScript and lint passed; 77 unit tests passed.
- Eight full-preview browser executions passed across desktop/mobile, plus four core-release checks (12 executions, not 12 distinct journeys).
- Final Android and iOS Hermes JavaScript exports passed. No iOS native compile/device test was performed.
- Repository secret scan, free-tier foundation guards and Play metadata validation passed.
- Code committed and pushed to the existing review branch. A new isolated Android APK is being prepared; no Play release has been submitted.
- Native movement/count accuracy, actual live-preview overlay behavior and native ad suppression remain pending. Camera features stay outside the first core production release until acceptance passes.
