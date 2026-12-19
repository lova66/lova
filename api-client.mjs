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
