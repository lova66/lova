import { listSpecializations } from "./catalog-service.mjs";

const $ = (id) => document.getElementById(id);
const select = $("specialtyToolsSelect");
const search = $("specialtyToolsSearch");
const access = $("specialtyAccessFilter");
const grid = $("specialtyToolsGrid");
const count = $("specialtyToolsCount");
const status = $("specialtyToolsStatus");
const programSelect = $("integratedProgramSelect");
const programCount = $("integratedProgramCount");
const programPanel = $("integratedProgramPanel");
const programName = $("integratedProgramName");
const programDescription = $("integratedProgramDescription");
const programTools = $("integratedProgramTools");
let specialties = [];
let selectedSlug = "";

// Only capabilities already implemented inside LOVA are listed here.
// No external destination, iframe, or unverified integration is exposed.
const embeddedEditors = [
  { id:"draw", name:"محرر الرسم والأشكال", description:"رسم حر وأشكال هندسية ونصوص مع تراجع وإعادة وحفظ محلي وتصدير PNG.", mode:"draw", tools:["قلم حر","ممحاة","خط مستقيم","مستطيل وبيضاوي","إضافة نص","تراجع وإعادة","تصدير PNG"], specialties:["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"] },
  { id:"plan", name:"محرر المخططات والقياسات 2D", description:"رسم الجدران والغرف والأبواب والنوافذ والقياسات التقريبية مع الشبكة والمحاذاة.", mode:"plan", tools:["جدار","باب","نافذة","غرفة","قياس بالمتر","مقياس الرسم","شبكة ومحاذاة"], specialties:["architecture","interior-design","civil-structural","landscape","agriculture","mechanical-engineering","industrial-engineering","product-design","transport-automotive","geography-urban-planning"] },
  { id:"diagram", name:"محرر المخططات الانسيابية", description:"إنشاء صناديق وعقد دائرية وأسهم لتمثيل التدفقات والأنظمة والأفكار.", mode:"diagram", tools:["صندوق","عقدة دائرية","سهم رابط","تسمية العناصر","حفظ ضمن المشروع"], specialties:["software-development","agriculture","electrical-electronics","industrial-engineering","natural-sciences","health-sciences","education","business-marketing","environment-energy","game-development","transport-automotive"] },
  { id:"image", name:"محرر الصور", description:"استيراد صورة وتعديل خصائصها الأساسية واقتصاصها داخل المشروع.", mode:"image", tools:["استيراد صورة","السطوع","التباين","التشبّع","تدوير","عكس أفقي","اقتصاص","استعادة الأصل"], specialties:["graphic-design","brand-identity","photography","arts-drawing","fashion-design","film-production","education","business-marketing"] },
  { id:"decor", name:"محرر الديكور والتكوين 2D", description:"تكوين غرف وعناصر أثاث وخامات قابلة للتحريك والتغيير وتعديل الطبقات.", mode:"decor", tools:["جدران وأبواب ونوافذ","سجاد وموكيت","أرائك وأسرّة","طاولات وكراسٍ وخزائن","نباتات ومصابيح","خامات وألوان","تحريك وتدوير وتحجيم","طبقات ونسخ وحذف"], specialties:["architecture","interior-design","landscape","product-design","fashion-design"] },
  { id:"decor3d", name:"استوديو النمذجة ثلاثية الأبعاد", description:"مشهد ثلاثي الأبعاد داخل LOVA مع مجسمات قابلة للتحويل واستيراد وتصدير GLB.", mode:"decor3d", tools:["مكتبة مجسمات GLB","إضافة أثاث ثلاثي الأبعاد","تحريك","دوران","تحجيم","تغيير اللون","استيراد GLB","رفع صورة خامة","تصدير المشهد GLB"], specialties:["architecture","interior-design","civil-structural","mechanical-engineering","product-design","fashion-design","film-production","game-development","transport-automotive","landscape"] }
];

function setStatus(message) { if (status) status.textContent = message; }

function getSpecialtyEditors() {
  return embeddedEditors.filter(editor => editor.specialties.includes(selectedSlug));
}

function showSelectedProgram() {
  const editor = embeddedEditors.find(item => item.id === programSelect?.value);
  if (!editor) { if (programPanel) programPanel.hidden = true; return; }
  if (programPanel) programPanel.hidden = false;
  if (programName) programName.textContent = editor.name;
  if (programDescription) programDescription.textContent = editor.description;
  if (programTools) programTools.textContent = "أدوات هذا المحرر: " + editor.tools.join(" • ");
  const modeButton = document.querySelector('.workspace-mode[data-mode="' + editor.mode + '"]');
  if (modeButton) modeButton.click();
}

