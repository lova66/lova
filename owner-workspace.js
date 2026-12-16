import { createClient } from "./vendor/supabase.js";
const SUPABASE_URL="https://leagipruoiurxmmfjnli.supabase.co";
const SUPABASE_KEY="sb_publishable_M0-tdWe6Th1PTwKafueZIw_5DIZBBs";
const API="https://leagipruoiurxmmfjnli.supabase.co/functions/v1/lova-api";
const supabase=createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
const $=id=>document.getElementById(id);
const catalog=[
["architecture","العمارة والتصميم المعماري"],["interior-design","التصميم الداخلي والديكور"],["civil-structural","الهندسة المدنية والإنشائية"],["landscape","تنسيق الحدائق والمناظر الطبيعية"],["graphic-design","التصميم الجرافيكي"],["brand-identity","الشعارات والهوية البصرية"],["software-development","البرمجة وتطوير البرمجيات"],["agriculture","الزراعة والعلوم الزراعية"],["health-sciences","العلوم الصحية والطبية"],["natural-sciences","العلوم الطبيعية والمخبرية"],["mechanical-engineering","الهندسة الميكانيكية"],["electrical-electronics","الهندسة الكهربائية والإلكترونية"],["industrial-engineering","الهندسة الصناعية"],["environment-energy","البيئة والطاقة المتجددة"],["product-design","التصميم الصناعي وتصميم المنتجات"],["fashion-design","الأزياء وتصميم الملابس"],["photography","التصوير الفوتوغرافي"],["arts-drawing","الفنون والرسم"],["film-production","السينما والإنتاج المرئي"],["education","التعليم والتصميم التعليمي"],["game-development","تطوير الألعاب"],["business-marketing","إدارة الأعمال والتسويق"],["transport-automotive","النقل والسيارات"],["geography-urban-planning","الجغرافيا والتخطيط الحضري"]];
const KEY="lova.owner.workspace.settings";
const settings=(()=>{try{return JSON.parse(localStorage.getItem(KEY)||"{}")}catch{return {}}})();
const select=$("ownerDefaultSpecialty");
if(select){select.replaceChildren(...catalog.map(([slug,name])=>new Option(name,slug)));select.value=settings.defaultSpecialty||"architecture";}
if($("ownerDefaultGrid"))$("ownerDefaultGrid").checked=settings.gridOn!==false;
if($("ownerDefaultMode"))$("ownerDefaultMode").value=settings.defaultMode||"last";
function saveSettings(){
 const next={defaultSpecialty:select?.value||"architecture",gridOn:$("ownerDefaultGrid")?.checked!==false,defaultMode:$("ownerDefaultMode")?.value||"last"};
 localStorage.setItem(KEY,JSON.stringify(next));
 const note=$("ownerWorkspaceSettingsStatus");if(note)note.textContent="حُفظت إعدادات المعاينة على هذا الجهاز.";
}
$("saveOwnerWorkspaceSettings")?.addEventListener("click",saveSettings);
$("openOwnerWorkspace")?.addEventListener("click",()=>{saveSettings();location.href="./workspace.html?owner=1&new=1&specialty="+encodeURIComponent(select?.value||"architecture")});
