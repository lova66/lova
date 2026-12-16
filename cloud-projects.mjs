import { createClient } from "./vendor/supabase.js";
import { deleteMedia } from "./media-client.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const BUCKET = "lova-user-files";
const FORMAT = "lova-supabase-storage-v1";
const LEGACY_FORMAT = "lova-imagekit-project-v1";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function messageFor(error) {
  const text = String(error?.message || error || "");
  if (/row-level security|permission denied|not allowed|unauthorized|forbidden/i.test(text))
    return "رفض Supabase عملية التخزين. تحقق من جلسة الدخول وسياسة ملكية الملفات.";
  if (/project limit|quota|limit reached/i.test(text))
    return "وصلت إلى حد المشاريع المسموح به في خطتك.";
  if (/network|fetch|timeout|load failed/i.test(text))
    return "تعذر الاتصال بالسحابة. بقيت النسخة المحلية محفوظة.";
  return "تعذر تنفيذ الحفظ السحابي: " + text.slice(0, 180);
}

async function currentSession() {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data?.session?.user?.id) throw new Error("سجّل الدخول أولاً لحفظ المشروع سحابياً.");
  return data.session;
}

function safeLegacyFile(row) {
  const file = row?.workspace_state?.file;
  if (!file || typeof file.fileId !== "string" || typeof file.filePath !== "string" || typeof file.url !== "string")
    throw new Error("بيانات ملف المشروع القديم غير مكتملة؛ لم يتم حذف أي ملف.");
  return file;
}

function safeStorageFile(row, userId, projectId) {
  const file = row?.workspace_state?.file;
  const prefix = userId + "/projects/" + projectId + "/";
  if (!file || file.bucket !== BUCKET || typeof file.storageKey !== "string" ||
      !file.storageKey.startsWith(prefix) || file.storageKey.includes(".."))
    throw new Error("مسار ملف المشروع لا يطابق ملكية حسابك؛ أُلغي الوصول حمايةً للبيانات.");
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

async function readProjectFile(file, expectedId, format) {
  let payload;
  if (format === LEGACY_FORMAT) {
    const response = await fetch(file.url, { method: "GET", cache: "no-store" });
    if (!response.ok) throw new Error("تعذر تنزيل ملف المشروع القديم من ImageKit (" + response.status + ").");
    payload = await response.text();
  } else {
    const { data, error } = await supabase.storage.from(BUCKET).download(file.storageKey);
    if (error) throw new Error("تعذر تنزيل ملف المشروع من Supabase Storage: " + error.message);
    payload = await data.text();
  }
  let project;
  try { project = JSON.parse(payload); }
  catch { throw new Error("ملف المشروع السحابي ليس JSON صالحاً."); }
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
  if (file.size > 50 * 1024 * 1024)
    throw new Error("حجم ملف المشروع يتجاوز حد Supabase Storage البالغ 50 ميغابايت.");

  const storageKey = session.user.id + "/projects/" + project.id + "/" + crypto.randomUUID() + ".json";
  const { error: uploadError } = await supabase.storage.from(BUCKET).upload(storageKey, file, {
    contentType: "application/json",
    cacheControl: "0",
    upsert: false
  });
  if (uploadError) throw new Error(messageFor(uploadError));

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
        bucket: BUCKET,
        storageKey,
        name: file.name,
        size: file.size,
        mimeType: file.type,
        createdAt: new Date().toISOString()
      }
    }
  };

  const { data, error } = await supabase
    .from("lova_projects")
    .upsert(row, { onConflict: "id" })
    .select("id,updated_at")
    .single();

  if (error) {
    const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([storageKey]);
    if (cleanupError) console.error("LOVA Supabase orphan upload cleanup failed:", cleanupError);
    throw new Error(messageFor(error));
  }

  if (previous?.workspace_state?.format === FORMAT) {
    try {
      const oldFile = safeStorageFile(previous, session.user.id, project.id);
      if (oldFile.storageKey !== storageKey) {
        const { error: cleanupError } = await supabase.storage.from(BUCKET).remove([oldFile.storageKey]);
        if (cleanupError) console.error("LOVA previous Supabase project file cleanup pending:", cleanupError);
      }
    } catch (cleanupError) {
      console.error("LOVA previous project file cleanup pending:", cleanupError);
    }
  }
  // Old ImageKit files remain readable for existing projects; new saves no longer depend on ImageKit.
  return { id: data.id, updatedAt: data.updated_at, isCloud: true, storageKey };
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
  const format = data.workspace_state?.format;
  if (format !== FORMAT && format !== LEGACY_FORMAT)
    throw new Error("صيغة ملف المشروع السحابي غير معروفة؛ لم يتم استبدال بياناته.");
  const file = format === FORMAT
    ? safeStorageFile(data, session.user.id, data.id)
    : safeLegacyFile(data);
  const project = await readProjectFile(file, data.id, format);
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
  return (data || [])
    .filter(row => row.workspace_state?.format === FORMAT || row.workspace_state?.format === LEGACY_FORMAT)
    .map(projectSummary);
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

  const format = row.workspace_state?.format;
  if (format === FORMAT) {
    const file = safeStorageFile(row, session.user.id, id);
    const { error: storageError } = await supabase.storage.from(BUCKET).remove([file.storageKey]);
    if (storageError) throw new Error("تعذر حذف ملف المشروع من Supabase Storage: " + storageError.message);
  } else if (format === LEGACY_FORMAT) {
    const file = safeLegacyFile(row);
    const prefix = "/lova/" + session.user.id + "/";
    if (!file.filePath.startsWith(prefix) || file.filePath.includes(".."))
      throw new Error("مسار الملف القديم لا يطابق ملكية حسابك؛ أُلغي الحذف حمايةً للبيانات.");
    const deleted = await deleteMedia(file);
    if (!deleted?.ok) throw new Error("لم يؤكد ImageKit حذف الملف القديم؛ بقي سجل المشروع محفوظاً.");
  } else {
    throw new Error("لا يمكن حذف هذا السجل بأمان لأن صيغة ملفه السحابي غير معروفة.");
  }

  const { error: rowDeleteError } = await supabase
    .from("lova_projects")
    .delete()
    .eq("id", id)
    .eq("user_id", session.user.id);
  if (rowDeleteError)
    throw new Error("حُذف الملف السحابي لكن تعذر حذف سجل المشروع من Supabase؛ يلزم تنظيف السجل لاحقاً.");

  return { deleted: true, isSupabaseStorage: format === FORMAT };
}