function populateProgramSwitcher() {
  if (!programSelect) return;
  const previous = programSelect.value;
  programSelect.replaceChildren();
  const placeholder = document.createElement("option");
  placeholder.value = "";
  placeholder.textContent = "اختر محرراً مدمجاً في LOVA";
  programSelect.append(placeholder);
  const editors = getSpecialtyEditors();
  for (const editor of editors) {
    const option = document.createElement("option");
    option.value = editor.id;
    option.textContent = editor.name;
    programSelect.append(option);
  }
  if (programCount) programCount.textContent = editors.length + " محررات مدمجة لهذا التخصص";
  if (editors.some(editor => editor.id === previous)) programSelect.value = previous;
  else {
    programSelect.value = "";
    if (programPanel) programPanel.hidden = true;
  }
}

function createEditorCard(editor) {
  const card = document.createElement("article");
  card.className = "specialty-tool-card specialty-tool-card-embedded";
  const title = document.createElement("h3"); title.textContent = editor.name;
  const description = document.createElement("p"); description.textContent = editor.description;
  const meta = document.createElement("div"); meta.className = "specialty-tool-meta";
  const badge = document.createElement("span"); badge.textContent = "يعمل داخل LOVA"; meta.append(badge);
  const tools = document.createElement("p"); tools.textContent = "الأدوات: " + editor.tools.join("، ");
  const action = document.createElement("button"); action.type = "button"; action.className = "specialty-tool-open";
  action.textContent = "تشغيل المحرر في مساحة العمل";
  action.addEventListener("click", () => {
    if (programSelect) programSelect.value = editor.id;
    showSelectedProgram();
  });
  card.append(title, description, meta, tools, action);
  return card;
}

function render() {
  if (!grid || !select) return;
  const term = (search?.value || "").trim().toLocaleLowerCase();
  const editors = getSpecialtyEditors().filter(editor =>
    !term || [editor.name, editor.description, ...editor.tools].some(value => value.toLocaleLowerCase().includes(term))
  );
  grid.replaceChildren();
  const group = document.createElement("section"); group.className = "specialty-tool-group";
  const heading = document.createElement("h3"); heading.className = "specialty-tool-group-title";
  heading.textContent = "المحررات والأدوات المدمجة فعلياً في LOVA";
  const cards = document.createElement("div"); cards.className = "specialty-tool-group-grid";
  editors.forEach(editor => cards.append(createEditorCard(editor)));
  group.append(heading, cards); grid.append(group);
  count.textContent = editors.length + " محررات مدمجة";
  setStatus("كل عنصر ظاهر هنا يفتح أدواته داخل مساحة العمل. لا توجد روابط تشغيل خارجية في هذه المكتبة.");
  if (!editors.length) {
    const empty = document.createElement("p"); empty.className = "specialty-tools-empty";
    empty.textContent = "لا يوجد محرر مدمج مسجل لهذا التخصص حالياً.";
    grid.append(empty);
  }
}

async function init() {
  if (!select || !grid) return;
  try {
    specialties = await listSpecializations();
    select.replaceChildren();
    for (const specialty of specialties) {
      const option = document.createElement("option");
      option.value = specialty.slug;
      option.textContent = specialty.name_ar + " — " + specialty.name_en;
      select.append(option);
    }
    const project = window.LOVA_CURRENT_PROJECT;
    const projectSpecialty = project?.specialty;
    const matched = specialties.find(item => item.slug === projectSpecialty || item.name_ar === projectSpecialty || item.name_en === projectSpecialty);
    selectedSlug = matched?.slug || specialties[0]?.slug || "";
    select.value = selectedSlug;
    select.addEventListener("change", () => {
      selectedSlug = select.value;
      populateProgramSwitcher();
      render();
    });
    search?.addEventListener("input", render);
    programSelect?.addEventListener("change", showSelectedProgram);
    populateProgramSwitcher();
    render();
  } catch (error) {
    count.textContent = "تعذر تحميل التخصصات";
    setStatus("تعذر تحميل قائمة التخصصات: " + (error?.message || "خطأ غير معروف"));
  }
}
init();
window.addEventListener("lova:project-ready", () => {
  const project = window.LOVA_CURRENT_PROJECT;
  const matched = specialties.find(item => item.slug === project?.specialty || item.name_ar === project?.specialty || item.name_en === project?.specialty);
  if (matched && select) {
    selectedSlug = matched.slug;
    select.value = selectedSlug;
    populateProgramSwitcher();
    render();
  }
});
