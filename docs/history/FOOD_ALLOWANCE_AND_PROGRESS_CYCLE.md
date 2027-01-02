# Food allowance and Progress update

## Implemented in source

- Food photos and meal-description estimates share one server-enforced allowance.
- Free: three successful estimates per calendar month. Paid: ten per calendar day.
- Periods reset at midnight in Asia/Kolkata. The scanner displays remaining allowance and reset time, and locks AI estimation when empty. Manual food logging stays available.
- Only schema-valid, usable estimates containing food items commit a credit. Nonfood, invalid output, provider failures and rejected requests do not commit credits.
- Firestore transactions reserve slots before generation. Reservations expire after two minutes if the worker dies. Both monthly and daily totals are maintained across plan changes. Deleting a meal does not refund a credit.
- Membership is verified server-side against RevenueCat's coach_plus entitlement using the authenticated Firebase UID. Client-supplied subscription flags are ignored. Missing membership configuration/outages fail closed.
- General AI trial limits are separate from nutrition allowances. A project-wide 20-attempt/day safety budget and cooldown still apply, including unsuccessful generation attempts. Those service-availability limits can block requests before a personal scan allowance is exhausted.
- USB staging uses a persistent ignored server ledger, not device storage. Production uses Firestore. No photos, prompts or food outputs are saved in the usage ledger.
- There is no automatic generation retry. A usable estimate consumes a credit even if the customer decides not to log it; losing the HTTP response after a completed estimate does not refund it.
- Progress now has Monday–Sunday bars for working sets, added-weight volume and completed-session minutes, plus a date calendar and logged exercise details. Warm-ups are excluded; session minutes include rests. Recorded effort and reps-in-reserve remain separate from workload metrics.
- Removed the redundant Workout Filter control; primary muscle choices remain.

## Activation still required

1. REVENUECAT_API_KEY is saved in the ignored private backend configuration for USB testing. A real authenticated phone request returned HTTP 200 and displayed the free account's three monthly estimates. Replace this exposed key before deployment; never embed it in EXPO_PUBLIC variables or mobile code. A paid-account device check remains pending.
2. Configure the same secret through Firebase Secret Manager for a future approved deployment. The function now declares GEMINI_API_KEY and REVENUECAT_API_KEY secrets.
3. Production AI remains off. Firebase billing was not changed, and no function deployment was performed. Existing Spark/free restrictions still apply.
4. USB backend and Metro were restarted. Free-account allowance and the Progress chart/calendar were checked on the Galaxy A04e. A real paid account still needs testing. Source checks alone do not prove store purchases or food-estimate accuracy.
5. Build a new app release to ship these screens. Previously generated AABs do not include this cycle.

## Verification

- Backend: 11 tests passed, including successful/nonfood/failure commit behavior, pending slots, expiry, reset boundaries and membership verification.
- Progress: four data tests passed (week/year boundaries, leap month, workload math and empty/future days).
- All 162 app unit tests passed. TypeScript and targeted lint passed. Final local bridge syntax and 11 backend tests passed after sandbox purchase checks were added.
- Production membership checks exclude sandbox subscriptions. The explicit USB staging bridge permits sandbox purchases for testing.
- Device: Progress showed two existing working sets across the current week; calendar opened. Food scanner displayed three of three estimates remaining this month after a real server response. No scan credit was consumed and no personal photo was uploaded during this check.
- Device evidence: artifacts/qa/progress-week-bars-phone.png and artifacts/qa/food-scan-allowance-phone.png. Test banner ads were visible; no ad was clicked.

## Relevant files

- firebase/ai-functions/scan-allowance.mjs: ledger and RevenueCat verification.
- firebase/ai-functions/index.mjs: authenticated quota endpoint, reservations, commit/release.
- firebase/ai-functions/local-test.mjs: private USB bridge and persistent local ledger.
- src/features/nutrition/ui/nutrition-tracker.tsx: remaining allowance and lock UI.
- src/features/progress/workout-progress.ts: calendar and workload calculations.
- src/features/progress/ui/workout-progress-dashboard.tsx: weekly graph and date navigation.

## Compact Progress layout follow-up

- Bar area reduced from 130 to 72 layout points; chart spacing and card padding tightened.
- Equal-width metric controls and aligned calendar/week arrows keep minimum 44-point touch targets.
- Calendar replaces the chart while open instead of adding another full section beneath it.
- Selected-date summary remains visible; exercise details expand on request or when choosing a date.
- No workout records or progress calculations changed. Targeted lint and TypeScript passed.
- Android JS bundle compiled successfully (HTTP 200). On Galaxy A04e, the compact chart and Workout diary button were both fully visible above the test-ad area. Evidence: artifacts/qa/progress-compact-phone.png.

## Membership history window

- Free and unknown membership: today plus the preceding six calendar days, inclusive. Joining more recently shortens this window.
- Paid and verified tester membership: all retained history from account creation through today, without a 30/90-day ceiling. Paid summary includes All time.
- Firebase Auth's immutable account creation metadata is exposed to the session for the start boundary. The UI says Account started, rather than inventing an exact historical first-login timestamp. Legacy accounts lacking valid metadata fall back to First saved activity; empty accounts do not receive a fabricated start date.
- Charts, date cells, week/month arrows, exercise trends, summaries, recent weigh-ins and diary date lists respect the window. Out-of-range chart dates show a dash rather than implying a zero workout. Selecting an older date then downgrading clamps selection into the free window.
- Limits only affect viewing; saved source records are not deleted or rewritten. Upgrading restores visibility.
- 15 focused unit tests passed, including four new history-window tests. Production requires a new app release; prior AABs do not include this change.
