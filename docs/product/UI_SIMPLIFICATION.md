# Workout and camera layout update

The workout tab opens with the day selector, a short plan summary, compact tool icons and the exercise list. The first exercise is visible in the initial mobile viewport. Long preparation, effort, progression and recovery guidance is available under Workout tips. Guide/photos and Log sets are adjacent buttons. Switching tabs resets the scroll position so the plan is not left below a previous screen's scroll offset.

![Workout mobile preview](../previews/workout-grid-mobile.png)

Camera tools use a searchable exercise dropdown instead of movement chips. The camera comes before optional setup text and reference pictures. Preview height adapts to the phone; counts remain over the native preview and in a compact status row. Opening exercise selection pauses tracking; an unfinished counted set must be finished or reset before changing movement. The picker supports case-insensitive search without requiring punctuation, keyboard dismissal and an empty-results message.

![Counter mobile web layout preview](../previews/camera-layout-mobile.png)

These are web layout previews with demo data, not camera recordings. The native app displays its live preview in the camera region. Technique instructions and pictures remain available on demand.

## Selection and recognition

The picker offers standard push-ups, bodyweight squats and experimental single-side biceps curls in the rep counter; the form guide supports squats/push-ups. Other catalog exercises use manual logging. Automatic exercise classification is not implemented. The underlying pose model supplies joint coordinates and angles; reliable automatic recognition needs a separate validated classifier and an explicit supported list. No automatic recognition claim is made.

## Verification

- TypeScript, lint and all 80 unit tests passed.
- 20 desktop/mobile regression executions passed for layouts, counter saving, nutrition and timed workouts. Four focused UI checks were repeated successfully after final picker/copy refinements; these are repetitions, not four additional independent journeys.
- The layout checks verify the first workout exercise is in the initial viewport, guidance opens on demand, tab changes restore the top of the workout, and picker filtering/selection/cancel work.
- Android and iOS Hermes JavaScript exports passed. An updated Android APK is required for final native layout verification; no iOS device build was tested.
- The preceding optimized APK successfully initialized the MediaPipe model using TensorFlow Lite/XNNPACK CPU tracking after the targeted logger keep-rule fix. Observed movement/count accuracy remains unmeasured; the owner prioritized layout and exercise selection during that check.
- Paid cloud AI remains off. No public Play rollout was performed.


## Build and regression follow-up

The complete full-mode browser suite passed: 40 tests, with four core-only cases intentionally skipped. The earlier CI assertion expecting beginner tips to be expanded was updated to verify the collapsed state and explicit opening. A local overlapping-run trace-file conflict was resolved by rerunning the complete suite alone; no application change was required for that test artifact issue.

Android build ec47421b-a0b9-4f74-a236-ce7cd4044556 finished for app source 06a6b5e. The separate staging APK passed signer/package verification, target API 36, 16 KB ZIP alignment and all 37 native-library ELF alignment checks, and installed successfully on the connected phone. The initial native login attempt stopped at the locked screen and its generated account/documents were cleaned. After the owner unlocked the phone, the native checks below completed.

## Native verification completed

On the connected Samsung Android 14 phone, using a separate generated staging account:

- The initial Workout viewport showed all four tool buttons, the first two complete exercise cards and part of the third. The first exercise and its logging controls no longer require scrolling.
- Counter exercise selection opened a bottom sheet with the three supported movements. Searching `curl` filtered to Biceps curl; selecting it closed the picker and keyboard. An unmatched search showed the empty-results message; cancel preserved the previous movement.
- Camera setup/reference guidance stayed collapsed initially and expanded on demand, including the experimental curl limitation. The form-check screen also supported the exercise picker and expandable beginner push-up instructions.
- Two explicitly manual reviewed test sets, five and eight reps at zero external load, appended to one daily exercise log. Cloud checkpoint reported one training log with two sets. After a cold restart, the normal workout logger displayed Set 1 = 5 and Set 2 = 8. These values test saving and persistence, not camera counting accuracy.
- After an explicit Start live camera action and one-time permission, the UI displayed the active tracking controls and compatible on-device tracking message. Opening the exercise picker and selecting Push-up stopped tracking and returned the Start live camera action. No photo, video or camera screenshot was captured by test automation.
- The disposable account and its fixture documents were removed, and native sign-out completed. Original camera permission (ungranted) and USB keep-awake (0) were restored and checked. Owner account/data were not edited.

Both GitHub quality runs for executable source/test commit `4abea7a` passed, including Firebase rules/customer checks, all full-mode browser checks, native JavaScript exports and core-mode route checks. This is a reviewed staging increment; no public Play rollout or production backend cutover was performed. Real movement accuracy, live Play subscription/restore and native ad/reward acceptance remain separate release checks.