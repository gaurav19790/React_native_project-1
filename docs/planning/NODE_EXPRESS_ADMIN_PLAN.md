# GymCoach dedicated backend and admin portal

## Decision and scope

Use Node.js LTS + Express + TypeScript for a dedicated, deployable API. Retain Firebase Authentication and Firestore rather than duplicating identities/databases. Build a separate React/TypeScript admin website. The portal is a client of the API, not a direct database editor. This document and the linked HTML are a proposal/prototype, not a live operational admin server.

Current app: Firebase accounts/storage, RevenueCat purchase client, AdMob, local MediaPipe, prepared Gemini handlers. A supplied Gemini key has passed model listing and a small real generation request with gemini-3.5-flash-lite. USB-only Gemini testing exists; it is not the dedicated production backend. No billing upgrade or public backend deployment is authorized yet. Do not mistake earlier Supabase/OpenAI code for the active dedicated backend.

## Architecture

```mermaid
flowchart TD
  Phone[GymCoach Android] -->|HTTPS + Firebase ID token| API[Node + Express API]
  Portal[Admin website] -->|HTTPS + secure admin session + CSRF token| API
  API --> Auth[Firebase Auth: verify identity, revoke sessions]
  API --> Roles[Role and account-status checks]
  Roles --> DB[Firestore: access, credit ledger, jobs, tickets]
  API --> Gemini[Gemini: server-only secret]
  API --> RC[RevenueCat: verify purchase entitlements]
  Play[Google Play] --> RC
  RC -->|Authenticated webhook| Events[Idempotent billing-event handler]
  Events --> DB
  API --> Audit[Restricted audit records and monitoring]
  Phone --> MP[Local MediaPipe: camera landmarks, reps and cues]
```

HTTPS terminates at a managed load balancer/reverse proxy with authenticated internal routing. Use a container deployment supporting Node/Express, managed secrets and a workload service account with least privilege. Cloud Run is a candidate, not an approved billable provisioning action. Reuse Firebase Hosting for the portal if appropriate. Start as one modular API, not multiple microservices. Add a durable worker/queue for provider and support-email jobs when required. Separate staging/production services, secrets, audiences and data.

## What the admin website controls

| Screen | Owner workflow | Backend behavior |
|---|---|---|
| Overview | See active accounts, subscriptions, AI requests, estimated spend and failures | Read-only aggregates, with timestamps and data freshness |
| Users | Search UID/email; view auth provider, account state and entitlement | Scoped profile projection, pagination and access checks; no credential dump |
| User detail | Add bonus credits or temporary complimentary access | Require amount, expiry and reason; atomic ledger entry; audited staff identity |
| Credits | Inspect grants, consumption, reservations and reversals | Immutable transactions; never overwrite an unexplained balance |
| Subscriptions | View product, store, renewal, expiry, grace, billing issues and refunds | Server-synced RevenueCat state, reconcile with provider before privileged actions |
| AI usage | Feature/model breakdown, errors, quota and spend estimate | Provider secrets and raw sensitive prompts hidden; reconcile actual provider costs |
| Support | Assign tickets, reply, internal notes, resolve/reopen | Per-role access, customer-visible versus internal messages, retention rules |
| Account security | Send reset email, revoke sessions, suspend access | Recent staff authentication; reason/audit; Google passwords managed by Google |
| App settings | Stage AI/ad feature switches, limits, maintenance and minimum app version | Validated configuration versions, preview, publish and rollback; no secret editing in browser |
| Audit | Who changed what, when, reason and result | Backend-write-only audit records, restricted export and retention |

The portal cannot read existing passwords. Use Firebase password-reset emails for email/password accounts, and account-provider guidance for Google sign-in. Do not display reset tokens, refresh tokens or provider keys. Support does not automatically get unrestricted access to health notes, photos or payment information.

## Access and credits

Keep subscription rights and administrative grants separate:

- `billingEntitlements`: provider-owned subscription state. Never fake a paid transaction by editing it.
- `accessGrants`: staff-issued, expiring complimentary access with reason and scope. A grant does not cancel or change store billing.
- `creditLedger`: signed amounts/types, actor, request ID, expiry, provenance and reference. Paid quota, bonus credits and promotional credits are distinct pools.
- `aiRequests`: request owner, feature, idempotency key, state, reserved units, actual consumption, sanitized error and retention timestamp.

Effective access = active verified store entitlement OR valid staff grant, subject to account status. The backend owns this calculation. Mobile purchase flags must not authorize cloud AI. If complimentary ad-free access is adopted, mobile ad gating must consume the verified backend entitlement too; current client RevenueCat-only gating does not yet implement staff grants.

