# Training goals and working-set history

## Implemented behavior

The goal choices are **Build lean muscle**, **Build muscle**, **Lose body fat**, and **Stay fit & maintain**. The same identifiers flow through onboarding, persisted profiles, profile editing, daily plan headings, nutrition guidance, AI goal interpretation, and AI workout requests. The new `lean_muscle` identifier is distinct from the existing `bulking`, `cutting`, and `normal` values. Existing goal values remain valid; existing profiles are not overwritten by new defaults.

Lean muscle means a gradual resistance-training focus, rather than a guaranteed body composition outcome. Its starting calorie estimate uses maintenance when target weight equals current weight, or a small +100 kcal adjustment for a higher target. The existing muscle-gain adjustment is +250 kcal. These are product heuristics to review against energy, performance, recovery, and longer-term trends, not clinically validated individual prescriptions. Switching from a lower target to lean muscle initializes the target at current weight and explains the change; the user reviews it before completion. A lower target is validated as inconsistent with this option and can be pursued through fat loss instead. There is no promised transformation date, spot-fat loss, or guarantee that all gained weight is muscle.

New profiles start with a beginner, three-day, 30-minute, maintenance-oriented setup. Existing stored experience, schedule, and goals are preserved. Beginner schedules contain up to three nonconsecutive strength sessions; intermediate schedules up to four; advanced starter schedules up to five. Additional selected movement days become active recovery, with duration bounded by available time. Beginner exercise selections use beginner-level catalog movements. Session estimates include five minutes of preparation plus controlled repetitions and the upper rest allowance for each working set. These remain estimates; users can take longer.

The workout page explains warm-up, load selection, repetitions in reserve, gradual progression, and recovery. Advanced users can choose catalog movements and set prescriptions through the workout builder. This is still a general starter planner, not a validated competition, rehabilitation, or sport-specific periodization system.

## Working-set logs

Each strength exercise has a **Log weight & reps** action (or duration for timed exercises). Users save actual external load in kilograms, reps or seconds, and optional repetitions in reserve (0–5). Zero load represents bodyweight/unloaded work; dumbbell and machine loads need consistent personal recording. The app displays previous sessions and up to eight recent entries. Saving again updates the same exercise/date entry; it does not duplicate a session. Today's entry can be deleted. Logs are separated by catalog exercise ID, not their position in a workout.

`AppState.trainingLogs` is stored, synced, and exported with the existing private fitness snapshot. Older snapshots without the field restore to an empty history. Imported entries are validated, deduplicated by exercise/date, ordered by date, and capped at 2,000 entries with up to 10 working sets each. Invalid reps, non-finite or negative loads, malformed dates, empty sets, and invalid reserve values are rejected. The account's existing optimistic sync conflict handling also applies to training logs. No database migration is needed for this JSON snapshot field.

## AI deployment

Redeploy the AI functions before using the new mobile/web client with live AI; their strict request/output schemas now recognize `lean_muscle`:

```powershell
supabase functions deploy ai-coach
supabase functions deploy workout-assistant
```

The goal can be selected and a starter plan used without AI or a paid account. Live AI still requires the earlier backend/provider setup. Cached coach explanations are invalidated when their profile context changes.

## Evidence and limits

The [2026 ACSM resistance-training guidance](https://acsm.org/resistance-training-guidelines-update-2026/) emphasizes consistency, training major muscle groups, and tailoring training to the goal; advanced techniques are often optional. Our experience-specific session caps and calorie adjustments are conservative product choices, not claims that ACSM validates this app's exact program. The [2026 position stand](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965823/) discusses the supporting research and its limitations.

Calories, food-photo estimates, and user-entered portions are approximate. The form checker has limited squat/push-up pose heuristics and optional still-photo observations. It cannot assess all technique errors, diagnose injuries, or certify safe movement. Neither the form checker nor its native camera has been professionally validated on a physical device during this work. Users with pain, injuries, or relevant health conditions need qualified individual guidance.

## Release work that remains

Passing automated tests and JavaScript exports does not establish production readiness. Complete signed Android/iOS builds and physical-device testing, configure production Supabase/AI and email, configure and sandbox-test RevenueCat, publish actual privacy/terms/support/account-deletion resources, complete store disclosures, review final native permissions and local health-data protection, verify Android target API and native-library page-size compatibility, and complete the required store testing/review process. No particular physique or injury-prevention outcome should be promised in the app or listing.
