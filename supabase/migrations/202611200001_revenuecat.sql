-- Keep Stripe and store subscriptions separate: one provider cannot overwrite another.
create table public.store_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  active boolean not null default false,
  expires_at timestamptz,
  will_renew boolean not null default false,
  observed_at timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.store_memberships enable row level security;
create policy own_store_membership_read on public.store_memberships for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on public.store_memberships from anon, authenticated;
grant select on public.store_memberships to authenticated;
grant all on public.store_memberships to service_role;

create function public.apply_store_membership(actor uuid, entitled boolean, expiration timestamptz, renewing boolean, observed timestamptz)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into public.store_memberships(user_id, active, expires_at, will_renew, observed_at)
  values(actor, entitled, expiration, renewing, observed)
  on conflict(user_id) do update set active = excluded.active, expires_at = excluded.expires_at,
    will_renew = excluded.will_renew, observed_at = excluded.observed_at, updated_at = now()
  where public.store_memberships.observed_at <= excluded.observed_at;
end;
$$;
revoke all on function public.apply_store_membership(uuid, boolean, timestamptz, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.apply_store_membership(uuid, boolean, timestamptz, boolean, timestamptz) to service_role;

create or replace function public.consume_ai_request(actor uuid)
returns integer language plpgsql security definer set search_path = '' as $$
declare quota integer := 3; used integer; bucket text := to_char(now() at time zone 'UTC', 'YYYY-MM');
begin
  if exists(select 1 from public.subscriptions where user_id = actor and status in ('active', 'trialing') and current_period_end > now())
    or exists(select 1 from public.store_memberships where user_id = actor and active and expires_at > now())
    then quota := 60; end if;
  insert into public.ai_usage(user_id, month, count) values(actor, bucket, 1)
  on conflict(user_id, month) do update set count = public.ai_usage.count + 1 where public.ai_usage.count < quota
  returning count into used;
  if used is null then raise exception 'AI_QUOTA_EXCEEDED'; end if;
  return used;
end;
$$;
