> Historical reference. For the current project structure and setup, use the [project overview](../../README.md) and [component guide](../COMPONENT_GUIDE.md).

# GymCoach

An Expo / React Native fitness app for web, Android, and iOS. This upgrade adds a deployable SaaS foundation to the existing workout, food, weight, and challenge tracker.

**Firebase free-first work:** see the [foundation decisions and developer setup](../planning/FIREBASE_FOUNDATION.md). The existing customer flow still uses Supabase while Firebase staging and migration safeguards are prepared. Cloud Functions, Cloud Storage and paid AI remain outside the zero-budget foundation.

## Try it now

```powershell
npm install
npm run web
```

Choose **Build my plan** on the welcome screen, or **Explore local demo** on later visits. No account or paid service is required. Complete the six onboarding steps, review your starter plan, and start tracking. Draft onboarding answers and completed tracking data persist on your device. Existing MVP tracking data is retained; old profiles are asked to complete the new identity questions.

## What is implemented

- Name, birth date, city/country, goal, measurements, experience, schedule, equipment, diet, allergies, and training limitations.
- Adult profile validation; age derived from birth date; review before onboarding completes.
- Optional AI goal interpretation with an explicit “use this goal” action; optional AI plan explanations. AI responses never change measurements or calorie targets.
- Profile-based workout scheduling with equipment filtering, shorter sessions, and recovery days. This is a starter routine, not a medically assessed prescription.
- Existing workouts, approximate meal logging, progress, form-checker route, and challenges.
- A searchable catalog of 868 exercises with two reference photos and written instructions each, muscle/equipment filters, a manual workout builder, editable sets/reps/rest, saved routines, and AI-assisted selection from verified catalog IDs.
- Email/password accounts, email confirmation, password recovery code entry, session persistence, and sign out.
- Private, user-scoped cloud state with database RLS, device caching, queued sync, and explicit conflict resolution.
- Starter and Coach Plus membership, server-enforced monthly AI allowances, web Stripe Checkout, customer portal, and signed idempotent subscription webhooks.
- RevenueCat Android/iOS subscriptions with localized monthly/annual plans, restoration, store management, and server-verified entitlement syncing.
- Explicit demo-data import, JSON data export, account deletion, and separate AI consent.

**Deployment status:** six migrations and nine Edge Functions are deployed to the connected Supabase project, and EAS production has its public client settings. AI and real store payments still need provider credentials, public legal URLs, production email delivery and device validation. See [release readiness](RELEASE_READINESS.md) for the current state. Prices come from Stripe on web and RevenueCat store offerings on mobile. The demo intentionally does not pretend to call AI or charge payments.

## Connect Supabase

1. Create a Supabase project. Copy `.env.example` to `.env`, then set the project URL and **public anon key**. Never put service-role, Stripe, or OpenAI secrets in the client environment.
2. Install the Supabase CLI and sign in. Link this folder to your project:

   ```powershell
   supabase login
   supabase link --project-ref YOUR_PROJECT_REF
   supabase db push --remote
   ```

3. Enable email/password authentication, email confirmation, and a production email sender in Supabase Auth. Set Site URL to your web app origin and allow its auth redirects. For the code-based password reset UI, customize the **Reset Password** email template to show `{{ .Token }}`. The signup confirmation link should return to the web app. Native deep-link confirmation/recovery needs separate device validation before a mobile release; the recovery-code path avoids relying on a native link.
4. Copy `supabase/.env.example` to `supabase/.env`, fill server secrets, and set `APP_ORIGIN` to the exact web origin. The app defaults to `http://localhost:8081` for local development.
5. Deploy:

   ```powershell
   supabase secrets set --env-file supabase/.env
   supabase functions deploy ai-coach
   supabase functions deploy workout-assistant
   supabase functions deploy vision-assistant
   supabase functions deploy billing
   supabase functions deploy stripe-webhook
   supabase functions deploy delete-account
   supabase functions deploy revenuecat-sync
   supabase functions deploy revenuecat-webhook
   supabase functions deploy report-ai
   ```

6. Restart Expo after changing public environment variables. Register two test users and verify that each gets their own profile and logs.

The function gateway JWT setting is off in `supabase/config.toml` deliberately: all user endpoints authenticate the bearer token using `auth.getUser` on the server, and the webhook authenticates Stripe’s raw-body HMAC. Missing, invalid, expired, and deleted-user tokens are rejected before access to user data. CORS is restricted to `APP_ORIGIN`; CORS is not relied upon for authentication.

## Connect AI

