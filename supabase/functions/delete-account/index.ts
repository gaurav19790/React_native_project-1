import { authenticated, body, HttpError, json, serve } from '../_shared/http.ts';
import { stripeRequest } from '../_shared/stripe.ts';
import { deleteRevenueCatCustomer } from '../_shared/revenuecat.ts';

serve(async (req) => {
  const { admin, user } = await authenticated(req);
  if ((await body(req))?.confirmation !== 'DELETE')
    throw new HttpError('Type DELETE to confirm account deletion.');
  const { data: sub, error } = await admin
    .from('subscriptions')
    .select('stripe_customer_id')
    .eq('user_id', user.id)
    .maybeSingle();
  if (error) throw new HttpError('Could not verify billing status. Try again.', 503);
  if (sub?.stripe_customer_id) {
    const live = await stripeRequest(
      `subscriptions?customer=${encodeURIComponent(sub.stripe_customer_id)}&status=all&limit=100`,
    );
    if (
      live.data.some(
        (s: { status: string }) => !['canceled', 'incomplete_expired'].includes(s.status),
      )
    )
      throw new HttpError(
        'Cancel your subscription in the billing portal and wait for it to end before deleting your account.',
      );
    const pending = await stripeRequest(
      `checkout/sessions?customer=${encodeURIComponent(sub.stripe_customer_id)}&status=open&limit=100`,
    );
    for (const checkout of pending.data)
      await stripeRequest(`checkout/sessions/${encodeURIComponent(checkout.id)}/expire`, {});
  }
  // Deleting a RevenueCat customer does not cancel store billing. The app explains
  // this before confirmation and provides a store management link.
  await deleteRevenueCatCustomer(user.id);
  const { error: deletionError } = await admin.auth.admin.deleteUser(user.id);
  if (deletionError) throw new HttpError('Could not delete account. Please try again.', 503);
  return json({ deleted: true });
});
