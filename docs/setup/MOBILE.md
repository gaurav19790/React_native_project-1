# Android and iOS

> **Native startup blocker discovered on 3 December 2026:** do not publish the 1.0.6/code8 AAB or APK. A physical Samsung Android14 test installed successfully, then crashed in WorkManager initialization because R8 removed reflective no-argument constructors. Its earlier signature/API/ELF checks did not establish startup viability. Source 1.0.7 adds explicit WorkDatabase/WorkDatabase_Impl and InputMerger keep rules. A replacement minified device-preview APK is being built and must pass device startup before release use. The preview uses test ads; production provider/legal setup remains a separate requirement.


The onboarding, exercise database, photo references, manual workout builder, saved routines, tracking, accounts, and AI request UI are shared React Native components. The exercise catalog is bundled for offline searching; photos require an initial network fetch and use Expo Image disk caching. Missing images show retry controls and retain text instructions.

The dependency set is aligned with Expo 58, React 19.3, and React Native 0.88.

## Development and builds

The Android package in `app.json` is `com.gaurav19790.gymcoach`. The iOS bundle identifier remains `com.fitform.mobile`. `eas.json` includes development, internal preview, and production configurations. Configure an Expo project and build credentials for your account before using EAS:

For an update to the existing Google Play app, confirm its exact package ID in Play Console before building. The supplied listing URL was duplicated and contained `com.gaurav19790.gymcoacha`, which differs from the explicitly requested `com.gaurav19790.gymcoach`; the public listing could not be verified during this change. An update must use the existing app's package, signing configuration, and a higher Android version code. With Play App Signing, configure EAS to use the existing accepted upload key; do not generate a replacement key unless following Google's upload-key reset process. Set the EAS remote Android version above the latest uploaded version before relying on automatic increments. Configure the RevenueCat Google Play app for that same verified package.

### Existing upload-key signing check

The `signing-check` EAS profile extends production but uses the ignored local `credentials.json` and does not automatically increment versions. That credentials file references the supplied keystore in Downloads; passwords and the private keystore must not be committed. The certificate SHA-256 was matched against the fingerprint the user supplied and confirmed as the Play Console **Upload key certificate**. The public certificate and verification reports are in `artifacts/signing-check/`.

```powershell
npx eas-cli@latest build --platform android --profile signing-check
```

This profile creates an AAB for signature verification, without submitting it to Google Play. The first signing-check artifact used version code 1; subsequent builds read the current EAS remote version. Before an actual update, set a version code above the highest uploaded Play version and configure production to use this verified upload key (through EAS credentials or an explicitly reviewed local-credentials setting). The upload certificate can differ from the app-signing certificate used by Google to sign distributed APKs. A successful signing check does not establish functional production readiness.

### Current Android device build

Source **1.0.7** includes an Android release-startup fix. The **1.0.6/code8** AAB/APK passed structural validation but crashed on a physical Samsung Android14 device because R8 removed reflective WorkManager/Room constructors. Do not publish code8. Its verification report now records the device failure, and `scripts/verify-android-bundle.py` rejects its missing constructors.

The replacement **device-preview** profile produces a minified, signed APK using the verified local upload key and the production public Supabase/RevenueCat configuration, with **Google test ads** enabled. EAS assigned its current build **code9**. It uses package `com.gaurav19790.gymcoach` and API36. The current build ID/status are under `artifacts/android-device/`.

```powershell
npx eas-cli@latest build --platform android --profile device-preview
adb devices
adb -s YOUR_DEVICE_SERIAL install -r artifacts/android-device/GymCoach-1.0.7-9.apk
adb -s YOUR_DEVICE_SERIAL shell am start -W -n com.gaurav19790.gymcoach/.MainActivity
```

This APK is for native testing. Future Play updates use `release-candidate` to produce an AAB with a higher unused remote version code after provider/legal setup and device verification. Both profiles use the verified local credentials; neither submits to Play.

`expo-build-properties` explicitly pins `targetSdkVersion: 36` and preserves the reflective WorkDatabase and InputMerger constructors while retaining release shrinking. The bundle verifier checks package/version/upload certificate, target API, bundle structure, reflective constructors and 16KB native alignment. Successful structural verification alone cannot replace cold-start testing on Android.

The launcher icon is `assets/brand/gymcoach-icon.png`; upload `assets/brand/play-store-icon.png` separately to the Play listing. See [release readiness](../history/RELEASE_READINESS.md) for unresolved production setup.

```powershell
npx eas-cli login
npx eas-cli build:configure
npx eas-cli build --platform android --profile preview
npx eas-cli build --platform ios --profile preview
```

The Android preview produces an APK. The iOS preview targets the simulator; it requires a Mac to run. For a real iPhone, use an appropriate development/distribution profile and Apple signing credentials. Local iOS builds require macOS and Xcode. Windows can prepare JavaScript bundles and submit cloud builds but cannot run Xcode locally.

Use an Expo development build for the native pose-detection camera and RevenueCat modules. `expo-dev-client` is installed. Expo Go cannot validate real store purchases. Native camera permissions are requested by the existing pose-detection integration. See [RevenueCat setup](REVENUECAT_SETUP.md) for store credentials, backend deployment, restore behavior, and purchase tests.

```powershell
npm run android
# On macOS with Xcode:
npm run ios
```

## Verification boundary

`npm run build:native-bundles` checks Metro/JavaScript compilation for both native platforms. Desktop and mobile-viewport browser tests cover the shared flow. These checks do not create an APK/IPA, execute native components, verify store signing, or replace device tests. No connected Android device was present during development, and this Windows machine cannot execute an iOS build. EAS builds have not been submitted from this session.

Before mobile release, verify: camera permissions and pose detection, keyboard/scroll behavior, image loading/retry/cache, Android back navigation through nested exercise dialogs, safe areas, background/resume auth, offline queued sync, confirmation/recovery emails, accessibility with TalkBack/VoiceOver, and RevenueCat purchases/restoration on physical devices. Native billing code is implemented but requires dashboard setup and sandbox validation.

## Food photos and upgraded form cues

The current app adds an Expo Image Picker permission plugin and Expo Image Manipulator. Rebuild the native app to apply permissions. Live pose frames remain on-device; selecting a food/form photo only previews it locally until an authenticated user explicitly consents and requests cloud review. Pause live form tracking before opening the form-photo camera. Squat/push-up camera cues are experimental heuristics, and source landmarks must be evaluated on physical devices before making accuracy claims. See [the detailed feature notes](../product/NUTRITION_AND_FORM.md).
