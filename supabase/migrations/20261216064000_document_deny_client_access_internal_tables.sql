-- These internal tables are intentionally accessed only by vetted SECURITY DEFINER RPCs.
-- Explicit deny policies document that no browser role may read or mutate them.
drop policy if exists lova_owners_deny_client_access on public.lova_owners;
create policy lova_owners_deny_client_access
  on public.lova_owners
  for all to anon, authenticated
  using (false)
  with check (false);

drop policy if exists lova_runtime_sessions_deny_client_access on public.lova_runtime_sessions;
create policy lova_runtime_sessions_deny_client_access
  on public.lova_runtime_sessions
  for all to anon, authenticated
  using (false)
  with check (false);
