const PACKAGE_FORMAT = "lova-project-workspace";
const PACKAGE_VERSION = 1;
const SAFE_EDITOR_ID = /^[a-zA-Z0-9_-]{1,80}$/;

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value ?? null));
}

export function recordLovaWorkspaceActivity(project, editorId, updatedAt = new Date().toISOString()) {
  if (!project || typeof project !== "object") throw new Error("مشروع LOVA غير صالح.");
  if (typeof editorId !== "string" || !SAFE_EDITOR_ID.test(editorId)) throw new Error("معرّف مساحة العمل غير صالح.");
  const workspace = project.specialtyWorkspace ||= {};
  const hub = workspace._hub && typeof workspace._hub === "object" ? workspace._hub : { schemaVersion: 1, programs: {} };
  hub.schemaVersion = 1;
  hub.projectId = String(project.id ?? "");
  hub.projectName = String(project.name ?? "مشروع LOVA");
  hub.activeEditorId = editorId;
  hub.updatedAt = updatedAt;
  hub.programs ||= {};
  hub.programs[editorId] = { ...(hub.programs[editorId] || {}), lastSavedAt: updatedAt };
  workspace._hub = hub;
  return project;
}

export function createLovaWorkspacePackage(project, { activeEditorId = null, exportedAt = new Date().toISOString() } = {}) {
  if (!project || typeof project !== "object") throw new Error("لا يوجد مشروع صالح لتصديره.");
  const workspace = cloneJson(project.specialtyWorkspace || {});
  delete workspace._hub;
  return {
    format: PACKAGE_FORMAT,
    version: PACKAGE_VERSION,
    exportedAt,
    project: {
      id: String(project.id ?? ""),
      name: String(project.name ?? "مشروع LOVA"),
      specialty: String(project.specialty ?? ""),
      specialtyWorkspace: workspace,
      activeEditorId: activeEditorId || project.specialtyWorkspaceActive || null
    }
  };
}

export function validateLovaWorkspacePackage(input, { maxBytes = 50 * 1024 * 1024 } = {}) {
  let payload;
  try { payload = typeof input === "string" ? JSON.parse(input) : cloneJson(input); }
  catch { throw new Error("ملف حزمة LOVA ليس JSON صالحاً."); }
  const bytes = new TextEncoder().encode(JSON.stringify(payload)).length;
  if (bytes > maxBytes) throw new Error("حجم حزمة المشروع يتجاوز الحد المسموح (50 MB).");
  if (!payload || payload.format !== PACKAGE_FORMAT || payload.version !== PACKAGE_VERSION) throw new Error("صيغة حزمة المشروع أو إصدارها غير مدعوم.");
  const project = payload.project;
  if (!project || typeof project !== "object" || !project.specialtyWorkspace || typeof project.specialtyWorkspace !== "object" || Array.isArray(project.specialtyWorkspace)) throw new Error("الحزمة لا تحتوي بيانات مساحة عمل صحيحة.");
  for (const key of Object.keys(project.specialtyWorkspace)) {
    if (key !== "_hub" && !SAFE_EDITOR_ID.test(key)) throw new Error("تحتوي الحزمة على معرّف أداة غير صالح.");
  }
  return payload;
}

export function mergeLovaWorkspacePackage(targetProject, input, { replace = false, updatedAt = new Date().toISOString() } = {}) {
  if (!targetProject || typeof targetProject !== "object") throw new Error("افتح مشروعاً في LOVA قبل استيراد الحزمة.");
  const payload = validateLovaWorkspacePackage(input);
  const incoming = cloneJson(payload.project.specialtyWorkspace);
  const current = cloneJson(targetProject.specialtyWorkspace || {});
  const merged = replace ? incoming : { ...current, ...incoming };
  const next = { ...targetProject, specialtyWorkspace: merged, specialtyWorkspaceActive: payload.project.activeEditorId || targetProject.specialtyWorkspaceActive || null, updatedAt };
  const hub = merged._hub && typeof merged._hub === "object" ? merged._hub : { schemaVersion: 1, programs: {} };
  hub.schemaVersion = 1;
  hub.projectId = String(next.id ?? "");
  hub.projectName = String(next.name ?? "مشروع LOVA");
  hub.importedFrom = { projectId: payload.project.id, projectName: payload.project.name, exportedAt: payload.exportedAt };
  hub.updatedAt = updatedAt;
  hub.programs ||= {};
  merged._hub = hub;
  return next;
}

export function getLovaWorkspaceSummary(project) {
  const workspace = project?.specialtyWorkspace || {};
  const ids = Object.keys(workspace).filter(key => key !== "_hub" && SAFE_EDITOR_ID.test(key));
  return { projectId: String(project?.id ?? ""), projectName: String(project?.name ?? "مشروع LOVA"), editorCount: ids.length, editorIds: ids, activeEditorId: project?.specialtyWorkspaceActive || workspace._hub?.activeEditorId || null };
}
