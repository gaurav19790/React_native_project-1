# RevenueCat mobile subscriptions

## Current connection status — 3 December 2026

- The latest public Test Store key is configured only in the ignored local debug environment.
- The supplied private server key passed RevenueCat REST v1 customer read/create and deletion checks using an isolated disposable customer, which was removed. It is stored in ignored server configuration and Supabase Edge Function secrets; the cloud secret digest matches. No private value is included in source documentation, mobile settings or verification reports.
- Rotate the private key shared in chat and update `REVENUECAT_SECRET_API_KEY` directly in Supabase with its replacement.
- The Google Play public SDK key is now configured locally and in EAS production for package `com.gaurav19790.gymcoach`, RevenueCat app `appd22f61bfc0`. Local default uses real-store mode; the debug Test Store key is retained for explicit simulation. Existing AAB code8 predates this key; a new build is required. Live billing still needs validated Google service credentials, linked/active products, default offering, public legal URLs and real-device purchase verification. A secret key's dashboard label does not create the `coach_plus` entitlement.

## What the code does

Android and iOS use `react-native-purchases` with the existing monthly/annual Coach Plus paywall. Prices come from the current RevenueCat offering in the store's localized currency. Purchases require a signed-in Supabase account; its UUID is the RevenueCat App User ID on both platforms. Store checkout, restore purchases, subscription management, account switching, cancellation, pending verification, and missing configuration have explicit handling. Expo Go cannot make real purchases; use a rebuilt native app.

Stripe remains the web checkout provider. Stripe rows and RevenueCat rows are separate so a webhook from one provider cannot overwrite the other. Active membership from either provider grants 60 AI requests per UTC month; Starter grants 3. Neither a client entitlement flag nor a checkout redirect grants server access. New checkout attempts check for an existing membership, but users should still be told to avoid buying the same membership on multiple stores. Concurrent cross-store purchases cannot be made fully atomic by this app.

`revenuecat-sync` authenticates the Supabase bearer token and fetches only that user's current RevenueCat subscriber record using a server key. It runs on native sign-in, foreground, account refresh, paywall load, purchase, and restore. `revenuecat-webhook` authenticates a configured authorization secret and re-fetches current subscriber state for purchases, renewals, cancellation, expiration, refunds, and both sides of transfers. Snapshot timestamps prevent older responses from overwriting newer ones. Repeated deliveries converge to current state without accumulating quota or granting duplicate benefits. Expiry is also checked by the quota SQL even when a webhook is delayed.

The implementation supports recurring monthly/annual subscriptions, not lifetime purchases. Canceled subscriptions keep access until expiration. An entitlement's valid grace period extends access; refunded subscriptions do not. Sandbox transactions are rejected unless explicitly enabled on the backend. Keep staging and production projects separate.

## Exact Android dashboard setup

Use the existing Play app/package **`com.gaurav19790.gymcoach`**.

