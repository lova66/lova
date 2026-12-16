import { FALLBACK_SPECIALTIES } from "./offline-catalog.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const REQUEST_TIMEOUT_MS = 7000;
let clientPromise;

function withTimeout(promise, label) {
  let timer;
  return Promise.race([
    promise,
    new Promise((_, reject) => {
      timer = setTimeout(() => reject(new Error(label + " — انتهت مهلة الاتصال")), REQUEST_TIMEOUT_MS);
    })
  ]).finally(() => clearTimeout(timer));
}

async function db() {
  if (!clientPromise) {
    clientPromise = import("https://esm.sh/@supabase/supabase-js@2.90.1")
      .then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      }))
      .catch(error => {
        clientPromise = null;
        throw error;
      });
  }
  return withTimeout(clientPromise, "تعذر تحميل موصل قاعدة البيانات");
}

function assertOk(result) {
  if (result.error) throw new Error(result.error.message || "تعذر تحميل بيانات المنصة");
  return result.data || [];
}

export async function listSpecializations() {
  try {
    const client = await db();
    const result = await withTimeout(client.from("lova_specializations")
      .select("slug,name_ar,name_en,description_ar,sort_order")
      .eq("is_active", true).order("sort_order", { ascending: true }), "تعذر تحميل التخصصات");
    const rows = assertOk(result);
    return rows.length === 24 ? rows : FALLBACK_SPECIALTIES;
  } catch (error) {
    console.warn("LOVA offline specialty catalog:", error?.message || error);
    return FALLBACK_SPECIALTIES;
  }
}

export async function listTools({ specialty = null, search = null, limit = 250 } = {}) {
  try {
    const client = await db();
    let query = client.from("lova_specialty_tools")
      .select("id,specialization_slug,name_ar,name_en,description_ar,official_url,platform,is_free,is_open_source,access_type,sort_order")
      .order("specialization_slug", { ascending: true })
      .order("sort_order", { ascending: true })
      .limit(Math.min(Math.max(Number(limit) || 250, 1), 500));
    if (specialty) query = query.eq("specialization_slug", specialty);
    const [toolResult, activeSpecialties] = await Promise.all([
      withTimeout(query, "تعذر تحميل الأدوات"),
      listSpecializations()
    ]);
    const activeSlugs = new Set(activeSpecialties.map(item => item.slug));
    let rows = assertOk(toolResult).filter(tool => activeSlugs.has(tool.specialization_slug));
    if (search && String(search).trim()) {
      const term = String(search).trim().toLocaleLowerCase();
      rows = rows.filter(tool => [tool.name_ar, tool.name_en, tool.description_ar]
        .some(value => String(value || "").toLocaleLowerCase().includes(term)));
    }
    return rows.map(tool => ({
      ...tool,
      official_url: typeof tool.official_url === "string" && tool.official_url.startsWith("https://")
        ? tool.official_url : null
    }));
  } catch (error) {
    console.warn("LOVA tool catalog unavailable offline:", error?.message || error);
    return [];
  }
}

export async function listToolsForSpecialty(slug) {
  if (!slug) throw new Error("يجب تحديد التخصص");
  return listTools({ specialty: slug });
}

export async function getCatalogSummary() {
  try {
    const client = await db();
    const [specialties, tools] = await Promise.all([
      withTimeout(client.from("lova_specializations").select("slug", { count: "exact", head: true }).eq("is_active", true), "تعذر قراءة التخصصات"),
      withTimeout(client.from("lova_specialty_tools").select("id", { count: "exact", head: true }), "تعذر قراءة الأدوات")
    ]);
    if (specialties.error) throw new Error(specialties.error.message);
    if (tools.error) throw new Error(tools.error.message);
    return { activeSpecialties: specialties.count ?? 0, listedTools: tools.count ?? 0, offline: false };
  } catch {
    return { activeSpecialties: FALLBACK_SPECIALTIES.length, listedTools: null, offline: true };
  }
}
