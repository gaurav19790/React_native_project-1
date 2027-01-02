# Routines and logging: first implementation cycle

Later correction: muscle buttons now require matching primary targets rather than adding supporting muscle groups. See [the primary-muscle filter fix](WORKOUT_PRIMARY_MUSCLE_FILTER_FIX.md). The notes below describe the earlier cycle.

Hevy is the primary UX reference for reusable routines and fast set logging. GymCoach retains its own design, exercise catalog and data model; no competitor source, images or proprietary algorithm were copied. Reference: https://www.hevyapp.com/features/exercise-programming-options/ .

## Implemented in source

- A visible Workout muscle grid includes Chest, Back, Shoulders, Biceps, Triceps, Legs, Core and Full body. Eligible choices use the profile-aware local planner and update that weekday's recurring focus. Separate Biceps and Triceps templates are now supported and survive state restoration. Supporting movements remain part of a focused session; these are not six near-identical isolation exercises.
- A confirmation identifies the recurring weekday change, with Undo. Existing active sessions block focus changes until finished, because this cycle does not yet implement immutable planned-session snapshots. Recovery-day conversion and user-selected day types remain pending; unavailable choices are disabled with guidance.
- My routines opens saved workouts directly. The exercise Library remains available, and secondary workout tools moved below the exercise list.
- Saved routines can be edited in place, renamed, reordered using the existing move controls, and have their exercise targets changed. Updates preserve identity and creation time and do not consume a new routine slot. Copy remains a separate operation and obeys the existing routine limit.
- Routine writes validate targets and reject stale/deleted edits. Saving waits for device storage completion before clearing the draft; failed saves keep the draft. The modal blocks interaction/back-close during an in-flight save. Editing does not automatically activate a different routine.
- The per-exercise set logger offers Guided view and Compact log. Switching retains entered values, set types and optional reserve values. The device remembers the preferred layout. Previous-set reuse, unit conversion, notes and exercise history remain available; compact view hides reserve inputs and plate tools until Guided is selected.

## Validation

All 143 unit tests passed, including new tests for in-place updates at the free-plan limit, unchanged original data, stale/deleted edits, routine restoration, Biceps/Triceps focus persistence and preserved historical loads. Final TypeScript and targeted ESLint checks passed, including the added browser-test file. Results are recorded in artifacts/qa/routines-cycle-final-types.log and routines-cycle-final-lint.log.

Browser scenarios were added in tests/e2e/routine-editing.spec.ts for editing at the limit, reusing/reopening a routine, recurring focus and Undo, and keeping logged values across view changes/reload. They have NOT run: both Expo web export and the smaller export:embed attempt stalled at Starting Metro Bundler. Those preview processes were stopped; the cause of that startup wait is not established. Disk space was available. No browser visual pass, Android installation, signed build, Play rollout or production-data change is claimed for this cycle.

## Still pending

All four named split choices, user-selected lifting/recovery/rest days, separate lifting effort and conditioning settings, complete planned-session snapshots and improved session Start/Resume/Finish navigation remain to be implemented and tested. This cycle does not remove the existing default strength-day/recovery logic. Gemini remains off in the release configuration. These changes are not included in the existing version-15 AAB.

## Main changed components

- src/features/workouts/workout-screen.tsx: muscle selector and routine entry.
- src/features/workouts/weekly-focus.ts and planner.ts: Biceps/Triceps choices and eligible templates.
- src/features/workouts/routine-editing.ts: validated routine updates and conflict detection.
- src/features/workouts/ui/workout-builder.tsx: edit/copy/save interaction.
- src/features/workouts/ui/working-set-log.tsx: persistent logging layout selection.
- src/navigation/use-main-tabs.ts and main-tabs.tsx: recurring changes, Undo and state persistence.
