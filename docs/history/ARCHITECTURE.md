> Historical reference. For the current project structure and setup, use the [project overview](../../README.md) and [component guide](../COMPONENT_GUIDE.md).

# GymCoach SaaS architecture

## Product boundary

A personal fitness SaaS: each authenticated user owns a private workspace. Core fitness tracking is free; paid membership expands AI usage. There are no organization/team accounts, public feeds, or shared health records in this release. The existing Expo project remains the application, rather than being replaced with a separate web-only frontend.

```mermaid
flowchart TD
    UI[Expo app: web / iOS / Android] --> OB[Six-step onboarding + review]
    OB --> PLAN[Deterministic starter-plan engine]
    UI --> CACHE[Account-scoped AsyncStorage cache]
    UI --> AUTH[Supabase Auth]
    CACHE --> SYNC[Revision-checked sync RPC]
    SYNC --> DB[(Postgres with row-level security)]
    UI --> EDGE[Authenticated Edge Functions]
    EDGE --> QUOTA[Atomic monthly AI allowance]
    QUOTA --> AI[OpenAI Responses: structured output]
    EDGE --> STRIPE[Stripe Checkout / Customer Portal]
    STRIPE --> WH[Signed subscription webhook]
    WH --> DB
    DB --> MEMBER[Read-only membership + usage]
    MEMBER --> UI
```

## Layers and responsibilities

| Layer | Implementation | Responsibility |
| --- | --- | --- |
| Navigation | `src/app` | App shell and existing tracking screens; native form checker |
| Session | `session-provider.tsx`, `auth-screen.tsx` | Auth lifecycle, session-scoped rendering, explicit local demo |
| Onboarding | `personal-onboarding.tsx` | Resumable draft, questions, AI suggestion review, final validation |
| Domain | `src/features/profile/profile.ts`, `planner.ts` | Adult validation, birth-date age, equipment/schedule-based plan, minimized AI context |
| Local state | `use-fitness-store.ts` | Account-isolated caches, serialized local writes, delayed cloud sync, retry, conflicts |
| Cloud data | `fitness_states` + `save_fitness_state` | Private versioned snapshot, optimistic concurrency, size cap |
| Exercise catalog | `exercise_catalog`, bundled JSON snapshot | 868 shared read-only exercises with photos/instructions; pinned source and generated SQL seed |
| Workout builder | `workout-builder.tsx`, `exercise-detail.tsx` | Virtualized search, visual references, manual prescriptions, reviewed AI drafts, saved routines |
| Membership | `subscriptions` | Server-owned Stripe subscription and expiry, client read only |
| Store membership | `store_memberships` | Server-verified RevenueCat recurring entitlement, expiry and renewal status; own-user read only |
| AI metering | `ai_usage` + `consume_ai_request` | UTC monthly quota reserved atomically before provider calls |
| Billing audit | `billing_events` | Transactional webhook deduplication |
| Server boundary | `supabase/functions` | Token verification, secrets, request validation, provider calls, account deletion |

## Onboarding lifecycle

1. Introduce the person: name, birth date, city, country.
2. Describe a goal: lose fat, build muscle / gain weight, or maintain fitness. AI interpretation is optional, consented, and explicitly applied.
3. Establish measurements: height, current/target weight, sex for energy estimation, experience. Inconsistent gain/loss targets require correction.
4. Fit a routine: home/gym, equipment, available days, duration, daily activity. Six/seven days include recovery, rather than prescribing seven hard lifting sessions.
5. Capture food preferences, allergies, and optional limitations. The supplied meal library lacks ingredient metadata, so allergy profiles hide those suggestions. Limitations are shown as a review prompt; the engine cannot certify a routine as safe for a condition.
6. Review the schedule and estimated targets, then save the profile. A separate AI explanation may be requested from Today; it does not rewrite the plan or nutrition calculations.

Drafts stay on-device under the current account ID. Completed profiles and logs sync when authenticated. Local demo data never silently becomes an account’s data; import requires an explicit replacement confirmation. Legacy local data is retained and incomplete legacy identity profiles re-enter onboarding.

## Data ownership and synchronization

`fitness_states.user_id` references `auth.users`, and RLS permits reads only when `auth.uid()` matches. Authenticated users have no direct write privilege. The write RPC derives the user ID from the token and atomically compares `expected_revision`; callers cannot select another owner. Server functions alone write subscriptions and usage.

