# First-run and membership experience

## References

Cal AI’s [official App Store description](https://apps.apple.com/us/app/cal-ai-calorie-tracker/id6480417616) describes lifestyle questions leading to a personalized plan. Its [November 2026 FAQ](https://www.calai.app/faq) describes App Store, Google Play, and direct Stripe purchase channels. [A public August 2026 UI capture](https://design.lazyweb.com/blog/cal-ai-paywall-annual-plan-and-trial), published/reviewed in September 2026, shows an annual/monthly selector and trial/renewal confirmation. That capture is a version-specific reference, not today’s offer for every account or region.

GymCoach uses the broad sequence of introducing value, asking personal questions, showing a plan, and then offering membership. It retains its own branding, copy, feature set, and prices. No Cal AI assets, testimonials, transformation claims, trial promises, or reminder guarantees are copied.

## Implemented journey

1. **Welcome:** three short steps, a plan illustration, Build my plan, and Sign in.
2. **Personal questions:** six resumable steps for identity, goals, measurements, equipment/routine, food/limitations, and review.
3. **Plan preview:** the actual profile-based schedule and estimated nutrition targets appear before the subscription offer.
4. **Optional Coach Plus offer:** paid AI allowance, monthly/annual selection, actual full renewal amount and cadence, plus a visible free Starter option.
5. **Account when needed:** a free plan can be created without registering. A new account without a profile gets an explicit choice to import the completed local plan and logs. Existing account data is not silently replaced.
6. **Web checkout:** authenticated server functions load current Stripe prices and open hosted checkout. Signed webhooks grant membership; the success URL does not.
7. **Ongoing controls:** Profile offers membership management, usage, sync/refresh, export, and account deletion.

The welcome screen appears once per device storage profile. Later signed-out visits show the account screen and local demo option. The membership offer appears after completed onboarding and can be reopened from Profile. Dismissing it preserves the starter plan.

## Billing configuration

- Starter includes tracking, exercise catalog, saved workouts, and 3 AI requests per UTC month when signed in.
- Coach Plus includes 60 AI requests per UTC month with either billing cadence.
- Set `STRIPE_PRICE_MONTHLY_ID` and `STRIPE_PRICE_ANNUAL_ID` to active, licensed, positive fixed-price recurring prices with one-month/one-year intervals. The server rejects incorrect intervals, metered billing, inactive prices, and zero prices.
- `STRIPE_PRICE_ID` remains a monthly fallback and a recognized legacy webhook price. Keep it while older subscriptions use it.
- The interface shows the full charge per billing period. An annual savings badge appears only for comparable currencies and a genuinely lower annual total.
- No free trial is enabled or promised. Available payment methods and applicable taxes appear in hosted checkout according to Stripe configuration and customer context.
- Switching cadence expires older pending checkout links. Same-cadence open sessions are reused. Membership remains server-owned.
- Missing prices are shown as unavailable. No invented demonstration prices appear. The free Starter option stays available.

## Native boundary and launch work

Welcome, questions, plan preview, exercise photos, and membership presentation use shared React Native components. Mobile purchases now use RevenueCat with localized monthly/annual prices, restore, store management, and server-verified entitlements. Stripe continues serving web checkout. Trial reminder delivery is not implemented. See [RevenueCat setup](../setup/REVENUECAT_SETUP.md) and [MOBILE.md](../setup/MOBILE.md).

Before selling publicly, verify both billing cadences, authenticated webhooks, renewal, cancellation, retry behavior, restoration, and account switching in a configured staging environment. Publish the actual pricing, Terms, Privacy, retention rules, and support details. Configure the store products and RevenueCat accounts and test signed native builds. The reference sequence is a design hypothesis, not proof of higher conversion.
