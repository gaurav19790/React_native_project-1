# Requested next feature cycles

Order confirmed by the owner: finish the signed release 14 AAB first, then Food scan, then Progress calendar. Do not describe the existing AAB as containing these future changes.

Step counter is queued after these cycles, not for implementation now. Owner requested a reminder tomorrow or the following day: daily steps plus a start/stop walking session with steps and distance.

## Food scan

Keep the existing dashboard direction. Improve the flow after Scan food: camera with clear shutter/gallery controls, photo review/retake, food recognition through the configured secure AI backend, editable portions and recognized foods, estimated calories, protein, carbohydrate, fat and fiber, then explicit confirmation to save a meal. Use original UI informed by common scanner workflows. Photo estimates cannot establish exact nutrient content; do not fabricate results when analysis is unavailable.

Cloud AI deployment remains constrained by the prior instruction: prepare code only, no Firebase billing upgrade. Check the existing Gemini backend and obtain any missing hosting/configuration authorization before enabling live analysis. Never put the provider key in the mobile bundle.

## Progress calendar

Add date selection and historical day detail in Progress, using saved workout records. Show exercises, sets, repetitions, load and available completion data for the selected date. Provide last-15-days and monthly summaries/comparisons. Support selecting a date in an earlier month. Distinguish no record from a logged rest day; do not invent progress or count future plans as completed workouts.

## Existing release blocker

All three configured production legal URLs returned HTTP 404 during the release pass. Owner was asked for published URLs or review of the local legal drafts. Purchases must remain disabled until valid GymCoach privacy and terms pages are available. No consent or billing upgrade was inferred from elapsed time.
