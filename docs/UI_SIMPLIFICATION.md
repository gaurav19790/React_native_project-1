# Workout and camera layout update

The workout tab opens with the day selector, a short plan summary, compact tool icons and the exercise list. The first exercise is visible in the initial mobile viewport. Long preparation, effort, progression and recovery guidance is available under Training tips. Guide/photos and Log sets are adjacent buttons. Switching tabs resets the scroll position so the plan is not left below a previous screen's scroll offset.

![Workout mobile preview](previews/workout-grid-mobile.png)

Camera tools use a searchable exercise dropdown instead of movement chips. The camera comes before optional setup text and reference pictures. Preview height adapts to the phone; counts remain over the native preview and in a compact status row. Opening exercise selection pauses tracking; an unfinished counted set must be finished or reset before changing movement. The picker supports case-insensitive search without requiring punctuation, keyboard dismissal and an empty-results message.

![Counter mobile web layout preview](previews/camera-layout-mobile.png)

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
