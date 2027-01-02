# Calendar and Play bundle increment

## Delivered source

- Shared calendar picker in personal onboarding and Profile. Year/month selection avoids typing; day selection handles leap years and month lengths. Cancel preserves the previous value, future dates are disabled, and existing adult-age validation remains active. Stored values remain `YYYY-MM-DD`; no data migration is required.
- Explicit `firebase-play-internal` AAB profile uses `com.gaurav19790.gymcoach`, production Firebase, the existing upload credentials, automatic version-code increment, real store configuration and ad IDs. Staging controls, customer demo access and cloud AI are disabled.
- Production Firestore now uses the existing tested customer rules: verified owners can access their own account/fitness state; guests, other users and client-written billing data remain denied. The old deny-all release was backed up privately and deployed customer-rule contents were verified exactly. Firebase stays on Spark.
- Production Google provider is enabled, its OAuth client exists, and all four owner-supplied public certificate fingerprints are registered. Actual Play-installed Google login remains an internal-track device check.

## Release boundary

This is a candidate for Google Play **internal testing**, not certification for public rollout. No Play upload or rollout is performed here.

Still required before public monetized rollout:

1. Confirm the published privacy, terms and account-deletion URLs and configure them. The local Terms URL is blank; native purchase controls deliberately remain disabled when required legal links are absent. The supplied privacy URL is included in the candidate profile.
2. Test Play license-test purchase, restore, expiry/cancellation, premium unlocks and ad removal using the main package. Verify consent and banner/interstitial/rewarded behavior; avoid tapping live ads during testing.
3. Check the highest version code across every Play track/draft before upload, then use internal testing and the Play pre-launch report.
4. Physically validate supported form/rep tracking. Automatic exercise recognition and live cloud photo/video coaching are not delivered. Cloud AI awaits an approved provider/backend and future spending authorization.
5. Rotate the RevenueCat secret previously shared in chat; private keys must stay outside the APK and repository.

## Verification so far

- TypeScript and lint passed; 88 unit tests passed using serialized execution to fit this machine's memory.
- Browser coverage: 46 full-mode cases passed, plus all 10 Firebase authentication cases in a separate run with the required Firebase runner flag. The six core/customer-export cases are covered separately by CI. The initial calendar test expected an ARIA attribute not emitted for web buttons; it now checks the actual clamped date shown to the user. No app date calculation was changed to satisfy that assertion.
- [GitHub quality run 51572368780](https://github.com/gaurav19790/React_native_project-1/actions/runs/51572368780) passed for source commit `785a917`, including both Firebase rule suites, Android/iOS bundles and separate core/customer gates.
- Production verified-owner rules and the payload index exemption are deployed. Google provider is enabled and supplied certificate fingerprints are registered. Spark billing is unchanged.
- EAS free Android build quota was exhausted, so no cloud build was created. Its version counter advanced from 9 to 10. A local release build is using version code 10 and the existing upload credentials, with SDK downloads, temporary files and Gradle caches on D:.
- Previous temporary phone keep-awake and camera permissions were restored and verified. The private test screenshot was removed; no owner fitness records changed.

Final AAB path, signature, manifest and native alignment results will be added when local compilation finishes. Review-branch changes are not automatically merged or published.

## Final signed artifact

- File: [GymCoach 1.0.7 (10), signed AAB](../../artifacts/history/builds/GymCoach-1.0.7-10-Play-Internal.aab), saved locally under `D:/fitness/artifacts/` (binary artifacts are intentionally not committed).
- Main package `com.gaurav19790.gymcoach`, target API 36, version name 1.0.7, version code 10.
- Built unsigned by [GitHub CI run 51824536675](https://github.com/gaurav19790/React_native_project-1/actions/runs/51824536675) from `e5453f2`; downloaded and signed locally with the previously confirmed upload certificate. The upload keystore/passwords were not sent to GitHub.
- Google bundletool validation, signature verification, upload-certificate match, non-debuggable release manifest, production AdMob App ID and 16 KB bundle packaging alignment passed.
- All 74 checked 64-bit native libraries passed ELF 16 KB alignment. Embedded configuration points to `gymcoach-19790-prod` with staging flags false.
- SHA-256: `F19D62E773E8317978EB764B24360C3D49604EEFDCCBF8C9441C606EDB74FBBF`.

Upload to Google Play Internal testing first. Public rollout remains pending the legal links, Play-installed sign-in, real license-test purchase/restore/expiry, ad delivery/removal and physical form/rep validation listed above. Native purchase controls remain disabled while Terms are missing. No Play upload, merge or public rollout was performed.
