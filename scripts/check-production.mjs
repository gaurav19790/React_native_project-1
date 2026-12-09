// Read-only checks using public client configuration. No admin token or real
// user account is needed, and no key values are written to the report.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { parseEnv } from 'node:util';

const file = await readFile('.env', 'utf8').catch(() => '');
const env = { ...parseEnv(file), ...process.env };
const url = env.EXPO_PUBLIC_SUPABASE_URL?.replace(/\/$/, '');
const key = env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Set the public Supabase URL and key first.');
const results = [];
async function check(name, path, options, expected) {
  try {
    const response = await fetch(`${url}${path}`, {
      ...options, headers: { apikey: key, 'Content-Type': 'application/json', ...options.headers },
      signal: AbortSignal.timeout(30000),
    });
    results.push({ name, status: response.status, passed: expected.includes(response.status) });
  } catch { results.push({ name, passed: false, error: 'Network request failed' }); }
}
await check('Public Auth configuration reachable', '/auth/v1/settings', {}, [200]);
for (const name of ['save_fitness_state', 'submit_ai_report', 'consume_ai_request', 'apply_store_membership', 'apply_subscription_event']) {
  const args = {
    save_fitness_state: { payload: {}, expected_revision: 0 },
    submit_ai_report: { actor: null, report_source: 'coach', report_reason: 'unsafe', report_content: 'test', report_notes: '' },
    consume_ai_request: { actor: null },
    apply_store_membership: { actor: null, entitled: false, expiration: null, renewing: false, observed: null },
    apply_subscription_event: { event_key: 'readonly-access-check', actor: null, customer: '', subscription: '', sub_status: '', period_end: null, canceling: false, event_created: 0 },
  }[name];
  await check(`Anonymous cannot invoke ${name}`, `/rest/v1/rpc/${name}`, { method: 'POST', body: JSON.stringify(args) }, [401, 403, 404]);
}
for (const name of ['ai-coach', 'workout-assistant', 'vision-assistant', 'billing', 'delete-account', 'revenuecat-sync', 'report-ai']) {
  await check(`Unauthenticated ${name} rejected`, `/functions/v1/${name}`, { method: 'POST', body: '{}' }, [401]);
  await check(`Invalid bearer ${name} rejected`, `/functions/v1/${name}`, { method: 'POST', headers: { Authorization: 'Bearer invalid-readiness-check' }, body: '{}' }, [401]);
}
const report = { checkedAt: new Date().toISOString(), project: new URL(url).hostname, passed: results.every(r => r.passed), results,
  limits: 'Read-only public-access checks. Does not verify SMTP, signed-in device flows, AI provider credentials, store purchases, ads consent, or professional form accuracy.' };
await mkdir('artifacts', { recursive: true });
await writeFile('artifacts/production-access-check.json', JSON.stringify(report, null, 2));
for (const result of results) console.log(`${result.passed ? 'PASS' : 'FAIL'} ${result.name} (${result.status ?? 'network error'})`);
if (!report.passed) process.exitCode = 1;
