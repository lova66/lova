begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.lova_owners'::regclass),
  'owner registry keeps row-level security enabled'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'lova_owners'),
  0,
  'owner registry has no client-facing RLS policies'
);
select ok(
  not has_table_privilege('anon', 'public.lova_owners', 'select'),
  'anonymous role cannot read owner registry'
);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.lova_runtime_sessions'::regclass),
  'runtime session ledger keeps row-level security enabled'
);
select is(
  (select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'lova_runtime_sessions'),
  0,
  'runtime session ledger has no client-facing RLS policies'
);
select ok(
  not has_table_privilege('anon', 'public.lova_runtime_sessions', 'select'),
  'anonymous role cannot read runtime sessions'
);
select ok(
  not has_table_privilege('authenticated', 'public.lova_runtime_sessions', 'select'),
  'authenticated clients cannot read server-managed runtime sessions'
);

select ok(
  not has_function_privilege('anon', 'public.is_lova_owner()', 'execute'),
  'anonymous role cannot execute owner-check function'
);
select ok(
  has_function_privilege('authenticated', 'public.is_lova_owner()', 'execute'),
  'authenticated role can use owner-check function in protected RLS policies'
);
select ok(
  not has_function_privilege('anon', 'public.begin_lova_project_upload(uuid,text,bigint,text)', 'execute'),
  'anonymous role cannot reserve project uploads'
);
select ok(
  has_function_privilege('authenticated', 'public.begin_lova_project_upload(uuid,text,bigint,text)', 'execute'),
  'authenticated users can reserve uploads through the ownership-checked RPC'
);

select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array[
        'begin_lova_project_upload',
        'cancel_lova_project_upload',
        'complete_upload',
        'ensure_my_storage_account',
        'get_lova_owner_dashboard',
        'is_lova_owner',
        'is_lova_owner_aal2',
        'my_account_id'
      ])
      and p.prosecdef
      and (p.proconfig is null or not exists (
        select 1 from unnest(p.proconfig) setting where setting like 'search_path=%'
      ))
  ),
  'all exposed LOVA SECURITY DEFINER functions pin search_path'
);
select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array[
        'begin_lova_project_upload',
        'cancel_lova_project_upload',
        'complete_upload',
        'ensure_my_storage_account',
        'get_lova_owner_dashboard',
        'is_lova_owner',
        'is_lova_owner_aal2',
        'my_account_id'
      ])
      and p.prosecdef
      and has_function_privilege('anon', p.oid, 'execute')
  ),
  'anonymous role cannot execute any exposed LOVA SECURITY DEFINER function'
);
select ok(
  not exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public'
      and p.proname = any (array[
        'begin_lova_project_upload',
        'cancel_lova_project_upload',
        'complete_upload',
        'ensure_my_storage_account',
        'get_lova_owner_dashboard',
        'is_lova_owner',
        'is_lova_owner_aal2',
        'my_account_id'
      ])
      and p.prosecdef
      and not has_function_privilege('authenticated', p.oid, 'execute')
  ),
  'authenticated role retains required guarded LOVA RPC access'
);
select is(
  (select count(*)::int from public.lova_specializations where is_active),
  24,
  'database seeds exactly 24 active LOVA specializations'
);


select ok(
  not has_function_privilege('anon', 'public.is_lova_owner_aal2()', 'execute'),
  'anonymous role cannot execute the MFA-gated owner predicate'
);
select ok(
  has_function_privilege('authenticated', 'public.is_lova_owner_aal2()', 'execute'),
  'authenticated role can use the MFA-gated owner predicate in RLS'
);
select ok(
  position('aal2' in pg_get_functiondef('public.get_lova_owner_dashboard()'::regprocedure)) > 0
  and position('mfa_required' in pg_get_functiondef('public.get_lova_owner_dashboard()'::regprocedure)) > 0,
  'owner dashboard RPC enforces second-factor authentication'
);
select is(
  (select count(*)::int from pg_policies
   where schemaname in ('public', 'storage')
     and (coalesce(qual, '') like '%is_lova_owner()%'
       or coalesce(with_check, '') like '%is_lova_owner()%')),
  0,
  'owner RLS policies no longer use the non-MFA owner predicate'
);

select * from finish();
rollback;
