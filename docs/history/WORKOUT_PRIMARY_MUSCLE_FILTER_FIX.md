# Muscle-specific workout selection fix

The previous planner treated a muscle button as a balanced-session emphasis: Chest included rows, triceps and core; Back included curls; other templates used unrelated accessory slots. A shared bodyweight fallback also filled missing slots with core or pushing work. This conflicted with the requested muscle-specific selection.

The local planner now checks catalog **primary muscles** on every selection and fallback. Chest, Back, Shoulders, Biceps, Triceps, Legs and Core only use matching strength exercises that also pass the existing equipment and experience checks. Back groups lats, middle/lower back and traps; Legs groups quadriceps, hamstrings, glutes, calves, adductors and abductors. Compound movements can still involve secondary muscles; this is primary-target filtering, not a claim of isolation.

If fewer than six qualify, the list stays smaller and explains the available count rather than adding unrelated exercises. Swaps also respect the selected primary target. Full-body and upper-body plans remain intentionally mixed, and manually saved routines are not rewritten. The Legs label no longer promises core work.

Validation: all 150 unit tests, TypeScript and targeted ESLint passed. New regression tests cover every targeted muscle across four goals, three experience levels and three equipment configurations; limited home Back selections; matching substitutions; and retained full-body variety. Existing count expectations were updated only for targeted sessions where strict eligibility can produce fewer matches. Browser test labels were updated but browser tests were not run in this cycle.

The GymCoach Test Metro bundle was refreshed for on-device verification. No new production AAB, store upload, subscription change or AI provider request was made for this fix. Saved routine/history records and AI-consent settings were not changed by the source repair.

Evidence: artifacts/qa/muscle-filter-tests.log, muscle-filter-types.log, muscle-filter-lint.log. Device verification is recorded separately after observing the corrected lists.
