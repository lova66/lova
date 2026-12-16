create table public.lova_owners (user_id uuid primary key references auth.users(id) on delete cascade, created_at timestamptz not null default now());

create table public.storage_capacity_settings (
  id int primary key default 1 check (id = 1),
  base_bytes bigint not null check (base_bytes >= 0),
  extra_bytes bigint not null default 0 check (extra_bytes >= 0),
  backup_reserved_bytes bigint not null default 0 check (backup_reserved_bytes >= 0),
  monthly_spend_cap_usd numeric not null default 0,
  auto_expand boolean not null default false,
  warn_pct int not null default 70, eval_pct int not null default 80,
  notify_pct int not null default 90, expand_pct int not null default 95,
  updated_at timestamptz not null default now(), updated_by uuid
);
insert into public.storage_capacity_settings (id, base_bytes) values (1, 1073741824);

create table public.storage_quotas (
  plan text primary key,
  quota_bytes bigint not null check (quota_bytes >= 0),
  max_file_bytes bigint, max_projects int,
  retention_days int not null default 30,
  can_share boolean not null default true,
  updated_at timestamptz not null default now()
);
insert into public.storage_quotas (plan, quota_bytes) values ('free', 104857600);

create table public.storage_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan text not null default 'free' references public.storage_quotas(plan),
  quota_override_bytes bigint check (quota_override_bytes >= 0),
  used_bytes bigint not null default 0 check (used_bytes >= 0),
  reserved_bytes bigint not null default 0 check (reserved_bytes >= 0),
  status text not null default 'active' check (status in ('active','suspended')),
  created_at timestamptz not null default now()
);

create table public.storage_folders (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.storage_accounts(id) on delete cascade,
  parent_id uuid references public.storage_folders(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  system_key text, deleted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index storage_folders_system_uq on public.storage_folders(account_id, system_key) where system_key is not null;
create index storage_folders_acc_idx on public.storage_folders(account_id, parent_id);

create table public.storage_projects (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.storage_accounts(id) on delete cascade,
  name text not null check (length(name) between 1 and 120),
  external_ref text, created_at timestamptz not null default now()
);

create table public.storage_objects (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.storage_accounts(id) on delete cascade,
  folder_id uuid not null references public.storage_folders(id),
  project_id uuid references public.storage_projects(id),
  name text not null check (length(name) between 1 and 255),
  ext text, content_type text,
  size_bytes bigint not null check (size_bytes >= 0),
  storage_key text not null unique,
  checksum_sha256 text,
  version_no int not null default 1,
  security_status text not null default 'pending' check (security_status in ('pending','clean','quarantined')),
  status text not null default 'pending' check (status in ('pending','active','trashed','rejected','deleted')),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), trashed_at timestamptz
);
create index storage_objects_acc_idx on public.storage_objects(account_id, folder_id, status);

create table public.storage_upload_sessions (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.storage_accounts(id) on delete cascade,
  object_id uuid not null references public.storage_objects(id) on delete cascade,
  reserved_bytes bigint not null check (reserved_bytes > 0),
  status text not null default 'open' check (status in ('open','completed','expired','failed')),
  expires_at timestamptz not null, created_at timestamptz not null default now()
);

create table public.storage_usage_ledger (
  id bigint generated always as identity primary key,
  account_id uuid not null references public.storage_accounts(id) on delete cascade,
  delta_bytes bigint not null, reason text not null, object_id uuid,
  created_at timestamptz not null default now()
);

create table public.storage_audit_logs (
  id bigint generated always as identity primary key,
  actor uuid, account_id uuid, action text not null, details jsonb,
  created_at timestamptz not null default now()
);

create function public.is_lova_owner() returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from public.lova_owners where user_id = (select auth.uid())) $$;

create function public.my_account_id() returns uuid language sql stable security definer set search_path = public as
$$ select id from public.storage_accounts where user_id = (select auth.uid()) $$;

revoke execute on function public.is_lova_owner() from public, anon;
revoke execute on function public.my_account_id() from public, anon;
grant execute on function public.is_lova_owner() to authenticated;
grant execute on function public.my_account_id() to authenticated;

alter table public.lova_owners enable row level security;
alter table public.storage_capacity_settings enable row level security;
alter table public.storage_quotas enable row level security;
alter table public.storage_accounts enable row level security;
alter table public.storage_folders enable row level security;
alter table public.storage_projects enable row level security;
alter table public.storage_objects enable row level security;
alter table public.storage_upload_sessions enable row level security;
alter table public.storage_usage_ledger enable row level security;
alter table public.storage_audit_logs enable row level security;

create policy cap_owner_all on public.storage_capacity_settings for all to authenticated using (public.is_lova_owner()) with check (public.is_lova_owner());
create policy quotas_read on public.storage_quotas for select to authenticated using (true);
create policy quotas_owner_write on public.storage_quotas for all to authenticated using (public.is_lova_owner()) with check (public.is_lova_owner());
create policy acc_read on public.storage_accounts for select to authenticated using (user_id = (select auth.uid()) or public.is_lova_owner());
create policy fold_read on public.storage_folders for select to authenticated using (account_id = public.my_account_id());
create policy fold_insert on public.storage_folders for insert to authenticated with check (account_id = public.my_account_id() and system_key is null);
create policy fold_update on public.storage_folders for update to authenticated using (account_id = public.my_account_id() and system_key is null) with check (account_id = public.my_account_id() and system_key is null);
create policy proj_read on public.storage_projects for select to authenticated using (account_id = public.my_account_id());
create policy proj_insert on public.storage_projects for insert to authenticated with check (account_id = public.my_account_id());
create policy proj_update on public.storage_projects for update to authenticated using (account_id = public.my_account_id()) with check (account_id = public.my_account_id());
create policy obj_read on public.storage_objects for select to authenticated using (account_id = public.my_account_id());
create policy ses_read on public.storage_upload_sessions for select to authenticated using (account_id = public.my_account_id());
create policy ledger_read on public.storage_usage_ledger for select to authenticated using (account_id = public.my_account_id());
create policy audit_owner_read on public.storage_audit_logs for select to authenticated using (public.is_lova_owner());

revoke all on all tables in schema public from anon;

insert into storage.buckets (id, name, public) values ('lova-cloud', 'lova-cloud', false) on conflict (id) do nothing;