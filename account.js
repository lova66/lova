import { createClient } from "./vendor/supabase.js";
import { syncProjectsBidirectional } from "./cloud-sync.mjs";
import { verifyApiSession } from "./api-client.mjs";
import { getStorageProviderStatus, beginStorageOAuth, testStorageProvider, listConnectedStorageFiles, uploadConnectedStorageFile, downloadConnectedStorageFile } from "./api-client.mjs";

let serverSessionVerified = false;
let activeUserId = null;


async function requestPasswordReset() {
  const email = $("email").value.trim();
  if (!email) { status("أدخل بريدك الإلكتروني أولاً لإرسال رابط استعادة كلمة المرور."); return; }
  $("resetPassword").disabled = true;
  try {
    const redirectTo = new URL("./account.html?mode=recovery", location.href).href;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    if (error) throw error;
    status("إذا كان البريد مسجلاً، فستصلك رسالة لاستعادة كلمة المرور. افتح الرابط من الجهاز نفسه لإكمال التعيين.");
  } catch (error) {
    status("تعذر إرسال رابط الاستعادة: " + (error.message || "خطأ اتصال") + ". تحقق من إعداد رابط إعادة التوجيه في Supabase Auth.");
  } finally { $("resetPassword").disabled = false; }
}

async function applyPasswordUpdate(prefix) {
  const password = $(prefix + "Password").value;
  const confirmation = $(prefix + "PasswordConfirm").value;
  if (password.length < 8) { status("كلمة المرور الجديدة يجب ألا تقل عن 8 أحرف."); return; }
  if (password !== confirmation) { status("كلمتا المرور غير متطابقتين."); return; }
  const button = prefix === "recovery" ? $("saveRecoveryPassword") : $("changePassword");
  button.disabled = true;
  try {
    const { error } = await supabase.auth.updateUser({ password });
    if (error) throw error;
    $(prefix + "Password").value = "";
    $(prefix + "PasswordConfirm").value = "";
    if (prefix === "recovery") $("recoveryPanel").hidden = true;
    status("تم تحديث كلمة المرور بنجاح.");
  } catch (error) {
    status("تعذر تحديث كلمة المرور: " + (error.message || "خطأ غير معروف"));
  } finally { button.disabled = false; }
}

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

function loadUserPreferences(user){
  let localPrefs={};try{localPrefs=JSON.parse(localStorage.getItem("lova.user.preferences."+user.id)||"{}")}catch{}
  const metadata=user.user_metadata||{};
  $("displayName").value=String(metadata.display_name||localPrefs.displayName||"").slice(0,80);
  $("phoneNumber").value=String(metadata.phone_number||localPrefs.phoneNumber||"").slice(0,24);
  $("newEmail").value="";
  $("userPreferencesStatus").textContent="بياناتك مرتبطة بحسابك.";
}
async function saveUserPreferences(){
  if(!activeUserId){status("سجّل الدخول أولاً.");return;}
  const button=$("saveUserPreferences");
  const prefs={displayName:$("displayName").value.trim().slice(0,80),phoneNumber:$("phoneNumber").value.trim().slice(0,24)};
  if(!prefs.displayName){$("userPreferencesStatus").textContent="أدخل اسمك.";return;}
  if(prefs.phoneNumber&&!/^[+()0-9 .-]{6,24}$/.test(prefs.phoneNumber)){$("userPreferencesStatus").textContent="تحقق من رقم الجوال.";return;}
  button.disabled=true;
  try{
    const {data:{user},error}=await supabase.auth.updateUser({data:{display_name:prefs.displayName,phone_number:prefs.phoneNumber}});
    if(error)throw error;
    localStorage.setItem("lova.user.preferences."+activeUserId,JSON.stringify(prefs));
    if(user?.email)$("userEmail").textContent=user.email;
    $("userPreferencesStatus").textContent="تم حفظ الاسم ورقم الجوال في حسابك.";
  }catch(error){$("userPreferencesStatus").textContent="تعذر الحفظ: "+(error.message||"خطأ اتصال");}
  finally{button.disabled=false;}
}
async function requestEmailChange(){
  const email=$("newEmail").value.trim();
  if(!email||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){ $("emailChangeStatus").textContent="أدخل بريداً إلكترونياً صحيحاً.";return;}
  const button=$("changeEmail");button.disabled=true;
  try{
    const {error}=await supabase.auth.updateUser({email});
    if(error)throw error;
    $("emailChangeStatus").textContent="أرسل Supabase طلب تغيير البريد. افتح رسالة التأكيد واتبع تعليماتها؛ قد يتطلب الإعداد تأكيد البريد الحالي والجديد.";
    $("newEmail").value="";
  }catch(error){$("emailChangeStatus").textContent="تعذر طلب تغيير البريد: "+(error.message||"خطأ اتصال");}
  finally{button.disabled=false;}
}


