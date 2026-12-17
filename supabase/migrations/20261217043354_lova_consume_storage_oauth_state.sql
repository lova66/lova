create or replace function public.lova_consume_storage_oauth_state(p_state_hash text, p_provider text)
returns table(user_id uuid)
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  return query
    delete from public.lova_storage_oauth_states s
    where s.state_hash = p_state_hash
      and s.provider = p_provider
      and s.expires_at > now()
    returning s.user_id;
end;
$$;
revoke all on function public.lova_consume_storage_oauth_state(text,text) from public, anon, authenticated;
grant execute on function public.lova_consume_storage_oauth_state(text,text) to service_role;
