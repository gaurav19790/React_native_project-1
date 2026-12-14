create table public.ai_reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null check(source in ('goal','coach','workout','meal','form')),
  reason text not null check(reason in ('unsafe','inaccurate','offensive','other')),
  content text not null check(char_length(content) between 1 and 8000),
  notes text not null default '' check(char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index ai_reports_user_created on public.ai_reports(user_id, created_at);
alter table public.ai_reports enable row level security;
revoke all on public.ai_reports from anon, authenticated;
grant select on public.ai_reports to authenticated;
create policy own_reports_read on public.ai_reports for select to authenticated using ((select auth.uid()) = user_id);
grant all on public.ai_reports to service_role;
grant usage, select on sequence public.ai_reports_id_seq to service_role;

create function public.submit_ai_report(actor uuid, report_source text, report_reason text, report_content text, report_notes text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare result bigint;
begin
  perform pg_advisory_xact_lock(hashtextextended('ai-report:' || actor::text, 0));
  if (select count(*) from public.ai_reports where user_id = actor and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'REPORT_RATE_LIMIT';
  end if;
  insert into public.ai_reports(user_id, source, reason, content, notes)
  values(actor, report_source, report_reason, report_content, report_notes) returning id into result;
  return result;
end;
$$;
revoke all on function public.submit_ai_report(uuid,text,text,text,text) from public;
grant execute on function public.submit_ai_report(uuid,text,text,text,text) to service_role;