async function refreshCloudStorage(session) {
  const target = $("storageStatus");
  if (!target) return;
  if (!session?.access_token || !serverSessionVerified) {
    target.textContent = "يجب التحقق من جلسة الحساب أولاً.";
    return;
  }
  try {
    const report = await getStorageProviderStatus(session.access_token);
    const providers = Array.isArray(report.providers) ? report.providers : [];
    const line = (id, label) => {
      const item = providers.find(p => p.id === id);
      if (!item) return label + ": تعذر قراءة الحالة.";
      if (item.connected) return label + ": مفوّض بحساب LOVA؛ اختبار الملفات لم يُجرَ بعد.";
      if (["imagekit", "tigris", "yeap"].includes(id)) {
        if (item.tested) return label + ": اجتاز اختبار الرفع والقراءة.";
        return item.configured ? label + ": المفاتيح موجودة؛ شغّل اختبار الرفع والقراءة." : label + ": مفاتيح الخادم غير مهيأة.";
      }
      if (item.configured) return label + ": جاهز لبدء التفويض.";
      return label + ": بيانات التطبيق غير مكتملة في إعدادات الخادم.";
    };
    const primary = providers.find(p => p.id === "supabase");
    const primaryLine = primary?.configured
      ? "Supabase Storage: الحاوية الخاصة مهيأة؛ اختبار رفع وتنزيل حي ما زال مطلوباً."
      : "Supabase Storage: الحاوية الخاصة مهيأة في المشروع؛ تقرير المزود يحتاج تحديثاً.";
    target.textContent = primaryLine + "\n" + line("box", "Box") + "\n" + line("dropbox", "Dropbox") + "\n" + line("imagekit", "ImageKit") + "\n" + line("tigris", "Tigris") + "\n" + line("yeap", "Yeap Cloud");
    const params = new URLSearchParams(location.search);
    if (params.get("storage_connected") === "1") {
      target.textContent = "نجح تفويض " + (params.get("storage_provider") === "box" ? "Box" : "Dropbox") + ".\n" + target.textContent;
      history.replaceState({}, "", location.pathname + location.hash);
    } else if (params.get("storage_connected") === "0") {
      target.textContent = "لم يكتمل التفويض: " + (params.get("storage_error") || "تحقق من إعدادات التطبيق.") + "\n" + target.textContent;
      history.replaceState({}, "", location.pathname + location.hash);
    }
  } catch (error) {
    target.textContent = "تعذر قراءة حالة التخزين: " + (error.message || "خطأ اتصال");
  }
}
async function connectCloudStorage(provider) {
  const button = $(provider === "box" ? "connectBox" : "connectDropbox");
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;
  if (error || !session?.access_token) {
    $("storageStatus").textContent = "سجّل الدخول أولاً.";
    return;
  }
  button.disabled = true;
  try {
    const verified = await verifyApiSession(session.access_token);
    if (verified?.user?.id !== session.user.id) throw new Error("تعذر التحقق من هوية الحساب.");
    const result = await beginStorageOAuth(session.access_token, provider);
    if (!result.authorization_url) throw new Error("لم يُنشأ رابط التفويض.");
    location.assign(result.authorization_url);
  } catch (error) {
    $("storageStatus").textContent = "تعذر بدء ربط " + (provider === "box" ? "Box" : "Dropbox") + ": " + (error.message || "خطأ اتصال");
    button.disabled = false;
  }
}


async function runProviderTest(provider) {
  const button = $("test" + provider[0].toUpperCase() + provider.slice(1));
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;
  if (error || !session?.access_token || !serverSessionVerified) {
    $("storageStatus").textContent = "سجّل الدخول وتحقق من جلسة الحساب أولاً.";
    return;
  }
  if (button) button.disabled = true;
  $("storageStatus").textContent = "جارٍ اختبار " + provider + ": رفع ملف مؤقت وقراءته والتحقق منه ثم حذفه…";
  try {
    const verified = await verifyApiSession(session.access_token);
    if (verified?.user?.id !== session.user.id) throw new Error("تعذر التحقق من هوية الحساب.");
    const result = await testStorageProvider(session.access_token, provider);
    $("storageStatus").textContent = "نتيجة " + provider + ": رفع " + result.upload + "، قراءة " + result.readback + "، سلامة المحتوى " + result.integrity + "، حذف " + result.delete + ".";
  } catch (error) {
    $("storageStatus").textContent = "لم ينجح اختبار " + provider + ": " + (error.message || "تعذر الاتصال");
  } finally {
    if (button) button.disabled = false;
  }
}


