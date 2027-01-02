import { HttpError } from './http.ts';
export type BillingPlan = 'monthly' | 'annual';
export function priceIds(): Partial<Record<BillingPlan, string>> {
  return {
    monthly:
      Deno.env.get('STRIPE_PRICE_MONTHLY_ID') || Deno.env.get('STRIPE_PRICE_ID') || undefined,
    annual: Deno.env.get('STRIPE_PRICE_ANNUAL_ID') || undefined,
  };
}
export function validatePrice(
  price: {
    active?: boolean;
    type?: string;
    currency?: string;
    unit_amount?: number | null;
    recurring?: { interval?: string; interval_count?: number; usage_type?: string } | null;
  },
  plan: BillingPlan,
) {
  if (
    !price.active ||
    price.type !== 'recurring' ||
    !price.currency ||
    typeof price.unit_amount !== 'number' ||
    price.unit_amount <= 0 ||
    price.recurring?.interval !== (plan === 'monthly' ? 'month' : 'year') ||
    price.recurring.interval_count !== 1 ||
    price.recurring.usage_type !== 'licensed'
  )
    throw new HttpError('This membership option is temporarily unavailable.', 503);
  return {
    plan,
    amount: price.unit_amount,
    currency: price.currency,
    interval: price.recurring.interval,
  };
}
