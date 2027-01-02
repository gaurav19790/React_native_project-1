# Profile redesign and Analytics device verification

Verified on the connected Samsung Galaxy A04e, 30 December 2026. Scope: isolated GymCoach Test staging app, not the public Play release.

## Installation proof

- Before: installed version code 12; available local APK was dated 29 December.
- Built successfully: 695 Gradle tasks, 24m24s on the low-memory laptop.
- After installation, Android package manager reported:
  - Package: `com.gaurav19790.gymcoach.foundation`
  - Version name: `1.0.8`
  - Version code: `13`
  - Target SDK: `36`
  - Last update: `2026-12-30 19:03:40` (phone local time).
- Connected the installed native app to current source through the staging Metro server on USB port 8083. The test app needs that local development server for its JavaScript; this is not a standalone production APK.

## Profile results

- Removed the top session control. One session footer appears after the profile section content, including below Help & Legal on Account & Privacy.
- Verified `Account session` and `Sign out / switch account` at the bottom of the phone screen.
- Account & Privacy now uses matching themed cards, icon headers and consistent action rows for sign-in/sync, membership, privacy controls, data and help/legal.
- Account-deletion confirmation is collapsed initially. Opening/closing it clears its confirmation/password inputs. No deletion was performed.
- Verified readable light and dark renderings; restored original System appearance and confirmed its selected state.
- Existing Google session and saved profile remained available. Actual logout/relogin, deletion and payment actions were not exercised in this pass.

## Analytics results

- Before consent, the native SDK reported denied Analytics storage and measurement disabled.
- Toggled Optional usage analytics on in Account & Privacy. UI showed `Usage analytics on`; SDK confirmed granted Analytics storage and measurement enabled.
- Recorded Profile, Workout, Food and Today screen views plus app-foreground/session/engagement activity.
- Google Play Services Analytics logs for this exact package showed successful bundle uploads with HTTP 204 and the staging Firebase app ID.
- Visually observed Firebase staging DebugView receiving events. At one observation it showed 13 total events, including 6 screen views and 4 app-foreground events, plus first-open/session/engagement activity. `app_environment=staging` appeared in user properties.
- Visually observed staging Realtime showing 1 active user in the last 5 minutes and 30 minutes. This is a recent activity window, not exact live presence.
- Caught and fixed an integration bug: Firebase reserves `app_background`; renamed the custom event to `usage_background`. Retest showed `usage_background` with `active_ms` in the upload pipeline.
- Moved environment-property assignment after collection is enabled, because the SDK dropped properties set while collection was disabled.
- Opt-out test: UI showed off; SDK disabled measurement, denied Analytics storage and reset local Analytics data. Subsequent Workout navigation did not produce a new custom screen-view entry while disabled.
- Re-enabled Usage Analytics at the end for continued testing. Opt-out/reset/re-enable may create a new app instance; test user counts should not be treated as precise account counts.
- Login/signup/logout event source wiring is present but those auth actions were not exercised in this pass. No claim of every Analytics event being independently tested.
- Source TypeScript and targeted lint checks passed. Analytics policy tests passed, including reserved-name rejection, sensitive parameter stripping and duration bounds.

## Supporting fixes and cleanup

- Fixed browser helper startup by recreating the empty original workspace directory. Project source remains on D:.
- Metro hit a watcher timeout. Excluded backend dependencies and Android generated build folders from Metro's watch scan; restarted successfully on 8083.
- Stopped the now-idle GymCoach Gradle daemon after compilation to free RAM.
- Restored temporary device properties: Analytics debug package, FA/FA-SVC logging tags to their original empty values; USB stay-awake restored to `0`.
- Crash diagnostics remained off. No fitness measurements or diary entries were edited by these tests.

## Evidence files

- `artifacts/qa/screenshots/profile-account-redesign.png` — dark Account & Privacy cards.
- `artifacts/qa/screenshots/profile-account-light.png` — verified light rendering.
- `artifacts/qa/screenshots/profile-session-footer.png` — bottom session control.
- `artifacts/qa/screenshots/analytics-enabled-phone.png` — Analytics on after final verification.
- Firebase DebugView and Realtime were observed in the owner's open browser; screenshots were displayed during the task, not exported from the browser.

## Production boundary

Production users need a rebuilt release containing the Analytics module and these source changes, correct production Firebase/GA linkage, consent, and updated privacy/Data Safety disclosures. Staging verification does not prove production ingestion. No Play upload or public rollout was performed.