async function verifiedStorageSession() {
  const { data, error } = await supabase.auth.getSession();
  const session = data?.session;
  if (error || !session?.access_token || !serverSessionVerified) throw new Error("سجّل الدخول وتحقق من جلسة الحساب أولاً.");
  const verified = await verifyApiSession(session.access_token);
  if (verified?.user?.id !== session.user.id) throw new Error("تعذر التحقق من هوية الحساب.");
  return session;
}
function renderStorageFiles(provider, items) {
  const list = $("storageFiles");
  if (!list) return;
  list.replaceChildren();
  const files = (Array.isArray(items) ? items : []).filter(item => provider === "box" ? item.type === "file" : item[".tag"] === "file");
  if (!files.length) {
    const empty = document.createElement("p"); empty.className = "account-muted"; empty.textContent = "لا توجد ملفات في المجلد الرئيسي لهذا المزود.";
    list.append(empty); return;
  }
  for (const item of files) {
    const row = document.createElement("div"); row.className = "storage-file-row";
    const name = document.createElement("span"); name.textContent = item.name || "ملف دون اسم";
    const download = document.createElement("button"); download.type = "button"; download.className = "button button-outline"; download.textContent = "تنزيل";
    download.addEventListener("click", async () => {
      download.disabled = true;
      try {
        const session = await verifiedStorageSession();
        const id = provider === "box" ? String(item.id) : String(item.id || item.path_lower || item.path_display || "");
        const blob = await downloadConnectedStorageFile(session.access_token, provider, id);
        const url = URL.createObjectURL(blob), anchor = document.createElement("a");
        anchor.href = url; anchor.download = item.name || "lova-file"; anchor.click();
        setTimeout(() => URL.revokeObjectURL(url), 1500);
      } catch (error) { $("storageStatus").textContent = "تعذر تنزيل الملف: " + (error.message || "خطأ اتصال"); }
      finally { download.disabled = false; }
    });
    row.append(name, download); list.append(row);
  }
}
async function refreshProviderFiles() {
  const button = $("loadStorageFiles"), provider = $("storageProvider")?.value || "box";
  if (button) button.disabled = true;
  $("storageStatus").textContent = "جارٍ تحميل ملفات " + (provider === "box" ? "Box" : "Dropbox") + "…";
  try {
    const session = await verifiedStorageSession();
    const result = await listConnectedStorageFiles(session.access_token, provider);
    renderStorageFiles(provider, result.items);
    $("storageStatus").textContent = "تم تحميل " + (result.items?.length || 0) + " عنصراً من " + (provider === "box" ? "Box" : "Dropbox") + ".";
  } catch (error) { $("storageStatus").textContent = "تعذر عرض الملفات: " + (error.message || "خطأ اتصال"); }
  finally { if (button) button.disabled = false; }
}
async function uploadProviderFile() {
  const provider = $("storageProvider")?.value || "box";
  const file = $("storageUploadFile")?.files?.[0];
  if (!file) { $("storageStatus").textContent = "اختر ملفاً أولاً."; return; }
  const button = $("uploadStorageFile"); button.disabled = true;
  $("storageStatus").textContent = "جارٍ رفع الملف إلى " + (provider === "box" ? "Box" : "Dropbox") + "…";
  try {
    const session = await verifiedStorageSession();
    const result = await uploadConnectedStorageFile(session.access_token, provider, file);
    $("storageStatus").textContent = "تم رفع الملف إلى " + (provider === "box" ? "Box" : "Dropbox") + ": " + (result.item?.name || file.name);
    $("storageUploadFile").value = "";
    await refreshProviderFiles();
  } catch (error) { $("storageStatus").textContent = "تعذر رفع الملف: " + (error.message || "خطأ اتصال"); }
  finally { button.disabled = false; }
}

