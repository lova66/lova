
create table if not exists public.lova_specializations (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name_ar text not null,
  name_en text not null,
  description_ar text not null default '',
  description_en text not null default '',
  icon text not null default 'layers',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create table if not exists public.lova_tools (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  specialization_slug text references public.lova_specializations(slug) on delete set null,
  name_ar text not null,
  name_en text not null,
  category text not null default 'workspace',
  integration_type text not null default 'native',
  status text not null default 'available' check (status in ('available','planned','disabled')),
  description_ar text not null default '',
  description_en text not null default '',
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table if not exists public.lova_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  specialization_slug text references public.lova_specializations(slug) on delete set null,
  name text not null check (char_length(name) between 1 and 120),
  description text not null default '',
  creation_mode text not null default 'professional' check (creation_mode in ('automatic','professional')),
  status text not null default 'active' check (status in ('active','archived','deleted')),
  workspace_state jsonb not null default '{"version":1,"elements":[],"layers":[]}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lova_projects_user_updated_idx on public.lova_projects(user_id, updated_at desc);
create table if not exists public.lova_project_files (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.lova_projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  file_name text not null,
  content_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  created_at timestamptz not null default now()
);
create index if not exists lova_project_files_user_idx on public.lova_project_files(user_id, created_at desc);
create table if not exists public.lova_activity (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade,
  event_type text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.lova_specializations enable row level security;
alter table public.lova_tools enable row level security;
alter table public.lova_projects enable row level security;
alter table public.lova_project_files enable row level security;
alter table public.lova_activity enable row level security;
drop policy if exists lova_specializations_read on public.lova_specializations;
create policy lova_specializations_read on public.lova_specializations for select to anon, authenticated using (is_active or public.is_lova_owner());
drop policy if exists lova_specializations_owner on public.lova_specializations;
create policy lova_specializations_owner on public.lova_specializations for all to authenticated using (public.is_lova_owner()) with check (public.is_lova_owner());
drop policy if exists lova_tools_read on public.lova_tools;
create policy lova_tools_read on public.lova_tools for select to anon, authenticated using (status = 'available' or public.is_lova_owner());
drop policy if exists lova_tools_owner on public.lova_tools;
create policy lova_tools_owner on public.lova_tools for all to authenticated using (public.is_lova_owner()) with check (public.is_lova_owner());
drop policy if exists lova_projects_owner_read on public.lova_projects;
create policy lova_projects_owner_read on public.lova_projects for select to authenticated using (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_projects_owner_insert on public.lova_projects;
create policy lova_projects_owner_insert on public.lova_projects for insert to authenticated with check (user_id = auth.uid());
drop policy if exists lova_projects_owner_update on public.lova_projects;
create policy lova_projects_owner_update on public.lova_projects for update to authenticated using (user_id = auth.uid() or public.is_lova_owner()) with check (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_projects_owner_delete on public.lova_projects;
create policy lova_projects_owner_delete on public.lova_projects for delete to authenticated using (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_files_read on public.lova_project_files;
create policy lova_files_read on public.lova_project_files for select to authenticated using (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_files_insert on public.lova_project_files;
create policy lova_files_insert on public.lova_project_files for insert to authenticated with check (user_id = auth.uid() and exists(select 1 from public.lova_projects p where p.id = project_id and p.user_id = auth.uid()));
drop policy if exists lova_files_delete on public.lova_project_files;
create policy lova_files_delete on public.lova_project_files for delete to authenticated using (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_activity_read on public.lova_activity;
create policy lova_activity_read on public.lova_activity for select to authenticated using (user_id = auth.uid() or public.is_lova_owner());
drop policy if exists lova_activity_insert on public.lova_activity;
create policy lova_activity_insert on public.lova_activity for insert to authenticated with check (user_id = auth.uid());
create or replace function public.lova_project_touch_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end;
$$;
drop trigger if exists lova_projects_touch on public.lova_projects;
create trigger lova_projects_touch before update on public.lova_projects for each row execute function public.lova_project_touch_updated_at();
create or replace function public.lova_enforce_project_limit()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan text; v_limit integer;
begin
  select coalesce(plan,'free') into v_plan from public.storage_accounts where user_id = new.user_id;
  if v_plan is null then v_plan := 'free'; end if;
  select max_projects into v_limit from public.storage_quotas where plan = v_plan;
  if v_limit is null and v_plan = 'free' then v_limit := 2; end if;
  if v_limit is not null and (select count(*) from public.lova_projects where user_id = new.user_id and status <> 'deleted') >= v_limit then
    raise exception 'project_limit_reached' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
drop trigger if exists lova_projects_enforce_limit on public.lova_projects;
create trigger lova_projects_enforce_limit before insert on public.lova_projects for each row execute function public.lova_enforce_project_limit();
create or replace function public.lova_bootstrap_owner()
returns trigger language plpgsql security definer set search_path = public, auth as $$
begin
  if lower(coalesce(new.email,'')) = 'zyndawd63@gmail.com'
     and not exists (select 1 from public.lova_owners) then
    insert into public.lova_owners(user_id) values (new.id) on conflict do nothing;
  end if;
  return new;
end;
$$;
drop trigger if exists lova_bootstrap_owner_after_signup on auth.users;
create trigger lova_bootstrap_owner_after_signup after insert on auth.users for each row execute function public.lova_bootstrap_owner();
insert into public.lova_specializations (slug,name_ar,name_en,description_ar,description_en,icon,sort_order)
values
('architecture','العمارة والتصميم المعماري','Architecture','تصميم المباني والمخططات والواجهات والنمذجة المعمارية.','Buildings, plans, facades and architectural modeling.','building-2',1),
('interior-design','التصميم الداخلي والديكور','Interior Design','تخطيط المساحات والأثاث والإضاءة والخامات والديكور.','Space planning, furniture, lighting, materials and decor.','sofa',2),
('civil-structural','الهندسة المدنية والإنشائية','Civil & Structural Engineering','الإنشاءات والتحليل الإنشائي والبنية التحتية والمخططات.','Structures, analysis, infrastructure and technical drawings.','drafting-compass',3),
('landscape','تنسيق الحدائق والمناظر الطبيعية','Landscape Design','تصميم الحدائق والمساحات الخارجية والري والنباتات.','Gardens, outdoor spaces, irrigation and planting.','trees',4),
('graphic-design','التصميم الجرافيكي','Graphic Design','التصميم البصري والملصقات والمواد الإعلانية.','Visual design, posters and marketing assets.','palette',5),
('brand-identity','الشعارات والهوية البصرية','Logo & Brand Identity','بناء الشعارات وأنظمة الهوية والأدلة البصرية.','Logos, identity systems and brand guidelines.','shapes',6),
('ui-ux','تصميم واجهات وتجربة المستخدم','UI & UX Design','تخطيط الواجهات والنماذج الأولية وتدفقات الاستخدام.','Interfaces, prototypes and user flows.','panels-top-left',7),
('software-development','البرمجة وتطوير البرمجيات','Software Development','تطوير البرمجيات والمنطق البرمجي والاختبارات.','Software engineering, logic and testing.','code-2',8),
('web-development','إنشاء المواقع وتطبيقات الويب','Web & Website Development','بناء مواقع الويب وتطبيقات الويب المتجاوبة.','Responsive websites and web applications.','globe',9),
('mobile-apps','تطوير تطبيقات الهواتف','Mobile App Development','تصميم وتطوير تطبيقات Android وiOS.','Android and iOS application development.','smartphone',10),
('agriculture','الزراعة والعلوم الزراعية','Agriculture','تخطيط الزراعة والمحاصيل والتربة والري.','Crop planning, soil and irrigation.','sprout',11),
('health-sciences','العلوم الصحية والطبية','Health & Medical Sciences','مشاريع تعليمية وبحثية صحية مع ضوابط السلامة.','Health education and research with safety boundaries.','heart-pulse',12),
('natural-sciences','العلوم الطبيعية والمخبرية','Natural Sciences','التجارب والمحاكاة والبيانات العلمية.','Experiments, simulations and scientific data.','flask-conical',13),
('mechanical-engineering','الهندسة الميكانيكية','Mechanical Engineering','الآليات والأنظمة الميكانيكية والتصميم والمحاكاة.','Mechanisms, mechanical systems, design and simulation.','settings',14),
('electrical-electronics','الهندسة الكهربائية والإلكترونية','Electrical & Electronics Engineering','الدوائر والإلكترونيات والطاقة والتحكم.','Circuits, electronics, energy and control.','circuit-board',15),
('industrial-engineering','الهندسة الصناعية','Industrial Engineering','تحسين العمليات والتصنيع وسلاسل الإمداد.','Process optimization, manufacturing and supply chains.','factory',16),
('environment-energy','البيئة والطاقة المتجددة','Environmental & Energy Engineering','الاستدامة والطاقة والموارد والأنظمة البيئية.','Sustainability, energy and environmental systems.','leaf',17),
('product-design','التصميم الصناعي وتصميم المنتجات','Industrial & Product Design','تصميم المنتجات والأثاث والمكونات والنماذج.','Products, furniture, components and prototypes.','box',18),
('fashion-design','الأزياء وتصميم الملابس','Fashion & Apparel Design','الأزياء والأنماط والأقمشة والملابس.','Apparel, patterns, fabrics and garments.','shirt',19),
('photography','التصوير الفوتوغرافي','Photography','التصوير وإدارة الصور والمعالجة البصرية.','Photography, image management and editing.','camera',20),
('film-production','السينما والإنتاج المرئي','Film & Visual Production','الفيديو والسيناريو واللقطات والمونتاج.','Video, scripts, shots and editing.','clapperboard',21),
('education','التعليم والتصميم التعليمي','Education & Instructional Design','المناهج والدروس والمواد والاختبارات التعليمية.','Curricula, lessons, learning assets and assessments.','graduation-cap',22),
('business-marketing','إدارة الأعمال والتسويق','Business & Marketing','خطط الأعمال والبحوث والتسويق والتحليلات.','Business plans, research, marketing and analytics.','chart-no-axes-combined',23),
('geography-urban-planning','الجغرافيا والتخطيط الحضري','Geography & Urban Planning','الخرائط والتحليل المكاني والتخطيط الحضري.','Maps, spatial analysis and urban planning.','map',24)
on conflict (slug) do update set name_ar=excluded.name_ar,name_en=excluded.name_en,description_ar=excluded.description_ar,description_en=excluded.description_en,icon=excluded.icon,sort_order=excluded.sort_order,is_active=true;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('lova-user-files','lova-user-files',false,52428800,array['image/*','application/pdf','text/*','application/zip','application/json','application/vnd.openxmlformats-officedocument.*','application/vnd.ms-*'])
on conflict (id) do update set public=false, file_size_limit=52428800, allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists lova_storage_user_select on storage.objects;
create policy lova_storage_user_select on storage.objects for select to authenticated using (bucket_id='lova-user-files' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists lova_storage_user_insert on storage.objects;
create policy lova_storage_user_insert on storage.objects for insert to authenticated with check (bucket_id='lova-user-files' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists lova_storage_user_update on storage.objects;
create policy lova_storage_user_update on storage.objects for update to authenticated using (bucket_id='lova-user-files' and (storage.foldername(name))[1]=auth.uid()::text) with check (bucket_id='lova-user-files' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists lova_storage_user_delete on storage.objects;
create policy lova_storage_user_delete on storage.objects for delete to authenticated using (bucket_id='lova-user-files' and (storage.foldername(name))[1]=auth.uid()::text);
