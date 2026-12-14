create table if not exists public.lova_runtime_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid null references public.lova_projects(id) on delete set null,
  app_id text not null check (app_id ~ '^[a-z0-9][a-z0-9_-]{1,63}$'),
  provider text not null default 'unconfigured' check (provider in ('unconfigured','docker_pool','remote_desktop')),
  status text not null default 'requested' check (status in ('requested','provisioning','active','stopping','stopped','failed','expired')),
  provider_session_id text null,
  launch_config jsonb not null default '{}'::jsonb,
  failure_code text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  expires_at timestamptz null,
  ended_at timestamptz null
);
create index if not exists lova_runtime_sessions_user_created_idx
  on public.lova_runtime_sessions(user_id, created_at desc);
create index if not exists lova_runtime_sessions_status_expiry_idx
  on public.lova_runtime_sessions(status, expires_at)
  where status in ('requested','provisioning','active','stopping');
alter table public.lova_runtime_sessions enable row level security;
revoke all on table public.lova_runtime_sessions from public, anon, authenticated;
grant all on table public.lova_runtime_sessions to service_role;
comment on table public.lova_runtime_sessions is
  'Server-managed lifecycle ledger for isolated LOVA app sessions. No client role may read or mutate session records; a trusted backend must authenticate the user and enforce ownership, quotas, TTL, and provider allowlists.';