async function refreshSession(session) {
  $("authForm").hidden = !!session;
  $("signedInPanel").hidden = !session;
  $("formTitle").textContent = session ? "تم تسجيل الدخول" : "إنشاء حساب أو تسجيل الدخول";
  $("userEmail").textContent = session?.user?.email || "";
  activeUserId = session?.user?.id || null;
  if(session?.user)loadUserPreferences(session.user);
  serverSessionVerified = false;
  if (session) {
    try {
      const verified = await verifyApiSession(session.access_token);
      serverSessionVerified = verified?.user?.id === session.user.id;
      if (!serverSessionVerified) throw new Error("هوية الجلسة لا تطابق الحساب الحالي.");
    } catch (error) {
      status("تم فتح جلسة Supabase، لكن تعذر التحقق منها عبر خادم LOVA: " + (error.message || "فشل التحقق") + ". أعد تسجيل الدخول أو حاول لاحقاً.");
    }
    await LOVAStorage.init();
    const projects = await LOVAStorage.getProjects();
    $("localCount").textContent = "وجدنا " + projects.length + " مشروعاً محفوظاً على هذا الجهاز. بعد تسجيل الدخول، تُزامن تعديلات مساحة العمل تلقائياً؛ ويمكنك بدء مقارنة شاملة الآن من الزر أدناه.";
    if (serverSessionVerified) { status("تم تسجيل الدخول والتحقق من هوية الحساب عبر خادم LOVA."); await refreshCloudStorage(session); }
    else status("جلسة الحساب موجودة، لكن تحقق الخادم لم يكتمل؛ لن تبدأ المزامنة قبل نجاح التحقق.");
    if(serverSessionVerified){const next=new URLSearchParams(location.search).get("next");if(next){try{const target=new URL(next,location.origin);if(target.origin===location.origin&&target.pathname.startsWith("/"))location.replace(target.href);}catch{}}}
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
  try {
    const verified = await verifyApiSession(sessionData.session.access_token);
    if (verified?.user?.id !== user.id) throw new Error("تعذر مطابقة هوية الحساب.");
    serverSessionVerified = true;
  } catch (error) {
    serverSessionVerified = false;
    status("أوقفنا المزامنة لأن خادم LOVA لم يتحقق من جلسة الحساب: " + (error.message || "فشل التحقق"));
    return;
  }
  await LOVAStorage.init();
  const projects = await LOVAStorage.getProjects();
  const { error: accountError } = await supabase.rpc("ensure_my_storage_account");
  if (accountError) { status("تعذر تهيئة مساحة الحساب: " + accountError.message); return; }
  let maxProjects = 2;
  try {
    const overview = await getAccountOverview(sessionData.session.access_token);
    maxProjects = Number(overview.max_projects ?? 2);
  } catch (error) {
    status("تعذر قراءة حد المشاريع من الخادم؛ أوقفنا المزامنة حتى لا نتجاوز حد الخطة: " + (error.message || "خطأ اتصال"));
    return;
  }
  if (!confirm("ستتم مقارنة مشاريع هذا الجهاز بمشاريع حسابك السحابية، ورفع التغييرات المحلية وتنزيل التغييرات السحابية. لن تُحذف النسخ المحلية. عند وجود تعديلين متعارضين سيُترك المشروع دون استبدال. هل تتابع؟")) return;
  $("syncProjects").disabled = true;
  try {
    status("جارٍ فحص المشاريع المحلية والسحابية…");
    const summary = await syncProjectsBidirectional({
      supabase, storage: LOVAStorage, userId: user.id, specialtySlugs, maxProjects,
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

$("resetPassword").addEventListener("click", requestPasswordReset);
$("saveUserPreferences")?.addEventListener("click", saveUserPreferences);
$("changeEmail")?.addEventListener("click", requestEmailChange);
$("saveRecoveryPassword").addEventListener("click", () => applyPasswordUpdate("recovery"));
$("changePassword").addEventListener("click", () => applyPasswordUpdate("new"));
$("signUp").addEventListener("click", () => authAction("signup"));
$("authForm").addEventListener("submit", (event) => { event.preventDefault(); authAction("signin"); });
$("syncProjects").addEventListener("click", syncLocalProjects);
$("connectBox")?.addEventListener("click", () => connectCloudStorage("box"));
$("connectDropbox")?.addEventListener("click", () => connectCloudStorage("dropbox"));
$("testImagekit")?.addEventListener("click", () => runProviderTest("imagekit"));
$("testTigris")?.addEventListener("click", () => runProviderTest("tigris"));
$("testYeap")?.addEventListener("click", () => runProviderTest("yeap"));
$("refreshStorage")?.addEventListener("click", async () => { const { data } = await supabase.auth.getSession(); await refreshCloudStorage(data?.session); });
$("loadStorageFiles")?.addEventListener("click", refreshProviderFiles);
$("uploadStorageFile")?.addEventListener("click", uploadProviderFile);
$("storageProvider")?.addEventListener("change", () => $("storageFiles")?.replaceChildren());
$("signOut").addEventListener("click", async () => {
  const { error } = await supabase.auth.signOut();
  if (error) status("تعذر تسجيل الخروج: " + error.message);
  else await refreshSession(null);
});

supabase.auth.onAuthStateChange((event, session) => { if (event === "PASSWORD_RECOVERY") { $("recoveryPanel").hidden = false; status("تم التحقق من رابط الاستعادة. أدخل كلمة مرور جديدة."); } refreshSession(session).catch(error => status(error.message)); });
supabase.auth.getSession().then(({ data, error }) => {
  if (error) status("تعذر فحص جلسة الحساب: " + error.message);
  else refreshSession(data.session);
});

