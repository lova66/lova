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
