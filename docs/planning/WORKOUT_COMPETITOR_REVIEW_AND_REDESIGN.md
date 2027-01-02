# Workout planning review and proposed redesign

Implementation update: Hevy's reusable-routine and logging approach is now the primary reference. The first source cycle adds muscle selection, in-place routine editing and persistent logging layout choice. See [implementation and validation status](../history/ROUTINES_AND_LOGGING_CYCLE.md). Named splits and the complete scheduling redesign below remain pending; earlier statements about this being a proposal describe the review stage.

Prepared from official product/help pages and the current GymCoach source. These are documented public workflows, not a hands-on audit of every competitor version. Their proprietary algorithms and private source code were not accessed. Published screenshots can differ by platform or release. The proposed GymCoach screens are original design sketches, not competitor screenshots or implemented changes.

## Recommendation

Following the owner's answers, put **muscle-group selection first**: Back, Chest, Shoulders, Biceps, Triceps, Legs and Core. Below it, show the onboarding-based recommendation and a clearly named selected session, compact exercise preview and one Start/Resume button. Keep **My plan** and **Library** as secondary destinations. Put guides, substitutions, form checking and counters inside the relevant exercise rather than repeating them across the main screen.

Offer a recommended editable program for beginners and manual program control for experienced users. Preserve a stable program between sessions; do not generate random exercises each time the screen opens. This report proposes the design; no workout-screen changes were made in this review.

## What competitors do

| Product | How exercise selection works | Workout experience | Decision for GymCoach |
| --- | --- | --- | --- |
| Fitbod | Uses goal, experience, equipment, split, duration and logged performance; users can replace exercises and change preferences. | Recommended session → exercise prescription → performance log → later recommendations. | Separate exercise selection from load progression; explain substitutions and let users edit. |
| Hevy | Users build reusable routines or start an empty session; muscle/equipment filters help select exercises. Previous performance can prefill editable entries. | Routine → compact set table → completion/rest → saved history. | Keep logging fast, with previous values visible and editable. |
| Boostcamp | Users follow a program or build one; program discovery includes goal, level and schedule. | Program/week/day → prescribed session → sets/reps/load → progress. | Show an understandable multi-week program, not only weekday chips. |
| Freeletics | Goal/modality journey plus training days, equipment and running preferences; performance and feedback influence later sessions. | Coach session → training → feedback → adaptation. | Add a short post-session difficulty/time feedback loop. |

These products represent different approaches; a manual tracker is not inherently worse than an automated coach. A calorie app such as Cal AI is not the main reference for workout programming. Gym Lens remains relevant to camera workflows, but no new hands-on Gym Lens inspection was performed during this review.

