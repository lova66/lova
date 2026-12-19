import { createClient } from "./vendor/supabase.js";
import { uploadMedia, deleteMedia } from "./media-client.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const FORMAT = "lova-imagekit-project-v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function messageFor(error) {
  const text = String(error?.message || error || "");
  if (/row-level security|permission denied|not allowed/i.test(text))
    return "لا تملك صلاحية حفظ هذا المشروع في هذا الحساب.";
  if (/project limit|quota|limit reached/i.test(text))
    return "وصلت إلى حد المشاريع المسموح به في خطتك.";
  if (/network|fetch|timeout|load failed/i.test(text))
    return "تعذر الاتصال بالسحابة؛ لم يتم تأكيد الحفظ. أعد المحاولة بعد عودة الاتصال.";
  return "تعذر تنفيذ الحفظ السحابي: " + text.slice(0, 180);
}

async function currentSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data?.session?.user?.id) throw new Error("سجّل الدخول أولاً؛ لا يمكن حفظ المشاريع دون حساب واتصال سحابي.");
  return data.session;
}

function safeFile(row, userId, projectId = row?.id) {
  const file = row?.workspace_state?.file;
  const prefix = "/lova/" + userId + "/";
  if (!file || typeof file.fileId !== "string" || typeof file.filePath !== "string" ||
      typeof file.url !== "string" || !file.filePath.startsWith(prefix) ||
      file.filePath.includes("..") || !file.url.startsWith("https://ik.imagekit.io/ygtdayjk7/"))
    throw new Error("بيانات ملف المشروع لا تطابق ملكية حسابك؛ أُلغي الوصول حمايةً للبيانات.");
  if (projectId && !String(file.name || "").startsWith("project-" + projectId))
    throw new Error("اسم ملف المشروع لا يطابق معرّفه؛ أُلغي الوصول حمايةً للبيانات.");
  return file;
}

function projectSummary(row) {
  return {
    id: row.id,
    name: row.name,
    description: row.description || "",
    specialty: row.specialization_slug || "بدون تخصص",
    specialtySlug: row.specialization_slug || "architecture",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    isCloud: true
  };
}

async function readProjectFile(file, expectedId) {
  const response = await fetch(file.url, { method: "GET", cache: "no-store" });
  if (!response.ok) throw new Error("تعذر تنزيل ملف المشروع من ImageKit (" + response.status + ").");
  const project = await response.json();
  if (!project || project.id !== expectedId || !project.drawing || !Array.isArray(project.drawing.items))
    throw new Error("ملف المشروع السحابي غير صالح أو لا يطابق معرّف المشروع.");
  return { ...project, isCloud: true };
}

export async function saveCloudProject(project) {
  const session = await currentSession();
  if (!project?.id || !UUID.test(project.id))
    throw new Error("معرّف المشروع غير صالح للحفظ السحابي.");

  const { data: previous, error: previousError } = await supabase
    .from("lova_projects")
    .select("id,user_id,workspace_state")
    .eq("id", project.id)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (previousError) throw new Error(messageFor(previousError));

  const payload = JSON.stringify({ ...project, isCloud: false });
  const file = new File([payload], "project-" + project.id + ".json", {
    type: "application/json"
  });
  const uploaded = await uploadMedia(file, session);
  const row = {
    id: project.id,
    user_id: session.user.id,
    specialization_slug: project.specialtySlug || "architecture",
    name: String(project.name || "مشروع جديد").slice(0, 120),
    description: String(project.description || "").slice(0, 4000),
    creation_mode: "professional",
    status: "active",
    workspace_state: {
      format: FORMAT,
      file: {
        fileId: uploaded.fileId,
        filePath: uploaded.filePath,
        url: uploaded.url,
        name: uploaded.name,
        size: uploaded.size,
        mimeType: uploaded.mimeType,
        createdAt: uploaded.createdAt
      }
    }
  };

  const { data, error } = await supabase
    .from("lova_projects")
    .upsert(row, { onConflict: "id" })
    .select("id,updated_at")
    .single();

  if (error) {
    try { await deleteMedia(uploaded); }
    catch (cleanupError) {
      console.error("LOVA orphan upload cleanup failed:", cleanupError);
      throw new Error(messageFor(error) + " تعذر تنظيف الملف الجديد تلقائياً؛ احتفظ بنسخة المشروع المحلية.");
    }
    throw new Error(messageFor(error));
  }

  if (previous?.workspace_state?.format === FORMAT) {
    try {
      const oldFile = safeFile(previous, session.user.id, project.id);
      if (oldFile.fileId !== uploaded.fileId) await deleteMedia(oldFile);
    } catch (cleanupError) {
      console.error("LOVA previous project file cleanup pending:", cleanupError);
    }
  }
  return { id: data.id, updatedAt: data.updated_at, isCloud: true, fileId: uploaded.fileId };
}

