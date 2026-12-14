import { createClient } from "https://esm.sh/@supabase/supabase-js@2.90.1";

const SUPABASE_URL = "https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBsG";
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const $ = (id) => document.getElementById(id);
const status = (message) => { $("authStatus").textContent = message; };
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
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
  if (!projects.length) { status("لا توجد مشاريع محلية لمزامنتها."); return; }
  if (!confirm("سيتم إنشاء/تحديث نسخ سحابية لمشاريعك الـ" + projects.length + ". لن تُحذف النسخ المحلية. هل تتابع؟")) return;
  $("syncProjects").disabled = true;
  let completed = 0;
  try {
    for (const local of projects) {
      const remoteId = local.remoteId || (uuidPattern.test(local.id) ? local.id : crypto.randomUUID());
      let drawingPath = null;
      let drawingSize = 0;
      if (typeof local.drawing === "string" && local.drawing.startsWith("data:image/")) {
        const blob = await (await fetch(local.drawing)).blob();
        drawingPath = user.id + "/" + remoteId + "/drawing.png";
        drawingSize = blob.size;
        const { error: uploadError } = await supabase.storage.from("lova-user-files")
          .upload(drawingPath, blob, { contentType: blob.type || "image/png", upsert: true });
        if (uploadError) throw uploadError;
      }
      const payload = {
        id: remoteId, user_id: user.id,
        specialization_slug: specialtySlugs.get(local.specialty) || null,
        name: String(local.name || "مشروع دون اسم").slice(0, 120),
        description: String(local.description || "").slice(0, 12000),
        creation_mode: "professional", status: "active",
        workspace_state: {
          version: 1, notes: String(local.notes || ""),
          drawing_storage_path: drawingPath,
          local_project_id: String(local.id),
          local_updated_at: local.updatedAt || null
        },
        created_at: local.createdAt || new Date().toISOString(),
        updated_at: local.updatedAt || new Date().toISOString()
      };
      const { error: projectError } = await supabase.from("lova_projects").upsert(payload, { onConflict: "id" });
      if (projectError) throw projectError;
      if (drawingPath) {
        const { error: fileError } = await supabase.from("lova_project_files").upsert({
          project_id: remoteId, user_id: user.id, storage_path: drawingPath,
          file_name: "drawing.png", content_type: "image/png", size_bytes: drawingSize
        }, { onConflict: "storage_path" });
        if (fileError) throw fileError;
      }
      await LOVAStorage.saveProject({ ...local, remoteId });
      completed++;
      status("تمت مزامنة " + completed + " من " + projects.length + " مشروعاً…");
    }
    status("اكتملت مزامنة " + completed + " مشروعاً. النسخ المحلية ما زالت محفوظة.");
  } catch (error) {
    status("توقفت المزامنة بعد " + completed + " مشروعاً. لم تُحذف النسخ المحلية. السبب: " + (error.message || "خطأ غير معروف"));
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
