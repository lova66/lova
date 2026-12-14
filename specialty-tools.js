import { listSpecializations, listTools } from "./catalog-service.mjs";

const $ = (id) => document.getElementById(id);
const select = $("specialtyToolsSelect");
const search = $("specialtyToolsSearch");
const access = $("specialtyAccessFilter");
const grid = $("specialtyToolsGrid");
const count = $("specialtyToolsCount");
const status = $("specialtyToolsStatus");
let specialties = [];
let tools = [];
let selectedSlug = "";

function setStatus(message) { if (status) status.textContent = message; }

function matchProjectSpecialty() {
  const project = window.LOVA_CURRENT_PROJECT;
  if (!project?.specialty) return;
  const found = specialties.find((item) =>
    item.name_ar === project.specialty || item.name_en === project.specialty ||
    item.slug === project.specialty
  );
  if (found) selectedSlug = found.slug;
}

function render() {
  if (!grid || !select) return;
  const term = (search?.value || "").trim().toLocaleLowerCase();
  const accessType = access?.value || "all";
  const visible = tools.filter((tool) => {
    if (tool.specialization_slug !== selectedSlug) return false;
    if (accessType !== "all" && tool.access_type !== accessType) return false;
    if (term && ![tool.name_ar, tool.name_en, tool.description_ar, tool.platform]
      .some((value) => String(value || "").toLocaleLowerCase().includes(term))) return false;
    return true;
  });
  grid.replaceChildren();
  for (const tool of visible) {
    const card = document.createElement("article");
    card.className = "specialty-tool-card";
    const title = document.createElement("h3");
    title.textContent = tool.name_ar || tool.name_en || "أداة";
    const description = document.createElement("p");
    description.textContent = tool.description_ar || "لا يوجد وصف إضافي.";
    const meta = document.createElement("div");
    meta.className = "specialty-tool-meta";
    const type = document.createElement("span");
    type.textContent = tool.access_type === "embedded" ? "مدمجة داخل LOVA"
      : tool.access_type === "web_app" ? "تطبيق ويب خارجي" : "موقع رسمي خارجي";
    meta.append(type);
    if (tool.is_free) { const free = document.createElement("span"); free.textContent = "مسجلة كمجانية"; meta.append(free); }
    if (tool.is_open_source) { const open = document.createElement("span"); open.textContent = "مفتوحة المصدر حسب الكتالوج"; meta.append(open); }
    if (tool.platform) { const platform = document.createElement("span"); platform.textContent = tool.platform; meta.append(platform); }
    card.append(title, description, meta);
    if (tool.official_url) {
      const link = document.createElement("a");
      link.href = tool.official_url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = tool.access_type === "embedded" ? "فتح المحرر" : "فتح المصدر الرسمي";
      card.append(link);
    } else {
      const missing = document.createElement("p");
      missing.textContent = "لم يُسجّل رابط رسمي صالح لهذه الأداة.";
      card.append(missing);
    }
    grid.append(card);
  }
  count.textContent = visible.length + " أداة ظاهرة";
  const specialty = specialties.find((item) => item.slug === selectedSlug);
  setStatus(specialty ? specialty.name_ar + ": " + visible.length + " من " +
    tools.filter((tool) => tool.specialization_slug === selectedSlug).length + " أداة في الكتالوج."
    : "اختر تخصصاً لعرض أدواته.");
}

async function init() {
  if (!select || !grid) return;
  try {
    [specialties, tools] = await Promise.all([listSpecializations(), listTools({ limit: 500 })]);
    select.replaceChildren();
    for (const specialty of specialties) {
      const option = document.createElement("option");
      option.value = specialty.slug;
      option.textContent = specialty.name_ar + " — " + specialty.name_en;
      select.append(option);
    }
    matchProjectSpecialty();
    if (!selectedSlug && specialties[0]) selectedSlug = specialties[0].slug;
    select.value = selectedSlug;
    select.addEventListener("change", () => { selectedSlug = select.value; render(); });
    search?.addEventListener("input", render);
    access?.addEventListener("change", render);
    render();
  } catch (error) {
    count.textContent = "تعذر تحميل الكتالوج";
    setStatus("تعذر الاتصال بكتالوج التخصصات: " + (error?.message || "خطأ غير معروف") +
      ". تحقق من الاتصال ثم أعد فتح هذه اللوحة.");
  }
}

init();
window.addEventListener("lova:project-ready", matchProjectSpecialty);
