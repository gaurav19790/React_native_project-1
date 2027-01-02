# Gemini + local MediaPipe

Status: code prepared only. No cloud resources deployed, billing upgraded, key saved, or real Gemini request sent. The key pasted in chat must be rotated before deployment. All current release profiles still keep AI disabled. The in-progress AAB predates this change and must not be described as containing verified Gemini features.

## Architecture

Android -> Firebase ID token -> `gymcoachAI` Firebase Function in Mumbai -> Google Gemini.

Camera -> existing native MediaPipe Pose Landmarker -> local landmark/angle/rep logic. Camera frames do not go to Gemini for live tracking. MediaPipe does not itself provide universal exercise classification or guarantee counting accuracy.

The existing native package links `com.google.mediapipe:tasks-vision:0.10.35`. It already powers local live pose tracking and selected-media review. No replacement SDK or Gemini key is required for that path. Real movement accuracy and speed still require device tests.

## Prepared features

- Existing coach explanations and onboarding interpretation routed to Gemini for Firebase accounts.
- Catalog-constrained AI workout suggestions with equipment/experience filters, unique exercises and duration validation.
- Existing food-photo scanner routed to Gemini, with approximate whole-portion nutrition and explicit review.
- New meal-ideas card with dietary preferences, explicit sharing consent and no automatic diary insertion.
- Form correction remains local MediaPipe. The new backend intentionally rejects legacy cloud form-photo analysis; it is not part of the requested Gemini features.

## Deployment later, only after billing approval

1. Review Firebase billing/Cloud Functions eligibility. Current instruction is to retain Spark/free, so do not deploy or enable billing now.
2. In Google AI Studio revoke/rotate the exposed key. Place the replacement in backend Secret Manager as `GEMINI_API_KEY`; never use an `EXPO_PUBLIC_` secret or put it in source. Do not send it through chat.
3. Install backend dependencies with `npm --prefix firebase/ai-functions install`. Generate the catalog build asset with `npm --prefix firebase/ai-functions run prepare:catalog`.
4. Configure `GEMINI_MODEL` using a currently available low-cost vision-capable model supporting structured JSON output; configure `GEMINI_ENABLED=false` until deployment checks pass. Confirm free/paid provider data-use terms before uploading fitness/food data.
5. Deploy staging first with the explicit staging Firebase project and `firebase.ai.json` config. Configure the generated function HTTPS URL as `EXPO_PUBLIC_AI_ENDPOINT` in that staging app and set `EXPO_PUBLIC_AI_ENABLED=true` only there initially.
6. Check Firebase ID-token validation, revoked/disabled accounts, unverified email, denied consent, malformed/oversized photos, quota exhaustion, provider timeout/refusal/invalid JSON, unrelated food images, allergies, catalog restrictions and workout duration. Use synthetic/sample inputs first.
7. Repeat a real device test with consent, then deploy production separately if approved. Update public privacy disclosures before enabling customer use.

## Trial budget controls and limits

Code caps all AI services together at 2 attempted requests/user/day and 20 attempted requests/project/day in a Firestore transaction, with a 15-second per-user cooldown. The function has zero minimum instances, one maximum instance and concurrency 4. Inputs and output tokens are bounded. Failed provider attempts count; requests are not retried automatically. Logs must not contain prompts, photos, tokens or keys.

These are usage caps, not a guaranteed rupee spending ceiling. Firebase, networking, Firestore and provider charges may apply; billing alerts are not a hard cutoff. The earlier INR 1,000/month target needs a selected model, actual rate limits/prices and monitoring before activation. No AI access is promised by the current ad-free subscription.

The HTTP endpoint initially supports native Android clients. Browser CORS is disabled; configure an explicit origin allowlist before web AI rollout. Images are sent inline to Gemini and are not intentionally persisted by this backend; provider retention/terms must be reviewed separately. Firestore stores quota counters only. Client rules must deny access to `aiUsage`; it is backend-only.

## Verification boundary

Local policy tests validate caps and workout constraints. Syntax/type checks do not establish successful deployment or provider compatibility. Full integration and provider/device tests are pending until secure backend hosting and a replacement secret are available.
