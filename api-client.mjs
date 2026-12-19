const API_BASE = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";

async function request(path, { token = null, method = "GET", body = null, timeout = 7000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const headers = { Accept: "application/json" };
    if (token) headers.Authorization = "Bearer " + token;
    if (body !== null) headers["Content-Type"] = "application/json";
    const response = await fetch(API_BASE + path, {
      method, headers, body: body === null ? undefined : JSON.stringify(body),
      signal: controller.signal, cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.message || data.error || ("API request failed (" + response.status + ")"));
      error.status = response.status;
      error.code = data.error || "http_error";
      throw error;
    }
    return data;
  } finally {
    clearTimeout(timer);
  }
}

export async function getApiHealth() {
  const [health, system] = await Promise.all([
    request("/health/ready"),
    request("/api/v1/system")
  ]);
  return { ...health, system };
}

export async function getApiApps() {
  const data = await request("/api/v1/apps");
  return Array.isArray(data.items) ? data.items : [];
}

export async function verifyApiSession(accessToken) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  return request("/api/v1/auth/me", { token: accessToken });
}


export async function getStorageProviderStatus(accessToken) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  return request("/api/v1/storage/status", { token: accessToken });
}
export async function beginStorageOAuth(accessToken, provider) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  if (!["box", "dropbox"].includes(provider)) throw new Error("مزود تخزين غير مدعوم.");
  return request("/api/v1/storage/" + provider + "/connect", { token: accessToken });
}

function assertConnectedStorageProvider(provider) {
  if (!["box", "dropbox"].includes(provider)) throw new Error("مزود تخزين غير مدعوم.");
}
export async function listConnectedStorageFiles(accessToken, provider) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  assertConnectedStorageProvider(provider);
  return request("/api/v1/storage/" + provider + "/files", { token: accessToken, timeout: 20000 });
}
export async function uploadConnectedStorageFile(accessToken, provider, file) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  assertConnectedStorageProvider(provider);
  if (!(file instanceof File) || file.size < 1 || file.size > 50 * 1024 * 1024) throw new Error("اختر ملفاً لا يتجاوز حجمه 50 ميغابايت.");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 45000);
  try {
    const form = new FormData();
    form.set("file", file, file.name);
    const response = await fetch(API_BASE + "/api/v1/storage/" + provider + "/files", {
      method: "POST", headers: { Authorization: "Bearer " + accessToken }, body: form,
      signal: controller.signal, cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || ("تعذر رفع الملف (" + response.status + ")"));
      error.status = response.status; error.code = data.error || "upload_failed"; throw error;
    }
    return data;
  } finally { clearTimeout(timer); }
}
export async function downloadConnectedStorageFile(accessToken, provider, fileId) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  assertConnectedStorageProvider(provider);
  if (typeof fileId !== "string" || !fileId || fileId.length > 512) throw new Error("معرّف الملف غير صالح.");
  const response = await fetch(API_BASE + "/api/v1/storage/" + provider + "/files/" + encodeURIComponent(fileId) + "/content", {
    headers: { Authorization: "Bearer " + accessToken }, cache: "no-store"
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || ("تعذر تنزيل الملف (" + response.status + ")"));
  }
  return response.blob();
}

export async function getAccountOverview(accessToken) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  return request("/api/v1/account/overview", { token: accessToken });
}

export { API_BASE };

export async function testStorageProvider(accessToken, provider) {
  if (!accessToken) throw new Error("لا توجد جلسة دخول.");
  if (!["imagekit", "tigris", "yeap"].includes(provider)) throw new Error("مزود تخزين غير مدعوم.");
  return request("/api/v1/storage/providers/" + provider + "/smoke-test", {
    token: accessToken, method: "POST", body: {}, timeout: 60000
  });
}
