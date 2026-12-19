import { createClient } from "./vendor/supabase.js";
import { uploadMedia, deleteMedia } from "./media-client.mjs";
import { cloudSyncInternals } from "./cloud-sync.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});
const FORMAT = "lova-supabase-project-v1";
const LEGACY_FORMAT = "lova-imagekit-project-v1";
const BUCKET = "lova-cloud";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function messageFor(error) {
  const text = String(error?.message || error || "");
  if (/row-level security|permission denied|not allowed/i.test(text))
    return "لا تملك صلاحية حفظ هذا المشروع في هذا الحساب.";
  if (/project limit|quota|limit reached|user_quota_exceeded|platform_capacity_exceeded/i.test(text))
    return "وصلت إلى حد المشاريع أو مساحة التخزين المسموح بها.";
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
  if (!file || typeof file.fileId !== "string" || typeof file.filePath !== "string" ||
      file.filePath.includes(".."))
    throw new Error("مرجع ملف المشروع غير صالح؛ أُلغي الوصول حمايةً للبيانات.");

  if (row.workspace_state?.format === FORMAT) {
    const prefix = "tenant/lova/user/" + userId + "/project/" + projectId + "/object/";
    if (file.filePath.startsWith("/") || file.storage !== "supabase" ||
        file.bucket !== BUCKET || !file.filePath.startsWith(prefix))
      throw new Error("مسار الملف السحابي لا يطابق ملكية حسابك؛ أُلغي الوصول حمايةً للبيانات.");
    return file;
  }

  if (row.workspace_state?.format === LEGACY_FORMAT) {
    const prefix = "/lova/" + userId + "/";
    if (typeof file.url !== "string" || !file.filePath.startsWith(prefix) ||
        !file.url.startsWith("https://ik.imagekit.io/ygtdayjk7/"))
      throw new Error("مرجع الملف القديم لا يطابق ملكية حسابك؛ أُلغي الوصول حمايةً للبيانات.");
    if (projectId && !String(file.name || "").startsWith("project-" + projectId))
      throw new Error("اسم ملف المشروع لا يطابق معرّفه؛ أُلغي الوصول حمايةً للبيانات.");
    return file;
  }

  throw new Error("صيغة ملف المشروع غير مدعومة.");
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

async function blobToDataUrl(blob) {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("تعذر استعادة ملف من التخزين السحابي."));
    reader.readAsDataURL(blob);
  });
}

async function restoreEmbeddedAssets(value, userId) {
  if (Array.isArray(value)) {
    const result = [];
    for (const item of value) result.push(await restoreEmbeddedAssets(item, userId));
    return result;
  }
  if (value && typeof value === "object") {
    if (value.__lova_cloud_asset__ === true && typeof value.key === "string") {
      const prefix = "tenant/lova/user/" + userId + "/";
      if (!value.key.startsWith(prefix) || value.key.includes(".."))
        throw new Error("مرجع أحد ملفات المشروع لا يطابق ملكية الحساب.");
      const { data, error } = await supabase.storage.from(BUCKET).download(value.key);
      if (error) throw new Error("تعذر تنزيل ملف محفوظ في السحابة: " + error.message);
      return await blobToDataUrl(data);
    }
    const result = {};
    for (const [key, item] of Object.entries(value))
      result[key] = key === "cloudAssetCache" ? item : await restoreEmbeddedAssets(item, userId);
    return result;
  }
  return value;
}

async function readProjectFile(file, expectedId) {
  let project;
  if (file.storage === "supabase") {
    const { data, error } = await supabase.storage.from(file.bucket).download(file.filePath);
    if (error) throw new Error("تعذر تنزيل ملف المشروع من سحابة LOVA: " + error.message);
    try { project = JSON.parse(await data.text()); }
    catch { throw new Error("ملف المشروع السحابي ليس JSON صالحاً."); }
  } else {
    const response = await fetch(file.url, { method: "GET", cache: "no-store" });
    if (!response.ok) throw new Error("تعذر تنزيل ملف المشروع القديم من ImageKit (" + response.status + ").");
    project = await response.json();
  }
  if (!project || project.id !== expectedId ||
      (project.drawing && typeof project.drawing === "object" && !Array.isArray(project.drawing.items)))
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

  // The quota reservation RPC requires the project row to exist first.
  if (!previous) {
    const { error: insertError } = await supabase.from("lova_projects").insert({
      id: project.id,
      user_id: session.user.id,
      specialization_slug: project.specialtySlug || "architecture",
      name: String(project.name || "مشروع جديد").slice(0, 120),
      description: String(project.description || "").slice(0, 4000),
      creation_mode: "professional",
      status: "active",
      workspace_state: { format: FORMAT, pending: true }
    });
    if (insertError) throw new Error(messageFor(insertError));
  }

  const cloudProject = await cloudSyncInternals.externalizeAssets(
    { ...project, isCloud: false },
    { supabase, remoteId: project.id, cache: {}, uploaded: 0, sequence: 0, onProgress: () => {} }
  );
  const payload = JSON.stringify(cloudProject);
  const file = new File([payload], "project-" + project.id + ".json", {
    type: "application/json"
  });
  const uploaded = await uploadMedia(file, session, project.id);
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
        storage: uploaded.storage,
        bucket: uploaded.bucket,
        fileId: uploaded.fileId,
        filePath: uploaded.filePath,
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
    console.error("LOVA cloud upload completed but project pointer update failed:", uploaded.fileId, error);
    throw new Error(messageFor(error) + " رُفع الملف، لكن تعذر تحديث سجل المشروع؛ لم نحذف الملف أو النسخة السابقة.");
  }

  // Old versions are intentionally retained until a quota-aware, owner-scoped
  // deletion RPC is deployed. This prevents a failed update from destroying a project.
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

  const state = data.workspace_state || {};
  if (state.format === FORMAT || state.format === LEGACY_FORMAT) {
    const project = await readProjectFile(safeFile(data, session.user.id, data.id), data.id);
    return {
      ...project,
      ...projectSummary(data),
      drawing: project.drawing,
      program: project.program
    };
  }
  if (state.version === 2 && state.project && typeof state.project === "object") {
    const project = await restoreEmbeddedAssets(state.project, session.user.id);
    return {
      ...project,
      ...projectSummary(data),
      drawing: project.drawing,
      program: project.program
    };
  }
  throw new Error("صيغة المشروع السحابي غير معروفة؛ لم يتم استبدال بياناته.");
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
    .filter(row => row.workspace_state?.format === FORMAT ||
      row.workspace_state?.format === LEGACY_FORMAT ||
      (row.workspace_state?.version === 2 && row.workspace_state?.project))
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
  if (row.workspace_state?.format !== FORMAT && row.workspace_state?.format !== LEGACY_FORMAT)
    throw new Error("لا يمكن حذف هذا السجل بأمان قبل ترحيل ملفاته إلى سجل التخزين.");

  const file = safeFile(row, session.user.id, id);
  const deleted = await deleteMedia(file);
  if (!deleted?.ok) throw new Error("لم يؤكد التخزين حذف الملف؛ بقي سجل المشروع محفوظاً.");

  const { error: rowDeleteError } = await supabase
    .from("lova_projects")
    .delete()
    .eq("id", id)
    .eq("user_id", session.user.id);
  if (rowDeleteError)
    throw new Error("حُذف الملف لكن تعذر حذف سجل المشروع؛ يلزم تنظيف السجل لاحقاً.");

  return { deleted: true, releasedBytes: Number(deleted.size || file.size || 0) };
}
