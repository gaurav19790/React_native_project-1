// Recurring memberships only. Unknown transaction/environment data fails closed.
export function revenueCatMembership(
  payload: unknown,
  entitlementId: string,
  allowSandbox: boolean,
  now = Date.now(),
) {
  const root = payload as {
    request_date_ms?: number;
    subscriber?: {
      entitlements?: Record<
        string,
        {
          product_identifier: string;
          expires_date: string | null;
          grace_period_expires_date?: string | null;
        }
      >;
      subscriptions?: Record<
        string,
        {
          is_sandbox?: boolean;
          refunded_at?: string | null;
          unsubscribe_detected_at?: string | null;
        }
      >;
    };
  };
  if (
    !root?.subscriber ||
    !root.subscriber.entitlements ||
    !root.subscriber.subscriptions ||
    !Number.isFinite(root.request_date_ms)
  )
    throw new Error('Invalid RevenueCat response');
  const entitlement = root.subscriber.entitlements[entitlementId];
  const subscription = entitlement && root.subscriber.subscriptions[entitlement.product_identifier];
  const expiration = Math.max(
    Date.parse(entitlement?.expires_date ?? '') || 0,
    Date.parse(entitlement?.grace_period_expires_date ?? '') || 0,
  );
  const allowed =
    subscription &&
    (subscription.is_sandbox === false || (allowSandbox && subscription.is_sandbox === true));
  return {
    active: Boolean(allowed && !subscription?.refunded_at && expiration > now),
    expires_at: expiration > 0 ? new Date(expiration).toISOString() : null,
    will_renew: Boolean(
      allowed &&
      !subscription?.refunded_at &&
      !subscription?.unsubscribe_detected_at &&
      expiration > now,
    ),
    observed_at: new Date(root.request_date_ms!).toISOString(),
  };
}
