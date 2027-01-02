# GymCoach Google Analytics / Firebase Analytics

## Implementation status

Native Firebase Analytics module is installed at the same version as the other Firebase SDK modules. Code is wired into app initialization, manual screen tracking, explicit auth events and app foreground/background transitions. Web deliberately remains a no-op until a web Analytics stream and consent implementation are configured. No provider secret or new API key is needed for mobile Analytics.

Staging native rebuilding and Firebase/GA console verification have now passed as recorded below. Production rebuilding and delivery verification remain required. Existing APKs without the Analytics native module cannot be updated by Metro alone.

Update, 30 December 2026: version-code-13 GymCoach Test was built and installed on the Galaxy A04e. Native SDK uploads, Firebase staging DebugView and Realtime were verified. Consent off/on and the corrected `usage_background` event were tested. See `../history/PROFILE_ANALYTICS_DEVICE_QA_2026-12-30.md`. Production delivery remains a separate release check.

## What you can measure

| Owner question | Report / event |
|---|---|
| How many people use the app each day? | GA active users; choose daily date range/granularity |
| Which hours are busiest? | GA Explore using Date + hour dimensions and Active users/Sessions; use property timezone |
| What do users prefer? | Pages and screens; manually labelled screen_view events for Today/Workout/Food/Progress/Profile and workout tools |
| How long do users spend? | Standard Firebase user_engagement / GA engagement time and engaged-session reports |
| When do users arrive or leave the foreground? | app_foreground and usage_background; background event includes bounded active_ms (app_background is SDK-reserved) |
| How often do users sign in/out? | login (method google/password), sign_up (password signup), logout (explicit UI sign-out) |
| How many people are online right now? | Realtime provides a recent activity window, not exact current presence or a signed-in account list |

Visits, sessions, unique users and login events are different metrics. Firebase sessions use a configured 30-minute inactivity timeout; foregrounding is not necessarily a new GA session. Closing/swiping away an app is not logout. OS process kills, crashes, power loss and lost connectivity cannot guarantee delivery of a final background/exit event. Use aggregated engagement metrics, not exact per-person attendance claims.

Use SDK engagement reports as the primary time-spent metric. `active_ms` is a supplementary foreground segment and may overlap SDK engagement; do not add both metrics together. Events can be delayed/batched. Hourly reports are not guaranteed second-by-second live counters. Multiple devices/reinstalls can appear as separate app instances; no Firebase UID is assigned as Analytics User-ID in this implementation.

## Consent and collected fields

- Collection is off by default. Version 14 removed the previous Optional usage analytics panel; existing choices persist, but fresh installations currently lack a replacement opt-in flow. Do not assume all installations participate. See ../history/ANALYTICS_REALTIME_RECHECK.md.
- Startup native metadata disables collection and automatic native Activity screen tracking. The privacy config plugin recreates these flags during future prebuilds; the current Android manifest also contains them.
- Explicit consent enables analytics storage, while Analytics advertising storage/user-data/personalization permissions remain denied. AdMob UMP is a separate app flow and still governs ad requests.
- No custom email, name, UID, exact DOB, weight, nutrition entries, allergies, health notes, camera media, AI prompts, raw routes or URL parameters are sent.
- Firebase's SDK still processes app-instance/device/app and general usage information under Google's terms. Do not describe it as zero-data or perfectly anonymous tracking.
- Only predefined event names, screen names and allowlisted scalar parameters are accepted. app_environment is staging/production. Native automatic collection may include standard device/app metadata and SDK-defined events.
- Opt-out stops application logging, disables SDK collection, clears local analytics data/instance state and records the preference. It does not erase events already uploaded to Google. Configure retention/deletion policy separately.
- Analytics consent is independent of optional crash diagnostics. Declining either must leave fitness tracking usable.
- All reports represent participating users. First signup/login before consent is not backfilled, preventing collection of pre-consent actions.

## Firebase / Google console setup

1. For production project `gymcoach-19790-prod`, check Project settings > Integrations > Google Analytics. Enable/link an appropriate GA4 property if not linked. Repeat separately for staging rather than mixing test traffic into production reports.
2. Confirm the Android app stream is for `com.gaurav19790.gymcoach`. The isolated `.foundation` package uses Firebase staging. Don't interpret staging activity as production users.
3. Rebuild native Android with the new module and metadata, install the correct build and opt in through the profile control. Inspect collection flags in the merged release manifest as part of bundle verification.
4. For test devices only: `adb shell setprop debug.firebase.analytics.app com.gaurav19790.gymcoach.foundation`. Open staging Firebase > Analytics > DebugView, opt in and navigate Today/Workout/Food/Profile. Check screen_view, app_foreground and explicit auth events. Do not sign out until you have access to sign back in.
5. Background and reopen; verify usage_background/active_ms and session engagement. Disable usage analytics, repeat actions and confirm no new custom events. After testing restore the original debug property, normally `adb shell setprop debug.firebase.analytics.app .none.`. Never enable production debug traffic silently.
6. In GA Realtime check recent traffic. In Pages and screens compare views/engagement. In Explore build Date + hour / Active users / Sessions report. Custom events appear in Events; register active_ms as an event-scoped custom metric with millisecond units if you need it in reports. app_environment can be registered as a user-scoped custom dimension.
7. Set property timezone for your business (India launch), retention, staff access roles and internal/test filters. Update privacy policy and Google Play Data Safety to match actual collection before releasing.

## Admin portal follow-up

The planned portal does not yet display GA reports. Later add a server-side GA Data API integration with authorized read-only property access and cached aggregates. Never put admin credentials/service secrets in the portal. The Analytics website already supplies reporting; its inclusion in our custom portal is separate work. Exact user-presence monitoring requires a separate backend presence/heartbeat design and cannot be inferred from logout events.

## Verification

Run TypeScript, targeted lint and analytics-policy tests. Policy tests check unknown-event rejection, stripping sensitive parameters and duration bounds. These do not replace native rebuild, consent restoration/revocation tests or DebugView delivery. Avoid claiming all hourly metrics are live until console linkage and device delivery have been observed.

Official references:
- https://firebase.google.com/docs/analytics/android/configure-data-collection
- https://rnfirebase.io/analytics/usage
- https://rnfirebase.io/analytics/screen-tracking
