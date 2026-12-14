# Food diary and form-coaching upgrade

## Food diary

Open **Food** to see the selected day’s logged calories, macros, and meal groups. The ring compares intake to the current estimated profile target; it is not a historical prescription. Previous/Next browse local-date history. The Today control returns to the current local date.

- **Quick log:** enter a name, a portion description, values for one portion, and the number of portions. Blank macros are explicitly treated as zero in totals; fill them from a label if completeness matters. For example, 130 kcal per 100g × 2 portions logs 260 kcal. Editing converts stored totals back to per-portion values, so saving again does not multiply twice.
- **Food library:** six offline basic-ingredient records were imported from the USDA FoodData Central API on November 19, 2026. Each includes its FDC ID, source link, calories, and macros per 100g. The raw/cooked state matters. This is a small reference library, not a comprehensive restaurant or Indian recipe database. [USDA documentation and CC0/public-domain licensing](https://fdc.nal.usda.gov/api-guide/).
- **Photo / AI:** choose a photo or describe quantities, cooking oil, sauces, and drinks. After explicit consent, a signed-in user can request a structured estimate. The user can review individual foods or the whole meal, edit the values and portion, and then choose Log meal. No result is automatically logged.
- **Edit/remove/repeat:** entries retain the original ID when edited; repeat creates a new entry for the selected date. Source labels distinguish manual values, USDA estimates, reviewed AI estimates, and older entries with unknown provenance. Existing data is preserved.

The previous name-substring calorie guesses have been removed. A recipe containing the word “rice” no longer silently receives one fixed calorie value.

Meals persist in the existing private fitness snapshot, so cloud sync, conflict handling, export, and account deletion continue to apply. No database migration is needed for the optional meal metadata.

## Photo handling and server setup

Photos are selected by the user, resized to a maximum 1200px side, re-encoded as JPEG, previewed locally, and bounded in size. Photo selection does not invoke AI. Only pressing an AI review button after consent sends a photo/description. Photo consent is feature-specific; the earlier onboarding goal/explanation consent does not automatically authorize image uploads.

Images are not put in Supabase storage or saved in the fitness diary. The app/OS can retain temporary picker/manipulator caches on the device. Provider retention depends on the API project’s data settings; `store: false` does not establish a zero-retention agreement. Crop identifying details and bystanders before submitting form photos.

Set the existing OpenAI secret plus optional `OPENAI_VISION_MODEL` to a model supporting both image inputs and structured Responses output. Then deploy:

```powershell
supabase secrets set --env-file supabase/.env
supabase functions deploy vision-assistant
```

The endpoint verifies the user token, requires request consent, reads the request through a bounded stream, validates inputs, reserves the shared monthly AI allowance, and validates structured output. Failed upstream attempts use a reservation. It supports `meal` and `form` actions with separate output schemas. Refusals, malformed results, and invalid nutrition do not become accepted estimates. No provider key is bundled into the client.

Manual food logging, the offline food library, and technique guides remain usable without AI credentials. Live provider quality/latency tests remain necessary after connecting a staging project.

## Form coaching

Open **Workout → Check my form**. Supported live movements are **Squat** and **Push-up**, with beginner/intermediate guides, reference photos, common mistakes, and practical adjustments. Other library exercises do not have live form analysis in this version.

The previous arbitrary percentage “form scores” have been removed. The new checker separates an observed movement phase from a judgement about technique. Standing upright during a squat is a setup phase, not a shallow-rep error. Squat depth varies; the app does not instruct people to force a fixed depth or label deep positions inherently unsafe.

### On-device cues

- Live pose detection is available in Android/iOS native development builds. The web route provides the guide and optional still-photo review, without pretending that live detection is running.
- Users select which side is visible. One full person, good lighting, and an unclipped side view are needed. The required landmarks must meet a 0.7 visibility threshold before cues are shown. Three clear samples establish tracking; a short angle average reduces single-frame jitter.
- The counter follows top/lowering/lower/return phases. It counts only a tracked cycle with the configured amplitude/timing pattern, not a “correct-form” rep. Partial/modified ranges may not count. Counting thresholds are heuristics, not prescribed movement goals.
- Push-up alignment uses the hip’s perpendicular distance to the shoulder–ankle segment in estimated 3D world coordinates, normalized by segment length. This replaces the old sum of screen-coordinate height differences, which depended on camera tilt/body scale. Persistent drift across three samples prompts a cue; unavailable or degenerate geometry produces an unknown state.
- Dropped visibility invalidates an unfinished cycle and clears positives. A no-frame watchdog clears stale feedback. Pause, backgrounding, exercise changes, and camera switches clear the assessment; late frames after pausing are ignored.
- Native frames are processed on-device and are not automatically uploaded or recorded. A pain-stop control pauses practice. Review the screen between sets rather than craning the neck during a movement.

### Optional still-photo observations

An explicitly selected, consented photo can be sent to the vision endpoint. The result separates visible positives, tentative observations, suggested adjustments, and unassessed details. A single image cannot establish movement tempo, an entire range of motion, load suitability, pain, or overall safety. Blurry, obscured, unrelated, or ambiguous images should trigger a request for a clearer view. The live camera must be paused before selecting/reviewing a form photo to avoid competing camera access.

### Assessment limits

Neither the heuristic camera cues nor AI observations have been validated as injury-prevention tools. A positive about one visible detail does not certify the movement. Side views cannot fully assess foot pressure, front-view knee tracking, spinal detail, joint loading, or medical suitability. Stop if exercise causes pain or feeling unwell; persistent symptoms or an existing injury need qualified assessment.

Guidance references: [ACE bodyweight squat](https://www.acefitness.org/resources/everyone/exercise-library/135/bodyweight-squat/), [ACE push-up](https://www.acefitness.org/resources/everyone/exercise-library/41/push-up/), and [NHS general exercise guidance](https://www.nhs.uk/live-well/exercise/strength-and-flex-exercise-plan-how-to-videos/). Exercise photographs remain from the pinned Free Exercise DB source and its existing license.

## Verification

Unit tests cover portion scaling and edit round trips, date-isolated totals, invalid inputs, standing/partial/complete movement cycles, occlusion, stale/out-of-order frames, persistent body-line drift, and scale/rotation-independent geometry. Server tests mock provider/auth responses to verify authorization, consent, quotas, refusal handling, invalid nutrition rejection, and the separate form schema without sending real images. Browser tests exercise food edits, day navigation, persistence, local photo selection without remote upload, technique-guide controls, and the web fallback on desktop/mobile viewports.

```powershell
npm run check
npm run test:e2e
npx expo export --platform all --max-workers 2
deno test --allow-env supabase/functions/_shared/http.test.ts supabase/functions/vision-assistant/index.test.ts
```

Native bundles compile, but APK/IPA builds, camera permissions, landmark quality across devices/body types, viewing angles, lighting, movement variations, and background/resume behavior still require real device testing. The native plugin permission change requires a new native build, not just a web refresh or JavaScript-only update.
