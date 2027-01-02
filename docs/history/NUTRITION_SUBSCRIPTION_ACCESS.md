# Nutrition access update

Latest owner-confirmed model:

| Account | Nutrition dashboard, manual logging, food library, saved meals | Food photo/text estimates |
| --- | --- | --- |
| Free | Locked, with membership and restore entry points | 3 successful estimates per calendar month |
| Paid | Available | 10 successful estimates per calendar day |
| Verified Firebase tester | Available | Paid-level scan allowance; AI budget controls still apply |
| Membership unknown | Checking access; no nutrition editor | Wait for verification |

- Food navigation shows a lock badge for free/unverified membership. The free Food landing page separates the paid nutrition panel from the three-scan trial.
- Free users can review calories/macros from a trial scan, but cannot save meals or open the tracking editor. Existing food records stay saved. Returning to paid access restores the dashboard.
- The tracker remounts when switching between full access and the free trial, preventing an already-open paid editor from remaining available after a downgrade.
- Existing server scan limits remain unchanged: photo and description estimates share the allowance, and failed/nonfood responses do not consume credits.
- AI meal planning now also checks verified server-side Coach Plus/tester access. Manual nutrition access is gated in the app; the server independently protects provider-backed services.
- AI-off releases display scanning as unavailable, rather than promising working scans. Production AI is still disabled; cloud billing/deployment were not changed.
- App paywall descriptions now match paid nutrition and full history. Any separately hosted RevenueCat dashboard paywall copy needs a separate publication review.
- Prior free-manual-nutrition browser scenarios need a verified paid/tester fixture for their editor flows. Unit/backend results do not establish paid-device or browser end-to-end verification.

Source files: src/features/nutrition/food-screen.tsx, src/features/nutrition/ui/nutrition-tracker.tsx, src/navigation/main-tabs.tsx, src/features/membership/feature-access.ts, firebase/ai-functions/index.mjs.

These changes require a new app release to reach existing Play Store installations.