```mermaid
sequenceDiagram
  participant Admin
  participant API as Express API
  participant DB as Firestore
  participant App
  Admin->>API: Add 10 bonus credits, expiry, reason, idempotency key
  API->>API: Verify session, recent login and credits:grant role
  API->>DB: Atomic grant + ledger + audit record
  DB-->>API: Commit once
  API-->>Admin: Grant reference + effective balance
  App->>API: Refresh own entitlements/credits
  API-->>App: Available balance and access expiry
```

AI requests reserve credit atomically before provider use. Retry with the same request ID returns the original state rather than charging twice. Refund failed reservations according to an explicit failure policy; distinguish no provider use from a provider response that was generated but lost in transit. Use a worker/reconciliation task to settle abandoned reservations. Define FIFO/expiry rules for credit pools and do not silently erase unused purchased credits.

## Billing cycle behavior

Google Play/RevenueCat remain the authorities for store billing. The portal shows and reconciles their state; it cannot silently change the customer's renewal date or charge method. Cancellation normally stops renewal while access continues until expiry; cancellation and expiration are separate events. Refund/revoke actions must use supported provider APIs with reason and stronger staff authorization. Never automatically cancel subscriptions as a side effect of an admin free-access grant.

Authenticate incoming webhooks with the configured secret, deduplicate event IDs, validate app/user/environment, persist before acknowledging, reject invalid requests and retry failed processing safely. Handle old/out-of-order events using provider timestamps and authoritative reconciliation. Sandbox events must never grant production paid access. Display purchase status separately from temporary grants and AI credits. No existing subscription should promise AI until allowance/pricing are explicitly defined.

## Authentication and transport security

1. Android sends its Firebase ID token as a Bearer token over HTTPS. Express verifies signature, issuer, audience, expiry, project and account status; check revocation where required. Authorize resources using verified UID, never request-supplied UID.
2. Admin login uses a separately permitted admin identity, MFA when configured and role checks on every sensitive operation. Bootstrap owner privileges out-of-band; no public first-user-becomes-admin endpoint. Use short-lived HttpOnly, Secure, SameSite admin cookies with CSRF protection and origin validation. Require recent authentication for role grants, refunds, suspension and sensitive exports.
3. Use TLS, secure headers/Helmet, strict input/output schemas, bounded payloads/uploads, timeouts and sanitized errors. Treat CORS as a browser boundary, not authentication. Restrict trust-proxy to the actual deployment topology.
4. Use shared, atomic rate limits and spend/credit counters across instances. An in-memory map is acceptable only in the USB test server. Add Firebase App Check/Play Integrity as an additional abuse signal, not a replacement for user authorization.
5. Store Gemini/RevenueCat/webhook secrets in managed secrets. Use service identities rather than downloadable admin keys where possible. Redact tokens, private fitness inputs, image data and password reset links from logs. Set explicit retention and deletion rules.
6. Backend-only Firestore collections must deny all client reads/writes. Every admin mutation writes an audit record; restrict audit deletion/export permissions and use centralized logs with retention controls.
7. JWT is not an encoding to hide API output. Signed JWT payloads are generally readable; JWE is the encrypted variant. Default API output is normal JSON protected by HTTPS. Avoid putting health data in token claims. Extra application encryption is a separate design decision and cannot conceal data from its authorized endpoint or a compromised phone.
8. No claim of perfect security or impossible interception. Before public launch, run authorization/isolation, CSRF, replay/idempotency, webhook spoofing, secret scanning, dependency, abuse-limit, recovery and production transport tests. Consider independent review before storing more sensitive data.

## Roles

| Role | Allowed scope |
|---|---|
| Owner | Manage roles, approved global configuration and operational controls |
| Billing | Billing inspection, approved provider refunds/reconciliation and scoped grants |
| Support | Tickets, limited user profile, reset-email requests; bounded bonus-credit grants if delegated |
| Analyst | Read sanitized aggregate metrics only |

Users cannot self-assign roles. Backend permission matrix includes separate `credits:grant`, `access:grant`, `users:suspend`, `billing:refund`, `roles:manage`, `config:publish` permissions. Enforce per-action limits, not just an admin Boolean. Role changes need audit and token/session refresh or revocation.

## Proposed API

