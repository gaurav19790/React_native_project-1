-- Supabase's default privileges explicitly grant new functions to anon and
-- authenticated. Revoking PUBLIC alone does not remove those explicit grants.
revoke all on function public.save_fitness_state(jsonb, bigint) from public, anon, authenticated;
grant execute on function public.save_fitness_state(jsonb, bigint) to authenticated;
revoke all on function public.submit_ai_report(uuid,text,text,text,text) from public, anon, authenticated;
grant execute on function public.submit_ai_report(uuid,text,text,text,text) to service_role;
