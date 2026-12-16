import { createClient } from "./vendor/supabase.js";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBs";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

function messageFor(error) {
  const text = String(error?.message || error || "");
  if (/row-level security|permission denied|not allowed/i.test(text))
    return "لا تملك صلاحية حفظ هذا المشروع في هذا الحساب.";
  if (/project limit|quota|limit reached/i.test(text))
    return "وصلت إلى حد المشاريع المسموح به في خطتك.";
  if (/network|fetch|timeout|load failed/i.test(text))
    return "تعذر الاتصال بالسحابة. بقيت النسخة المحلية محفوظة.";
  return "تعذر الحفظ السحابي: " + text.slice(0, 180);
}

async function currentSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data?.session || null;
}

function fromRow(row) {
  const stored = row.workspace_state?.project && typeof row.workspace_state.project === "object"
    ? row.workspace_state.project
    : row.workspace_state || {};
  return {
    ...stored,
    id: row.id,
    name: row.name,
    description: row.description || stored.description || "",
    specialty: stored.specialty || row.specialization_slug || "بدون تخصص",
    specialtySlug: row.specialization_slug || stored.specialtySlug || "architecture",
    createdAt: row.created_at || stored.createdAt,
    updatedAt: row.updated_at || stored.updatedAt,
    isCloud: true
  };
}

export async function saveCloudProject(project) {
  const session = await currentSession();
  if (!session?.user?.id) throw new Error("سجّل الدخول أولاً لحفظ المشروع سحابياً.");
  if (!project?.id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(project.id))
    throw new Error("معرّف المشروع غير صالح للحفظ السحابي.");

  const row = {
    id: project.id,
    user_id: session.user.id,
    specialization_slug: project.specialtySlug || "architecture",
    name: String(project.name || "مشروع جديد").slice(0, 160),
    description: String(project.description || "").slice(0, 4000),
    creation_mode: "professional",
    status: "active",
    workspace_state: { format: "lova-project-v1", project }
  };
  const { data, error } = await supabase
    .from("lova_projects")
    .upsert(row, { onConflict: "id" })
    .select("id,updated_at")
    .single();
  if (error) throw new Error(messageFor(error));
  return { id: data.id, updatedAt: data.updated_at, isCloud: true };
}

export async function getCloudProject(id) {
  const session = await currentSession();
  if (!session?.user?.id) return null;
  const { data, error } = await supabase
    .from("lova_projects")
    .select("id,specialization_slug,name,description,workspace_state,created_at,updated_at")
    .eq("id", id)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (error) throw new Error(messageFor(error));
  return data ? fromRow(data) : null;
}

export async function listCloudProjects() {
  const session = await currentSession();
  if (!session?.user?.id) return [];
  const { data, error } = await supabase
    .from("lova_projects")
    .select("id,specialization_slug,name,description,workspace_state,created_at,updated_at")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(messageFor(error));
  return (data || []).map(fromRow);
}
