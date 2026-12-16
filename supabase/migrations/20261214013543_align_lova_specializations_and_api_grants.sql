-- The production catalog table pre-dated the restored migration history.
-- Create its original schema here so a clean database can replay the later
-- catalog seed and owner-policy migrations. Existing production rows are kept.
create table if not exists public.lova_specialty_tools (
  id uuid primary key default gen_random_uuid(),
  specialization_slug text not null references public.lova_specializations(slug) on delete cascade,
  name_ar text not null,
  name_en text not null,
  description_ar text not null,
  official_url text not null,
  platform text not null default 'Windows / macOS / Linux / Web',
  is_free boolean not null default true,
  is_open_source boolean not null default true,
  access_type text not null default 'external_official',
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  constraint lova_specialty_tools_access_type
    check (access_type in ('external_official', 'web_app')),
  constraint lova_specialty_tools_url_https check (official_url like 'https://%')
);

create index if not exists lova_specialty_tools_specialization_idx
  on public.lova_specialty_tools (specialization_slug, sort_order);

alter table public.lova_specialty_tools enable row level security;

do $policy$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'lova_specialty_tools'
      and policyname = 'lova_specialty_tools_read'
  ) then
    create policy lova_specialty_tools_read
      on public.lova_specialty_tools
      for select to anon, authenticated
      using (true);
  end if;
end
$policy$;

grant select on table public.lova_specialty_tools to anon, authenticated;
grant insert, update, delete on table public.lova_specialty_tools to authenticated;


-- These two tables existed in production but were absent from the restored
-- migration inventory. Recreate their live schemas before later migrations
-- apply grants and RLS policies. IF NOT EXISTS preserves production rows.

create table if not exists public.lova_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.lova_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null constraint lova_project_tasks_title_check
    check (char_length(title) between 1 and 160),
  details text not null default '',
  status text not null default 'todo'
    constraint lova_project_tasks_status_check
    check (status in ('todo', 'in_progress', 'done')),
  priority text not null default 'normal'
    constraint lova_project_tasks_priority_check
    check (priority in ('low', 'normal', 'high')),
  due_date date,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists lova_project_tasks_project_created_idx
  on public.lova_project_tasks (project_id, created_at desc);

alter table public.lova_project_tasks enable row level security;
drop policy if exists lova_tasks_select_own on public.lova_project_tasks;
create policy lova_tasks_select_own on public.lova_project_tasks
  for select to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lova_projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  );
drop policy if exists lova_tasks_insert_own on public.lova_project_tasks;
create policy lova_tasks_insert_own on public.lova_project_tasks
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lova_projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  );
drop policy if exists lova_tasks_update_own on public.lova_project_tasks;
create policy lova_tasks_update_own on public.lova_project_tasks
  for update to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lova_projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  )
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lova_projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  );
drop policy if exists lova_tasks_delete_own on public.lova_project_tasks;
create policy lova_tasks_delete_own on public.lova_project_tasks
  for delete to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lova_projects p
      where p.id = project_id and p.user_id = (select auth.uid())
    )
  );
grant select, insert, update, delete on table public.lova_project_tasks to authenticated;

create table if not exists public.university_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references auth.users(id) on delete cascade,
  title text not null constraint university_projects_title_check
    check (char_length(title) between 5 and 180),
  slug text not null unique,
  summary text not null constraint university_projects_summary_check
    check (char_length(summary) between 20 and 400),
  description text not null default '',
  specialization_slug text,
  project_type text not null default 'graduation',
  university text not null default '',
  academic_level text not null default '',
  academic_year text not null default '',
  cover_url text,
  tags text[] not null default '{}'::text[],
  file_path text,
  file_name text,
  file_size bigint not null default 0,
  visibility text not null default 'public'
    constraint university_projects_visibility_check
    check (visibility in ('public', 'private')),
  status text not null default 'pending'
    constraint university_projects_status_check
    check (status in ('pending', 'published', 'rejected', 'archived')),
  views_count bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists university_projects_public_feed_idx
  on public.university_projects (created_at desc)
  where status = 'published' and visibility = 'public';
create index if not exists university_projects_specialization_idx
  on public.university_projects (specialization_slug, created_at desc);

alter table public.university_projects enable row level security;
grant select on table public.university_projects to anon;
grant select, insert, update, delete on table public.university_projects to authenticated;

-- Keep legacy rows and their foreign-key relationships; expose exactly the
-- 24 LOVA launch specialties as active catalog entries.
update public.lova_specializations
set is_active = false
where slug in ('ui-ux','web-development','mobile-apps');

insert into public.lova_specializations
  (slug,name_ar,name_en,description_ar,description_en,icon,sort_order,is_active)
values
 ('arts-drawing','الفنون والرسم','Arts & Drawing','الرسم والفنون الرقمية والتوضيحية','Traditional, digital and illustrative arts','palette',21,true),
 ('game-development','تطوير الألعاب','Game Development','تصميم وتطوير الألعاب ثنائية وثلاثية الأبعاد','2D and 3D game design and development','gamepad-2',22,true),
 ('transport-automotive','النقل والسيارات','Transport & Automotive','تصميم المركبات والنقل والمحاكاة المرورية','Vehicle design, transport and traffic simulation','car',23,true)
on conflict (slug) do update set
 name_ar=excluded.name_ar,name_en=excluded.name_en,
 description_ar=excluded.description_ar,description_en=excluded.description_en,
 icon=excluded.icon,sort_order=excluded.sort_order,is_active=true;

insert into public.lova_specialty_tools
 (specialization_slug,name_ar,name_en,description_ar,official_url,platform,is_free,is_open_source,access_type,sort_order)
select v.specialization_slug,v.name_ar,v.name_en,v.description_ar,v.official_url,
       'Windows / macOS / Linux',true,true,'external_official',v.sort_order
from (values
 ('arts-drawing','Krita','Krita','برنامج رسم رقمي احترافي مجاني ومفتوح المصدر','https://krita.org/',10),
 ('arts-drawing','MyPaint','MyPaint','برنامج رسم رقمي مفتوح المصدر للرسامين','https://mypaint.app/',20),
 ('game-development','Godot','Godot Engine','محرك ألعاب ثنائي وثلاثي الأبعاد مفتوح المصدر','https://godotengine.org/',10),
 ('game-development','GDevelop','GDevelop','محرك ألعاب مجاني ومفتوح المصدر لإنشاء الألعاب دون كتابة كود كثير','https://gdevelop.io/',20),
 ('transport-automotive','FreeCAD','FreeCAD','نمذجة هندسية ثلاثية الأبعاد وتصميم أجزاء ميكانيكية','https://www.freecad.org/',10),
 ('transport-automotive','SUMO','Eclipse SUMO','محاكاة حركة المرور والنقل مفتوحة المصدر','https://eclipse.dev/sumo/',20)
) as v(specialization_slug,name_ar,name_en,description_ar,official_url,sort_order)
where not exists (
 select 1 from public.lova_specialty_tools t
 where t.specialization_slug=v.specialization_slug and t.name_en=v.name_en
);

-- RLS remains enabled. Remove unnecessary anonymous write privileges;
-- anonymous visitors may read only the public catalog.
revoke all privileges on table public.lova_projects, public.lova_project_files,
 public.lova_activity, public.lova_project_tasks from anon;
revoke insert,update,delete,truncate,references,trigger
 on table public.lova_specializations, public.lova_specialty_tools from anon;
grant select on table public.lova_specializations, public.lova_specialty_tools to anon;
