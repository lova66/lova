import { createClient } from "./vendor/supabase.js";

const API = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

async function getSession() {
  const { data: { session }, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!session) throw new Error("سجّل الدخول أولاً.");
  return session;
}

export async function getStorageProviderReport() {
  const session = await getSession();
  const response = await fetch(API + "/api/v1/storage/status", {
    headers: {
      Authorization: "Bearer " + session.access_token,
      apikey: SUPABASE_KEY,
      Accept: "application/json"
    },
    cache: "no-store"
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "تعذر جلب تقرير التخزين.");
  return data;
}

export async function deleteMedia() {
  throw new Error("الحذف السحابي مؤجل حتى تفعيل إجراء حذف آمن يحدّث سجل الحصة والملف معاً. لم يُحذف أي ملف.");
}
