import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

test('database enforces tenant isolation, revision checks, quotas and billing permissions', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);
      alter default privileges in schema public grant execute on functions to anon, authenticated;
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth, public to authenticated, service_role;
      grant execute on function auth.uid() to authenticated;
      insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');`);
    await db.exec(await readFile('supabase/migrations/202611190001_saas.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/202611190002_exercise_catalog.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/202611190003_exercise_seed.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/202611200001_revenuecat.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/202611280001_ai_reports.sql', 'utf8'));
    await db.exec(await readFile('supabase/migrations/202612020001_function_permissions.sql', 'utf8'));
    await db.exec('set role anon');
    await assert.rejects(db.query(`select public.save_fitness_state(null,0)`), /permission denied/);
    await assert.rejects(db.query(`select public.submit_ai_report(null,null,null,null,null)`), /permission denied/);
    await db.exec('reset role');
    const a = '11111111-1111-1111-1111-111111111111';
    const b = '22222222-2222-2222-2222-222222222222';
    const asUser = async (id: string) => {
      await db.exec(`reset role; set role authenticated; set request.jwt.claim.sub = '${id}';`);
    };
    await asUser(a);
    await assert.rejects(db.query(`select public.submit_ai_report($1,'coach','unsafe','response','')`, [b]), /permission denied/);
    await db.exec('reset role; set role service_role');
    for (let i = 0; i < 5; i++) await db.query(`select public.submit_ai_report($1,'coach','unsafe','response','')`, [a]);
    await assert.rejects(db.query(`select public.submit_ai_report($1,'coach','unsafe','response','')`, [a]), /REPORT_RATE_LIMIT/);
    await asUser(b);
    assert.equal((await db.query('select * from public.ai_reports')).rows.length, 0);
    await asUser(a);
    assert.equal((await db.query('select * from public.ai_reports')).rows.length, 5);
    await assert.rejects(db.query('delete from public.ai_reports'), /permission denied/);
    assert.equal(
      (
        await db.query<{ count: number }>(
          'select count(*)::int as count from public.exercise_catalog',
        )
      ).rows[0].count,
      868,
    );
    await assert.rejects(db.query('delete from public.exercise_catalog'), /permission denied/);
    const saved = await db.query<{ save_fitness_state: number }>(
      `select public.save_fitness_state($1::jsonb, 0)`,
      [JSON.stringify({ profile: { name: 'A' } })],
    );
    assert.equal(Number(saved.rows[0].save_fitness_state), 1);
    await assert.rejects(
      db.query(`select public.save_fitness_state(' {"profile":{}}'::jsonb, 0)`),
      /SYNC_CONFLICT/,
    );
    await db.query(`select public.save_fitness_state('{"profile":{}}'::jsonb, 1)`);
    await assert.rejects(
      db.query(`select public.save_fitness_state('{"profile":{}}'::jsonb, 1)`),
      /SYNC_CONFLICT/,
    );
    await asUser(b);
    assert.equal((await db.query('select * from public.fitness_states')).rows.length, 0);
    await assert.rejects(
      db.query(`update public.fitness_states set revision = 999`),
      /permission denied/,
    );
    await assert.rejects(
      db.query(`select public.consume_ai_request($1::uuid)`, [b]),
      /permission denied/,
    );
    await assert.rejects(
      db.query(
        `insert into public.subscriptions(user_id, stripe_customer_id, status) values($1, 'forged', 'active')`,
        [b],
      ),
      /permission denied/,
    );
    await db.exec('reset role');
    // Native entitlement grants the same server-owned quota without a Stripe row.
    await db.query(
      `select public.apply_store_membership($1, true, now() + interval '1 month', true, now())`,
      [b],
    );
    await db.query(
      `select public.apply_store_membership($1, false, now(), false, now() - interval '1 minute')`,
      [b],
    );
    assert.equal(
      (
        await db.query<{ active: boolean }>(
          'select active from public.store_memberships where user_id = $1',
          [b],
        )
      ).rows[0].active,
      true,
    );
    await asUser(a);
    assert.equal((await db.query('select * from public.store_memberships')).rows.length, 0);
    await assert.rejects(
      db.query(
        `select public.apply_store_membership($1, true, now() + interval '1 year', true, now())`,
        [a],
      ),
      /permission denied/,
    );
    await assert.rejects(
      db.query('update public.store_memberships set active = true'),
      /permission denied/,
    );
    await db.exec('reset role');
    for (let i = 0; i < 60; i++) await db.query('select public.consume_ai_request($1)', [b]);
    await assert.rejects(
      db.query('select public.consume_ai_request($1)', [b]),
      /AI_QUOTA_EXCEEDED/,
    );
    await db.query('delete from public.ai_usage where user_id = $1', [b]);
    // Expiration revokes quota even if the expiration webhook was delayed.
    await db.query(
      `update public.store_memberships set expires_at = now() - interval '1 minute' where user_id = $1`,
      [b],
    );
    for (let i = 0; i < 3; i++) await db.query('select public.consume_ai_request($1)', [b]);
    await assert.rejects(
      db.query('select public.consume_ai_request($1)', [b]),
      /AI_QUOTA_EXCEEDED/,
    );
    await db.query('delete from public.ai_usage where user_id = $1', [b]);
    for (let i = 0; i < 3; i++) await db.query('select public.consume_ai_request($1)', [a]);
    await assert.rejects(
      db.query('select public.consume_ai_request($1)', [a]),
      /AI_QUOTA_EXCEEDED/,
    );
    await db.query(
      `select public.apply_subscription_event('evt_2', $1, 'cus_A', 'sub_A', 'active', now() + interval '1 month', false, 200)`,
      [a],
    );
    await db.query(
      `select public.apply_subscription_event('evt_2', $1, 'cus_A', 'sub_A', 'unpaid', now(), false, 200)`,
      [a],
    );
    await db.query(
      `select public.apply_subscription_event('evt_1', $1, 'cus_A', 'sub_A', 'unpaid', now(), false, 100)`,
      [a],
    );
    assert.equal(
      (await db.query<{ status: string }>('select status from public.subscriptions')).rows[0]
        .status,
      'active',
    );
    for (let i = 3; i < 60; i++) await db.query('select public.consume_ai_request($1)', [a]);
    await assert.rejects(
      db.query('select public.consume_ai_request($1)', [a]),
      /AI_QUOTA_EXCEEDED/,
    );
    await asUser(b);
    assert.equal((await db.query('select * from public.subscriptions')).rows.length, 0);
    assert.equal((await db.query('select * from public.ai_usage')).rows.length, 0);
    await db.exec('reset role');
    await db.query('delete from auth.users where id = $1', [a]);
    for (const table of ['fitness_states', 'subscriptions', 'ai_usage', 'ai_reports'])
      assert.equal((await db.query(`select * from public.${table}`)).rows.length, 0);
    await db.query('delete from auth.users where id = $1', [b]);
    assert.equal((await db.query('select * from public.store_memberships')).rows.length, 0);
  } finally {
    await db.close();
  }
});
