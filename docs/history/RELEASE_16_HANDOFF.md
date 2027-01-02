# GymCoach 1.0.11 / Android version code 16

Signed local release bundle: artifacts/GymCoach-1.0.11-16-Production.aab (163,988,958 bytes).

SHA-256: de81a1db0b0e21ae7ca272c90d773995681c26ddf4e7db107cfb1044f6eca02c

Verification completed on 3 January 2027 (local time):

- Package com.gaurav19790.gymcoach; version name 1.0.11; version code 16.
- Target API 36; bundletool format validation and JAR signature validation passed.
- Signer matches the previously owner-confirmed Play upload certificate (SHA-256 beginning 79:A7:C4:DA).
- All 74 checked 64-bit native libraries passed 16 KB ELF alignment checks; bundle packaging requests PAGE_ALIGNMENT_16K.
- Both private server keys in the ignored local backend configuration were checked and are absent from the AAB.
- Native R8 optimization was disabled for this memory-constrained local build, matching the previous local release workflow. The bundle is signed as release, not debug.
- Build succeeded in 21 minutes; final validation completed afterward. Earlier interrupted logs are retained locally.

Source backup: branch codex/firebase-foundation-20261209 in gaurav19790/React_native_project-1. Source fixes through commit 37c3192 include platform-resolved ad imports; Android continues resolving the native implementation while web avoids importing native-only AdMob modules.

This release includes compact weekly progress/calendar, free seven-day history, paid full retained history, staged profile preference saving, strict primary-muscle workout focus, all-weekday selection, and paid nutrition tracking with a free food-estimate trial policy.

Important limits:

- Production cloud AI stays disabled. The free three/month and paid ten/day scan policies are prepared; no working cloud scanner is advertised in this AI-off build. Backend deployment/billing were not changed.
- No Play Console upload was performed. Confirm that code 16 is unused across production/testing/drafts when uploading.
- Structural/signature checks are not full release-device or purchase/restore verification. The new subscription gating still needs paid-device acceptance testing. Earlier manual-nutrition browser scenarios need a paid/tester fixture for their editor flows.
- Unit tests: 166 app tests and 12 AI-backend tests passed before this packaging cycle; the repository secret guard also passed after backup hardening. Full latest GitHub CI status is separate from these local results.

Keystores, credential files, private environment files, dependencies and build output are excluded from Git. Reviewed native build source is backed up in native-config/.

Next authorized work: Node/Express admin portal, initial administrator gauravlaunchroom@gmail.com, verified identity and privileged server role required before data access. No administrator claim has been granted yet.
