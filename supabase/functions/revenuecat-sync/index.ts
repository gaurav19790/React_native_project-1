import { authenticated, HttpError, json, serve } from '../_shared/http.ts';
import { syncRevenueCat } from '../_shared/revenuecat.ts';

serve(async (req) => {
  const { admin, user } = await authenticated(req);
  await syncRevenueCat(admin, user.id);
  const [{ data: store, error }, { data: stripe, error: stripeError }] = await Promise.all([
    admin
      .from('store_memberships')
      .select('active,expires_at,will_renew')
      .eq('user_id', user.id)
      .single(),
    admin
      .from('subscriptions')
      .select('status,current_period_end')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);
  if (error || stripeError) throw new HttpError('Could not load membership.', 503);
  const stripeActive =
    stripe &&
    ['active', 'trialing'].includes(stripe.status) &&
    Date.parse(stripe.current_period_end) > Date.now();
  const storeActive = store.active && Date.parse(store.expires_at) > Date.now();
  return json({
    ...store,
    active: Boolean(stripeActive || storeActive),
    provider: storeActive ? 'store' : stripeActive ? 'stripe' : null,
  });
});