Set `OPENAI_API_KEY` and `OPENAI_MODEL` in server secrets. Choose an available model supporting the Responses API and strict structured output. The default example is `gpt-4.1-mini`; availability depends on your API account. The client sends no API key. The server validates input, checks consent, reserves usage atomically, requests a structured response with `store: false`, validates the result, and returns a reviewable explanation.

Starter includes **3** requests per UTC calendar month; active Coach Plus includes **60**. Goal interpretation and explanations both count. Failed upstream calls also consume a reservation to keep spend bounded; explain this policy in your published pricing. There is no unlimited tier. Names, exact birth dates, city, and country are excluded from structured AI payloads; users can still put identifying information in free text, which is sent as entered. Goal text and optional health notes are sensitive; consent copy describes the transfer. `store: false` does not by itself establish a no-retention contract with the provider.

## Connect Stripe (web)

1. Start in Stripe test mode. Create recurring Coach Plus monthly and annual prices. Set `STRIPE_PRICE_MONTHLY_ID`, `STRIPE_PRICE_ANNUAL_ID`, and `STRIPE_SECRET_KEY` in server secrets. The existing `STRIPE_PRICE_ID` remains a monthly fallback.
2. Enable Stripe Customer Portal and allow cancellation/payment method changes. Enable **immediate cancellation** if users should be able to delete their account immediately; otherwise deletion waits until the subscription ends.
3. Add a webhook endpoint at `https://YOUR_PROJECT_REF.supabase.co/functions/v1/stripe-webhook` and subscribe to:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
4. Set `STRIPE_WEBHOOK_SECRET` using this endpoint’s signing secret and redeploy if needed.
5. Test checkout, renewal, payment failure, cancellation, duplicate delivery, and portal return. Membership is granted only by verified server processing, never the success URL. Open Profile and choose **Sync & refresh** after returning from checkout.

Checkout returns server-configured URLs and price IDs only, reuses pending sessions, and rejects a second live subscription. Webhooks fetch current Stripe state, check ownership and the configured price, and apply updates transactionally with event deduplication and ordering checks. Account deletion checks live billing, blocks while a subscription exists, and expires pending checkouts. Billing financial records in Stripe are retained under your Stripe retention settings; they are not deleted by the fitness account deletion flow.

## Connect RevenueCat (Android/iOS)

See [the complete RevenueCat setup guide](../setup/REVENUECAT_SETUP.md). Create the `coach_plus` entitlement and a current offering with Monthly and Annual packages, connect both stores, configure platform public SDK keys and server-only API/webhook secrets, publish Privacy/Terms URLs, and deploy the new migration/functions. Rebuild the native app and test store purchases, restoration, renewals, refunds, cancellation, and account switching on real devices before live sales. Stripe remains the web payment provider. Native subscription code is implemented; external account setup and actual store purchases have not been verified.

## Build and checks

```powershell
npm run check
npm run build:web
npx playwright install chromium
npm run test:e2e
```

Unit/integration tests exercise real PostgreSQL behavior through PGlite: RLS across two users, denied direct writes, revision conflicts, quota limits, webhook idempotency/order, and cascading deletion. Client tests cover date/profile validation, schedule length, equipment selection, recovery days, allergy behavior, and AI payload minimization. Browser tests cover onboarding validation, draft resumption, completing a home routine, tracking, and reload persistence. Edge Functions use Deno; check with:

```powershell
deno check supabase/functions/ai-coach/index.ts supabase/functions/billing/index.ts supabase/functions/stripe-webhook/index.ts supabase/functions/delete-account/index.ts
deno test --allow-env supabase/functions/_shared/stripe.test.ts
```

Live provider and multi-device network tests remain required after connecting your project. The native camera feature requires an Expo development build and on-device testing; it is not covered by the web checks.

The Expo 58 dependency set was rebuilt from a clean resolution and aligned with the SDK. The production dependency audit reports 4 moderate advisories, 0 high, and 0 critical; these involve the Expo/fingerprint/minimatch and pose-detection dependency chain. Review compatible upstream fixes before a public launch rather than forcing an unrelated SDK downgrade.

See [ARCHITECTURE.md](ARCHITECTURE.md) for the system design, current tradeoffs, and launch roadmap.

## Exercise database and workouts