1. Play Console → GymCoach → Monetize with Play → Subscriptions: create `gymcoach_plus` (or retain your existing IDs), then create and **activate** `monthly` and `annual` auto-renewing base plans with your chosen prices/countries. RevenueCat maps base plans as `gymcoach_plus:monthly` and `gymcoach_plus:annual`.
2. RevenueCat → Apps → add/select the **Google Play** app with the same package. This must be a real Play app rather than RevenueCat Test Store.
3. Follow the official [Google service credentials guide](https://www.revenuecat.com/docs/service-credentials/creating-play-service-credentials). Create the Cloud service account and JSON key, invite its `client_email` in Play Console → Users and permissions, add GymCoach, and grant the guide's current permissions: view app information/download reports; view financial data/orders/cancellation survey responses; manage orders/subscriptions; manage store presence (used by catalog management). Do not grant Administrator access. Upload the JSON directly to RevenueCat's **Service Account Credentials JSON** field; do not commit it or paste it into chat. Credential activation can take up to 36 hours.
4. RevenueCat → Product catalog: import both base plans. Create entitlement **`coach_plus`**, attach both products, create a default offering (for example `default`) and assign Monthly **`$rc_monthly`** and Annual **`$rc_annual`** package types. Set the offering as default/current.
5. RevenueCat → Google app settings → real-time notifications: enable Pub/Sub in the same Cloud project, choose/create a topic, click **Connect to Google**, and copy the topic name. Play Console → Monetization setup → Real-time developer notifications: paste the topic, save, send a test, and confirm RevenueCat's Last received timestamp. See [RTDN instructions](https://www.revenuecat.com/docs/platform-resources/server-notifications/google-server-notifications). This Google-to-RevenueCat notification path is separate from the RevenueCat-to-Supabase webhook below.
6. RevenueCat → API keys: use the Android **public `goog_` SDK key** for `EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY` in EAS production. A new native build is needed after changing it. The earlier `test_` key is only for simulated debug purchases.
7. Supabase → Edge Functions → Secrets: set the private `REVENUECAT_SECRET_API_KEY` usable by the REST v1 subscriber read/delete endpoints, `REVENUECAT_ENTITLEMENT_ID=coach_plus`, a strong random `REVENUECAT_WEBHOOK_SECRET`, and `REVENUECAT_ALLOW_SANDBOX=false` for production. Keep private keys out of the mobile app and chat.
8. RevenueCat → Integrations → Webhooks: URL `https://ucxicncnjzunsopgmcjz.supabase.co/functions/v1/revenuecat-webhook`; Authorization header **`Bearer <the same REVENUECAT_WEBHOOK_SECRET>`**. Send a TEST event and verify HTTP200. For production select production events; configure a separate staging webhook/backend for sandbox testing. This server implements Authorization-header validation, not RevenueCat's optional HMAC mode.
9. Add Play license testers and internal-track testers, accept the track opt-in, install from Play, sign into GymCoach, and test monthly/annual purchase, restore, pending/canceled payment, expiry and ad removal. Use staging that allows sandbox entitlements; this app's production server intentionally rejects sandbox membership.

Publish actual HTTPS privacy and terms pages and set `EXPO_PUBLIC_PRIVACY_POLICY_URL` and `EXPO_PUBLIC_TERMS_URL` in EAS. Real native purchases stay disabled without them. Do not enable live purchases until the server secret, offering, webhook and device tests pass. Store prices are your decision; no price has been invented here.

## 1. Configure the stores and RevenueCat

1. Confirm the final Android package and iOS bundle ID. Android is configured as `com.gaurav19790.gymcoach`; iOS remains `com.fitform.mobile`. For the existing Play app, verify the exact package in Play Console and use its existing signing/upload credentials and a higher version code (see [mobile setup](MOBILE.md)). The supplied public listing link was malformed and contained a different trailing `a`, so it did not independently verify the package. Connect RevenueCat to the existing matching Play app; create an App Store Connect app if needed. Complete the respective paid-app agreements, payments profile, tax, and banking setup.
2. Create a RevenueCat project and add its Google Play and App Store apps. Connect the required Google service account and Apple credentials following the current [Google Play setup](https://www.revenuecat.com/docs/getting-started/entitlements/android-products) and [App Store setup](https://www.revenuecat.com/docs/getting-started/entitlements/ios-products) documentation. Verify credentials in the dashboard.
3. Create and activate monthly and annual auto-renewing store subscriptions/base plans with your actual prices and availability. Example product names: `coach_plus_monthly` and `coach_plus_annual`; the app does not hard-code store product identifiers.
4. Import the products into RevenueCat. Create the entitlement **`coach_plus`** and attach both products on each platform. Create an offering, mark it **Current**, and assign the Monthly (`$rc_monthly`) and Annual (`$rc_annual`) packages. Do not use custom package types for these two options.
5. Configure RevenueCat restore behavior deliberately. For this account-based app, prefer **Keep with original App User ID** so a purchase cannot silently move between Supabase accounts. Explain to users that they should sign into the account used for the original purchase. Test reinstall, a second device, and account switching.

## 2. Set public build configuration

Copy `.env.example` to `.env` and set:

```dotenv
EXPO_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY=goog_YOUR_PUBLIC_SDK_KEY
EXPO_PUBLIC_REVENUECAT_IOS_API_KEY=appl_YOUR_PUBLIC_SDK_KEY
EXPO_PUBLIC_PRIVACY_POLICY_URL=https://YOUR_DOMAIN/privacy
EXPO_PUBLIC_TERMS_URL=https://YOUR_DOMAIN/terms
```

Use the platform-specific **public SDK keys**, not a secret API key. Release builds reject Test Store keys; use real store sandbox purchases for release-track testing. Publish your actual privacy policy and subscription terms at those HTTPS URLs; real purchase buttons remain disabled until both URLs are configured. Disclose RevenueCat, the stores, purchase identifiers, and account UUID processing as appropriate to your actual data practices.

### Local Test Store development

The provided Test Store key is configured in the ignored local `.env` using `EXPO_PUBLIC_REVENUECAT_TEST_API_KEY`, with `EXPO_PUBLIC_REVENUECAT_USE_TEST_STORE=true`. The example environment leaves the key blank. This selects the Test Store key for **debug development builds only**, on Android and iOS. The SDK initializes at app startup, before sign-in, with verbose logs in development; signed-in purchases continue using the Supabase UUID. No secret API key is bundled. The existing custom paywall remains in use; `react-native-purchases` and `react-native-purchases-ui` are both installed at 11.0.4.

The local Expo config plugin `plugins/with-revenuecat.js` sets the Android main activity to `singleTop`, following RevenueCat's activity guidance for payment confirmation through external banking apps. Rebuild the native app to apply this manifest change.

Create monthly/annual Test Store products, attach them to the `coach_plus` entitlement, and map them to a Current offering's Monthly and Annual packages. Start a rebuilt native development client:

```powershell
npx eas-cli@latest build --platform android --profile development
npx expo start --dev-client --clear
```

Install the debug build and open it against this Metro server. Expo Go is not supported by this app's native billing integration. The paywall identifies simulated purchases; they do not charge money. Published legal URLs are not required to simulate purchases in this debug mode. Actual purchase/restore and paid AI access still require Supabase sign-in, the deployed `revenuecat-sync` function, matching server API key/entitlement configuration, and `REVENUECAT_ALLOW_SANDBOX=true` on a separate staging backend. SDK initialization alone does not prove a completed purchase or server entitlement.

Test Store keys must not be used for TestFlight or Google Play internal/closed/open tracks: those are release builds. The preview and production EAS profiles explicitly disable Test Store mode. Set the corresponding `goog_` or `appl_` public key in the EAS environment for real store sandbox tests and production. The client also checks key prefixes and rejects Test Store mode in a release build before passing a key to the SDK. See [RevenueCat Test Store documentation](https://www.revenuecat.com/docs/test-and-launch/sandbox/test-store). No Test Store release override is enabled.

Set the same values in the EAS environment used by each build. Local `.env` files alone do not establish production EAS configuration. Public variables are compiled into the app; rebuild after changing them. Keep all service-role, RevenueCat secret, webhook, Stripe, and AI keys out of `EXPO_PUBLIC_*` variables and source control.

## 3. Deploy the backend

Link the intended Supabase project and apply all migrations, including `202611200001_revenuecat.sql`. Add these server secrets to `supabase/.env`:

```dotenv
REVENUECAT_SECRET_API_KEY=YOUR_SECRET_API_V1_KEY
REVENUECAT_ENTITLEMENT_ID=coach_plus
REVENUECAT_WEBHOOK_SECRET=YOUR_LONG_RANDOM_SECRET
REVENUECAT_ALLOW_SANDBOX=false
```

The key must support the **v1 subscriber read and delete** endpoints. Enable sandbox only on your separate staging backend when testing store sandbox accounts. For example, change the staging secret to `REVENUECAT_ALLOW_SANDBOX=true`; never enable it merely to make a production test purchase appear paid.

```powershell
supabase db push
supabase secrets set --env-file supabase/.env
supabase functions deploy revenuecat-sync
supabase functions deploy revenuecat-webhook
supabase functions deploy billing
supabase functions deploy delete-account
```

The migration grants signed-in users read access only to their own store membership. Writes and quota reservations remain service-role-only. The two RevenueCat functions use `verify_jwt = false` intentionally: sync validates the user with Supabase Auth; the webhook uses its own authorization secret.

In RevenueCat → Integrations → Webhooks, add:

```text
https://YOUR_PROJECT.supabase.co/functions/v1/revenuecat-webhook
Authorization: Bearer YOUR_LONG_RANDOM_SECRET
```

Send all relevant event types, including transfers, and select the appropriate environment/apps. Send a dashboard test, then actual sandbox purchases; a test event alone does not prove product or entitlement configuration. Monitor delivery failures and retry failed notifications from the dashboard. The endpoint returns an error rather than acknowledging a failed provider/database sync. Foreground/account refresh provides reconciliation for missed notifications. Verify your RevenueCat plan includes webhook access.

## 4. Build and test

`expo-dev-client` and both RevenueCat SDK packages are installed. This app currently uses its own paywall; the UI package is available for future RevenueCat-hosted paywalls or Customer Center. Native modules autolink; do not add `react-native-purchases` as an Expo config plugin or install the Apple SDK separately. Follow the [RevenueCat Expo guide](https://www.revenuecat.com/docs/getting-started/installation/expo).

```powershell
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build --platform android --profile development
```

For final Android purchase testing, build an AAB against staging, upload it to a Play internal testing track, add license testers and track testers, accept the opt-in, and install from Play using the correct tester account. An APK launched outside the store is not sufficient release verification. Test iOS using an appropriate sandbox/TestFlight build and Apple sandbox account. The existing iOS preview profile is simulator-only; use a device-capable profile/production TestFlight build for final store testing.

```powershell
npx eas-cli@latest build --platform android --profile production
```

Verify on real devices:

- Correct localized prices and billing cadence; legal links work; free Starter remains accessible.
- Monthly and annual purchase success, user cancellation, pending/declined payment, and network interruption after the store charge. Pending verification should use Restore or Sync, not another purchase.
- Server row and 60-request allowance after verified purchase; no paid allowance from client changes, unknown products, or production sandbox purchases.
- Restore after reinstall and on another device; wrong Supabase account/store account; sign-out or account switch while a store sheet is open.
- Renewal, unsubscribe (access persists), expiration, refund, grace period, transfer, duplicate/out-of-order webhook, provider outage, and missed webhook recovery.
- Subscription management opens the purchasing store. Existing Stripe subscriptions retain portal management. Avoid double purchases across providers.
- Account deletion removes the Supabase membership row and requests RevenueCat customer deletion. **Deleting an account or a RevenueCat customer does not cancel Apple/Google billing.** Test and explain store cancellation before deletion; store financial records have their own retention rules. Existing Stripe subscriptions still use the earlier cancellation-before-deletion flow.

## Release boundary

The repository integration is not proof that live payments work. A public Test Store key is now configured locally, but dashboard products/offerings, platform credentials, server secrets, a live webhook, a signed native build, and actual purchases have not been verified by these code changes. Complete the setup and sandbox checklist before enabling production payments. The other launch requirements (public account-deletion resource, privacy/Data Safety/health declarations, native permissions, API level/16 KB compatibility, device QA, and store review) still apply.


## Live offering verification

The configured Google Play SDK key returned HTTP200 from the Android offerings endpoint, with `current_offering_id=default` and an empty Android package list. The app's plan loader requires monthly or annual store packages. In Product catalog → Offerings → default, assign the Google Play products to `$rc_monthly` and `$rc_annual`, and ensure both products unlock `coach_plus`. This result does not verify Play credential activation or a completed purchase. The sanitized response is saved at `artifacts/history/reports/revenuecat-live-offerings-check.json`.
