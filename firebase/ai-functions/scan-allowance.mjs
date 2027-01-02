// Server-only ledger. No photos, prompts or food estimates are stored here.
export function scanPeriod(now = Date.now()) {
  const local = new Date(now + 330 * 60000).toISOString();
  const day = local.slice(0, 10), month = day.slice(0, 7);
  const nextDay = Date.parse(day + 'T00:00:00Z') + 86400000 - 330 * 60000;
  const [y, m] = month.split('-').map(Number);
  return { day, month, nextDay, nextMonth: Date.UTC(y, m, 1) - 330 * 60000 };
}
export function scanLedger(previous = {}, paid = false, now = Date.now(), action = 'status', id = '') {
  const period = scanPeriod(now);
  const state = { month: period.month, day: period.day,
    monthly: previous.month === period.month ? previous.monthly || 0 : 0,
    daily: previous.day === period.day ? previous.daily || 0 : 0,
    pending: Object.fromEntries(Object.entries(previous.pending || {}).filter(([, lease]) => lease.until > now)) };
  const limit = paid ? 10 : 3;
  const pending = Object.values(state.pending).filter(lease => paid ? lease.day === period.day : lease.month === period.month).length;
  const used = paid ? state.daily : state.monthly;
  if (action === 'reserve') {
    if (!id || state.pending[id]) throw new Error('SCAN_BUSY');
    if (used + pending >= limit) throw new Error('SCAN_LIMIT');
    state.pending[id] = { until: now + 120000, day: period.day, month: period.month };
  }
  if (action === 'commit') {
    const lease = state.pending[id];
    if (!lease) throw new Error('SCAN_BUSY');
    if (lease.month === period.month) state.monthly++;
    if (lease.day === period.day) state.daily++;
    delete state.pending[id];
  }
  if (action === 'release') delete state.pending[id];
  const held = Object.values(state.pending).filter(lease => paid ? lease.day === period.day : lease.month === period.month).length;
  return { state, allowance: { limit, used: paid ? state.daily : state.monthly,
    remaining: Math.max(0, limit - (paid ? state.daily : state.monthly) - held),
    period: paid ? 'day' : 'month', resetsAt: new Date(paid ? period.nextDay : period.nextMonth).toISOString(), timeZone: 'Asia/Kolkata' } };
}

export async function verifiedScanMembership(uid, apiKey, now = Date.now(), allowSandbox = false) {
  if (!apiKey) throw new Error('MEMBERSHIP_UNAVAILABLE');
  const response = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(uid)}`, {
    headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error('MEMBERSHIP_UNAVAILABLE');
  const info = await response.json();
  if (!info.subscriber || typeof info.subscriber.entitlements !== 'object') throw new Error('MEMBERSHIP_UNAVAILABLE');
  const entitlement = info.subscriber.entitlements.coach_plus;
  if (!entitlement || !(Date.parse(entitlement.expires_date) > now)) return false;
  const subscription = info.subscriber.subscriptions?.[entitlement.product_identifier];
  // Test Store and Play sandbox purchases never unlock production AI allowances.
  return Boolean(subscription && Date.parse(subscription.expires_date) > now &&
    (subscription.is_sandbox === false || (allowSandbox && subscription.is_sandbox === true)));
}
