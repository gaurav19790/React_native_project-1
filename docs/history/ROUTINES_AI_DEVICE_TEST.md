# Routine and Gemini device check

## Confirmed

- GymCoach Test's native shell was updated to 1.0.10 / code 15 with `adb install -r -t`; application data was retained. The published production package was not replaced.
- The current JavaScript loaded on the Galaxy A04e. The muscle grid, My routines and test-ad banner were observed. A screenshot is at artifacts/qa/routines-workout-installed.png.
- A separate GymCoach QA Routine was created, renamed through Edit to GymCoach QA Updated and still counted as one saved routine. After force-stop/reopen, the signed-in profile and saved updated routine returned.
- In a disposable Pushups log draft, nine reps remained when switching Compact → Guided. The draft was explicitly discarded; no performed set was saved.
- Only the routine created for this QA was deleted afterward. Existing workout history was not edited during these checks.
- The AI workout request respected the existing disabled AI-assistance setting and showed the correct Profile → Training preferences instruction. No consent was silently enabled.

## Gemini provider and validation checks

The configured private key returned HTTP 200 for model discovery. Using synthetic details, five real generation requests passed both backend and client validation:

| Action | HTTP | Provider round-trip |
| --- | --- | --- |
| Goal interpretation | 200 | 3.7 s |
| Coach explanation | 200 | 3.3 s |
| Workout generation | 200 | 4.1 s |
| Meal plan | 200 | 5.6 s |
| Food description estimate | 200 | 1.2 s |

An additional artificial non-food JPEG was correctly returned as unusable with no food items (200, approximately 2.7 s). This confirms the image request path and rejection behavior, not food-photo portion or nutritional accuracy. No personal photo was used in these provider tests. Synthetic test authentication was used only inside the in-process provider harness, never exposed as a public route. The actual USB server still verifies Firebase authentication.

The USB health endpoint returned ready; a request without a Firebase token returned 401. Safe audit events correlate responses using X-Request-ID and exclude sensitive body contents. Provider quota errors map to 429, and malformed provider output is rejected rather than accepted as a successful response.

All 147 app unit tests, five backend tests, final TypeScript and targeted ESLint checks passed.

## On-phone AI status

At this report stage, the full phone → authenticated USB bridge → Gemini → rendered suggestion test is waiting for the user's explicit AI-assistance choice. Profile → Training preferences was opened with Allow AI assistance visibly unchecked. Direct provider tests do not substitute for that remaining end-to-end check. Any later completion must be appended with observed evidence.

The temporary USB keep-awake setting was restored to its original value, 0, at handoff. The local AI bridge remained healthy; Metro and ADB reverse were left available for testing. Diagnostic handoff status: artifacts/qa/routines-ai-handoff.json.

## Limits and next steps

This is a USB development installation. It relies on laptop Metro and the local Gemini bridge; it is not a production AI deployment or a new Play release. Production billing/settings and release AI flags remain unchanged. All four named splits, flexible day types and full program snapshots remain separate pending work.

Evidence: artifacts/qa/gemini-model-access.json, gemini-feature-responses.json, gemini-photo-response.json, gemini-local-endpoint-check.json, ai-cycle-tests.log, ai-backend-tests.log, ai-device-final-types.log and ai-device-final-lint.log. The setup/restart workflow is documented in docs/setup/GEMINI_USB_TEST.md.
