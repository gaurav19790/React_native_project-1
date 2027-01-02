import { adminClient, env, HttpError } from './http.ts';
import { revenueCatMembership } from './revenuecat-model.ts';

export const isAccountId = (value: unknown): value is string =>
  typeof value === 'string' &&
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function deleteRevenueCatCustomer(userId: string) {
  const secret = Deno.env.get('REVENUECAT_SECRET_API_KEY');
  if (!secret) return; // Existing web-only installations do not have RevenueCat.
  const response = await fetch(
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${secret}` },
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok && response.status !== 404)
    throw new HttpError('Could not remove store customer data. Please try again.', 503);
}

export async function syncRevenueCat(admin: ReturnType<typeof adminClient>, userId: string) {
  const response = await fetch(
    `https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`,
    {
      headers: { Authorization: `Bearer ${env('REVENUECAT_SECRET_API_KEY')}` },
      signal: AbortSignal.timeout(10000),
    },
  );
  if (!response.ok)
    throw new HttpError('Could not verify store membership. Try Sync & refresh shortly.', 503);
  let membership;
  try {
    membership = revenueCatMembership(
      await response.json(),
      env('REVENUECAT_ENTITLEMENT_ID'),
      Deno.env.get('REVENUECAT_ALLOW_SANDBOX') === 'true',
    );
  } catch {
    throw new HttpError('Could not verify store membership.', 503);
  }
  const { error } = await admin.rpc('apply_store_membership', {
    actor: userId,
    entitled: membership.active,
    expiration: membership.expires_at,
    renewing: membership.will_renew,
    observed: membership.observed_at,
  });
  if (error) throw new HttpError('Could not save store membership.', 503);
  return membership;
}
