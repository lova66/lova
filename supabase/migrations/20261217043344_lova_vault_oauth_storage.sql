create table if not exists public.lova_storage_oauth_states (
  state_hash text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('box','dropbox')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
alter table public.lova_storage_oauth_states enable row level security;
revoke all on table public.lova_storage_oauth_states from anon, authenticated, public;
grant select, insert, delete on table public.lova_storage_oauth_states to service_role;

create or replace function public.lova_vault_put_secret(p_name text, p_secret text, p_description text default null)
returns void
language plpgsql
security definer
set search_path = pg_catalog, public, vault
as $$
declare v_id uuid;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  if p_name is null or p_name !~ '^lova_(box|dropbox)_token_[a-f0-9-]{36}$'
     or p_secret is null or length(p_secret) = 0 then
    raise exception 'invalid_secret_input' using errcode = '22023';
  end if;
  select id into v_id from vault.decrypted_secrets where name = p_name limit 1;
  if v_id is null then
    perform vault.create_secret(p_secret, p_name, coalesce(p_description, 'LOVA user storage OAuth token'), null);
  else
    perform vault.update_secret(v_id, p_secret, p_name, coalesce(p_description, 'LOVA user storage OAuth token'), null);
  end if;
end;
$$;

create or replace function public.lova_vault_get_secret(p_name text)
returns text
language plpgsql
security definer
set search_path = pg_catalog, public, vault
as $$
declare v_secret text;
begin
  if current_setting('request.jwt.claim.role', true) <> 'service_role' then
    raise exception 'service_role_required' using errcode = '42501';
  end if;
  if p_name is null or p_name !~ '^lova_(box|dropbox)_token_[a-f0-9-]{36}$' then
    raise exception 'invalid_secret_name' using errcode = '22023';
  end if;
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = p_name limit 1;
  return v_secret;
end;
$$;

revoke all on function public.lova_vault_put_secret(text,text,text) from public, anon, authenticated;
revoke all on function public.lova_vault_get_secret(text) from public, anon, authenticated;
grant execute on function public.lova_vault_put_secret(text,text,text) to service_role;
grant execute on function public.lova_vault_get_secret(text) to service_role;