The shared catalog comes from [Free Exercise DB](https://github.com/yuhonas/free-exercise-db), pinned to the commit recorded in `src/data/exercise-source.json`, under the [Unlicense](../EXERCISE_DATA_LICENSE.md). The snapshot contains 876 source entries. Three without two photos and five without written instructions are omitted, leaving **868 published exercises**. This is a broad starting catalog, not a claim to include every possible exercise variation or professionally validated technique.

`src/data/exercises.json` is the offline source. Catalog schema and generated seed are included in the Supabase migrations. `npm run catalog:seed` regenerates the seed from that pinned snapshot; apply `supabase db push` to install it. Signed-in clients can read, but cannot edit, the shared catalog. Photos use commit-pinned HTTPS image URLs and cache through Expo Image; the text/search catalog is bundled. Missing photos have a retry state. For controlled availability, move the licensed image files to your own object storage/CDN before public scale.

In **Workout**, choose **Exercise library & workout builder**. Browse by name/muscle/equipment, inspect photos and instructions, add movements, and open **My workout** to change order, sets, reps, and rest. Save a routine to use it in the existing workout tracker. Saved routines are part of your private state and sync/export with other fitness data. Up to 50 routines with 12 exercises each are supported. Deleting a routine does not erase previously recorded exercise completion history.

**AI coach** calls the authenticated `workout-assistant` function. It queries the central catalog, filters available equipment/experience, uses the existing monthly allowance, and validates all returned IDs, duplicates, set ranges, and estimated session duration. A suggestion only replaces the draft after explicit review; it becomes a saved plan only when the user saves it. Profiles with training limitations are directed to manual selection with qualified guidance. Source equipment metadata is imperfect; users must verify the apparatus and suitability shown in the reference photos.

See [MOBILE.md](../setup/MOBILE.md) for Android/iOS build profiles and the exact native testing boundary. Both platforms' JavaScript/Hermes bundles were exported successfully; signed APK/IPA builds and on-device testing remain pending.

## Welcome and membership polish

The first run now introduces GymCoach before the personal questions, shows the real starter plan, and then presents an optional Coach Plus offer with monthly/annual choices. Current prices, billing periods, and annual savings come from server-validated Stripe prices; no demo prices or free trials are invented. The free Starter path remains available. New accounts can explicitly import a local completed plan before repeating onboarding. See [the first-run design notes](../product/ONBOARDING_AND_BILLING.md) for references, purchase behavior, and native limitations.

For an already installed Chrome browser, set `PLAYWRIGHT_CHANNEL=chrome` when running browser tests. To test a separately served production build, set `E2E_BASE_URL` to its localhost URL; the test runner then uses that server directly.

## Food diary and form coaching

Food now includes portion-aware manual entries, breakfast/lunch/dinner/snack groups, edit/repeat/remove, daily history, a six-food USDA reference library, and optional reviewed photo/description estimates. The former name-based calorie guesses are removed. Workout → Check my form now offers beginner/intermediate technique guides, phase-aware on-device cues for squats and push-ups, and optional limited still-photo observations. It does not score overall form or promise injury prevention.

Deploy `vision-assistant` and configure an image-capable `OPENAI_VISION_MODEL` for cloud photo assistance. No database migration is needed for meal metadata. See [nutrition and form setup/limits](../product/NUTRITION_AND_FORM.md) for privacy, model configuration, references, tests, and native device QA.

## Lean muscle and training progression

Choose Build lean muscle separately from muscle gain, fat loss, or maintenance. The choice persists across onboarding, profile editing, nutrition estimates, and both AI services. Beginner weeks use nonconsecutive strength days and recovery sessions; intermediate and advanced users get different starter volume and can build custom workouts. Log actual working weights, reps/hold duration, and optional reps in reserve from each strength exercise, with previous-session history. Old snapshots without logs remain compatible. Redeploy `ai-coach` and `workout-assistant` for the new goal schemas. See [training goals and release limits](../product/TRAINING_GOALS.md).

## Android ads for Starter

AdMob banners and capped workout-completion interstitials are configured with the supplied Android IDs. Verified Coach Plus removes ads; unknown/pending membership suppresses them. Google UMP consent precedes SDK initialization, requests are non-personalized, and debug/preview builds use test ads. No web/iOS ads or rewarded benefits are enabled. A new native build is required; complete AdMob privacy messages, app-ads.txt verification, Play disclosures and physical-device checks before live rollout. See [AdMob setup](../setup/ADMOB_SETUP.md).

## Current release checks

Android source targets API 36 explicitly and uses the new dumbbell icon. Native caches and sessions are encrypted with a SecureStore device key; AI responses can be reported in-app. Run `node scripts/check-production.mjs` for public-access checks. See [release readiness](RELEASE_READINESS.md) for the exact remaining owner setup and [mobile builds](../setup/MOBILE.md) for AAB verification.