| Route | Purpose |
|---|---|
| GET /v1/me | Own profile projection, effective access and credit balance |
| POST /v1/ai/requests | Validated coach/workout/meal/food-scan job; idempotency required |
| GET /v1/ai/requests/:id | Own job result/status |
| POST /v1/billing/sync | Reconcile own purchase identity with RevenueCat |
| POST /v1/webhooks/revenuecat | Provider-authenticated event ingress |
| POST /v1/support/tickets | Open own support ticket |
| GET /v1/admin/users | Authorized search/paginated projection |
| POST /v1/admin/users/:uid/credits | Idempotent scoped credit grant with reason/expiry |
| POST /v1/admin/users/:uid/access | Temporary access grant, distinct from store billing |
| POST /v1/admin/users/:uid/reset-email | Secure reset-email workflow, rate-limited |
| POST /v1/admin/users/:uid/suspend | Audited state change and session revocation |
| GET /v1/admin/billing/events | Read provider/reconciliation events |
| POST /v1/admin/support/:id/replies | Customer-visible reply or explicit internal note |
| POST /v1/admin/config/versions | Validate draft settings; separate publish/rollback operation |

Use structured errors containing stable code, readable message and request ID, with no stack trace/provider secret. Correlation IDs are operational identifiers, not auth tokens. Support email requires a verified delivery channel and monitoring responsibility.

## Data and code structure

```text
backend/                  # proposed dedicated API, not yet implemented
  src/app.ts              # Express middleware and routes
  src/server.ts           # startup and graceful shutdown
  src/auth/               # Firebase validation, roles and admin sessions
  src/users/              # profile projections, deletion and suspension
  src/entitlements/       # store + staff grant calculation
  src/credits/            # ledger, reservation and reconciliation
  src/ai/                 # Gemini adapter and validated output
  src/billing/            # RevenueCat API/webhooks
  src/support/            # tickets/replies
  src/configuration/      # typed versioned settings
  src/audit/              # admin action log
  src/jobs/               # durable worker handlers
  tests/                  # integration and authorization tests
admin-web/                # proposed React portal
  src/pages/              # overview/users/billing/credits/support/settings
  src/components/         # shared tables, forms and confirmation dialogs
  src/api/                # authenticated API client, no provider secrets
```

New backend-only data: billingEvents, billingEntitlements, accessGrants, creditLedger, creditReservations, aiRequests, supportTickets/messages, adminRoles, auditEvents, configurationVersions and aggregateMetrics. Keep raw user fitness data isolated in existing account documents; admin views should fetch it only for an explicit authorized support purpose. Choose retention periods before storing support attachments or AI content.

## Delivery order and acceptance

1. Approve architecture/UI and choose host, admin URL and budget. Keep current Spark billing unchanged until approval. Do not provision paid resources from this report.
2. Build actual Express API with Firebase validation, account isolation, health/readiness endpoints, configuration and integration tests.
3. Move prepared Gemini generation into an Express service; preserve server secrets, schemas and catalog filtering. Add durable quota/credit reservation and authenticated mobile integration.
4. Add RevenueCat webhooks/reconciliation and own-entitlement endpoint. Resolve empty Android offering packages first; prove monthly/annual Play purchase and restore.
5. Build owner-only portal login + read-only users/metrics, then credit/access grants with audit/expiry tests. Verify expired/suspended staff cannot mutate data.
6. Add support tickets, password-reset delivery and subscription lifecycle tools with least-privilege roles.
7. Add reviewed configuration rollout, reporting, retention/deletion, recovery and operational alerts. Feature switches must be wired into the app/backend; a settings screen alone does nothing.
8. Staging end-to-end tests, release mobile build, production deployment and staged rollout. Verify real user cannot access another user's requests and support role cannot refund or grant unlimited credits.

## Needed from owner later

- Hosting decision and monthly infrastructure ceiling. Gemini usage budget is separate from server/Firestore/email costs.
- Admin domain/subdomain and owner sign-in account. Never send passwords.
- Credit definition: proposed one request = one credit initially, with explicit separate photo cost if needed; approve before charging/granting real credits.
- Grant limits, expiry policy, support staff identities and email delivery choice.
- Subscription product IDs/prices and agreed free/Plus/AI allowance. No values are assumed by the prototype.
- Retention/deletion policy for tickets, audit and optional AI history.

## Sources

- Express production security: https://expressjs.com/advanced/best-practice-security/
- Firebase token verification: https://firebase.google.com/docs/auth/admin/verify-id-tokens
- Firebase roles: https://firebase.google.com/docs/auth/admin/custom-claims
- Firebase reset links: https://firebase.google.com/docs/auth/admin/email-action-links
- RevenueCat lifecycle: https://www.revenuecat.com/docs/integrations/webhooks/event-flows
- RevenueCat webhook setup: https://www.revenuecat.com/docs/integrations/webhooks
- JWT specification: https://www.rfc-editor.org/info/rfc7519/

See `artifacts/planning/GymCoach-Admin-Preview.html` for an interactive original design using sample data only. Its buttons simulate actions locally; they do not grant access, change credentials or alter billing.
