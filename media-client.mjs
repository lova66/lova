import { createClient } from "./vendor/supabase.js";

const API = "https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const BUCKET = "lova-cloud";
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

function reservationFrom(data) {
  return Array.isArray(data) ? data[0] : data;
}

export async function uploadMedia(file, session, projectId) {
  if (!file || typeof file.size !== "number" || file.size <= 0)
    throw new Error("ملف المشروع فارغ أو غير صالح.");
  if (!session?.user?.id || !session?.access_token)
    throw new Error("جلسة الحساب غير صالحة لرفع الملف.");
  if (!projectId)
    throw new Error("يجب ربط الملف بمشروع قبل رفعه إلى السحابة.");

  const active = await getSession();
  if (active.user.id !== session.user.id)
    throw new Error("حساب الجلسة لا يطابق مالك المشروع؛ أُلغي الرفع.");

  const { data: reservationData, error: reservationError } = await supabase.rpc(
    "begin_lova_project_upload",
    {
      p_project_id: projectId,
      p_name: String(file.name || "lova-project.json").slice(0, 255),
      p_size: file.size,
      p_content_type: file.type || "application/octet-stream"
    }
  );
  if (reservationError) throw reservationError;

  const reservation = reservationFrom(reservationData);
  if (!reservation?.out_object_id || !reservation?.out_storage_key)
    throw new Error("لم ينشئ الخادم حجزاً صالحاً للملف.");

  let uploaded = false;
  try {
    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(reservation.out_storage_key, file, {
        contentType: file.type || "application/octet-stream",
        upsert: false
      });
    if (uploadError) throw uploadError;
    uploaded = true;

    const { data: completion, error: completionError } = await supabase.rpc(
      "complete_upload",
      { p_object_id: reservation.out_object_id, p_checksum: null }
    );
    if (completionError) throw completionError;
    if (completion?.ok !== true)
      throw new Error(completion?.error || "لم يعتمد الخادم الملف بعد رفعه.");

    return {
      storage: "supabase",
      bucket: BUCKET,
      fileId: reservation.out_object_id,
      filePath: reservation.out_storage_key,
      name: String(file.name || "lova-project.json").slice(0, 255),
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      createdAt: new Date().toISOString()
    };
  } catch (error) {
    // Cancel the reservation so quota is not left reserved. The storage object is
    // deliberately not deleted here: the current bucket has no user DELETE policy.
    await supabase.rpc("cancel_lova_project_upload", {
      p_object_id: reservation.out_object_id
    }).catch(() => {});
    const detail = error?.message ? ": " + String(error.message).slice(0, 160) : "";
    throw new Error((uploaded
      ? "رُفع الملف لكن لم يؤكد الخادم اكتمال تسجيله"
      : "تعذر رفع الملف إلى مساحة LOVA السحابية") + detail);
  }
}

export async function deleteMedia() {
  throw new Error("الحذف السحابي مؤجل حتى تفعيل إجراء حذف آمن يحدّث سجل الحصة والملف معاً. لم يُحذف أي ملف.");
}
