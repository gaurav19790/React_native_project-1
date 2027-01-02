# Membership and single-device release 14

## Changes

- Profile shows Your membership immediately after the name, goal, weight and training summary, before the four profile sections.
- The card opens the existing store-priced membership offering, manages an active subscription, and exposes Restore purchases for a signed-in Android account. There are no locally invented prices or paid entitlements.
- Removed the duplicate Firebase Account & Privacy membership card and its Optional usage analytics / Optional crash diagnostics panels. Removed the crash panel from the legacy account UI too. SDKs and existing consent preferences were not silently enabled by this UI change; new installs still default to collection disabled.
- Single-device account sessions use a private `deviceSessions/{uid}` Firestore document. A newer Firebase-signed `auth_time` can replace the previous session. Restarting an older session cannot overwrite it. Installation UUIDs are stored through the existing device-storage abstraction (encrypted on Android).
- The app verifies its device session before exposing the signed-in application and observes replacements. It signs out the previous session after receiving a confirmed replacement. Initial device verification requires an internet connection.
- Firestore rules reject fitness/account-data access with an older authentication time after an account has adopted device sessions. Older app versions retain access until that first claim, to avoid blocking all existing installs during rollout.
- Sessions whose sign-ins share the same one-second Firebase auth timestamp on different installations are rejected by the app; retry sign-in. This is account-session control, not tamper-proof hardware binding or global Firebase refresh-token revocation.

## Verification

- TypeScript passed; targeted ESLint passed after fixing the effect cleanup warning.
- 124 unit tests passed, including first claim, same-device resume, device switching, stale-session replay, timestamp collisions and invalid session data.
- Four Firestore emulator test groups passed. They include newer-device replacement, old-token read/write/delete denial, forged timestamps, cross-account reads, session enumeration and replay rejection, and the existing data/schema/deletion controls.
- Exact rules source deployed and read back on staging and production; billing unchanged. Reports and rollback snapshots: `artifacts/qa/gymcoach-19790-{staging,prod}-device-session-*`.
- Connected Samsung phone loaded the current source through Metro, retained its Google profile and passed the new session bootstrap. Membership plan and restore buttons were observed below the profile summary. The two removed settings were absent from Account & Privacy.
- Membership screenshot: `artifacts/qa/screenshots/profile-membership-top.png`.
- Repository secret check and store-listing metadata check passed.

## Release and remaining checks

Requested artifact: signed production `com.gaurav19790.gymcoach`, version 1.0.9 / code 14, Android target API 36. Build script: `scripts/build-production.ps1`; build log: `artifacts/qa/production-14-build.log`. Bundle verification must finish before treating the artifact as validated.

Actual two-physical-phone switching and a Google Play sandbox purchase/restore have not been completed in this pass. The isolated `.foundation` test app deliberately disables real purchases. Offline phones cannot receive an immediate replacement notification; their old token is denied by Firestore when used online. This feature does not remotely erase cached data or restrict a single Google Play purchase across different GymCoach accounts; RevenueCat transfer policy controls that separate case. Future privileged AI/admin endpoints must enforce the same session cutoff, because Admin SDK calls bypass Firestore rules. Cloud AI remains off and no paid cloud resources were provisioned.

An AAB build and automated checks do not establish that every feature or production service is flawless. No Play upload or public rollout is performed by this task.

## Build bottleneck investigation

The first optimized build was interrupted during R8 and left no AAB. A subsequent build uses `-SkipOptimization`, which disables optional minification and resource shrinking while retaining release signing and API 36 targeting. A thread dump of that retry confirmed required D8 dex merging (`D8.run` / `D8DexArchiveMerger.mergeDexArchives`) was actively running. Windows had about 355 MB free RAM; after the owner closed apps, about 650 MB was available and the build advanced to native C/C++ compilation. Ninja, clang++ and the native linker were observed running. CMake emitted an object-path-length warning; no compilation failure had been reported at that observation. Future production-build JVMs are capped at two visible processors to reduce internal compiler worker pressure even when Gradle itself has one worker. The running retry was not restarted for that setting.

## Newly confirmed public-launch blocker

The retry later failed in `:app:buildCMakeRelWithDebInfo[armeabi-v7a]`: Ninja could not create the long gesture-handler object directory. The old CMAKE_OBJECT_PATH_MAX=210 setting was too restrictive to hash this source path successfully. A CMake-only preflight using 250 configured successfully and changed the generated Ninja path from the deep original source hierarchy to a hashed path. The production script now applies 250. A separate PowerShell 5 native-stderr/ErrorAction issue obscured the primary build log; the wrapper now captures stdout/stderr as text and checks the native exit code. The next retry uses PowerShell 7 and two visible Java processors. No AAB may be described as available until that retry and bundle verification complete.

During this release pass, HTTPS GET requests to all three configured production legal URLs returned 404: `/privacy.html`, `/terms.html`, and `/delete-account.html` on `https://gymcoach-19790-prod.web.app`. The purchase UI intentionally requires valid, GymCoach-specific privacy and terms pages, so new purchases remain disabled until they are published at the configured addresses (or valid replacement URLs are built into the app). Existing restoration and subscription management remain separate actions.

The existing files under `docs/legal` are owner-review drafts, not published policies. Retention decisions are still explicitly outstanding in the privacy draft. Updated drafts describe device-session records and the current optional-telemetry behavior. The owner was asked for working published URLs or review of these drafts; no legal page was published without that review. A signed AAB is not a claim that this launch blocker is resolved.

## Completed production bundle verification

The detached build finished successfully (1261 tasks, 562 executed). Final artifact: artifacts/GymCoach-1.0.9-14-Production.aab, 163,957,508 bytes. SHA-256: 481dd4e3085db7791fb98a4181227216fe8535ebbf77a862cfe1b3b7e56dcb91. Verification report: artifacts/GymCoach-1.0.9-14-Production.verification.json. Package com.gaurav19790.gymcoach, version 1.0.9/code 14, target API 36. Signature and bundletool validation passed, signer matches the confirmed upload certificate, all 74 checked 64-bit native libraries passed 16 KB ELF alignment, and bundle packaging requests PAGE_ALIGNMENT_16K. An additional read of the final bundle manifest confirmed debuggable is not enabled. Build used SkipOptimization (release signing retained; optional shrinking/minification disabled). No Play upload or rollout was performed.

RevenueCat default offering now returns both Android packages; coach_plus entitlement and Play product mappings were corrected. See REVENUECAT_PAYWALL_CONFIGURATION.md. The remotely designed flow remains a saved draft, and the app still uses its existing custom membership UI. Phone testing used current staging JavaScript with installed native build 13, not a new standalone APK. Production checkout remains blocked by HTTP 404 legal pages. Two physical-device switching and a real Google Play purchase/restore/ad-removal test remain outstanding. Food scan redesign, Progress calendar and later step counting are not claimed as new features in this bundle.
