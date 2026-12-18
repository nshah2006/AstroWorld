-- Address Supabase advisor warnings on the initial schema.

-- 1. Pin search_path on the updated_at trigger function.
alter function public.touch_updated_at() set search_path = '';

-- 2. Trigger-only SECURITY DEFINER functions must not be callable via the REST API (/rpc).
revoke execute on function public.handle_new_user()   from public, anon, authenticated;
revoke execute on function public.bump_conversation() from public, anon, authenticated;
revoke execute on function public.touch_updated_at()  from public, anon, authenticated;

-- 3. Evaluate auth.uid() once per query instead of once per row:
--    rewrite every public policy from auth.uid() to (select auth.uid()).
do $$
declare
  p record;
  using_expr text;
  check_expr text;
begin
  for p in
    select tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (qual like '%auth.uid()%' or with_check like '%auth.uid()%')
  loop
    using_expr := replace(p.qual, 'auth.uid()', '(select auth.uid())');
    check_expr := replace(p.with_check, 'auth.uid()', '(select auth.uid())');
    if using_expr is not null and check_expr is not null then
      execute format('alter policy %I on public.%I using (%s) with check (%s)', p.policyname, p.tablename, using_expr, check_expr);
    elsif using_expr is not null then
      execute format('alter policy %I on public.%I using (%s)', p.policyname, p.tablename, using_expr);
    else
      execute format('alter policy %I on public.%I with check (%s)', p.policyname, p.tablename, check_expr);
    end if;
  end loop;
end $$;
