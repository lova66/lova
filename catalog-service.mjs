import { createClient } from "./vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
let clientPromise;

async function db() {
  if (!clientPromise) {
    clientPromise = import("./vendor/supabase.js").then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      })
    ).catch(error => { clientPromise = null; throw error; });
  }
  return clientPromise;
}
function assertOk(result) {
  if (result.error) throw new Error(result.error.message || "تعذر تحميل بيانات المنصة");
  return result.data || [];
}
export async function listSpecializations() {
  const client = await db();
  const result = await client.from("lova_specializations")
    .select("slug,name_ar,name_en,description_ar,sort_order")
    .eq("is_active", true).order("sort_order", { ascending: true });
  const rows = assertOk(result);
  if (rows.length !== 24) throw new Error("كتالوج التخصصات السحابي غير مكتمل؛ تعذر تحميل القائمة المعتمدة.");
  return rows;
}
export async function listTools({ specialty = null, search = null, limit = 250 } = {}) {
  const client = await db();
  let query = client.from("lova_specialty_tools")
    .select("id,specialization_slug,name_ar,name_en,description_ar,official_url,platform,is_free,is_open_source,access_type,sort_order")
    .order("specialization_slug", { ascending: true })
    .order("sort_order", { ascending: true })
    .limit(Math.min(Math.max(Number(limit) || 250, 1), 500));
  if (specialty) query = query.eq("specialization_slug", specialty);
  const rows = assertOk(await query);
  const active = await listSpecializations();
  const slugs = new Set(active.map(item => item.slug));
  let tools = rows.filter(tool => slugs.has(tool.specialization_slug));
  if (search && String(search).trim()) {
    const term = String(search).trim().toLocaleLowerCase();
    tools = tools.filter(tool => [tool.name_ar, tool.name_en, tool.description_ar]
      .some(value => String(value || "").toLocaleLowerCase().includes(term)));
  }
  return tools.map(tool => ({
    ...tool,
    official_url: typeof tool.official_url === "string" && tool.official_url.startsWith("https://")
      ? tool.official_url : null
  }));
}
export async function listToolsForSpecialty(slug) {
  if (!slug) throw new Error("يجب تحديد التخصص");
  return listTools({ specialty: slug });
}
export async function getCatalogSummary() {
  const client = await db();
  const [specialties, tools] = await Promise.all([
    client.from("lova_specializations").select("slug", { count: "exact", head: true }).eq("is_active", true),
    client.from("lova_specialty_tools").select("id", { count: "exact", head: true })
  ]);
  if (specialties.error) throw specialties.error;
  if (tools.error) throw tools.error;
  return { activeSpecialties: specialties.count ?? 0, listedTools: tools.count ?? 0, online: true };
}
