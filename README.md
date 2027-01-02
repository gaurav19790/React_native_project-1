# GymCoach

GymCoach is an Expo and React Native fitness app. It supports workout planning, set logging, nutrition tracking, form review and progress history.

**[Open the component guide](docs/COMPONENT_GUIDE.md)** to find a screen, see what each file does or trace a saved workout from the button to the database.

## Where to start

| I want to change | Open |
| --- | --- |
| Startup, login or onboarding | [App entry](src/app/index.tsx) · [Account](src/features/account/) · [Onboarding](src/features/onboarding/) |
| Tabs, bottom spacing or shared dialogs | [Navigation](src/navigation/main-tabs.tsx) |
| The dashboard and muscle picker | [Home](src/features/home/) |
| Training plans, sets and workout history | [Workouts](src/features/workouts/) |
| Form Studio and camera counting | [Form tracking](src/features/form-tracking/) |
| Meals, charts or personal details | [Nutrition](src/features/nutrition/) · [Progress](src/features/progress/) · [Profile](src/features/profile/) |
| Free and Plus benefits or ad placements | [Membership](src/features/membership/) · [Ads](src/features/ads/) |
| Colors, buttons and date input | [Shared UI](src/shared/ui/) |
| Saving, recovery or Firebase | [State](src/state/) · [Services](src/services/) · [Firebase rules](firebase/) |

## Local development

Use the [project Node version](.node-version). Run `npm ci` for a fresh checkout. Review [.env.example](.env.example) and [mobile setup](docs/setup/MOBILE.md) before connecting a backend. Keep credentials, signing keys and local environment files out of Git.

| Command | Purpose |
| --- | --- |
| `npm run web` | Start the web development server. |
| `npm run android` | Build and run the native app on a configured Android device or emulator. |
| `npm run check` | Run TypeScript, lint and the unit tests. |
| `npm run test:e2e` | Run the browser tests. Use the [test configurations](docs/COMPONENT_GUIDE.md#verification) for the relevant release mode. |
| `npm run build:native-bundles` | Check Android and iOS JavaScript and assets. Signing is a separate release step. |
| `npm run check:foundation` · `npm run check:secrets` · `npm run check:store` | Check Firebase configuration, repository contents and Play listing files. |

## Reference

- [Setup](docs/setup/) covers mobile builds, sign-in, release modes, RevenueCat and AdMob.
- [Product notes](docs/product/) explain feature decisions. [Planning](docs/planning/) contains proposals and research. [History](docs/history/) preserves earlier architecture and dated QA results.
- [Exercise data license](docs/EXERCISE_DATA_LICENSE.md), [legal drafts](docs/legal/) and [Play Store listing](store/google-play/) have separate purposes.
- Local release downloads stay in `artifacts/`. Automated screenshots and test results go into `artifacts/qa/`. Older builds, logs and test evidence are in `artifacts/history/`. Original owner-provided planning files are in `docs/reference-local/`. These local files are ignored by Git.
