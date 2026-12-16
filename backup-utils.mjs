const FORMAT = "lova-local-backup";
const VERSION = 1;

export function createLocalBackup(projects, metadata = {}) {
  if (!Array.isArray(projects)) throw new TypeError("قائمة المشاريع غير صالحة.");
  return {
    format: FORMAT,
    version: VERSION,
    exportedAt: new Date().toISOString(),
    metadata: metadata && typeof metadata === "object" ? metadata : {},
    projects
  };
}

export function parseLocalBackup(input) {
  let data;
  try {
    data = typeof input === "string" ? JSON.parse(input) : input;
  } catch {
    throw new Error("ملف النسخة الاحتياطية ليس JSON صالحاً.");
  }
  if (!data || data.format !== FORMAT || data.version !== VERSION || !Array.isArray(data.projects)) {
    throw new Error("صيغة النسخة الاحتياطية غير مدعومة أو تالفة.");
  }
  const ids = new Set();
  for (const project of data.projects) {
    if (!project || typeof project !== "object" || Array.isArray(project) ||
        typeof project.id !== "string" || !project.id.trim() ||
        typeof project.name !== "string" || !project.name.trim() ||
        typeof project.specialty !== "string" || !project.specialty.trim()) {
      throw new Error("تحتوي النسخة الاحتياطية على مشروع ناقص البيانات.");
    }
    if (ids.has(project.id)) throw new Error("تحتوي النسخة الاحتياطية على معرف مشروع مكرر.");
    ids.add(project.id);
  }
  return {
    projects: data.projects,
    metadata: data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata) ? data.metadata : {}
  };
}