export async function getCloudProject(id) {
  const session = await currentSession();
  if (!UUID.test(String(id || ""))) return null;
  const { data, error } = await supabase
    .from("lova_projects")
    .select("id,user_id,specialization_slug,name,description,workspace_state,created_at,updated_at")
    .eq("id", id)
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .maybeSingle();
  if (error) throw new Error(messageFor(error));
  if (!data) return null;
  if (data.workspace_state?.format !== FORMAT)
    throw new Error("هذا المشروع محفوظ بالصيغة السحابية القديمة؛ لم يتم استبدال بياناته.");
  const project = await readProjectFile(safeFile(data, session.user.id, data.id), data.id);
  return {
    ...project,
    ...projectSummary(data),
    drawing: project.drawing,
    program: project.program
  };
}

export async function listCloudProjects() {
  const session = await currentSession();
  const { data, error } = await supabase
    .from("lova_projects")
    .select("id,specialization_slug,name,description,workspace_state,created_at,updated_at")
    .eq("user_id", session.user.id)
    .eq("status", "active")
    .order("updated_at", { ascending: false });
  if (error) throw new Error(messageFor(error));
  return (data || []).filter(row => row.workspace_state?.format === FORMAT).map(projectSummary);
}

export async function deleteCloudProject(id) {
  const session = await currentSession();
  if (!UUID.test(String(id || ""))) throw new Error("معرّف المشروع غير صالح.");
  const { data: row, error: readError } = await supabase
    .from("lova_projects")
    .select("id,user_id,workspace_state")
    .eq("id", id)
    .eq("user_id", session.user.id)
    .maybeSingle();
  if (readError) throw new Error(messageFor(readError));
  if (!row) return { deleted: false, alreadyMissing: true };
  if (row.workspace_state?.format !== FORMAT)
    throw new Error("لا يمكن حذف هذا السجل بأمان لأنه لا يحتوي مرجع ملف ImageKit معروفاً.");

  const file = safeFile(row, session.user.id, id);
  const prefix = "/lova/" + session.user.id + "/";
  if (!file.filePath.startsWith(prefix) || file.filePath.includes(".."))
    throw new Error("مسار الملف لا يطابق ملكية حسابك؛ أُلغي الحذف حمايةً للبيانات.");

  const deleted = await deleteMedia(file);
  if (!deleted?.ok) throw new Error("لم يؤكد ImageKit حذف الملف؛ بقي سجل المشروع محفوظاً.");

  const { error: rowDeleteError } = await supabase
    .from("lova_projects")
    .delete()
    .eq("id", id)
    .eq("user_id", session.user.id);
  if (rowDeleteError)
    throw new Error("حُذف الملف من ImageKit لكن تعذر حذف سجل المشروع من Supabase؛ يلزم تنظيف السجل لاحقاً.");

  return { deleted: true, releasedBytes: Number(deleted.size || file.size || 0) };
}
