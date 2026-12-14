import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";

let client;
function db() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  return client;
}

function assertOk(result) {
  if (result.error) throw new Error(result.error.message || "تعذر تحميل بيانات المنصة");
  return result.data || [];
}

/** Return active specializations from the canonical database catalog. */
export async function listSpecializations() {
  const rows = assertOk(await db().from("lova_specializations")
    .select("slug,name_ar,name_en,description_ar,sort_order")
    .eq("is_active", true).order("sort_order", { ascending: true }));
  return rows;
}

/** Return the active tool catalog; tool links are official external destinations, not embedded editors. */
export async function listTools({ specialty = null, search = null, limit = 250 } = {}) {
  let query = db().from("lova_specialty_tools")
    .select("id,specialization_slug,name_ar,name_en,description_ar,official_url,platform,is_free,is_open_source,access_type,sort_order")
    .order("specialization_slug", { ascending: true })
    .order("sort_order", { ascending: true })
    .limit(Math.min(Math.max(Number(limit) || 250, 1), 500));
  if (specialty) query = query.eq("specialization_slug", specialty);
  const [toolResult, activeSpecialties] = await Promise.all([query, listSpecializations()]);
  const activeSlugs = new Set(activeSpecialties.map((item) => item.slug));
  let rows = assertOk(toolResult).filter((tool) => activeSlugs.has(tool.specialization_slug));
  if (search && String(search).trim()) {
    const term = String(search).trim().toLocaleLowerCase();
    rows = rows.filter((tool) => [tool.name_ar, tool.name_en, tool.description_ar]
      .some((value) => String(value || "").toLocaleLowerCase().includes(term)));
  }
  return rows.map((tool) => ({
    ...tool,
    official_url: typeof tool.official_url === "string" && tool.official_url.startsWith("https://")
      ? tool.official_url : null
  }));
}

/** Convenience lookup for one specialty. */
export async function listToolsForSpecialty(slug) {
  if (!slug) throw new Error("يجب تحديد التخصص");
  return listTools({ specialty: slug });
}

/** Read-only health summary for diagnostics; never exposes private account or storage data. */
export async function getCatalogSummary() {
  const [specialties, tools] = await Promise.all([
    db().from("lova_specializations").select("slug", { count: "exact", head: true }).eq("is_active", true),
    db().from("lova_specialty_tools").select("id", { count: "exact", head: true })
  ]);
  if (specialties.error) throw new Error(specialties.error.message);
  if (tools.error) throw new Error(tools.error.message);
  return { activeSpecialties: specialties.count ?? 0, listedTools: tools.count ?? 0 };
}
