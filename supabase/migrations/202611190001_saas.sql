-- Every customer owns exactly one private fitness workspace.
create table public.fitness_states (
  user_id uuid primary key references auth.users(id) on delete cascade,
  state jsonb not null check (jsonb_typeof(state) = 'object' and octet_length(state::text) <= 2000000),
  revision bigint not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.fitness_states enable row level security;
create policy own_fitness_read on public.fitness_states for select to authenticated using ((select auth.uid()) = user_id);
-- Writes go through the optimistic-concurrency function; direct writes are forbidden.
revoke all on public.fitness_states from anon, authenticated;
grant select on public.fitness_states to authenticated;

create function public.save_fitness_state(payload jsonb, expected_revision bigint)
returns bigint language plpgsql security definer set search_path = '' as $$
declare actor uuid := auth.uid(); next_revision bigint;
begin
  if actor is null then raise exception 'UNAUTHENTICATED'; end if;
  if jsonb_typeof(payload) <> 'object' or octet_length(payload::text) > 2000000 or not (payload ? 'profile') then raise exception 'INVALID_STATE'; end if;
  -- Serializes first writes as well as updates for a single user.
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 0));
  if expected_revision = 0 then
    insert into public.fitness_states(user_id, state) values(actor, payload)
    on conflict do nothing returning revision into next_revision;
  else
    update public.fitness_states set state = payload, revision = revision + 1, updated_at = now()
    where user_id = actor and revision = expected_revision returning revision into next_revision;
  end if;
  if next_revision is null then raise exception 'SYNC_CONFLICT'; end if;
  return next_revision;
end;
$$;
revoke all on function public.save_fitness_state(jsonb, bigint) from public;
grant execute on function public.save_fitness_state(jsonb, bigint) to authenticated;

create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  stripe_customer_id text not null unique,
  stripe_subscription_id text unique,
  status text not null default 'incomplete',
  current_period_end timestamptz not null default now(),
  cancel_at_period_end boolean not null default false,
  last_event_created bigint not null default 0,
  updated_at timestamptz not null default now()
);
alter table public.subscriptions enable row level security;
create policy own_subscription_read on public.subscriptions for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.subscriptions from anon, authenticated;
grant select on public.subscriptions to authenticated;

create table public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  month text not null,
  count integer not null default 0 check(count >= 0),
  primary key(user_id, month)
);
alter table public.ai_usage enable row level security;
create policy own_usage_read on public.ai_usage for select to authenticated using ((select auth.uid()) = user_id);
revoke all on public.ai_usage from anon, authenticated;
grant select on public.ai_usage to authenticated;

-- Server-only, atomic quota reservation. Requests that fail upstream still consume
-- a reservation: this bounds spend under repeated retries and abusive failures.
create function public.consume_ai_request(actor uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare quota integer := 3; used integer; bucket text := to_char(now() at time zone 'UTC', 'YYYY-MM');
begin
  if exists(select 1 from public.subscriptions where user_id = actor and status in ('active', 'trialing') and current_period_end > now()) then quota := 60; end if;
  insert into public.ai_usage(user_id, month, count) values(actor, bucket, 1)
  on conflict(user_id, month) do update set count = public.ai_usage.count + 1 where public.ai_usage.count < quota
  returning count into used;
  if used is null then raise exception 'AI_QUOTA_EXCEEDED'; end if;
  return used;
end;
$$;
revoke all on function public.consume_ai_request(uuid) from public, anon, authenticated;
grant execute on function public.consume_ai_request(uuid) to service_role;

create table public.billing_events (
  event_id text primary key,
  processed_at timestamptz not null default now()
);
alter table public.billing_events enable row level security;
revoke all on public.billing_events from anon, authenticated;

-- Idempotent billing updates. Subscription state is retrieved from Stripe, never
-- from the client or the checkout success URL. Lock before applying a delivery.
create function public.apply_subscription_event(event_key text, actor uuid, customer text, subscription text, sub_status text, period_end timestamptz, canceling boolean, event_created bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(actor::text, 1));
  insert into public.billing_events(event_id) values(event_key) on conflict do nothing;
  if not found then return; end if;
  insert into public.subscriptions(user_id, stripe_customer_id, stripe_subscription_id, status, current_period_end, cancel_at_period_end, last_event_created)
  values(actor, customer, subscription, sub_status, period_end, canceling, event_created)
  on conflict(user_id) do update set stripe_customer_id = excluded.stripe_customer_id, stripe_subscription_id = excluded.stripe_subscription_id, status = excluded.status, current_period_end = excluded.current_period_end, cancel_at_period_end = excluded.cancel_at_period_end, last_event_created = excluded.last_event_created, updated_at = now()
  where public.subscriptions.last_event_created <= excluded.last_event_created;
end;
$$;
revoke all on function public.apply_subscription_event(text, uuid, text, text, text, timestamptz, boolean, bigint) from public, anon, authenticated;
grant execute on function public.apply_subscription_event(text, uuid, text, text, text, timestamptz, boolean, bigint) to service_role;

grant all on public.fitness_states, public.subscriptions, public.ai_usage, public.billing_events to service_role;
