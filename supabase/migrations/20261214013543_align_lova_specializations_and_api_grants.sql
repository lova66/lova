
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