Sources: [Fitbod planning](https://help.fitbod.me/hc/en-us/articles/360004429814-How-Fitbod-Creates-Your-Workout), [Hevy exercise programming](https://www.hevyapp.com/features/exercise-programming-options/), [Boostcamp tracker](https://www.boostcamp.app/workout-tracker), [Boostcamp published UI](https://www.boostcamp.app/), [Freeletics getting started](https://help.freeletics.com/hc/en-us/articles/115004675229-Get-started-with-Freeletics-Training).

## Actual published competitor visuals

These images belong to their respective publishers and are linked for design review, not licensed for reuse in GymCoach.

### Hevy: exercise selection

![Official Hevy exercise selection screenshots](https://www.hevyapp.com/wp-content/uploads/Img-4363-4364-4365-1-1024x683.png)

[Publisher context](https://www.hevyapp.com/features/exercise-programming-options/).

### Hevy: set logging

![Official Hevy workout logging screenshots](https://www.hevyapp.com/wp-content/uploads/workout-logging-screen-1-1024x683.png)

[Publisher context](https://www.hevyapp.com/features/exercise-programming-options/).

### Boostcamp: program discovery and session logging

![Official Boostcamp program discovery UI](https://www.boostcamp.app/_next/static/media/explore-programs.4cc5bf2a.webp)

![Official Boostcamp workout logging UI](https://www.boostcamp.app/_next/static/media/log-workout.37a9906f.webp)

[Publisher context](https://www.boostcamp.app/).

Fitbod and Freeletics flows in the accompanying visual are schematic interpretations of their documentation; they are not represented as captured app screenshots.

## GymCoach: what exists and what is missing

| Area | Current source behavior | Gap / next design |
| --- | --- | --- |
| Plan inputs | Goal strategy, experience, equipment, location, days and duration influence the local planner. | Present the resulting split and the reason for it before acceptance; separate physique preference from losing/gaining weight. |
| Weekly plan | Fixed rotations, per-weekday focus overrides and recovery sessions. | Let users choose/recommend a named split, training days and reorder/reschedule sessions without losing logs. |
| Exercise choice | Curated movement slots, equipment/level eligibility and substitutions; usually six movements, seven for longer advanced sessions, with fallback choices. | Explain supporting muscles; avoid padding a session with unrelated fallback work just to reach a fixed count. Keep duration and available equipment explicit. |
| Prescriptions | Local planner usually supplies 8–12 reps, with sets/rest adjusted by duration and experience. | Add goal-specific, reviewed progression rules and user-editable targets. Do not infer a safe working weight solely from body weight. |
| Personalization | Local weekday-focus suggestion tallies historical working sets. | This is a limited preference heuristic, not a Gemini planner or recovery model. Store explicit exercise preferences and session feedback. |
| Main screen | Weekday pills, session header, tools, warm-up/filter controls, exercise list and completion controls. | Consolidate navigation. Bring the session and Start/Resume above secondary tools. Show day plus focus, not only an abbreviated weekday. |
| Logging | Per-exercise set logging, saved history, rest tools, custom routines and diary exist. | Put previous performance and current targets together; separate the planned prescription from actual completed values. |
| Completion | Individual exercise checkboxes and a workout completion/review control coexist. | Use one session lifecycle: start → log → review → finish. Clarify that ticking an exercise is not a saved set. |

Reviewed files: `src/features/workouts/workout-screen.tsx`, `planner.ts`, `weekly-focus.ts`, `ui/workout-builder.tsx`; related logging components are in the same feature directory. This is a source review, not a fresh whole-app device QA run.

### Why a seven-day selection currently feels repetitive

The current planner interprets the chosen days as activity days, then limits strength sessions to three for beginners, four for intermediate and five for advanced users. Remaining days reuse an Easy Walk + Gentle Mobility recovery template. Strength days use fixed rotations rather than an explicit user-selected bro split, upper/lower or push/pull/legs program. For example, the three-strength-session rotation is full body / upper / legs. Every strength session then mostly uses the same 8–12 rep range.

This explains the mismatch between “I selected seven days” and “I expected seven distinct planned sessions.” Recovery is intentional, but the interface does not make that interpretation clear enough. The agreed fix is an explicit split with user-selected lifting/recovery/rest days and visible recovery guidance. Do not randomize exercises merely for variety or silently convert selected lifting days into recovery. Selecting a muscle changes the recurring weekday plan, as specified below.

## Proposed screen structure

### 1. Choose what to train

- Top: a compact, visible muscle-group grid; users can choose what they want to train instead of being forced into the scheduled muscle group.
- Header/navigation: Workout / My plan / Library.
- Onboarding-based recommendation stays visible below the muscle selector. Selection changes actual session content; it is not a filter that leaves an unrelated leg workout empty.
- Selecting a muscle updates that weekday in the recurring weekly plan and future unstarted occurrences. Show a concise “Every Monday updated to Back” confirmation with Undo. This does not silently change the other weekdays or overwrite an active/saved workout. A separate multi-muscle builder can support combinations; viewing an exercise guide alone does not change the plan.
- Week strip: day + short focus, with rest/completed states.
- Session summary: e.g. “Pull — Back & biceps”, program week, estimated duration and exercise count.
- One Start workout or Resume workout button.
- Ordered compact rows: thumbnail, exercise name, target sets × reps; tapping opens details.
- One Edit session action for replacements/reordering. Guides and camera tools live with the exercise.

### 2. Active session

- Elapsed time and Finish action.
- Current exercise with demo access and one optional camera action.
- Table: Set / Previous / Target / Actual kg / Actual reps / Done.
- Rest timer begins after a confirmed set, with skip/adjust controls.
- Swap and notes inside an exercise menu. Preserve logs across background/relaunch.
- Two user-selectable views: Guided (exercise at a time, cues and step-by-step sets) and Compact log (session overview with expandable set tables). Both views save to the same session and can show previous performance. Do not force either view based on experience level.
- Advanced fields such as RPE/RIR and supersets stay optional; beginners see simple inputs.

### 3. My plan

- Goal, experience, schedule, available equipment and selected split.
- Named split choices: full body, upper/lower, push/pull/legs and bro/body-part split. Include all four in the initial redesign. Explain schedule compatibility; preview the actual week before applying a different split.
- Let users explicitly assign lifting, active recovery or rest to each weekday, including a seven-day schedule. Recommend a starting schedule, show recovery guidance and allow edits rather than imposing the current experience-based lifting-day cap. Experience labels alone must not imply that a schedule is safe or that advanced athletes inherently need less recovery. Guidance and recommendations require review before shipping; no blanket “seven days is safe/dangerous” claim.
- Keep two distinct controls: lifting effort/load preference (lighter / standard / harder) and conditioning style/intensity (e.g. none / steady / intervals). Do not translate “harder” into an unreviewed weight increase or treat HIIT as interchangeable with strength effort. Existing history and an editable prescription remain the basis of any future load recommendation.
- Profile is the editable source of truth for training split, goal and nutrition preferences. Updating preferences recalculates future recommendations, not historical sessions.
- Editable day cards: e.g. Monday Push, Wednesday Pull, Friday Legs, where appropriate to the selected program.
- Preview the effect of changing the plan; never rewrite completed history.
- Missing a session offers Move / Skip / Continue next session rather than silently replacing it.

### 4. Review and progress

- Completed sets, actual duration, optional effort feedback and any skipped/substituted movements.
- Next session preview and a reason for any proposed progression.
- Calendar links to saved sessions. Progression is a reviewed recommendation, not an automatic guarantee of results or technique safety.

## Planning architecture

```mermaid
flowchart TD
    A[Profile: goal, experience, days, duration, equipment] --> B[Choose or recommend a stable program]
    B --> C[User assigns lifting, recovery or rest days]
    C --> M[User selects a muscle group or scheduled session]
    M --> D[Filter catalog by equipment and experience]
    D --> E[Select movements and reviewed prescriptions]
    E --> F[User previews and edits today's session]
    F --> G[Start / resume session]
    G --> H[Log actual sets, load, reps and optional effort]
    H --> I[Finish and review]
    I --> J[History and conservative progression proposal]
    J --> F
    K[Optional Gemini explanation / draft suggestion] -.-> F
    K -.-> L[Catalog, schema, duration and eligibility validation]
    L -.-> F
```

Keep `Program`, `ProgramDay`, `PlannedExercise`, `WorkoutSession`, `CompletedSet`, `ExercisePreference` and `SessionFeedback` separate. Save the prescription snapshot with each session so future plan edits cannot change historical targets. The local planner must remain functional without cloud AI or network access.

## Gemini: implementation versus live availability

**Prepared in code, disabled in the release profiles. It is not confirmed live in production.**

- Client calls exist for fitness coaching/onboarding interpretation, workout suggestions, meal plans and food-photo estimates.
- Firebase backend source is `firebase/ai-functions/index.mjs`. It calls Gemini server-side, validates input/output, checks Firebase identity and verified email, and includes request-allowance controls. This code review is not a claim of a complete security audit.
- Firebase clients route through an authenticated `EXPO_PUBLIC_AI_ENDPOINT`; the API key is not intended to be compiled into the Android app.
- Every explicit `EXPO_PUBLIC_AI_ENABLED` setting in the current `eas.json` is `false`; no AI endpoint is configured there. The backend defaults `GEMINI_ENABLED` to false.
- A private local secret file and a USB-only staging test bridge exist. Their presence does not establish that the key currently works, that an endpoint is deployed, or that any production request succeeds. No provider request or secret value was inspected in this review.
- You previously authorized code preparation while keeping billing unchanged. That constraint remains in effect. For this Firebase Functions deployment approach, live hosting/billing approval, a configured server secret/model, quotas and staging end-to-end verification remain separate steps. No billing change is being made here.
- Offline camera pose/form/rep tracking is a separate pipeline; a Gemini API key does not speed up the on-device pose model.

Relevant code: `src/services/supabase.ts` (shared request router despite its legacy name), `src/config/capabilities.ts`, `src/features/workouts/ui/workout-builder.tsx`, `firebase/ai-functions/index.mjs`, `firebase/ai-functions/local-test.mjs`, `eas.json`.

## Decisions requested

### Confirmed from the owner's answers

- Muscle groups first, with user-directed exercise selection.
- Onboarding drives recommendations; Profile lets users update training split and nutrition preferences later.
- Replace the impression of repeated hardcoded days with explicit named splits and meaningful session differences. Repeating a movement for progression can be intentional; do not randomize merely to make days look different.
- Provide both guided and compact logging, chosen by the user, with previous-week/month performance available.

### Follow-up decisions confirmed

1. Selecting another muscle edits that weekday's recurring plan. Preserve existing session snapshots; show confirmation and Undo.
2. Users choose lifting, recovery and rest days, with recovery guidance. Seven activity days must not automatically mean seven identical recovery sessions or seven hard lifting sessions.
3. Include full body, upper/lower, push/pull/legs and bro split.
4. Include both lifting effort/load preferences and conditioning/HIIT settings as separate controls.

### Initial discussion questions

1. First screen: today's workout, week schedule, or exercise library?
2. Recommended editable split, user-selected split, or completely manual plan?
3. Biggest current frustration and preferred competitor screen?
4. One exercise at a time, expandable full-session list, or both?
5. Should a missed workout move to the next training day, or stay fixed to its weekday?
6. Should beginners see only load/reps, with RPE and advanced tools behind an Advanced option?

The initial four questions and all four follow-up questions were answered and incorporated above. No further answer is required to begin the first redesign cycle. Missed-workout handling can use an explicit Move / Skip choice, and optional advanced fields remain available without forcing a mode based on experience. This document records the agreed direction, not a completed UI upgrade.

## Implementation order after alignment

1. Put the muscle selector first and simplify Workout navigation; retain existing logging and storage.
2. Add all four named splits, recurring weekday edits, user-selected day types and saved program snapshots.
3. Improve active-session logging and one clear finish flow.
4. Add reviewed, transparent progression and feedback rules.
5. Integrate live Gemini only after backend/budget setup; keep deterministic validation and local fallback.

Acceptance checks: selected days show the correct session; equipment exclusions hold; recurring muscle changes persist after relaunch and affect only that weekday; Undo restores the previous plan; all four splits produce understandable weeks; explicit lifting/recovery/rest choices are honored; effort and conditioning settings remain independent; switching Guided/Compact preserves the same draft; plan edits preserve active sessions and history; actual sets survive relaunch; missed-day behavior matches the chosen action; rest state survives backgrounding; no duplicate sessions; readable light/dark modes and Android bottom insets; no cloud request when AI is disabled. These are planned checks, not claimed passed in this report.
