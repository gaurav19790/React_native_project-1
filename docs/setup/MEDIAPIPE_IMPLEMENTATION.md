# MediaPipe implementation in GymCoach

MediaPipe is integrated through the native `react-native-pose-detection` dependency. Its Android module pins `com.google.mediapipe:tasks-vision:0.10.35` in `node_modules/react-native-pose-detection/android/build.gradle`. The dependency's Kotlin detector uses Google's PoseLandmarker. It is not a separate cloud API or a Gemini feature.

```mermaid
flowchart TD
  A[Live camera] --> B[Native MediaPipe PoseLandmarker]
  C[Selected local video] --> D[detectOnVideo]
  D --> B
  B --> E[Landmarks, joint angles, timestamps]
  E --> F[Confidence and tracking checks]
  F --> G[Movement recognition and rep cycles]
  F --> H[Exercise-specific form cues]
  G --> I[Review and save results]
  H --> I
```

## Application entry points

- `src/features/form-tracking/ui/live-pose-panel.native.tsx`: mounts PoseCamera, handles camera permission, reads both sides' landmarks/angles and passes samples to the app. Balanced profile, 480p analysis, one person, confidence threshold 0.7 and 150ms JS sample throttling.
- `src/features/form-tracking/use-pose-session.ts`: connects samples to AutomaticCounter or FormSession; pauses on backgrounding and clears stale guidance when frames stop arriving.
- `src/features/form-tracking/automatic-counter.ts`: bilateral cycle tracking and exercise suggestions, avoiding completing a partial cycle with the other limb.
- `src/features/form-tracking/movement-recognition.ts`: movement recognition heuristics.
- `src/features/form-tracking/form-analysis.ts`: exercise-specific rep phases and limited form cues.
- `src/features/form-tracking/ui/media-review.native.tsx`: native detectOnImage/detectOnVideo calls for selected local media, cancellation and progress, followed by measurement and explicit result review.
- `src/features/form-tracking/media-review.ts`: clip/photo measurement and tracking coverage rules.
- `app.json`: native pose-model plugin configuration. Android ProGuard rules retain Flogger classes needed by MediaPipe in optimized builds.

## Current limits

Exercise-specific analysis supports Squat, Push-up and Biceps curl. The larger exercise catalog is not equivalent to validated automatic recognition for every exercise. Still photos measure a position, not complete repetitions. Video review currently requires an exercise and side and accepts short 1–30 second clips. Pose processing is local, but camera angle, occlusion, lighting and movement speed affect estimates. Neither a working camera preview nor unit tests establish real-world counting accuracy or injury prevention.

Do not edit node_modules to add app behavior: use the application modules above. Native SDK or model changes require a new native build. Further recognition coverage and device movement validation remain separate work.
