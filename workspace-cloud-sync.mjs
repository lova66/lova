import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";
import { syncProjectsBidirectional, listProjectVersions, restoreProjectVersion } from "./cloud-sync.mjs";
import { listSpecializations } from "./catalog-service.mjs";
import { verifyApiSession, getAccountOverview } from "./api-client.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";

export function createWorkspaceCloudSync({ storage, onStatus = () => {} }) {
  const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  let timer = null;
  let running = false;
  let queued = false;
  let disposed = false;
  let specialtyMapPromise = null;

  const say = message => { if (!disposed) onStatus(message); };

  async function getSpecialtyMap() {
    if (!specialtyMapPromise) {
      specialtyMapPromise = listSpecializations().then(rows => {
        if (!Array.isArray(rows) || rows.length < 24) throw new Error("تعذر تحميل قائمة التخصصات الكاملة؛ لم نرفع المشروع لتجنب فقدان تصنيفه.");
        const map = new Map();
        for (const row of rows) {
          if (row.slug) map.set(row.slug, row.slug);
          if (row.name_ar && row.slug) map.set(row.name_ar, row.slug);
          if (row.name_en && row.slug) map.set(row.name_en, row.slug);
        }
        return map;
      }).catch(error => { specialtyMapPromise = null; throw error; });
    }
    return specialtyMapPromise;
  }

  async function syncNow() {
    if (disposed) return;
    if (running) { queued = true; return; }
    running = true;
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error) throw error;
      const session = data?.session;
      if (!session?.access_token) {
        say("تم الحفظ على هذا الجهاز. سجّل الدخول لنسخ مشروعك تلقائياً إلى حسابك.");
        return;
      }
      const verified = await verifyApiSession(session.access_token);
      if (verified?.user?.id !== session.user?.id) throw new Error("لم تتطابق هوية الجلسة مع حسابك؛ أوقفنا المزامنة.");
      const { error: accountError } = await supabase.rpc("ensure_my_storage_account");
      if (accountError) throw accountError;
      const [overview, specialtySlugs] = await Promise.all([
        getAccountOverview(session.access_token),
        getSpecialtyMap()
      ]);
      if (!overview.account_ready) throw new Error("مساحة الحساب لم تجهز بعد؛ بقي مشروعك محفوظاً محلياً.");
      const result = await syncProjectsBidirectional({
        supabase,
        storage,
        userId: session.user.id,
        specialtySlugs,
        maxProjects: Number(overview.max_projects ?? 2),
        onProgress: message => say("مزامنة تلقائية: " + message)
      });
      const parts = [];
      if (result.uploaded) parts.push("رفع " + result.uploaded);
      if (result.downloaded) parts.push("تنزيل " + result.downloaded);
      if (result.unchanged) parts.push("دون تغيير " + result.unchanged);
      if (result.conflicts) parts.push("تعارضات تحتاج مراجعة " + result.conflicts);
      if (result.skipped) parts.push("تجاوز حد الخطة/الجهاز " + result.skipped);
      if (result.failed) parts.push("إخفاقات " + result.failed);
      const hasIssues = result.conflicts || result.failed || result.skipped;
      say((hasIssues ? "حُفظ العمل محلياً؛ نتيجة المزامنة تحتاج انتباهاً: " : "اكتملت المزامنة السحابية تلقائياً: ") + (parts.join(" • ") || "لا توجد تغييرات جديدة."));
      if (result.failed) {
        clearTimeout(timer);
        timer = setTimeout(() => syncNow(), 20000);
      }
    } catch (error) {
      say("حُفظ العمل على هذا الجهاز، لكن المزامنة السحابية لم تكتمل: " + (error?.message || "خطأ اتصال") + ". ستُعاد المحاولة عند التعديل التالي.");
    } finally {
      running = false;
      if (queued && !disposed) {
        queued = false;
        schedule();
      }
    }
  }

  function schedule() {
    if (disposed) return;
    clearTimeout(timer);
    timer = setTimeout(() => syncNow(), 2200);
  }

  const authListener = supabase.auth.onAuthStateChange((event, session) => {
    if (session?.access_token && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")) schedule();
  });

  async function withVerifiedSession(){
    const {data,error}=await supabase.auth.getSession();
    if(error)throw error;
    const session=data?.session;
    if(!session?.access_token)throw new Error("سجّل الدخول أولاً لعرض النسخ السحابية.");
    const verified=await verifyApiSession(session.access_token);
    if(verified?.user?.id!==session.user?.id)throw new Error("تعذر التحقق من هوية الحساب.");
    return session;
  }

  async function getVersions(project){
    const session=await withVerifiedSession();
    if(!project?.remoteId)throw new Error("زامن المشروع أولاً حتى يحصل على معرّف سحابي.");
    return listProjectVersions({supabase,remoteId:project.remoteId,limit:20});
  }

  async function restoreVersion(project,versionId){
    await withVerifiedSession();
    if(!project?.remoteId)throw new Error("المشروع غير مرتبط بنسخة سحابية.");
    const restored=await restoreProjectVersion({
      supabase,storage,remoteId:project.remoteId,localId:project.id,versionId
    });
    return restored;
  }

  return {
    schedule,
    syncNow,
    getVersions,
    restoreVersion,
    dispose() {
      disposed = true;
      clearTimeout(timer);
      authListener?.data?.subscription?.unsubscribe?.();
    }
  };
}
