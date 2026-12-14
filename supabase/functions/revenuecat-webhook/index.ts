import { adminClient, body, env, HttpError, json, serve } from '../_shared/http.ts';
import { isAccountId, syncRevenueCat } from '../_shared/revenuecat.ts';
import { validRevenueCatAuthorization } from '../_shared/revenuecat-auth.ts';

serve(async (req) => {
  if (
    !(await validRevenueCatAuthorization(
      req.headers.get('Authorization'),
      env('REVENUECAT_WEBHOOK_SECRET'),
    ))
  )
    throw new HttpError('Unauthorized webhook.', 401);
  const payload = await body(req, 128000);
  const event = payload?.event;
  if (!event || typeof event.type !== 'string') throw new HttpError('Invalid webhook.');
  if (event.type === 'TEST') return json({ received: true });
  // Transfers revoke the source as well as update the destination. Never use an
  // event's entitlement flags to grant access; fetch each current subscriber.
  const ids = new Set<unknown>([
    event.app_user_id,
    event.original_app_user_id,
    ...(Array.isArray(event.aliases) ? event.aliases : []),
    ...(Array.isArray(event.transferred_from) ? event.transferred_from : []),
    ...(Array.isArray(event.transferred_to) ? event.transferred_to : []),
  ]);
  if (ids.size > 50) throw new HttpError('Too many customer identifiers.');
  const admin = adminClient();
  for (const id of ids) {
    if (!isAccountId(id)) continue;
    const { data, error } = await admin.auth.admin.getUserById(id);
    // Deleted users must not be recreated by delayed webhooks.
    if (error && error.status !== 404) throw new HttpError('Could not resolve customer.', 503);
    if (data.user) await syncRevenueCat(admin, id);
  }
  return json({ received: true });
});
