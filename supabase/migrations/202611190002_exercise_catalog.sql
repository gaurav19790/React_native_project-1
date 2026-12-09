create table public.exercise_catalog (
  id text primary key,
  record jsonb not null,
  constraint exercise_identity check (record->>'id' = id),
  constraint exercise_photos check (jsonb_array_length(record->'images') >= 2)
);
alter table public.exercise_catalog enable row level security;
create policy catalog_read on public.exercise_catalog for select to authenticated using (true);
revoke all on public.exercise_catalog from anon, authenticated;
grant select on public.exercise_catalog to authenticated;
grant all on public.exercise_catalog to service_role;
