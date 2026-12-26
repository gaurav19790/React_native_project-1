import { adminClient, env, HttpError, json, serve } from '../_shared/http.ts';
import { stripeRequest, verifyStripeSignature } from '../_shared/stripe.ts';
import { priceIds } from '../_shared/pricing.ts';

serve(async (req) => {
  const raw = await req.text();
  if (raw.length > 500000) throw new HttpError('Request too large.', 413);
  const valid = await verifyStripeSignature(
    raw,
    req.headers.get('stripe-signature') ?? '',
    env('STRIPE_WEBHOOK_SECRET'),
  );
  if (!valid) throw new HttpError('Invalid webhook signature.', 400);
  const event = JSON.parse(raw);
  if (
    ![
      'customer.subscription.created',
      'customer.subscription.updated',
      'customer.subscription.deleted',
    ].includes(event.type)
  )
    return json({ received: true });
  const admin = adminClient();
  const { data: processed, error: lookupError } = await admin
    .from('billing_events')
    .select('event_id')
    .eq('event_id', event.id)
    .maybeSingle();
  if (lookupError) throw new HttpError('Could not check delivery.', 503);
  if (processed) return json({ received: true });
  // Always read the current object, including for delayed or out-of-order events.
  const sub = await stripeRequest(`subscriptions/${encodeURIComponent(event.data.object.id)}`);
  const customer = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
  const { data: owner, error: ownerError } = await admin
    .from('subscriptions')
    .select('user_id,stripe_subscription_id')
    .eq('stripe_customer_id', customer)
    .maybeSingle();
  if (ownerError || !owner || sub.metadata?.user_id !== owner.user_id)
    throw new HttpError('Subscription owner could not be verified.', 409);
  // A cancellation of an old subscription must not revoke a replacement.
  if (
    owner.stripe_subscription_id &&
    owner.stripe_subscription_id !== sub.id &&
    ['canceled', 'incomplete_expired'].includes(sub.status)
  )
    return json({ received: true });
  const item = sub.items?.data?.find((i: { price: { id: string } }) =>
    [...Object.values(priceIds()), Deno.env.get('STRIPE_PRICE_ID')].includes(i.price.id),
  );
  const end = item?.current_period_end ?? sub.current_period_end;
  const { error } = await admin.rpc('apply_subscription_event', {
    event_key: event.id,
    actor: owner.user_id,
    customer,
    subscription: sub.id,
    sub_status: item ? sub.status : 'unpaid',
    period_end: new Date((end ?? 0) * 1000).toISOString(),
    canceling: sub.cancel_at_period_end === true,
    event_created: event.created,
  });
  if (error) throw new HttpError('Could not update subscription. Delivery will retry.', 503);
  return json({ received: true });
});
