import { authenticated, body, env, HttpError, json, serve } from '../_shared/http.ts';
import { stripeRequest } from '../_shared/stripe.ts';
import { priceIds, validatePrice, BillingPlan } from '../_shared/pricing.ts';

serve(async (req) => {
  const { admin, user } = await authenticated(req);
  const input = await body(req);
  if (!['checkout', 'portal', 'prices'].includes(input?.action))
    throw new HttpError('Invalid billing action.');
  if (input.action === 'checkout') {
    const { data: store, error } = await admin
      .from('store_memberships')
      .select('active,expires_at')
      .eq('user_id', user.id)
      .maybeSingle();
    if (error) throw new HttpError('Could not verify store membership.', 503);
    if (store?.active && Date.parse(store.expires_at) > Date.now())
      throw new HttpError(
        'Coach Plus is already active through an app store. Manage it in your store subscription settings.',
      );
  }
  const prices = priceIds();
  if (input.action === 'prices') {
    const plans = await Promise.all(
      (Object.entries(prices) as [BillingPlan, string | undefined][])
        .filter(([, id]) => id)
        .map(async ([plan, id]) =>
          validatePrice(await stripeRequest(`prices/${encodeURIComponent(id!)}`), plan),
        ),
    );
    if (!plans.length) throw new HttpError('Membership pricing is currently unavailable.', 503);
    return json({ plans });
  }
  const plan: BillingPlan = input.plan ?? 'monthly';
  if (input.action === 'checkout' && !['monthly', 'annual'].includes(plan))
    throw new HttpError('Choose a monthly or annual plan.');
  const priceId = prices[plan];
  if (input.action === 'checkout') {
    if (!priceId) throw new HttpError('This membership option is currently unavailable.', 503);
    validatePrice(await stripeRequest(`prices/${encodeURIComponent(priceId)}`), plan);
  }
  // Return URLs and price IDs are server-controlled, never accepted from clients.
  const origin = new URL(env('APP_ORIGIN')).origin;
  const { data: membership, error } = await admin
    .from('subscriptions')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw new HttpError('Could not load billing account.', 503);
  let customer = membership?.stripe_customer_id;
  if (!customer) {
    const result = await stripeRequest(
      'customers',
      { email: user.email ?? '', 'metadata[user_id]': user.id },
      `gymcoach-customer-${user.id}`,
    );
    customer = result.id;
    const { error: insertError } = await admin
      .from('subscriptions')
      .upsert(
        { user_id: user.id, stripe_customer_id: customer },
        { onConflict: 'user_id', ignoreDuplicates: true },
      );
    if (insertError) throw new HttpError('Could not save billing account.', 503);
  }
  if (input.action === 'portal') {
    const portal = await stripeRequest('billing_portal/sessions', {
      customer,
      return_url: `${origin}/?billing=return`,
    });
    return json({ url: portal.url });
  }
  // Also check live Stripe state so a delayed webhook cannot allow duplicates.
  const live = await stripeRequest(
    `subscriptions?customer=${encodeURIComponent(customer)}&status=all&limit=100`,
  );
  if (
    live.data.some(
      (s: { status: string }) => !['canceled', 'incomplete_expired'].includes(s.status),
    )
  )
    throw new HttpError('You already have a subscription. Manage it through the billing portal.');
  // Reuse a pending Checkout session to prevent double subscriptions from retries.
  const pending = await stripeRequest(
    `checkout/sessions?customer=${encodeURIComponent(customer)}&status=open&limit=10`,
  );
  const existing = pending.data.find(
    (s: { mode: string; url: string; metadata?: { plan?: string } }) =>
      s.mode === 'subscription' && s.url && s.metadata?.plan === plan,
  );
  if (existing) return json({ url: existing.url });
  // Only one pending plan per customer: switching cadence invalidates earlier links.
  for (const session of pending.data)
    if (session.mode === 'subscription')
      await stripeRequest(`checkout/sessions/${encodeURIComponent(session.id)}/expire`, {});
  const checkout = await stripeRequest(
    'checkout/sessions',
    {
      mode: 'subscription',
      customer,
      'line_items[0][price]': priceId!,
      'line_items[0][quantity]': '1',
      'subscription_data[metadata][user_id]': user.id,
      'metadata[plan]': plan,
      client_reference_id: user.id,
      success_url: `${origin}/?billing=success`,
      cancel_url: `${origin}/?billing=canceled`,
    },
    `gymcoach-checkout-${user.id}-${plan}-${pending.data[0]?.id ?? 'first'}-${Math.floor(Date.now() / 1800000)}`,
  );
  return json({ url: checkout.url });
});
