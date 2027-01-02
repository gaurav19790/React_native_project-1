# Gemini USB testing

This is an isolated GymCoach Test workflow, not a production backend deployment. Production release profiles still disable cloud AI. Firebase billing was not changed.

## Current phone setup

- Package: `com.gaurav19790.gymcoach.foundation` (GymCoach Test).
- Native debug shell: version 1.0.10 / code 15, updated without clearing data.
- Current app JavaScript is supplied by Metro on laptop port 8083.
- Gemini bridge listens only on laptop `127.0.0.1:8787`; ADB reverse makes it accessible from the phone.
- Keep the laptop services running and USB debugging connected during this test. This is not a standalone production APK.

## Test controls

1. Profile → Training preferences → AI assistance. Review the disclosure and enable it yourself if you want coaching/workout requests to send your selected fitness preferences and health notes to Gemini.
2. Workout → My routines → AI coach → Suggest a workout with AI. Review a returned suggestion before applying it to a draft and saving a routine.
3. Food → Scan food. Food description/photo requests have their own consent control. Estimates require review before logging; do not assume an image establishes exact portions or nutrients.
4. Meal ideas have a separate request consent control. They are suggestions, not automatically consumed food entries.
5. Home's coach explanation is cached with the relevant profile when requested. Onboarding goal interpretation is an additional AI action.

## Starting services after they stop

In a PowerShell terminal at D:\fitness, set the following staging environment before starting Metro:

```powershell
$env:GYMCOACH_FIREBASE_ENV = 'staging'
$env:GYMCOACH_STAGING_APP = '1'
$env:EXPO_PUBLIC_ACCOUNT_BACKEND = 'firebase'
$env:EXPO_PUBLIC_LOCAL_PREVIEW = 'false'
$env:EXPO_PUBLIC_RELEASE_MODE = 'full'
$env:EXPO_PUBLIC_ADMOB_USE_TEST_ADS = 'true'
$env:EXPO_PUBLIC_REVENUECAT_USE_TEST_STORE = 'true'
$env:EXPO_PUBLIC_AI_ENABLED = 'true'
$env:EXPO_PUBLIC_AI_ENDPOINT = 'http://127.0.0.1:8787/ai'
$env:EXPO_OFFLINE = '1'
$env:EXPO_NO_TELEMETRY = '1'
$env:CI = '1'
$env:TEMP = 'D:/codex-builds/gymcoach-temp'
$env:TMP = $env:TEMP
node node_modules/expo/bin/cli start --port 8083 --localhost --max-workers 1 --scheme exp+gymcoachpro
```

In a second terminal at the same project:

```powershell
$env:GCLOUD_PROJECT = 'gymcoach-19790-staging'
node firebase/ai-functions/local-test.mjs
```

The private key stays in the ignored `firebase/ai-functions/.secret.local`; do not put it in a public Expo environment variable, command-line argument or mobile bundle. No key value is documented here.

In a third terminal:

```powershell
& 'D:/codex-builds/android-sdk/platform-tools/adb.exe' reverse tcp:8083 tcp:8083
& 'D:/codex-builds/android-sdk/platform-tools/adb.exe' reverse tcp:8787 tcp:8787
& 'D:/codex-builds/android-sdk/platform-tools/adb.exe' shell am start -a android.intent.action.VIEW -d 'exp+gymcoachpro://expo-development-client/?url=http%3A%2F%2F127.0.0.1%3A8083' com.gaurav19790.gymcoach.foundation
```

The native test shell must already be installed. If ADB says unauthorized, unlock the phone and accept its debugging prompt. Do not uninstall the published production app to run this test.

CI mode avoids the heavier file watcher, but does not detect new source files reliably. Restart Metro after code edits before testing; otherwise missing-module errors can reflect a stale file map rather than a missing source file. Initial dependency scanning can take time on this PC. Confirm the app actually loaded instead of assuming installation means the newest JavaScript is visible.

## Response handling

The backend validates request and response schemas, checks Firebase identity, applies local trial limits, and logs only a generated request ID, service, HTTP status, elapsed time and provider HTTP status. Prompts, profiles, images, API keys, bearer tokens and generated text are excluded from operational logs. This is functional validation, not a comprehensive security certification.

The app separately validates Gemini response shapes, numeric ranges, food usability and workout catalog/equipment/experience/duration eligibility before presenting data. Malformed content is rejected before saving. Approved workouts and food entries use the existing private fitness-state persistence. Generated meal ideas are not automatically added to intake.

Current provider tests use `gemini-3.5-flash-lite`, verified as available to the configured key. The USB bridge uses verified Firebase staging sessions, a ten-attempt daily per-user limit, twenty-attempt project limit and a cooldown. Restarting the local bridge resets its in-memory counters; it is a development tool and must not be deployed publicly. The production backend has separate durable allowance logic and remains undeployed/disabled for this workflow.
