import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";
import { syncProjectsBidirectional } from "./cloud-sync.mjs";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const status = (message) => { $("authStatus").textContent = message; };
const specialtySlugs = new Map([
 ["الهندسة المعمارية","architecture"],["التصميم الداخلي والديكور","interior-design"],
 ["الهندسة المدنية والإنشائية","civil-structural"],["التصميم الجرافيكي","graphic-design"],
 ["الشعارات والهوية البصرية","brand-identity"],["البرمجة وتطوير التطبيقات","software-development"],
 ["الزراعة","agriculture"],["الطب والعلوم الصحية","health-sciences"],
 ["العلوم الطبيعية والكيمياء والفيزياء","natural-sciences"],["الهندسة الميكانيكية","mechanical-engineering"],
 ["الهندسة الكهربائية والإلكترونية","electrical-electronics"],["الهندسة الصناعية","industrial-engineering"],
 ["البيئة والطاقة","environment-energy"],["التصميم الصناعي والمنتجات","product-design"],
 ["الأزياء","fashion-design"],["التصوير الفوتوغرافي","photography"],
 ["السينما والإنتاج المرئي","film-production"],["التعليم والتصميم التعليمي","education"],
 ["الأعمال والتسويق","business-marketing"],["الجغرافيا والتخطيط الحضري","geography-urban-planning"],
 ["الفنون والرسم","arts-drawing"],["تطوير الألعاب","game-development"],
 ["النقل والسيارات","transport-automotive"],["الحدائق والمناظر الطبيعية","landscape"]
]);

async function refreshSession(session) {
  $("authForm").hidden = !!session;
  $("signedInPanel").hidden = !session;
  $("formTitle").textContent = session ? "تم تسجيل الدخول" : "إنشاء حساب أو تسجيل الدخول";
  $("userEmail").textContent = session?.user?.email || "";
  if (session) {
    await LOVAStorage.init();
    const projects = await LOVAStorage.getProjects();
    $("localCount").textContent = "وجدنا " + projects.length + " مشروعاً محفوظاً على هذا الجهاز. لن تتم مزامنتها إلا بعد ضغط الزر أدناه.";
    status("تم تسجيل الدخول. بيانات حسابك محمية بسياسات الوصول في قاعدة البيانات.");
  } else {
    status("أدخل بريدك وكلمة المرور لتسجيل الدخول أو إنشاء حساب جديد.");
  }
}

async function authAction(mode) {
  const email = $("email").value.trim();
  const password = $("password").value;
  if (!email || password.length < 8) { status("أدخل بريداً صحيحاً وكلمة مرور من 8 أحرف على الأقل."); return; }
  $("signIn").disabled = $("signUp").disabled = true;
  status(mode === "signup" ? "جارٍ إنشاء الحساب…" : "جارٍ تسجيل الدخول…");
  try {
    const result = mode === "signup"
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) throw result.error;
    if (mode === "signup" && !result.data.session) {
      status("تم إرسال طلب إنشاء الحساب. افحص بريدك لتأكيده إذا كان تأكيد البريد مفعّلاً. وجهة التأكيد تعتمد على إعدادات Auth في المشروع.");
    } else {
      await refreshSession(result.data.session);
    }
  } catch (error) {
    status("تعذّر إتمام العملية: " + (error.message || "خطأ غير معروف"));
  } finally {
    $("signIn").disabled = $("signUp").disabled = false;
  }
}

async function syncLocalProjects() {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const user = sessionData.session?.user;
  if (!user) { status("سجّل الدخول أولاً."); return; }
  await LOVAStorage.init();
  const projects = await LOVAStorage.getProjects();
  const { error: accountError } = await supabase.rpc("ensure_my_storage_account");
  if (accountError) { status("تعذر تهيئة مساحة الحساب: " + accountError.message); return; }
  if (!confirm("ستتم مقارنة مشاريع هذا الجهاز بمشاريع حسابك السحابية، ورفع التغييرات المحلية وتنزيل التغييرات السحابية. لن تُحذف النسخ المحلية. عند وجود تعديلين متعارضين سيُترك المشروع دون استبدال. هل تتابع؟")) return;
  $("syncProjects").disabled = true;
  try {
    status("جارٍ فحص المشاريع المحلية والسحابية…");
    const summary = await syncProjectsBidirectional({
      supabase, storage: LOVAStorage, userId: user.id, specialtySlugs,
      onProgress: message => status(message)
    });
    const parts = [
      "رُفع: " + summary.uploaded,
      "نُزّل: " + summary.downloaded,
      "دون تغيير: " + summary.unchanged,
      "تعارضات تحتاج مراجعة: " + summary.conflicts,
      "تجاوز بسبب حد الجهاز: " + summary.skipped,
      "إخفاقات: " + summary.failed
    ];
    status("انتهت المزامنة. " + parts.join(" • "));
    await refreshSession(sessionData.session);
  } catch (error) {
    status("تعذرت المزامنة: " + (error.message || "خطأ غير معروف") + ". النسخ المحلية لم تُحذف.");
  } finally {
    $("syncProjects").disabled = false;
  }
}

$("signIn").addEventListener("click", () => authAction("signin"));
$("signUp").addEventListener("click", () => authAction("signup"));
$("authForm").addEventListener("submit", (event) => { event.preventDefault(); authAction("signin"); });
$("syncProjects").addEventListener("click", syncLocalProjects);
$("signOut").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) status("تعذر تسجيل الخروج: " + error.message);
  else await refreshSession(null);
});

supabase.auth.onAuthStateChange((_event, session) => { refreshSession(session).catch(error => status(error.message)); });
supabase.auth.getSession().then(({ data, error }) => {
  if (error) status("تعذر فحص جلسة الحساب: " + error.message);
  else refreshSession(data.session);
});
