# Profile editing, open workout calendar and tester access

Source changes are complete and checked; no production release was built or published in this cycle.

- Profile goal and weight edits are now drafts. A valid Save profile applies the full change once against the latest fitness state, preserving unrelated logs and meals. Invalid goal/target combinations show an inline error. Training preferences now includes Target weight, so users can resolve the conflict there. Saving waits for local persistence, has duplicate-save protection and retry feedback, and derives age from birth date. AI consent remains a separate immediate choice rather than depending on a valid goal draft.
- This removes the previously observed per-edit auto-save/replan behavior. No native crash/ANR was found in the inspected log sample, so it is not a confirmed explanation for every reported blank screen. The USB development client also waits for laptop bundle loading during reload. Exact on-phone reproduction of the original goal/target freeze is still required before calling that issue resolved.
- Workout no longer displays Warm-up & guide or Training tips. Exercise guides remain inside the individual exercise logger.
- All seven weekdays are available in the workout calendar. Default recovery is advisory: an eligible muscle selection can override it and persist for that weekday. Undo restores the previous preference. Recommended frequency and legacy workout completion keys are preserved. Active-session integrity and equipment/experience eligibility still apply.
- Firebase tester claims unlock implemented premium features and remove ads with a distinct tester status. No account has been granted access. The owner confirmed staging and production but has not supplied the designated emails. Existing published clients need an update to recognize this new role.

Validation: all 158 app unit tests, six backend tests, TypeScript, targeted ESLint and the privileged operator script's syntax check passed. Browser scenarios were updated/added but not run. GymCoach Test's local source server was refreshed; this is not a standalone release or a completed device QA claim.

On-device observations: Saturday's Chest/Back/Shoulders/Biceps/Triceps/Legs/Core/Full-body controls were enabled while recovery guidance remained visible. Training preferences displayed the new Target weight field and explicit-save instructions. The full goal-save/reopen flow and actual tester-account/ad-removal flow remain unverified. No preference test mutation was completed; no tester account was granted. The original temporary phone wake setting was restored at handoff.

References: docs/setup/FIREBASE_TESTER_ACCESS.md and artifacts/qa/tester-profile-cycle-tests.log, tester-profile-backend-tests.log, tester-profile-types.log, tester-profile-lint.log.