The first version stores one JSON snapshot per user to minimize migration risk from the existing local app. Successful writes increment a server revision. Device updates are cached immediately, debounced, then synchronized. Concurrent edits cause a visible conflict with **use cloud** / **keep device** choices; there is no automatic merge. Local writes are serialized to prevent late saves restoring an older snapshot. Pending changes survive app restarts. There is no real-time subscription: a second device reads cloud state when opening the account; a stale device attempting an edit must resolve a conflict. Manual refresh retries writes and reloads membership; it does not silently replace an already-open fitness snapshot.

AsyncStorage caches and auth sessions are not encrypted by this app; a native release should select and test an appropriate protected-storage strategy for its threat model.

Snapshots have a 2 MB database limit. Local history is not automatically truncated. For a larger product, migrate logs into normalized tables (`profiles`, `goals`, `plan_versions`, `workout_sessions`, `exercise_sets`, `food_entries`, `weigh_ins`, `habit_checkins`) with per-record IDs, pagination, and idempotent mutation outboxes. Keep this migration explicit so existing histories stay intact.

## AI and billing trust boundaries

- Every AI/billing/deletion request validates a real user token on the server. The public Supabase key provides no privileged access.
- AI requests use bounded fields, explicit consent, strict structured output, bounded token count, timeout, runtime response validation, and monthly quotas. UI availability is not the quota enforcement mechanism.
- AI processes goal text and fitness context. It supplies a suggested goal or explanation, not arbitrary database mutations, code, calorie targets, or a diagnosis.
- The separate `workout-assistant` endpoint selects known database exercise IDs using bounded structured output. Its result is a draft with sets/reps/rest; the server validates ownership-independent catalog membership, equipment filters, duplicates, and duration, and the user must review and save before it becomes their workout.
- A user can revoke future AI assistance through onboarding; historical summaries remain in their private exportable data until account deletion or later replacement.
- Stripe owns web billing truth; signed webhooks update its membership rows with event ordering/deduplication. RevenueCat owns native purchase verification; authenticated server sync and authorized webhooks retrieve current subscriber state and update separate store membership rows with snapshot ordering. Either valid unexpired membership grants the paid AI quota; clients cannot write either table. See [RevenueCat setup](../setup/REVENUECAT_SETUP.md).
- Membership requires active/trialing status and an unexpired period. Failed renewal/past-due status loses the expanded AI allowance; tracking and history remain available.
- Export contains the current fitness state, including stored AI guidance. Account deletion cascades private fitness, membership, and usage rows. Billing event IDs remain as a minimal delivery audit, without profile content. Backups/provider logs and Stripe financial retention are separate operational retention obligations.

## Deployment shape

- **Client:** Expo web export on a static HTTPS host, and EAS development/release builds for native. Public environment variables are embedded at build time.
- **Backend:** one Supabase project per environment; Postgres migrations plus six Deno Edge Functions. Secrets stay in the project secret store. The image-capable `vision-assistant` endpoint provides explicitly consented meal estimates and limited still-photo form observations.
- **Providers:** OpenAI project with a spend ceiling; Stripe test/live configuration kept separate; production SMTP for auth.
- **Domains:** web app origin in `APP_ORIGIN`; backend under the project function URL. Auth Site URL/redirect allowlist must match deployment.
- **Operational checks:** error-rate and latency dashboards, quota exhaustion, webhook failures, sync conflicts, email delivery, and backups. Do not log profile bodies, tokens, goal text, or health notes.

## Launch sequence

| Stage | Deliverables | Current state |
| --- | --- | --- |
| Foundation | Guided onboarding, deterministic personalization, account boundary, migration, sync, AI boundary, billing hooks | Implemented locally |
| Service activation | Service keys, deployed migration/functions, SMTP, Stripe product/portal/webhook | Requires your service accounts |
| Closed beta | Two-device offline conflicts, signup/recovery on device, payment lifecycle, deletion/export verification, accessibility QA | Requires configured staging |
| Launch operations | Published pricing/privacy/terms, retention policy, alerts, backup restoration drill, reconciliation job, support process | Not yet implemented |
| Product expansion | Normalized logs, verified allergen catalog, exercise load progression, plan versions | Next development phases |

The snapshot model, basic exercise catalog, estimated nutrition, manual conflict resolution, and lack of live provider testing are deliberate first-version limits. This is a working SaaS foundation, not a claim that the product is ready to accept live customers without staging and launch operations.

## Integration references

- [Supabase React Native Auth](https://supabase.com/docs/guides/auth/quickstarts/react-native)
- [Supabase Edge Function authentication](https://supabase.com/docs/guides/functions/auth)
- [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs)
- [Stripe subscriptions](https://docs.stripe.com/billing/subscriptions/build-subscriptions)
- [Stripe webhook delivery and signature handling](https://docs.stripe.com/events/manage-webhook-endpoints)
