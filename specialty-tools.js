import { createDraftingDocument, updateDraftingSheet, updateDraftingGridSpacing, calculateDraftingEntityMetrics, parseDraftingPath, insertDraftingPathPoint, removeDraftingPathPoint, addDraftingEntity, removeDraftingEntity, addDraftingLayer, removeDraftingLayer, updateDraftingLayer,reorderDraftingLayer, translateDraftingEntity, updateDraftingEntity, findDraftingSnapPoint, resizeDraftingEntity, associateDraftingDimension, constrainDraftingPoint, rotateDraftingEntity, scaleDraftingEntity, mirrorDraftingEntity, duplicateDraftingEntity, offsetDraftingLine, trimDraftingLine, extendDraftingLine, chamferDraftingLines, filletDraftingLines, arrayDraftingEntity, insertDraftingComponent, exportDraftingDxf, importDraftingDxf, validateDraftingDocument } from "./drafting-engine.mjs";
import { calculateSimplySupportedBeam, calculateConcreteVolume, calculateRebarMass, calculateFootingBearingPressure, calculateColumnAxialStress, calculateEarthworkAverageEndArea, calculateSurveyCoordinate, calculateRoadCircularCurve } from "./civil-engine.mjs";
import { calculateGearDrive, calculateShaftTorsion, calculateHelicalSpring, calculateMotorPower } from "./mechanical-engine.mjs";
import { calculateOhmsLaw, calculateResistorNetwork, calculateLedResistor, calculateRcTimeConstant, calculateSinglePhaseAcPower } from "./electrical-engine.mjs";
import { createArchitectureModel, addArchitectureElement, updateArchitectureElement, removeArchitectureElement, validateArchitectureModel, addArchitectureLevel, updateArchitectureLevel, removeArchitectureLevel, duplicateArchitectureElement, calculateArchitectureSummary, migrateArchitectureLayers, updateArchitectureLayer, updateArchitectureSite, addArchitectureAxis, removeArchitectureAxis, calculateWallOpeningSegments, calculateArchitectureWallElevationPanels, snapArchitectureOpeningToWall, selectArchitectureFacadeElements, selectArchitectureSectionElements, ARCHITECTURE_DEFAULT_HEIGHTS } from "./architecture-engine.mjs";
import { createInteriorModel, addInteriorObject, addInteriorKitchenRun, addInteriorBathroomSet, addInteriorRug, addInteriorLight, updateInteriorItem, updateInteriorRoom, buildInteriorIsometricScene, configureInteriorCeilingLayout, configureInteriorFloorLayout, calculateInteriorFlooringTakeoff, calculateInteriorRugTakeoff, calculateInteriorLightingPlan, calculateInteriorAreas, calculateInteriorEstimate, updateInteriorEstimateRates, migrateInteriorModel, validateInteriorModel, interiorItemFitsRoom, createInteriorHistory, analyzeInteriorClearances } from "./interior-engine.mjs";
import { calculateArchitectureOpeningSchedule, calculateArchitectureRoomFinishSchedule, calculateArchitectureStructuralSchedule, calculateArchitectureBimElementSchedule, analyzeArchitectureModel } from "./architecture-schedules.mjs";
import { calculateArchitectureRoofFaces } from "./architecture-roofs.mjs";
import { calculateSolarPosition } from "./architecture-environment.mjs";
import { createArchitectureSolid, createArchitectureWallSolidWithOpenings, moveArchitectureSolidVertex, translateArchitectureSolid, calculateArchitectureSolidMetrics, validateArchitectureSolid, calculateArchitectureFaceLighting } from "./architecture-mesh.mjs";
import { createArchitectureSheetSvg } from "./architecture-sheets.mjs";
import { createBrandIdentity, updateBrandIdentity, validateBrandIdentity, createBrandBoardSvg, createBrandCss, calculateBrandContrast } from "./brand-identity-engine.mjs";
import { createPhotoProject, createPhotoHistory, validatePhotoSettings, calculatePhotoCropRect, applyPhotoAdjustments } from "./photo-engine.mjs";
import { calculatePlantPopulation, calculateIrrigationVolume, calculateFertilizerRequirement, calculateSeedRate } from "./agriculture-engine.mjs";
import { addArchitectureBimRelationship, removeArchitectureBimRelationship, validateArchitectureBimRelationships, calculateArchitectureBimGraph } from "./architecture-bim.mjs";
import { createModelMakingDocument, addModelPart, createModelCutList, summarizeModelMaterials, layoutModelCutSheet } from "./model-making-engine.mjs";
import { createSiteLandscapeDocument, validateSiteLandscapeDocument, addSiteFeature, updateSiteFeature, removeSiteFeature, calculateSiteLandscapeSummary, calculatePlantingLayout, calculateSurfaceRunoff, createSiteLandscapeSvg } from "./architecture-site-engine.mjs";
const $ = id => document.getElementById(id);
const select=$("specialtyToolsSelect"), search=$("specialtyToolsSearch"), grid=$("specialtyToolsGrid"), count=$("specialtyToolsCount"), status=$("specialtyToolsStatus");
const viewOne=$("specialtyViewOne"),viewAll=$("specialtyViewAll");
const stage=$("integratedEditorStage");
let specialties=[], selectedSlug="", specialtyView="one", activeEditorId="", currentProject=null, saveTimer=null, blockWorkspace=null, renderToken=0;
const all=["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","fashion-design","photography","arts-drawing","film-production","education","game-development","business-marketing","transport-automotive","geography-urban-planning"];
const fallbackSpecialties=[
 ["architecture","الهندسة المعمارية","Architecture"],["interior-design","التصميم الداخلي والديكور","Interior Design"],["civil-structural","الهندسة المدنية والإنشائية","Civil & Structural"],["landscape","الحدائق والمناظر الطبيعية","Landscape"],["graphic-design","التصميم الجرافيكي","Graphic Design"],["brand-identity","الشعارات والهوية البصرية","Brand Identity"],["software-development","البرمجة وتطوير التطبيقات","Software Development"],["agriculture","الزراعة","Agriculture"],["health-sciences","الطب والعلوم الصحية","Health Sciences"],["natural-sciences","العلوم الطبيعية والكيمياء والفيزياء","Natural Sciences"],["mechanical-engineering","الهندسة الميكانيكية","Mechanical Engineering"],["electrical-electronics","الهندسة الكهربائية والإلكترونية","Electrical & Electronics"],["industrial-engineering","الهندسة الصناعية","Industrial Engineering"],["environment-energy","البيئة والطاقة","Environment & Energy"],["product-design","التصميم الصناعي والمنتجات","Product Design"],["fashion-design","الأزياء","Fashion Design"],["photography","التصوير الفوتوغرافي","Photography"],["arts-drawing","الفنون والرسم","Arts & Drawing"],["film-production","السينما والإنتاج المرئي","Film Production"],["education","التعليم والتصميم التعليمي","Education"],["game-development","تطوير الألعاب","Game Development"],["business-marketing","الأعمال والتسويق","Business & Marketing"],["transport-automotive","النقل والسيارات","Transport & Automotive"],["geography-urban-planning","الجغرافيا والتخطيط الحضري","Geography & Urban Planning"]
].map(([slug,name_ar,name_en],sort_order)=>({slug,name_ar,name_en,sort_order}));
const technical=["architecture","interior-design","civil-structural","landscape","agriculture","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","product-design","transport-automotive","geography-urban-planning"];
const visual=["graphic-design","brand-identity","interior-design","fashion-design","photography","arts-drawing","film-production","education","business-marketing","product-design","game-development"];
const dataFields=["agriculture","health-sciences","natural-sciences","industrial-engineering","environment-energy","education","business-marketing","geography-urban-planning","transport-automotive","civil-structural"];
const codeFields=["software-development","game-development","electrical-electronics","industrial-engineering","education","business-marketing"];

const legacySpecialtyAliases=new Map([
 ["الهندسة المعمارية","architecture"],["التصميم الداخلي والديكور","interior-design"],["الهندسة المدنية والإنشائية","civil-structural"],
 ["الحدائق والمناظر الطبيعية","landscape"],["التصميم الجرافيكي","graphic-design"],["الشعارات والهوية البصرية","brand-identity"],
 ["البرمجة وتطوير التطبيقات","software-development"],["الزراعة","agriculture"],["الطب والعلوم الصحية","health-sciences"],
 ["العلوم الطبيعية والكيمياء والفيزياء","natural-sciences"],["الهندسة الميكانيكية","mechanical-engineering"],["الهندسة الكهربائية والإلكترونية","electrical-electronics"],
 ["الهندسة الصناعية","industrial-engineering"],["البيئة والطاقة","environment-energy"],["التصميم الصناعي والمنتجات","product-design"],
 ["الأزياء","fashion-design"],["التصوير الفوتوغرافي","photography"],["الفنون والرسم","arts-drawing"],
 ["السينما والإنتاج المرئي","film-production"],["التعليم والتصميم التعليمي","education"],["تطوير الألعاب","game-development"],
 ["الأعمال والتسويق","business-marketing"],["النقل والسيارات","transport-automotive"],["الجغرافيا والتخطيط الحضري","geography-urban-planning"]
]);
function projectSpecialtySlug(project){
 const value=project?.specialtySlug||project?.specialty||"";
 return all.includes(value)?value:(legacySpecialtyAliases.get(value)||"");
}
const editors=[
{id:"draw",name:"محرر الرسم والأشكال",description:"رسم حر وأشكال هندسية ونصوص مع تراجع وإعادة وحفظ محلي وتصدير PNG.",mode:"draw",tools:["قلم","ممحاة","خط","مستطيل وبيضاوي","نص","تراجع وإعادة","تصدير PNG"],specialties:all},
{id:"plan",name:"محرر المخططات والقياسات 2D",description:"رسم الجدران والغرف والأبواب والنوافذ والقياسات التقريبية.",mode:"plan",tools:["جدار","باب","نافذة","غرفة","قياس بالمتر","مقياس الرسم","شبكة"],specialties:technical},
{id:"drafting",name:"LOVA Drafting Studio",description:"لوحة رسم معماري احترافية بمقياس ورقي، وأدوات قلم وخطوط وأشكال وأبعاد وتسميات وطبقات قابلة للتحرير.",mode:"specialty",kind:"drafting",tools:["قلم حر","خطوط إنشائية","مستطيل وبيضاوي","أبعاد خطية","تسميات","طبقات مستقلة","مقياس ورقي","تصدير SVG وJSON"],specialties:["architecture"]},
{id:"architecture",name:"LOVA Architecture Studio",description:"استوديو معماري ثنائي الأبعاد بمقياس متري: طوابق وعناصر إنشائية وفتحات ومساحات وخصائص وتصدير.",mode:"specialty",kind:"architecture",tools:["مخطط طابق","إدارة مستوى الطابق","جدران وغرف","أبواب ونوافذ","أعمدة","شبكة مترية","تحديد وتحريك","خصائص وأبعاد","حساب المساحات","تصدير SVG وJSON"],specialties:["architecture"]},
{id:"bim",name:"LOVA BIM Studio",description:"استوديو مستقل لإدارة علاقات عناصر النموذج المعماري والتحقق منها وعرض شبكة BIM وجداول العناصر.",mode:"specialty",kind:"bim",tools:["ربط العناصر","العلاقات الإنشائية","احتواء العناصر في الغرف","التحقق من العلاقات","شبكة BIM","جدول العناصر CSV","تصدير JSON"],specialties:["architecture"]},
{id:"quantities",name:"LOVA Quantities & Schedules Studio",description:"استوديو حصر كميات معماري وجداول الأبواب والنوافذ والتشطيبات والعناصر الإنشائية وعلاقات BIM، مع تصدير CSV وفحص النموذج.",mode:"specialty",kind:"quantities",tools:["جدول الأبواب والنوافذ","حصر مساحات التشطيبات","كميات العناصر الإنشائية","جدول علاقات BIM","ملخص كميات حسب الطابق","فحص جودة النموذج","تصدير CSV"],specialties:["architecture"]},
{id:"render",name:"LOVA Rendering Studio",description:"استوديو إظهار معماري متجهي يقرأ عناصر المشروع ويعرض المجسمات والأسقف مع كاميرا وإضاءة ومواد قابلة للضبط وتصدير SVG.",mode:"specialty",kind:"render",tools:["عرض المجسمات المعمارية","إعدادات الكاميرا","إضاءة اتجاهية ومحيطية","مواد معمارية","اختيار مستوى العرض","تصدير SVG"],specialties:["architecture"]},
{id:"sheets",name:"LOVA Sheets & Documentation Studio",description:"استوديو مستقل لتجهيز لوحات المشروع المعماري بمقاسات ورقية ومقياس رسم وواجهات ومسقط وبيانات عنوان وتصدير SVG.",mode:"specialty",kind:"sheets",tools:["لوحات A0–A3","أفقي وعمودي","مقياس رسم","مسقط وواجهات","مستوى القطع","بيانات اللوحة","معاينة وتصدير SVG"],specialties:["architecture"]},
{id:"environment",name:"LOVA Environmental Analysis Studio",description:"دراسة شمسية معمارية أولية تحسب موضع الشمس واتجاهها وارتفاعها وطول الظل وفق الموقع والتاريخ والوقت وارتفاع العنصر.",mode:"specialty",kind:"environment",tools:["خط العرض والطول","التاريخ والوقت","ارتفاع الشمس واتجاهها","اتجاه الظل وطوله","حفظ إعدادات الدراسة","تصدير تقرير JSON"],specialties:["architecture"]},
{id:"site",name:"LOVA Site & Landscape Studio",description:"استوديو تخطيط الموقع العام والمناظر الطبيعية: المباني والمساحات الخضراء والأشجار والمسارات والرصف والمياه والمواقف وتصريف الأمطار وتوزيع النباتات.",mode:"specialty",kind:"site",tools:["حدود الموقع والشمال","مبانٍ ومساحات خضراء","أحواض زراعة وأشجار","مسارات ورصف ومياه","مواقف وتصريف","شبكة توزيع النباتات","تقدير جريان مياه الأمطار","معاينة وتصدير SVG وJSON وCSV"],specialties:["architecture"]},
{id:"model3d",name:"LOVA 3D Modeling Studio",description:"استوديو مستقل لتحرير شبكات المجسمات المعمارية: الرؤوس والأوجه والتحويلات والقياسات والتحقق والتصدير، مع مزامنة النموذج الأساسي.",mode:"specialty",kind:"model3d",tools:["إنشاء مجسمات العناصر","تحرير الرؤوس X/Y/Z","تحريك المجسم","قياس المساحة والحجم","فحص سلامة الشبكة","معاينة متجهية","تصدير شبكة JSON"],specialties:["architecture"]},
{id:"modelmaking",name:"LOVA Model Making Studio",description:"استوديو تصنيع المجسمات المعمارية مع أجزاء قابلة للتحرير ومقياس رسم ومواد وقوائم قص وتوزيع على ألواح.",mode:"specialty",kind:"modelmaking",tools:["إنشاء أجزاء المجسم","مقياس الرسم والوحدات","مواد وسماكات","قائمة قص محسوبة","توزيع على لوح قص","حصر المواد","تصدير بيانات التصنيع"],specialties:["architecture"]},
{id:"interior",name:"LOVA Interior Design Studio",description:"مساحة تصميم داخلي لتخطيط الغرفة والأثاث والتجهيزات والديكور والسجاد والموكيت والخامات والألوان وحساب المساحات.",mode:"specialty",kind:"interior",tools:["مقاسات الغرفة","أثاث وتجهيزات وديكور","سجاد وموكيت قابل للتعديل","نقوش وتكرار الخامة","ألوان وخامات","تحريك العناصر","خصائص وأبعاد","حساب المساحات","تصدير SVG وJSON"],specialties:["interior-design"]},
{id:"civil",name:"LOVA Civil & Structural Studio",description:"استوديو حسابات مدنية وإنشائية تعليمية للأحمال والكمرات والخرسانة والتسليح وضغط التربة والإجهاد المحوري.",mode:"specialty",kind:"civil",tools:["تحليل كمرة بسيطة","ردود الأفعال والقص والعزم","تقدير الهبوط المرن","حجوم الخرسانة","وزن حديد التسليح","ضغط تربة الأساسات","الإجهاد المحوري للأعمدة","تقرير حسابات JSON"],specialties:["civil-structural"]},
{id:"mechanical",name:"LOVA Mechanical Engineering Studio",description:"استوديو حسابات ميكانيكية تعليمية لنسب نقل التروس والتواء الأعمدة والنوابض الحلزونية وقدرة المحركات.",mode:"specialty",kind:"mechanical",tools:["نسبة نقل التروس","سرعة وعزم الخرج","إجهاد التواء العمود","زاوية الالتواء","ثابت النابض والانحراف","إجهاد قص النابض","قدرة المحرك","تقرير حسابات JSON"],specialties:["mechanical-engineering"]},
{id:"electrical",name:"LOVA Electrical & Electronics Studio",description:"استوديو حسابات كهربائية وإلكترونية تعليمية لقانون أوم وشبكات المقاومات ومقاومة LED ودوائر RC والقدرة أحادية الطور.",mode:"specialty",kind:"electrical",tools:["قانون أوم والقدرة","مقاومات توالي وتوازي","مقاومة LED المناسبة","ثابت الزمن RC","القدرة الفعالة والظاهرية والمتفاعلة","تقرير حسابات JSON"],specialties:["electrical-electronics"]},
{id:"graphic",name:"LOVA Graphic Design Studio",description:"استوديو تصميم جرافيكي متجهي لإنشاء الأشكال والخطوط والمسارات والنصوص وتحريكها وتنسيق ألوانها وتصدير SVG وPNG.",mode:"specialty",kind:"graphic",tools:["تحديد وتحريك","مستطيل وبيضاوي","خط ومثلث","رسم حر بالمسارات","نص وخطوط","لون التعبئة والحدود","سماكة الخط","نسخ وترتيب العناصر","تصدير SVG وPNG"],specialties:["graphic-design"]},
{id:"brand",name:"LOVA Brand Identity Studio",description:"استوديو مستقل لبناء نظام هوية بصرية: شعار نصي/رمزي، لوحة ألوان، خط، تخطيطات أفقية وعمودية، وتصدير SVG وCSS وJSON.",mode:"specialty",kind:"brand",tools:["اسم العلامة والشعار النصي","رمز هندسي قابل للتغيير","تخطيط أفقي وعمودي","ألوان رئيسية وثانوية","اختيار الخط","لوحة عرض الهوية","تصدير SVG وCSS وJSON"],specialties:["brand-identity"]},
{id:"photo",name:"LOVA Photography Studio",description:"استوديو تحرير صور محلي داخل المنصة: استيراد صورة، قص بنسبة محددة، تعريض وسطوع وتباين وتشبع وحرارة لونية، تدوير وعكس وتصدير PNG.",mode:"specialty",kind:"photo",tools:["استيراد صورة محلياً","قص بنسبة أبعاد","تعريض وسطوع","تباين وتشبع","حرارة لونية وصبغة","تدوير وعكس","معاينة مباشرة","تصدير PNG"],specialties:["photography"]},
{id:"agriculture",name:"LOVA Agriculture Studio",description:"استوديو حاسبات زراعية عملية لتعداد النباتات والري والتسميد ومعدل البذار مع تقرير حسابات.",mode:"specialty",kind:"agriculture",tools:["كثافة النباتات للهكتار","حساب حجم مياه الري","احتياج السماد النيتروجيني","معدل البذار المصحح","حفظ المدخلات","تصدير تقرير JSON"],specialties:["agriculture"]},
{id:"cad",name:"استوديو الرسم الهندسي CAD ثنائي الأبعاد",description:"رسم خطوط ومستطيلات ودوائر ونصوص هندسية على شبكة مع تحريك العناصر وتصدير SVG.",mode:"specialty",kind:"cad",tools:["شبكة رسم","خطوط","مستطيلات","دوائر","تسميات هندسية","تحريك العناصر","ألوان وسماكات خطوط","تصدير SVG"],specialties:["architecture","interior-design","civil-structural","mechanical-engineering","electrical-electronics","industrial-engineering","product-design","landscape","transport-automotive"]},
{id:"diagram",name:"محرر المخططات الانسيابية",description:"إنشاء صناديق وعقد دائرية وأسهم لتمثيل التدفقات والأنظمة.",mode:"diagram",tools:["صندوق","عقدة دائرية","سهم رابط","تسمية العناصر"],specialties:["software-development","agriculture","electrical-electronics","industrial-engineering","natural-sciences","health-sciences","education","business-marketing","environment-energy","game-development","transport-automotive"]},
{id:"image",name:"محرر الصور",description:"استيراد صورة وتعديل خصائصها الأساسية واقتصاصها.",mode:"image",tools:["استيراد صورة","سطوع","تباين","تشبّع","تدوير","عكس","اقتصاص"],specialties:visual},
{id:"decor",name:"محرر الديكور والتكوين 2D",description:"تكوين غرف وأثاث وخامات قابلة للتحريك والتغيير.",mode:"decor",tools:["جدران وأبواب","سجاد وموكيت","أرائك وأسرّة","طاولات وكراسٍ","خامات وألوان","طبقات"],specialties:["architecture","interior-design","landscape","product-design","fashion-design"]},
{id:"decor3d",name:"استوديو النمذجة ثلاثية الأبعاد",description:"مشهد ثلاثي الأبعاد مع مجسمات قابلة للتحويل واستيراد وتصدير GLB.",mode:"decor3d",tools:["مجسمات GLB","تحريك ودوران وتحجيم","تغيير اللون","استيراد GLB","صورة خامة","تصدير GLB"],specialties:["architecture","interior-design","civil-structural","mechanical-engineering","product-design","fashion-design","film-production","game-development","transport-automotive","landscape"]},
{id:"code",name:"استوديو البرمجة والمعاينة",description:"كتابة HTML وCSS وJavaScript ومعاينة النتيجة داخل LOVA وتنزيل ملفات المصدر.",mode:"specialty",kind:"code",tools:["HTML","CSS","JavaScript","معاينة معزولة","تنزيل المصدر"],specialties:codeFields},
{id:"blocks",name:"استوديو البرمجة المرئية بالكتل",description:"برمجة مرئية بالسحب والإفلات، تحويل الكتل إلى JavaScript، تشغيل معاينة معزولة، وحفظ مساحة Blockly داخل المشروع.",mode:"specialty",kind:"blocks",tools:["كتل منطقية وحسابية","الشروط والحلقات","المتغيرات والدوال","توليد JavaScript","تشغيل آمن داخل معاينة معزولة","حفظ مساحة الكتل"],specialties:["software-development","game-development","education"]},
{id:"mermaid",name:"استوديو المخططات التقنية والمرئية",description:"إنشاء مخططات انسيابية وتسلسلية وخرائط ذهنية ومخططات قواعد البيانات من نص قابل للتحرير، مع معاينة وتصدير SVG داخل مساحة LOVA.",mode:"specialty",kind:"mermaid",tools:["مخططات انسيابية","مخططات تسلسلية","خرائط ذهنية","مخططات ER","تحرير النص المصدر","معاينة SVG","تصدير SVG"],specialties:all},
{id:"python",name:"مختبر Python العلمي داخل المتصفح",description:"تشغيل Python عبر Pyodide داخل إطار معزول في المتصفح، مع محرر كود ومخرجات وتنزيل ملفات المصدر. لا يتطلب خادم Python دائم.",mode:"specialty",kind:"python",tools:["Python 3 عبر WebAssembly","تشغيل الأكواد داخل إطار معزول","مخرجات التنفيذ","حفظ الكود داخل المشروع","تنزيل ملفات .py"],specialties:["software-development","agriculture","health-sciences","natural-sciences","mechanical-engineering","electrical-electronics","industrial-engineering","environment-energy","education","business-marketing","geography-urban-planning","transport-automotive"]},
{id:"vector",name:"استوديو الرسوم المتجهة SVG",description:"إنشاء أشكال ونصوص متجهة قابلة للتعديل وتصدير SVG.",mode:"specialty",kind:"vector",tools:["مستطيل","دائرة","نص","لون","حذف","تصدير SVG"],specialties:visual},
{id:"data",name:"استوديو الجداول والبيانات",description:"جدول بيانات قابل للتحرير مع صفوف وأعمدة وحسابات وتصدير CSV.",mode:"specialty",kind:"data",tools:["خلايا قابلة للتحرير","إضافة صف وعمود","مجموع","متوسط","تصدير CSV"],specialties:dataFields},
{id:"calculator",name:"الحاسبة الهندسية والقياسية",description:"حساب المساحة والمحيط والحجم وتحويل الوحدات.",mode:"specialty",kind:"calculator",tools:["مساحة","محيط","حجم","تحويل وحدات"],specialties:technical},
{id:"references",name:"مكتبة المراجع والملفات البصرية",description:"اجمع صور الإلهام والمراجع البصرية داخل المشروع مع ملاحظات وتنزيل وحفظ محلي.",mode:"specialty",kind:"references",tools:["رفع صور مرجعية","معاينة الصور","إضافة ملاحظات","حذف مرجع","تنزيل الصورة","حفظ محلي"],specialties:["architecture","interior-design","civil-structural","landscape","graphic-design","brand-identity","product-design","fashion-design","photography","arts-drawing","film-production","education","business-marketing","game-development","transport-automotive"]},
{id:"tasks",name:"لوحة إدارة المهام والمراحل",description:"نظّم خطوات المشروع في لوحة مهام محلية مع حالات التنفيذ والأولويات والحفظ ضمن المشروع.",mode:"specialty",kind:"tasks",tools:["إضافة مهمة","تحديد الأولوية","حالات التنفيذ","إنجاز المهمة","حذف المهمة","حفظ محلي"],specialties:all},
{id:"document",name:"استوديو المستندات والتقارير",description:"كتابة وتنسيق المستندات والتقارير بصيغة Markdown مع معاينة مباشرة وتصدير HTML وملف Markdown.",mode:"specialty",kind:"document",tools:["محرر نصوص","عناوين وقوائم","تنسيق غامق","معاينة مباشرة","تصدير HTML وMarkdown"],specialties:all},
{id:"palette",name:"استوديو الهوية والألوان",description:"إنشاء لوحة ألوان للعلامة أو المشروع، تعديل الألوان وتسميتها وفحص تباينها وتصديرها كملف CSS أو JSON.",mode:"specialty",kind:"palette",tools:["ألوان قابلة للتعديل","تسمية الألوان","إضافة وحذف لون","فحص التباين","تصدير CSS وJSON"],specialties:["graphic-design","brand-identity","interior-design","fashion-design","photography","arts-drawing","film-production","business-marketing","product-design","education","game-development"]}
];
function setStatus(s){if(status)status.textContent=s}
function specialtyEditors(){return editors.filter(e=>e.specialties.includes(selectedSlug))}
function node(tag,attrs={},txt=""){const n=document.createElement(tag);Object.entries(attrs).forEach(([k,v])=>{if(k==="class")n.className=v;else n.setAttribute(k,v)});if(txt)n.textContent=txt;return n}
function btn(txt,fn){const b=node("button",{type:"button",class:"integrated-action"},txt);b.addEventListener("click",fn);return b}
function download(name,data,type){const u=URL.createObjectURL(new Blob([data],{type}));const a=node("a",{href:u,download:name});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function state(){if(!stage)return{};if(activeEditorId==="architecture")return{model:architectureModel};if(activeEditorId==="bim")return{model:architectureModel};if(activeEditorId==="quantities")return{model:architectureModel,levelId:$("quantitiesLevel")?.value||"all"};if(activeEditorId==="render")return{model:architectureModel,camera:{azimuth:$("renderCameraAzimuth")?.value||"35",elevation:$("renderCameraElevation")?.value||"35",sunAzimuth:$("renderSunAzimuth")?.value||"315",sunElevation:$("renderSunElevation")?.value||"35",ambient:$("renderAmbient")?.value||"0.38",levelId:$("renderLevel")?.value||"all"}};if(activeEditorId==="environment")return{settings:{latitude:$("#environmentLatitude")?.value||"33.5",longitude:$("#environmentLongitude")?.value||"36.3",dateTime:$("#environmentDateTime")?.value||"",objectHeight:$("#environmentHeight")?.value||"3"}};if(activeEditorId==="sheets")return{model:architectureModel,settings:{format:$("sheetFormat")?.value||"A3",orientation:$("sheetOrientation")?.value||"landscape",margin:$("sheetMargin")?.value||"12",scale:$("sheetScale")?.value||"100",levelId:$("sheetLevel")?.value||"",sectionHeight:$("sheetSectionHeight")?.value||"1.2",title:$("sheetTitle")?.value||"لوحة معمارية",projectName:$("sheetProjectName")?.value||currentProject?.name||"مشروع LOVA",drawingNumber:$("sheetDrawingNumber")?.value||"A-001",designer:$("sheetDesigner")?.value||""}};if(activeEditorId==="model3d")return{model:architectureModel,mesh:{elementId:$("model3dElement")?.value||"",vertexId:$("model3dVertex")?.value||"0"}};if(activeEditorId==="modelmaking")return{document:modelMakingDocument,settings:{sheetWidth:$("modelMakingSheetWidth")?.value||"300",sheetHeight:$("modelMakingSheetHeight")?.value||"200",margin:$("modelMakingMargin")?.value||"5",gap:$("modelMakingGap")?.value||"2"}};if(activeEditorId==="site")return{document:siteLandscapeDocument,planting:siteLandscapePlanting,settings:{width:$("siteWidth")?.value||siteLandscapeDocument?.site.width,depth:$("siteDepth")?.value||siteLandscapeDocument?.site.depth,north:$("siteNorth")?.value||siteLandscapeDocument?.site.northAngle}};if(activeEditorId==="electrical")return{calculator:$("electricalCalculator")?.value||"ohms",inputs:Object.fromEntries(Array.from(stage.querySelectorAll("[data-electrical-field]")).map(input=>[input.name,input.value]))};if(activeEditorId==="mechanical")return{calculator:$("mechanicalCalculator")?.value||"gear",inputs:Object.fromEntries(Array.from(stage.querySelectorAll("[data-mechanical-field]")).map(input=>[input.name,input.value]))};if(activeEditorId==="civil")return{calculator:$("civilCalculator")?.value||"beam",inputs:Object.fromEntries(Array.from(stage.querySelectorAll("[data-civil-field]")).map(input=>[input.name,input.value]))};if(activeEditorId==="graphic")return{svg:Array.from($("graphicSvg")?.querySelectorAll("[data-item]")||[]).map(el=>el.outerHTML).join(""),artboard:$("graphicArtboard")?.value||"1200x800",background:$("graphicBackground")?.value||"#ffffff",transparent:$("graphicTransparent")?.checked||false};if(activeEditorId==="brand")return{model:brandModel};if(activeEditorId==="photo")return{model:photoModel};if(activeEditorId==="agriculture")return{calculator:$("agriCalculator")?.value||"population",inputs:Object.fromEntries(Array.from(stage.querySelectorAll("[data-agri-field]")).map(input=>[input.name,input.value]))};if(activeEditorId==="drafting")return{model:draftingDocument};if(activeEditorId==="interior")return{model:interiorModel};if(activeEditorId==="blocks")return{workspace:blockWorkspace&&window.Blockly?window.Blockly.serialization.workspaces.save(blockWorkspace):null};if(activeEditorId==="mermaid")return{source:$("mermaidSource")?.value||""};if(activeEditorId==="python")return{source:$("pythonSource")?.value||""};if(activeEditorId==="cad")return{items:Array.from(stage.querySelectorAll("[data-cad-item]")).map(el=>el.outerHTML),tool:$("cadTool")?.value||"select",color:$("cadColor")?.value||"#687747",width:$("cadWidth")?.value||"2"};if(activeEditorId==="code")return{html:$("codeHtml")?.value||"",css:$("codeCss")?.value||"",js:$("codeJs")?.value||""};if(activeEditorId==="vector")return{svg:Array.from($("vectorSvg")?.querySelectorAll("[data-item]")||[]).map(el=>el.outerHTML).join("")};if(activeEditorId==="data")return{headers:Array.from(stage.querySelectorAll("thead th input")).map(i=>i.value),rows:Array.from(stage.querySelectorAll("tbody tr")).map(r=>Array.from(r.querySelectorAll("input")).map(i=>i.value))};if(activeEditorId==="calculator")return{l:$("calcL")?.value||"",w:$("calcW")?.value||"",h:$("calcH")?.value||"",unit:$("calcUnit")?.value||"m"};if(activeEditorId==="references")return{items:Array.from(stage.querySelectorAll("[data-reference-card]")).map(r=>({name:r.querySelector("[data-reference-name]")?.value||"",notes:r.querySelector("[data-reference-notes]")?.value||"",data:r.querySelector("img")?.src||""}))};if(activeEditorId==="tasks")return{tasks:Array.from(stage.querySelectorAll("[data-task-row]")).map(r=>({title:r.querySelector("[data-task-title]")?.value||"",priority:r.querySelector("[data-task-priority]")?.value||"متوسطة",done:r.querySelector("[data-task-done]")?.checked||false}))};if(activeEditorId==="document")return{text:$("documentSource")?.value||""};if(activeEditorId==="palette")return{colors:Array.from(stage.querySelectorAll("[data-palette-row]")).map(r=>({name:r.querySelector("[data-color-name]")?.value||"",hex:r.querySelector("[data-color-value]")?.value||"#687747"}))};return{}}
function save(){if(!currentProject||!activeEditorId)return;const editorId=activeEditorId;const snapshot=JSON.parse(JSON.stringify(state()));if(currentProject.previewOnly){currentProject.specialtyWorkspace=currentProject.specialtyWorkspace||{};currentProject.specialtyWorkspace[editorId]=snapshot;if(["bim","quantities","render","sheets","model3d"].includes(editorId))currentProject.specialtyWorkspace.architecture={model:snapshot.model};setStatus("معاينة مؤقتة — أنشئ مشروعاً لحفظ تعديلاتك.");return}if(!window.LOVAStorage)return;clearTimeout(saveTimer);saveTimer=setTimeout(async()=>{try{currentProject.specialtyWorkspace=currentProject.specialtyWorkspace||{};currentProject.specialtyWorkspace[editorId]=snapshot;if(["bim","quantities","render","sheets","model3d"].includes(editorId))currentProject.specialtyWorkspace.architecture={model:snapshot.model};currentProject.specialtyWorkspaceActive=editorId;currentProject.updatedAt=new Date().toISOString();await window.LOVAStorage.saveProject(currentProject);window.LOVACloudSync?.schedule();setStatus("تم حفظ تعديلات المحرر محلياً؛ ستتم مزامنتها سحابياً عند تسجيل الدخول.")}catch(e){setStatus("تعذر حفظ التعديلات: "+(e.message||"خطأ"))}},450)}
async function saveNow(){
 if(!currentProject||!activeEditorId){setStatus("لا يوجد مشروع نشط لحفظه.");return false}
 const editorId=activeEditorId,snapshot=JSON.parse(JSON.stringify(state()));
 if(currentProject.previewOnly){currentProject.specialtyWorkspace=currentProject.specialtyWorkspace||{};currentProject.specialtyWorkspace[editorId]=snapshot;setStatus("معاينة مؤقتة — لا تُحفظ في حساب دائم.");return true}
 if(!window.LOVAStorage?.saveProject){setStatus("التخزين المحلي غير متاح حالياً؛ لم يُحفظ التعديل.");return false}
 clearTimeout(saveTimer);
 try{
  currentProject.specialtyWorkspace=currentProject.specialtyWorkspace||{};
  currentProject.specialtyWorkspace[editorId]=snapshot;
  if(["bim","quantities","render","sheets","model3d"].includes(editorId))currentProject.specialtyWorkspace.architecture={model:snapshot.model};
  currentProject.specialtyWorkspaceActive=editorId;
  currentProject.updatedAt=new Date().toISOString();
  await window.LOVAStorage.saveProject(currentProject);
  window.LOVACloudSync?.schedule();
  setStatus("تم الحفظ الآن على هذا الجهاز؛ وستتم المزامنة عند توفر الحساب والاتصال.");
  return true;
 }catch(error){setStatus("تعذر الحفظ: "+(error.message||"خطأ غير معروف"));return false}
}
function exportWorkspaceSnapshot(){
 const editor=editors.find(item=>item.id===activeEditorId);
 if(!editor){setStatus("لا توجد أداة نشطة لتصدير بياناتها.");return}
 const payload={format:"lova-workspace-snapshot",version:1,projectId:currentProject?.id||null,projectName:currentProject?.name||"مشروع LOVA",editorId:activeEditorId,editorName:editor.name,exportedAt:new Date().toISOString(),data:JSON.parse(JSON.stringify(state()))};
 const safe=activeEditorId.replace(/[^a-z0-9-]/gi,"-");
 download("lova-"+safe+"-workspace.json",JSON.stringify(payload,null,2),"application/json;charset=utf-8");
 setStatus("تم تصدير نسخة JSON لبيانات الأداة الحالية.");
}
function header(title,desc){
 const h=node("header",{class:"integrated-editor-header"});
 const copy=node("div",{class:"integrated-editor-header-copy"});
 copy.append(node("strong",{},title),node("p",{},desc));
 const actions=node("div",{class:"integrated-editor-header-actions","aria-label":"إجراءات مساحة العمل"});
 actions.append(btn("حفظ الآن",()=>{saveNow()}),btn("تصدير بيانات الأداة JSON",exportWorkspaceSnapshot));
 h.append(copy,actions);stage.append(h);
}
function saved(id){return currentProject?.specialtyWorkspace?.[id]||{}}
async function showMermaid(){
 const s=saved("mermaid");
 header("استوديو المخططات التقنية والمرئية","اكتب Mermaid لإنشاء مخططات قابلة لإعادة التحرير. المعاينة تُرسم داخل LOVA وتُحفظ مع المشروع محلياً.");
 const controls=node("div",{class:"integrated-editor-controls"});
 const renderButton=btn("تحديث المعاينة",renderDiagram);
 const exportButton=btn("تصدير SVG",()=>{const svg=stage.querySelector("#mermaidPreview svg");if(!svg){setStatus("أنشئ المعاينة أولاً قبل التصدير.");return}download("lova-diagram.svg",new XMLSerializer().serializeToString(svg),"image/svg+xml")});
 const exampleSelect=node("select",{"aria-label":"قالب مخطط جاهز"});
 [["flowchart","مخطط انسيابي"],["sequence","مخطط تسلسلي"],["mindmap","خريطة ذهنية"],["er","مخطط قاعدة بيانات"]].forEach(([v,label])=>exampleSelect.append(node("option",{value:v},label)));
 controls.append(exampleSelect,btn("إدراج القالب",()=>{const examples={flowchart:"flowchart TD\\n A[بدء المشروع] --> B{مراجعة الفكرة}\\n B -->|مقبول| C[التنفيذ]\\n B -->|تعديل| D[تحسين الفكرة]\\n D --> B\\n C --> E[تسليم المشروع]",sequence:"sequenceDiagram\\n participant U as المستخدم\\n participant L as LOVA\\n U->>L: إنشاء مشروع\\n L-->>U: مساحة العمل\\n U->>L: حفظ التعديلات",mindmap:"mindmap\\n root((LOVA))\\n  المشاريع\\n   إنشاء\\n   تحرير\\n  الأدوات\\n   تصميم\\n   برمجة\\n  الحسابات\\n   المستخدمون\\n   الخطط",er:"erDiagram\\n USER ||--o{ PROJECT : owns\\n PROJECT ||--o{ FILE : contains\\n USER {\\n  uuid id PK\\n  string email\\n }\\n PROJECT {\\n  uuid id PK\\n  string title\\n }"};source.value=examples[exampleSelect.value];save();renderDiagram()}),renderButton,exportButton);
 stage.append(controls);
 const source=node("textarea",{id:"mermaidSource",rows:"14","aria-label":"مصدر المخطط"});
 source.value=s.source||"flowchart TD\\n A[فكرة المشروع] --> B[التخطيط]\\n B --> C[التنفيذ]\\n C --> D[المراجعة]\\n D --> E[التسليم]";
 source.style.width="100%";source.style.minHeight="240px";source.style.direction="ltr";source.style.textAlign="left";source.style.fontFamily="ui-monospace,monospace";
 const preview=node("div",{id:"mermaidPreview",class:"integrated-data-summary"});
 preview.style.minHeight="280px";preview.style.overflow="auto";preview.style.background="#fff";preview.style.border="1px solid #ded9cd";preview.style.borderRadius="12px";preview.style.padding="16px";
 stage.append(node("strong",{},"مصدر المخطط"),source,node("strong",{},"المعاينة"),preview);
 source.addEventListener("input",save);
 let mermaid;
 async function renderDiagram(){
  renderButton.disabled=true;preview.textContent="جارٍ تجهيز محرك المخططات…";
  try{
   if(!mermaid){const module=await import("https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.esm.min.mjs");mermaid=module.default;mermaid.initialize({startOnLoad:false,securityLevel:"strict",theme:"neutral",fontFamily:"IBM Plex Sans Arabic, sans-serif"});}
   const id="lova-mermaid-"+crypto.randomUUID().replace(/-/g,"");
   const result=await mermaid.render(id,source.value);
   preview.innerHTML=result.svg;
   const svg=preview.querySelector("svg");if(svg){svg.style.maxWidth="100%";svg.style.height="auto"}
   setStatus("تم إنشاء المخطط داخل LOVA. احفظه ضمن المشروع أو صدّره SVG.");
   save();
  }catch(error){preview.textContent="تعذر تحليل المخطط: "+(error?.message||"راجع صياغة Mermaid ثم أعد المحاولة.");setStatus("صياغة المخطط تحتاج إلى تصحيح.");}
  finally{renderButton.disabled=false}
 }
 renderDiagram();
}
async function showPython(){
 const s=saved("python");
 header("مختبر Python العلمي داخل المتصفح","يشغّل Python عبر Pyodide/WebAssembly داخل إطار معزول. التنفيذ محلي على جهازك، ويتطلب اتصالاً أولياً لتحميل المحرك والحزم. ليس خادماً Jupyter دائماً.");
 const bar=node("div",{class:"integrated-editor-controls"});
 const runButton=btn("تشغيل Python",run);
 bar.append(runButton,btn("تحميل المكتبات العلمية",()=>{frame.contentWindow?.postMessage({channel:"lova-python-packages"},"*");output.textContent="جارٍ تحميل NumPy وPandas وMatplotlib…"}),btn("تنزيل ملف Python",()=>download("lova-notebook.py",source.value,"text/x-python;charset=utf-8")),btn("إعادة ضبط البيئة",()=>{frame.srcdoc=frameDocument;setStatus("أعيد تشغيل بيئة Python. أعد الضغط على تشغيل بعد اكتمال التحميل.")}));
 stage.append(bar);
 const source=node("textarea",{id:"pythonSource",rows:"14","aria-label":"كود Python"});
 source.value=s.source||"print('مرحباً بك في مختبر LOVA')\\n\\n# مثال حسابي\\nvalues = [12, 18, 25, 30]\\nprint('المجموع:', sum(values))\\nprint('المتوسط:', sum(values) / len(values))";
 source.style.width="100%";source.style.minHeight="260px";source.style.direction="ltr";source.style.textAlign="left";source.style.fontFamily="ui-monospace,monospace";
 const output=node("pre",{id:"pythonOutput","aria-live":"polite"});
 output.style.whiteSpace="pre-wrap";output.style.direction="ltr";output.style.textAlign="left";output.style.background="#171b17";output.style.color="#e9f1e4";output.style.padding="16px";output.style.borderRadius="12px";output.style.minHeight="160px";output.textContent="جارٍ إعداد بيئة Python عند أول تشغيل…";
 stage.append(node("strong",{},"محرر Python"),source,node("strong",{},"نتائج التنفيذ"),output);
 const frame=node("iframe",{title:"بيئة Python معزولة",sandbox:"allow-scripts"});
 frame.style.width="100%";frame.style.height="1px";frame.style.border="0";frame.setAttribute("aria-hidden","true");stage.append(frame);
 const frameDocument=`<!doctype html><meta charset="utf-8"><script>
 let pyodide=null,busy=false;
 const send=(type,text)=>parent.postMessage({channel:"lova-python",type,text:String(text)}, "*");
 async function boot(){try{send("status","جارٍ تحميل محرك Pyodide…");await new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";script.onload=resolve;script.onerror=()=>reject(new Error("تعذر تنزيل مكتبة Pyodide"));document.head.append(script)});pyodide=await loadPyodide();send("ready","بيئة Python جاهزة.");}catch(e){send("error","تعذر تحميل Pyodide: "+e.message);}}
 window.addEventListener("message",async event=>{if(event.source!==parent)return;if(event.data?.channel==="lova-python-packages"){if(!pyodide){send("error","لم تجهز بيئة Python بعد.");return}try{send("status","جارٍ تحميل NumPy وPandas وMatplotlib…");await pyodide.loadPackage(["numpy","pandas","matplotlib"]);send("ready","تم تحميل المكتبات العلمية: NumPy وPandas وMatplotlib.");}catch(e){send("error","تعذر تحميل المكتبات العلمية: "+e.message)}return}if(event.data?.channel!=="lova-python-run")return;if(!pyodide){send("error","لم تجهز بيئة Python بعد.");return}if(busy){send("error","هناك تنفيذ جارٍ بالفعل.");return}busy=true;try{const code=String(event.data.code||"");pyodide.globals.set("__lova_code",code);const result=await pyodide.runPythonAsync("import sys, io\\n__lova_out = io.StringIO()\\n__lova_old = sys.stdout\\nsys.stdout = __lova_out\\ntry:\\n exec(compile(__lova_code, '<lova>', 'exec'), {})\\nfinally:\\n sys.stdout = __lova_old\\n__lova_out.getvalue()");const text=result&&typeof result.toJs==="function"?result.toJs():String(result??"");if(result&&typeof result.destroy==="function")result.destroy();send("result",text||"اكتمل التنفيذ دون مخرجات.");}catch(e){send("error",e.message||String(e));}finally{busy=false}});
 boot();
 <\/script>`;
 frame.srcdoc=frameDocument;
 function receive(event){if(event.source!==frame.contentWindow||event.data?.channel!=="lova-python")return;output.textContent=event.data.text||"";if(event.data.type==="ready")setStatus("بيئة Python جاهزة على هذا الجهاز.");else if(event.data.type==="error")setStatus("تعذر تشغيل Python.");else if(event.data.type==="result")setStatus("اكتمل تنفيذ Python.");}
 window.addEventListener("message",receive);
 source.addEventListener("input",save);
 async function run(){save();if(!frame.contentWindow){output.textContent="لم تُجهز بيئة التشغيل.";return}output.textContent="جارٍ تنفيذ الكود…";frame.contentWindow.postMessage({channel:"lova-python-run",code:source.value},"*");}
 const cleanup=()=>window.removeEventListener("message",receive);
 stage.addEventListener("DOMNodeRemoved",cleanup,{once:true});
}
function showCode(){
 const s=saved("code");header("استوديو البرمجة","محرر HTML وCSS وJavaScript محلي، مع معاينة داخل إطار معزول.");
 const bar=node("div",{class:"integrated-editor-controls"});
 bar.append(btn("تشغيل المعاينة",run),btn("تنزيل HTML",()=>download("index.html",$("codeHtml").value,"text/html")),btn("تنزيل CSS",()=>download("style.css",$("codeCss").value,"text/css")),btn("تنزيل JavaScript",()=>download("app.js",$("codeJs").value,"text/javascript")));stage.append(bar);
 const fields=node("div",{class:"code-editor-fields"});
 [["codeHtml","HTML",s.html||'<!doctype html>\n<html lang="ar"><head><meta charset="utf-8"><title>مشروعي</title></head><body><h1>مشروعي</h1><p>ابدأ التحرير هنا.</p></body></html>'],["codeCss","CSS",s.css||"body{font-family:sans-serif;padding:24px} h1{color:#687747}"],["codeJs","JavaScript",s.js||"document.querySelector('h1')?.addEventListener('click',()=>alert('مرحباً'));"]].forEach(([id,label,value])=>{const wrap=node("label",{class:"code-editor-field"});wrap.append(node("strong",{},label));const area=node("textarea",{id,rows:"12"});area.value=value;area.addEventListener("input",save);wrap.append(area);fields.append(wrap)});
 stage.append(fields);const preview=node("iframe",{id:"codePreview",title:"معاينة المشروع"});preview.setAttribute("sandbox","allow-scripts");preview.referrerPolicy="no-referrer";stage.append(preview);run();
 function run(){const html=$("codeHtml").value,css=$("codeCss").value,js=$("codeJs").value;let doc=html;const style="<style>"+css.replace(/<\/style/gi,"")+"</style>";const script="<script>"+js.replace(/<\/script/gi,"")+"</script>";if(doc.includes("</head>"))doc=doc.replace("</head>",style+"</head>");else doc=style+doc;if(doc.includes("</body>"))doc=doc.replace("</body>",script+"</body>");else doc+=script;$("codePreview").srcdoc=doc;save()}
}
const blocklyLoaders={};
function loadScriptOnce(src){if(blocklyLoaders[src])return blocklyLoaders[src];blocklyLoaders[src]=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src=src;script.async=true;script.onload=resolve;script.onerror=()=>reject(new Error("تعذر تحميل مكتبة البرمجة المرئية"));document.head.append(script)});return blocklyLoaders[src]}
async function showBlocks(token){
 const s=saved("blocks");if(blockWorkspace){try{blockWorkspace.dispose()}catch(e){}}blockWorkspace=null;header("استوديو البرمجة المرئية","اسحب الكتل لبناء المنطق، ثم ولّد JavaScript وشغّله في معاينة معزولة. المكتبة مفتوحة المصدر وتُحمّل من CDN عند فتح المحرر.");
 const controls=node("div",{class:"integrated-editor-controls"}),runButton=btn("تشغيل الكود",run),generateButton=btn("توليد JavaScript",generate),exportButton=btn("تنزيل JavaScript",()=>download("lova-blocks.js",codeBox.value,"text/javascript;charset=utf-8"));controls.append(generateButton,runButton,exportButton);stage.append(controls);
 const loading=node("p",{class:"integrated-data-summary"},"جارٍ تحميل محرر Blockly…");stage.append(loading);
 const area=node("div",{class:"integrated-blockly-workspace",id:"blocklyWorkspace"});area.style.height="480px";area.style.minHeight="480px";area.style.width="100%";area.style.background="#fff";area.style.border="1px solid #d8d8d0";area.style.borderRadius="12px";stage.append(area);
 const codeBox=node("textarea",{class:"integrated-blockly-code","aria-label":"JavaScript الناتج",rows:"10",readonly:"readonly"});codeBox.style.width="100%";codeBox.style.direction="ltr";codeBox.style.fontFamily="monospace";stage.append(codeBox);
 const preview=node("iframe",{title:"معاينة تشغيل كود Blockly",class:"integrated-blockly-preview"});preview.setAttribute("sandbox","allow-scripts");preview.style.width="100%";preview.style.minHeight="180px";preview.style.border="1px solid #d8d8d0";preview.style.borderRadius="12px";stage.append(preview);
 try{
  const base="https://unpkg.com/blockly@11.2.2/";
  await loadScriptOnce(base+"blockly.min.js");await loadScriptOnce(base+"blocks.min.js");await loadScriptOnce(base+"javascript.min.js");
  if(token!==renderToken||activeEditorId!=="blocks")return;
  if(!window.Blockly)throw new Error("مكتبة Blockly لم تتهيأ");
  loading.remove();
  blockWorkspace=window.Blockly.inject(area,{toolbox:{kind:"categoryToolbox",contents:[
   {kind:"category",name:"منطق",categorystyle:"logic_category",contents:[{kind:"block",type:"controls_if"},{kind:"block",type:"logic_compare"},{kind:"block",type:"logic_operation"},{kind:"block",type:"logic_boolean"},{kind:"block",type:"logic_negate"}]},
   {kind:"category",name:"حلقات",categorystyle:"loop_category",contents:[{kind:"block",type:"controls_repeat_ext"},{kind:"block",type:"controls_whileUntil"},{kind:"block",type:"controls_for"}]},
   {kind:"category",name:"رياضيات",categorystyle:"math_category",contents:[{kind:"block",type:"math_number"},{kind:"block",type:"math_arithmetic"},{kind:"block",type:"math_single"},{kind:"block",type:"math_random_int"}]},
   {kind:"category",name:"نصوص",categorystyle:"text_category",contents:[{kind:"block",type:"text"},{kind:"block",type:"text_print"},{kind:"block",type:"text_join"}]},
   {kind:"category",name:"متغيرات",custom:"VARIABLE"},
   {kind:"category",name:"دوال",custom:"PROCEDURE",kind:"category"}
  ]},trashcan:true,scrollbars:true,toolboxPosition:"start",horizontalLayout:false,renderer:"zelos"});
  if(s.workspace)window.Blockly.serialization.workspaces.load(s.workspace,blockWorkspace);
  blockWorkspace.addChangeListener(()=>{generate();save()});generate();save();
 }catch(error){loading.textContent="تعذر تشغيل محرر Blockly: "+(error.message||"تحقق من اتصال الإنترنت.");}
 function generate(){if(!blockWorkspace||!window.javascript?.javascriptGenerator)return;try{codeBox.value=window.javascript.javascriptGenerator.workspaceToCode(blockWorkspace)}catch(e){codeBox.value="/* تعذر توليد الكود: "+e.message+" */"}}
 function run(){generate();const safe=codeBox.value.split("</script").join("<\\/script");preview.srcdoc='<!doctype html><meta charset="utf-8"><body style="font-family:Arial;padding:16px"><h3>نتيجة التشغيل</h3><pre id="output"></pre><script>const log=(...a)=>document.getElementById("output").textContent+=a.join(" ")+"\\n";console.log=log;try{'+safe+'}catch(e){log("Error:",e.message)}<\\/script>'}
}
function showAgricultureStudio(){
 const prior=saved("agriculture"),priorInputs={...(prior.inputs||{})};
 header("LOVA Agriculture Studio","حاسبات زراعية بوحدات واضحة: كثافة الزراعة، حجم مياه الري، كمية السماد ومعدل البذار المصحح. النتائج تقديرية وتحتاج مطابقة مع نوع المحصول والتربة والطقس ومصدر المياه.");
 const toolbar=node("div",{class:"integrated-editor-controls agriculture-studio-controls"}),calculator=node("select",{id:"agriCalculator","aria-label":"نوع الحساب الزراعي"});
 [["population","كثافة النباتات"],["irrigation","مياه الري"],["fertilizer","كمية السماد"],["seed","معدل البذار"]].forEach(([v,l])=>calculator.append(node("option",{value:v},l)));
 const fields=node("div",{class:"lova-studio-fields agriculture-studio-fields"}),results=node("div",{class:"lova-studio-results agriculture-studio-results","aria-live":"polite"}),status=node("p",{class:"agriculture-studio-status","aria-live":"polite"});
 const definitions={population:[["rowSpacingM","المسافة بين الخطوط (م)",.75,.05,10,.01],["plantSpacingM","المسافة بين النباتات (م)",.3,.01,5,.01],["areaHa","المساحة (هكتار)",1,.001,100000,.01]],irrigation:[["areaHa","المساحة (هكتار)",1,.001,100000,.01],["depthMm","عمق الري الصافي (مم)",25,.1,1000,.1],["efficiencyPercent","كفاءة نظام الري (%)",80,1,100,1]],fertilizer:[["areaHa","المساحة (هكتار)",1,.001,100000,.01],["targetNkgPerHa","الاحتياج المستهدف من النيتروجين (كغ/هكتار)",120,.1,2000,.1],["fertilizerNPercent","نسبة النيتروجين في السماد (%)",46,.1,100,.1]],seed:[["areaHa","المساحة (هكتار)",1,.001,100000,.01],["recommendedSeedRateKgHa","معدل البذار الموصى به (كغ/هكتار)",100,.1,2000,.1],["germinationPercent","نسبة الإنبات (%)",90,.1,100,.1],["purityPercent","نقاوة البذار (%)",98,.1,100,.1]]};
 let lastReport=null;
 const calculate=btn("احسب النتائج",run),exportButton=btn("تصدير تقرير JSON",()=>{if(lastReport)download("lova-agriculture-report.json",JSON.stringify(lastReport,null,2),"application/json;charset=utf-8");else status.textContent="احسب النتائج أولاً."});
 toolbar.append(calculator,calculate,exportButton);stage.append(toolbar,fields,results,status,node("p",{class:"agriculture-studio-disclaimer"},"تنبيه زراعي: الحسابات مبسطة للتخطيط والتعلم، ولا تستبدل تحليل التربة أو توصيات المحصول المحلية أو حساب الاحتياج المائي حسب الطقس ومرحلة النمو."));
 function renderFields(){fields.replaceChildren();const inputs=priorInputs[calculator.value]||{};for(const [name,label,initial,min,max,step] of definitions[calculator.value]){const row=node("label",{class:"agriculture-studio-field"},label),input=node("input",{type:"number",name,min:String(min),max:String(max),step:String(step),value:String(inputs[name]??initial),"data-agri-field":"true","aria-label":label});row.append(input);fields.append(row)}results.replaceChildren();status.textContent="أدخل القيم ثم اضغط احسب النتائج."}
 function readValues(){return Object.fromEntries(Array.from(fields.querySelectorAll("[data-agri-field]")).map(input=>[input.name,Number(input.value)]))}
 function addResult(label,value,unit){const row=node("div",{class:"agriculture-studio-result"});row.append(node("span",{},label),node("strong",{},Number(value).toLocaleString("en-US",{maximumFractionDigits:3})+(unit?" "+unit:"")));results.append(row)}
 function run(){results.replaceChildren();const values=readValues();try{let result,assumptions;
  if(calculator.value==="population"){result=calculatePlantPopulation(values);addResult("الكثافة النظرية",result.plantsPerHa,"نبات/هكتار");addResult("إجمالي النباتات للمساحة",result.totalPlants,"نبات");assumptions="توزيع منتظم على شبكة صفوف ونباتات؛ لا يخصم الممرات أو حدود الحقل أو مناطق الخدمة."}
  else if(calculator.value==="irrigation"){result=calculateIrrigationVolume(values);addResult("حجم المياه الصافي",result.netVolumeM3,"م³");addResult("حجم المياه الإجمالي بعد الكفاءة",result.grossVolumeM3,"م³");assumptions="كل 1 مم فوق هكتار واحد يساوي 10 م³؛ الكفاءة المدخلة تمثل كفاءة التطبيق الكلية."}
  else if(calculator.value==="fertilizer"){result=calculateFertilizerRequirement(values);addResult("النيتروجين المطلوب",result.nutrientRequiredKg,"كغ N");addResult("كمية السماد التجاري",result.fertilizerRequiredKg,"كغ");assumptions="حساب نيتروجين فقط وفق النسبة المكتوبة على السماد؛ لا يشمل الفوسفور أو البوتاسيوم أو الفقد أو تجزئة الإضافة."}
  else{result=calculateSeedRate(values);addResult("معدل البذار المصحح",result.adjustedRateKgHa,"كغ/هكتار");addResult("كمية البذار الإجمالية",result.totalSeedKg,"كغ");assumptions="تصحيح المعدل بحسب نسبتي الإنبات والنقاوة المدخلتين؛ لا يشمل اختلاف حجم البذرة أو توصيات الصنف."}
  priorInputs[calculator.value]=values;lastReport={calculator:calculator.value,inputs:values,results:result,assumptions,generatedAt:new Date().toISOString()};status.textContent="اكتمل الحساب. راجع الافتراضات قبل اعتماد الكمية ميدانياً.";save();
 }catch(error){status.textContent="تعذر الحساب: "+(error.message||"راجع القيم والوحدات.");lastReport=null}}
 calculator.value=prior.calculator||"population";calculator.addEventListener("change",renderFields);renderFields();if(prior.calculator)run();
}
let photoModel=null;
function showPhotoStudio(){
 const prior=saved("photo").model;
 photoModel=prior||createPhotoProject({id:currentProject?.id||"photo-project"});
 if(!Array.isArray(photoModel.layers))photoModel.layers=[];
 if(!Array.isArray(photoModel.textLayers))photoModel.textLayers=[];
 photoModel.textLayers=photoModel.textLayers.filter(item=>item&&typeof item.text==="string").map((item,index)=>({id:String(item.id||"text-"+index),text:item.text.slice(0,240),x:Number.isFinite(item.x)?Math.max(0,Math.min(1,item.x)):.5,y:Number.isFinite(item.y)?Math.max(0,Math.min(1,item.y)):.5,size:Number.isFinite(item.size)?Math.max(.01,Math.min(.3,item.size)):.06,color:/^#[0-9a-f]{6}$/i.test(item.color||"")?item.color:"#ffffff",font:["Arial","Tahoma","Georgia","system-ui"].includes(item.font)?item.font:"Arial",visible:item.visible!==false}));
 if(!Array.isArray(photoModel.paintStrokes))photoModel.paintStrokes=[];
 if(!Array.isArray(photoModel.maskStrokes))photoModel.maskStrokes=[];
 photoModel.maskStrokes=photoModel.maskStrokes.filter(stroke=>stroke&&Array.isArray(stroke.points)&&stroke.points.length>0).map(stroke=>({tool:stroke.tool==="reveal"?"reveal":"hide",size:Number.isFinite(stroke.size)?Math.max(.001,Math.min(.2,stroke.size)):.018,points:stroke.points.filter(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)).map(point=>({x:Math.max(0,Math.min(1,point.x)),y:Math.max(0,Math.min(1,point.y))}))}));
 photoModel.paintStrokes=photoModel.paintStrokes.filter(stroke=>stroke&&Array.isArray(stroke.points)&&stroke.points.length>0).map(stroke=>({tool:stroke.tool==="eraser"?"eraser":"brush",color:/^#[0-9a-f]{6}$/i.test(stroke.color||"")?stroke.color:"#435331",size:Number.isFinite(stroke.size)?Math.max(.001,Math.min(.2,stroke.size)):.012,points:stroke.points.filter(point=>Number.isFinite(point.x)&&Number.isFinite(point.y)).map(point=>({x:Math.max(0,Math.min(1,point.x)),y:Math.max(0,Math.min(1,point.y))}))}));
 photoModel.layers=photoModel.layers.filter(layer=>layer&&typeof layer.id==="string"&&typeof layer.imageDataUrl==="string").map((layer,index)=>({id:layer.id,name:String(layer.name||"طبقة صورة "+(index+1)),imageDataUrl:layer.imageDataUrl,visible:layer.visible!==false,opacity:Number.isFinite(layer.opacity)?Math.max(0,Math.min(1,layer.opacity)):1}));
 if(!validatePhotoSettings(photoModel.settings).valid)photoModel=createPhotoProject({id:currentProject?.id||"photo-project-recovered"});
 const history=createPhotoHistory(photoModel.settings,50);
 header("LOVA Photography Studio","حرّر صورك داخل LOVA دون رفعها إلى خدمة خارجية. اختر الصورة، اضبط القص والتعريض والألوان والدوران، ثم صدّر نسخة PNG.");
 const toolbar=node("div",{class:"integrated-editor-controls photo-studio-controls"});
 const file=node("input",{type:"file",accept:"image/*","aria-label":"استيراد صورة"});
 const layerFile=node("input",{type:"file",accept:"image/*","aria-label":"إضافة طبقة صورة"});layerFile.hidden=true;
 const layerPanel=node("section",{class:"photo-layer-panel","aria-label":"لوحة الطبقات"}),layerList=node("div",{class:"photo-layer-list"});
 const textPanel=node("section",{class:"photo-layer-panel photo-text-panel","aria-label":"طبقات النص"}),textList=node("div",{class:"photo-layer-list"});
 const newText=btn("إضافة طبقة نص",()=>{photoModel.textLayers.push({id:"text-"+Date.now(),text:"نص جديد",x:.5,y:.5,size:.06,color:"#ffffff",font:"Arial",visible:true});renderTextLayers();render();save()});textPanel.append(node("h3",{},"النصوص"),newText,textList);
 const addLayerButton=btn("إضافة طبقة صورة",()=>layerFile.click());layerPanel.append(node("h3",{},"الطبقات"),addLayerButton,layerList);
 const aspect=node("select",{"aria-label":"نسبة القص"});[["free","قص حر / كامل"],["1:1","مربع 1:1"],["4:5","عمودي 4:5"],["3:2","أفقي 3:2"],["16:9","عريض 16:9"]].forEach(([value,label])=>aspect.append(node("option",{value},label)));aspect.value=photoModel.settings.aspect||"free";
 const filterPreset=node("select",{"aria-label":"مرشح لوني للصورة"});[["none","بدون مرشح"],["grayscale","أبيض وأسود"],["sepia","بني كلاسيكي"],["invert","ألوان معكوسة"],["warm","دافئ"],["cool","بارد"]].forEach(([value,label])=>filterPreset.append(node("option",{value},label)));filterPreset.value=photoModel.filterPreset||"none";
 const rotation=node("select",{"aria-label":"تدوير الصورة"});[[0,"0°"],[90,"90°"],[180,"180°"],[270,"270°"]].forEach(([value,label])=>rotation.append(node("option",{value:String(value)},label)));rotation.value=String(photoModel.settings.rotation||0);
 const flipX=node("input",{type:"checkbox","aria-label":"عكس أفقي"}),flipY=node("input",{type:"checkbox","aria-label":"عكس عمودي"});flipX.checked=Boolean(photoModel.settings.flipX);flipY.checked=Boolean(photoModel.settings.flipY);
 const controls={exposure:["التعريض EV",-4,4,.1],brightness:["السطوع",.25,2,.05],contrast:["التباين",.25,2,.05],saturation:["التشبع",0,2,.05],temperature:["الحرارة اللونية",-100,100,1],tint:["الصبغة",-100,100,1],sharpen:["حدة التفاصيل",0,100,1],vignette:["تظليل الحواف",0,100,1]};
 const sliders={};
 const paintTool=node("select",{"aria-label":"أداة الرسم على الصورة"});[["brush","فرشاة"],["eraser","ممحاة الرسم"]].forEach(([value,label])=>paintTool.append(node("option",{value},label)));
 const paintColor=node("input",{type:"color",value:"#e98235","aria-label":"لون الفرشاة"});
 const paintSize=node("input",{type:"range",min:"1",max:"80",step:"1",value:"12","aria-label":"حجم الفرشاة"});
 const undoPaint=btn("تراجع عن ضربة الرسم",()=>{photoModel.paintStrokes.pop();render();save()});
 const clearPaint=btn("مسح الرسم",()=>{photoModel.paintStrokes=[];render();save()});
 const maskMode=node("input",{type:"checkbox","aria-label":"تفعيل وضع القناع"});
  const selectionMode=node("input",{type:"checkbox","aria-label":"تفعيل تحديد وقص المنطقة"});
  let selectionRect=null,selectionStart=null;
  const applyCrop=btn("قص المنطقة المحددة",applySelectedCrop);applyCrop.disabled=true;
 const maskTool=node("select",{"aria-label":"أداة القناع"});[["hide","إخفاء أجزاء من الصورة"],["reveal","استعادة الأجزاء المخفية"]].forEach(([value,label])=>maskTool.append(node("option",{value},label)));
 const undoMask=btn("تراجع عن القناع",()=>{photoModel.maskStrokes.pop();render();save()});
 const clearMask=btn("إعادة ضبط القناع",()=>{photoModel.maskStrokes=[];render();save()});
 for(const [key,[label,min,max,step]] of Object.entries(controls)){const input=node("input",{type:"range",min:String(min),max:String(max),step:String(step),value:String(photoModel.settings[key]),"aria-label":label});sliders[key]=input}
 const field=(label,input)=>{const wrap=node("label",{class:"photo-studio-field"},label);wrap.append(input);return wrap};
 const canvas=node("canvas",{class:"photo-studio-canvas","aria-label":"معاينة الصورة المعدلة"});canvas.style.width="100%";canvas.style.maxHeight="70vh";
 const preview=node("div",{class:"photo-studio-preview"});preview.append(canvas);
 const status=node("p",{class:"photo-studio-status","aria-live":"polite"},photoModel.imageDataUrl?"الصورة جاهزة للتحرير.":"استورد صورة لبدء التحرير.");
 const undo=btn("تراجع",()=>restoreSettings(history.undo()));
 const redo=btn("إعادة",()=>restoreSettings(history.redo()));
 const reset=btn("إعادة ضبط التعديلات",()=>{photoModel.settings={...createPhotoProject({id:photoModel.id}).settings};photoModel.filterPreset="none";filterPreset.value="none";history.push(photoModel.settings);syncControls();render();save()});
 const exportButton=btn("تصدير PNG",exportPng);exportButton.disabled=!photoModel.imageDataUrl;
 toolbar.append(field("استيراد صورة",file),field("نسبة القص",aspect),field("المرشح اللوني",filterPreset),field("الدوران",rotation),field("عكس أفقي",flipX),field("عكس عمودي",flipY));
 for(const [key,[label]] of Object.entries(controls))toolbar.append(field(label,sliders[key]));
 toolbar.append(field("أداة الرسم",paintTool),field("لون الفرشاة",paintColor),field("حجم الفرشاة",paintSize),undoPaint,clearPaint,field("وضع القناع",maskMode),field("أداة القناع",maskTool),undoMask,clearMask,field("تحديد وقص",selectionMode),applyCrop,undo,redo,reset,exportButton);stage.append(toolbar,layerPanel,textPanel,preview,status);
 function restoreSettings(settings){photoModel.settings={...settings};syncControls();render();save()}
 function syncControls(){aspect.value=photoModel.settings.aspect||"free";rotation.value=String(photoModel.settings.rotation||0);flipX.checked=Boolean(photoModel.settings.flipX);flipY.checked=Boolean(photoModel.settings.flipY);for(const key of Object.keys(sliders))sliders[key].value=String(photoModel.settings[key])}
 function drawTo(target,maxDimension=Infinity,onReady=null){
  if(!photoModel.imageDataUrl)return false;
  const img=new Image();img.onload=()=>{
   const crop=calculatePhotoCropRect(img.naturalWidth,img.naturalHeight,photoModel.settings.aspect||"free"),rot=Number(photoModel.settings.rotation)||0,swap=rot%180!==0,rawW=Math.max(1,Math.round(crop.width)),rawH=Math.max(1,Math.round(crop.height)),scale=Math.min(1,maxDimension/Math.max(rawW,rawH)),w=Math.max(1,Math.round(rawW*scale)),h=Math.max(1,Math.round(rawH*scale));
   target.width=swap?h:w;target.height=swap?w:h;
   const ctx=target.getContext("2d",{willReadFrequently:true});ctx.clearRect(0,0,target.width,target.height);ctx.save();ctx.translate(target.width/2,target.height/2);ctx.rotate(rot*Math.PI/180);ctx.scale(photoModel.settings.flipX?-1:1,photoModel.settings.flipY?-1:1);ctx.drawImage(img,crop.x,crop.y,crop.width,crop.height,-w/2,-h/2,w,h);ctx.restore();
   const pixels=ctx.getImageData(0,0,target.width,target.height),adjusted=applyPhotoAdjustments(pixels,photoModel.settings);ctx.putImageData(applyPhotoFilterPreset(adjusted,photoModel.filterPreset||"none"),0,0);
   drawPhotoLayers(target,()=>{drawPaintStrokes(target);drawPhotoText(target);drawPhotoMask(target);if(target===canvas)drawSelection(target);if(target===canvas){status.textContent="تم تحديث المعاينة محلياً · "+target.width+" × "+target.height+" px";exportButton.disabled=false}if(typeof onReady==="function")onReady(target)});
  };img.onerror=()=>{status.textContent="تعذر قراءة الصورة. اختر ملف صورة صالحاً."};img.src=photoModel.imageDataUrl;return true;
 }
 function drawPaintStrokes(target){
  if(!photoModel.paintStrokes.length)return;
  const overlay=document.createElement("canvas");overlay.width=target.width;overlay.height=target.height;const ctx=overlay.getContext("2d");
  for(const stroke of photoModel.paintStrokes){if(!stroke.points.length)continue;ctx.save();ctx.globalCompositeOperation=stroke.tool==="eraser"?"destination-out":"source-over";ctx.strokeStyle=stroke.color;ctx.fillStyle=stroke.color;ctx.lineWidth=Math.max(1,stroke.size*Math.min(target.width,target.height));ctx.lineCap="round";ctx.lineJoin="round";const first=stroke.points[0],x=first.x*target.width,y=first.y*target.height;if(stroke.points.length===1){ctx.beginPath();ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else{ctx.beginPath();ctx.moveTo(x,y);for(const point of stroke.points.slice(1))ctx.lineTo(point.x*target.width,point.y*target.height);ctx.stroke()}ctx.restore()}
  target.getContext("2d").drawImage(overlay,0,0);
 }
 function drawSelection(target){if(!selectionRect)return;const ctx=target.getContext("2d");ctx.save();ctx.strokeStyle="#e98235";ctx.lineWidth=Math.max(1,target.width/900*2);ctx.setLineDash([8,5]);ctx.strokeRect(selectionRect.x*target.width,selectionRect.y*target.height,selectionRect.width*target.width,selectionRect.height*target.height);ctx.restore()}
 function applySelectedCrop(){if(!photoModel.imageDataUrl||!selectionRect||selectionRect.width<.005||selectionRect.height<.005){status.textContent="حدد مساحة أكبر قبل القص.";return}const rect={...selectionRect};const source=document.createElement("canvas");drawTo(source,Infinity,()=>{const sx=Math.max(0,Math.floor(rect.x*source.width)),sy=Math.max(0,Math.floor(rect.y*source.height)),sw=Math.min(source.width-sx,Math.max(1,Math.ceil(rect.width*source.width))),sh=Math.min(source.height-sy,Math.max(1,Math.ceil(rect.height*source.height)));if(sw<2||sh<2){status.textContent="منطقة القص صغيرة جداً.";return}const out=document.createElement("canvas");out.width=sw;out.height=sh;out.getContext("2d").drawImage(source,sx,sy,sw,sh,0,0,sw,sh);photoModel.imageDataUrl=out.toDataURL("image/png");photoModel.fileName="cropped-"+(photoModel.fileName||"image.png");photoModel.settings={...createPhotoProject({id:photoModel.id}).settings};photoModel.filterPreset="none";filterPreset.value="none";photoModel.layers=[];photoModel.paintStrokes=[];photoModel.maskStrokes=[];photoModel.textLayers=[];selectionRect=null;selectionMode.checked=false;applyCrop.disabled=true;renderLayers();renderTextLayers();syncControls();render();save();status.textContent="تم القص ودمج التعديلات الحالية في نسخة صورة جديدة. يمكنك متابعة التحرير."})}
 function drawPhotoMask(target){
  if(!photoModel.maskStrokes.length)return;
  const mask=document.createElement("canvas");mask.width=target.width;mask.height=target.height;const ctx=mask.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,mask.width,mask.height);
  for(const stroke of photoModel.maskStrokes){if(!stroke.points.length)continue;ctx.save();ctx.globalCompositeOperation="source-over";ctx.strokeStyle=stroke.tool==="reveal"?"#fff":"#000";ctx.fillStyle=ctx.strokeStyle;ctx.lineWidth=Math.max(1,stroke.size*Math.min(mask.width,mask.height));ctx.lineCap="round";ctx.lineJoin="round";const first=stroke.points[0],x=first.x*mask.width,y=first.y*mask.height;if(stroke.points.length===1){ctx.beginPath();ctx.arc(x,y,ctx.lineWidth/2,0,Math.PI*2);ctx.fill()}else{ctx.beginPath();ctx.moveTo(x,y);for(const point of stroke.points.slice(1))ctx.lineTo(point.x*mask.width,point.y*mask.height);ctx.stroke()}ctx.restore()}
  const output=target.getContext("2d");output.save();output.globalCompositeOperation="destination-in";output.drawImage(mask,0,0);output.restore();
 }
 function applyPhotoFilterPreset(imageData,preset){
  if(preset==="none")return imageData;const data=imageData.data;
  for(let i=0;i<data.length;i+=4){const r=data[i],g=data[i+1],b=data[i+2];let nr=r,ng=g,nb=b;
   if(preset==="grayscale"){const v=.2126*r+.7152*g+.0722*b;nr=ng=nb=v}
   else if(preset==="sepia"){nr=.393*r+.769*g+.189*b;ng=.349*r+.686*g+.168*b;nb=.272*r+.534*g+.131*b}
   else if(preset==="invert"){nr=255-r;ng=255-g;nb=255-b}
   else if(preset==="warm"){nr=r*1.08+8;ng=g*1.015;nb=b*.91}
   else if(preset==="cool"){nr=r*.91;ng=g*1.015;nb=b*1.08+8}
   data[i]=Math.max(0,Math.min(255,Math.round(nr)));data[i+1]=Math.max(0,Math.min(255,Math.round(ng)));data[i+2]=Math.max(0,Math.min(255,Math.round(nb)));
  }return imageData;
 }
 function drawPhotoText(target){const ctx=target.getContext("2d");for(const item of photoModel.textLayers){if(!item.visible||!item.text)continue;ctx.save();ctx.fillStyle=item.color;ctx.textAlign="center";ctx.textBaseline="middle";ctx.font="700 "+Math.max(10,item.size*Math.min(target.width,target.height))+"px "+item.font;ctx.shadowColor="rgba(0,0,0,.35)";ctx.shadowBlur=Math.max(1,target.width*.002);ctx.fillText(item.text,item.x*target.width,item.y*target.height,Math.max(20,target.width*.9));ctx.restore()}}
 function drawPhotoLayers(target,done){
  const visible=photoModel.layers.filter(layer=>layer.visible&&layer.imageDataUrl);
  if(!visible.length){done();return}
  Promise.all(visible.map(layer=>new Promise(resolve=>{const image=new Image();image.onload=()=>resolve({layer,image});image.onerror=()=>{status.textContent="تعذر تحميل إحدى طبقات الصور.";resolve(null)};image.src=layer.imageDataUrl}))).then(loaded=>{
   const ctx=target.getContext("2d");
   for(const entry of loaded){if(!entry)continue;ctx.save();ctx.globalAlpha=entry.layer.opacity;ctx.drawImage(entry.image,0,0,target.width,target.height);ctx.restore()}
   done();
  });
 }
 function renderTextLayers(){textList.replaceChildren();if(!photoModel.textLayers.length){textList.append(node("p",{},"لا توجد طبقات نصية."));return}photoModel.textLayers.forEach((item,index)=>{const row=node("div",{class:"photo-layer-row photo-text-row"}),visible=node("input",{type:"checkbox","aria-label":"إظهار النص "+(index+1)}),value=node("input",{type:"text",value:item.text,maxLength:"240","aria-label":"محتوى النص"}),color=node("input",{type:"color",value:item.color,"aria-label":"لون النص"}),size=node("input",{type:"range",min:"1",max:"30",value:String(Math.round(item.size*100)),"aria-label":"حجم النص"}),font=node("select",{"aria-label":"خط النص"});[["Arial","Arial"],["Tahoma","Tahoma"],["Georgia","Georgia"],["system-ui","System UI"]].forEach(([v,label])=>font.append(node("option",{value:v},label)));font.value=item.font;const remove=btn("حذف",()=>{photoModel.textLayers.splice(index,1);renderTextLayers();render();save()});visible.checked=item.visible;visible.addEventListener("change",()=>{item.visible=visible.checked;render();save()});value.addEventListener("input",()=>{item.text=value.value;render();save()});color.addEventListener("input",()=>{item.color=color.value;render();save()});size.addEventListener("input",()=>{item.size=Number(size.value)/100;render();save()});font.addEventListener("change",()=>{item.font=font.value;render();save()});row.append(visible,value,color,size,font,remove);textList.append(row)})}
 function renderLayers(){layerList.replaceChildren();if(!photoModel.layers.length){layerList.append(node("p",{},"لا توجد طبقات إضافية. أضف صورة شفافة أو عنصرًا بصريًا كطبقة مستقلة."));return}photoModel.layers.forEach((layer,index)=>{const row=node("div",{class:"photo-layer-row"}),visible=node("input",{type:"checkbox","aria-label":"إظهار "+layer.name}),name=node("span",{},layer.name),opacity=node("input",{type:"range",min:"0",max:"1",step:"0.05",value:String(layer.opacity),"aria-label":"شفافية "+layer.name}),up=btn("↑",()=>moveLayer(index,-1)),down=btn("↓",()=>moveLayer(index,1)),remove=btn("حذف",()=>{photoModel.layers.splice(index,1);renderLayers();render();save()});visible.checked=layer.visible;visible.addEventListener("change",()=>{layer.visible=visible.checked;render();save()});opacity.addEventListener("input",()=>{layer.opacity=Number(opacity.value);render();save()});row.append(visible,name,opacity,up,down,remove);layerList.append(row)})}
 function moveLayer(index,delta){const next=index+delta;if(next<0||next>=photoModel.layers.length)return;const [layer]=photoModel.layers.splice(index,1);photoModel.layers.splice(next,0,layer);renderLayers();render();save()}
 function render(){if(!photoModel.imageDataUrl){canvas.width=900;canvas.height=520;const ctx=canvas.getContext("2d");ctx.clearRect(0,0,900,520);ctx.fillStyle="#687747";ctx.font="24px Arial";ctx.textAlign="center";ctx.fillText("استورد صورة لعرض أدوات التحرير",450,260);exportButton.disabled=true;return}drawTo(canvas,1800)}
 function updateSettings(){photoModel.settings={...photoModel.settings,aspect:aspect.value,rotation:Number(rotation.value),flipX:flipX.checked,flipY:flipY.checked,...Object.fromEntries(Object.entries(sliders).map(([key,input])=>[key,Number(input.value)]))};const check=validatePhotoSettings(photoModel.settings);if(!check.valid){status.textContent=check.errors.join(" ");return}history.push(photoModel.settings);render();save()}
 let activePaintStroke=null,activeMaskStroke=null;
 function paintPoint(event){const rect=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width)),y:Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))}}
 canvas.style.touchAction="none";canvas.style.cursor="crosshair";
 canvas.addEventListener("pointerdown",event=>{if(!photoModel.imageDataUrl)return;event.preventDefault();canvas.setPointerCapture?.(event.pointerId);const point=paintPoint(event);if(selectionMode.checked){selectionStart=point;selectionRect={x:point.x,y:point.y,width:0,height:0};applyCrop.disabled=true;render();return}const stroke={tool:maskTool.value,size:Number(paintSize.value)/Math.max(1,Math.min(canvas.width,canvas.height)),points:[point]};if(maskMode.checked){activeMaskStroke=stroke;photoModel.maskStrokes.push(stroke)}else{activePaintStroke={...stroke,tool:paintTool.value,color:paintColor.value};photoModel.paintStrokes.push(activePaintStroke)}render();});
 canvas.addEventListener("pointermove",event=>{if(selectionStart){event.preventDefault();const point=paintPoint(event),x=Math.min(selectionStart.x,point.x),y=Math.min(selectionStart.y,point.y);selectionRect={x,y,width:Math.abs(point.x-selectionStart.x),height:Math.abs(point.y-selectionStart.y)};applyCrop.disabled=selectionRect.width<.005||selectionRect.height<.005;render();return}if(!activePaintStroke&&!activeMaskStroke)return;event.preventDefault();(activeMaskStroke||activePaintStroke).points.push(paintPoint(event));render()});
 const finishPaint=()=>{if(selectionStart){selectionStart=null;applyCrop.disabled=!selectionRect||selectionRect.width<.005||selectionRect.height<.005;status.textContent=applyCrop.disabled?"حدد مساحة أكبر.":"تم تحديد المنطقة. اضغط «قص المنطقة المحددة» لتطبيق القص.";return}if(!activePaintStroke&&!activeMaskStroke)return;activePaintStroke=null;activeMaskStroke=null;save()};
 canvas.addEventListener("pointerup",finishPaint);canvas.addEventListener("pointercancel",finishPaint);canvas.addEventListener("lostpointercapture",finishPaint);
 file.addEventListener("change",()=>{const picked=file.files?.[0];if(!picked)return;if(!picked.type.startsWith("image/")||picked.size>12*1024*1024){status.textContent="اختر صورة مدعومة لا يتجاوز حجمها 12 MB.";return}const reader=new FileReader();reader.onload=()=>{photoModel.imageDataUrl=String(reader.result);photoModel.fileName=picked.name;render();save()};reader.onerror=()=>{status.textContent="تعذر قراءة الملف محلياً."};reader.readAsDataURL(picked)});
 layerFile.addEventListener("change",()=>{const picked=layerFile.files?.[0];if(!picked)return;if(!picked.type.startsWith("image/")||picked.size>12*1024*1024){status.textContent="اختر صورة طبقة مدعومة لا يتجاوز حجمها 12 MB.";return}const reader=new FileReader();reader.onload=()=>{photoModel.layers.push({id:"layer-"+Date.now()+"-"+Math.random().toString(36).slice(2,7),name:picked.name,imageDataUrl:String(reader.result),visible:true,opacity:1});renderLayers();render();save();layerFile.value=""};reader.onerror=()=>{status.textContent="تعذر قراءة ملف الطبقة."};reader.readAsDataURL(picked)});
 filterPreset.addEventListener("change",()=>{photoModel.filterPreset=filterPreset.value;render();save()});
 [aspect,rotation,flipX,flipY,...Object.values(sliders)].forEach(input=>input.addEventListener("input",updateSettings));
 function exportPng(){if(!photoModel.imageDataUrl){status.textContent="استورد صورة أولاً.";return}const out=document.createElement("canvas");drawTo(out,Infinity,()=>out.toBlob(blob=>{if(blob)download("lova-photo-edit.png",blob,"image/png");else status.textContent="تعذر إنشاء ملف PNG."},"image/png"))}
 renderLayers();renderTextLayers();render();
}
let brandModel=null;
function showBrandStudio(){
 const prior=saved("brand").model;
 brandModel=prior||createBrandIdentity({id:currentProject?.id||"brand-kit",brandName:"علامتك التجارية"});
 if(!validateBrandIdentity(brandModel).valid)brandModel=createBrandIdentity({id:currentProject?.id||"brand-kit-recovered"});
 header("LOVA Brand Identity Studio","أنشئ نظام هوية بصرية قابل للتحرير. اضبط الاسم والشعار النصي والرمز والألوان والخط والتخطيط، ثم صدّر لوحة الهوية بصيغ SVG وCSS وJSON.");
 const toolbar=node("div",{class:"integrated-editor-controls brand-identity-controls"});
 const name=node("input",{type:"text",maxLength:"64",value:brandModel.brandName,"aria-label":"اسم العلامة التجارية"});
 const tagline=node("input",{type:"text",maxLength:"120",value:brandModel.tagline,"aria-label":"الشعار النصي"});
 const primary=node("input",{type:"color",value:brandModel.colors.primary,"aria-label":"اللون الرئيسي"});
 const secondary=node("input",{type:"color",value:brandModel.colors.secondary,"aria-label":"اللون الثانوي"});
 const accent=node("input",{type:"color",value:brandModel.colors.accent,"aria-label":"لون التمييز"});
 const background=node("input",{type:"color",value:brandModel.colors.background,"aria-label":"لون الخلفية"});
 const mark=node("select",{"aria-label":"رمز العلامة"});[["circle","دائرة"],["square","مربع"],["diamond","معيّن"],["leaf","ورقة"],["lines","خطوط"],["none","بدون رمز"]].forEach(([value,label])=>mark.append(node("option",{value},label)));mark.value=brandModel.mark;
 const layout=node("select",{"aria-label":"تخطيط الشعار"});[["horizontal","أفقي"],["stacked","عمودي"]].forEach(([value,label])=>layout.append(node("option",{value},label)));layout.value=brandModel.layout;
 const font=node("select",{"aria-label":"خط الهوية"});[["Arial","Arial"],["Tahoma","Tahoma"],["Georgia","Georgia"],["system-ui","System UI"]].forEach(([value,label])=>font.append(node("option",{value},label)));font.value=brandModel.fontFamily;
 const field=(label,input)=>{const wrap=node("label",{class:"brand-identity-field"},label);wrap.append(input);return wrap};
 const preview=node("div",{class:"brand-identity-preview"}),status=node("p",{class:"brand-identity-status","aria-live":"polite"},"معاينة الهوية جاهزة للتعديل.");
 const exportSvg=btn("تصدير لوحة الهوية SVG",()=>download("lova-brand-identity.svg",createBrandBoardSvg(brandModel),"image/svg+xml;charset=utf-8"));
 const exportCss=btn("تصدير متغيرات CSS",()=>download("lova-brand-tokens.css",createBrandCss(brandModel),"text/css;charset=utf-8"));
 const exportJson=btn("تصدير الهوية JSON",()=>download("lova-brand-identity.json",JSON.stringify(brandModel,null,2),"application/json;charset=utf-8"));
 toolbar.append(field("اسم العلامة",name),field("الشعار النصي",tagline),field("اللون الرئيسي",primary),field("اللون الثانوي",secondary),field("لون التمييز",accent),field("الخلفية",background),field("الرمز",mark),field("التخطيط",layout),field("الخط",font),exportSvg,exportCss,exportJson);
 stage.append(toolbar,status,preview);
 function render(){const validation=validateBrandIdentity(brandModel);if(!validation.valid){status.textContent=validation.errors.join(" ");return}preview.innerHTML=createBrandBoardSvg(brandModel);const primaryContrast=calculateBrandContrast(brandModel.colors.primary,brandModel.colors.background),secondaryContrast=calculateBrandContrast(brandModel.colors.secondary,brandModel.colors.background);status.textContent="التباين مقابل الخلفية — الرئيسي: "+primaryContrast.ratio+":1 ("+(primaryContrast.aaNormal?"مطابق AA للنص العادي":"لا يطابق AA للنص العادي")+ ") · الثانوي: "+secondaryContrast.ratio+":1 ("+(secondaryContrast.aaNormal?"مطابق AA":"راجع التباين")+ "). احفظ المشروع للاحتفاظ بالتغييرات."}
 function update(){try{brandModel=updateBrandIdentity(brandModel,{brandName:name.value,tagline:tagline.value,colors:{primary:primary.value,secondary:secondary.value,accent:accent.value,background:background.value},mark:mark.value,layout:layout.value,fontFamily:font.value});render();save()}catch(error){status.textContent="تعذر تحديث الهوية: "+(error.message||"راجع القيم المدخلة.")}}
 [name,tagline,primary,secondary,accent,background,mark,layout,font].forEach(input=>input.addEventListener("input",update));
 render();
}
function showGraphicStudio(){
 const prior=saved("graphic");header("LOVA Graphic Design Studio","أنشئ تصاميم متجهية قابلة للتحرير. ارسم الأشكال بالسحب، أضف النصوص، عدّل التعبئة والحدود، حرّك العناصر ورتّبها، ثم صدّر SVG أو PNG.");
 const toolbar=node("div",{class:"integrated-editor-controls graphic-studio-toolbar"});
 const tool=node("select",{id:"graphicTool","aria-label":"أداة الرسم"});
 [["select","تحديد وتحريك"],["rect","مستطيل"],["ellipse","بيضاوي"],["line","خط"],["triangle","مثلث"],["freehand","رسم حر"],["text","نص"]].forEach(([v,label])=>tool.append(node("option",{value:v},label)));
 const fill=node("input",{id:"graphicFill",type:"color",value:"#687747","aria-label":"لون التعبئة"}),stroke=node("input",{id:"graphicStroke",type:"color",value:"#46533b","aria-label":"لون الحدود"}),strokeWidth=node("input",{id:"graphicStrokeWidth",type:"number",min:"0",max:"40",step:"0.5",value:"2","aria-label":"سماكة الحدود"}),textValue=node("input",{id:"graphicTextValue",type:"text",placeholder:"اكتب النص","aria-label":"النص"}),fontSize=node("input",{id:"graphicFontSize",type:"number",min:"6",max:"240",value:"36","aria-label":"حجم الخط"});
 const action=label=>node("label",{class:"graphic-studio-field"},label);
 const artboard=node("select",{id:"graphicArtboard","aria-label":"مقاس لوحة التصميم"});[["1200x800","مخصص 1200 × 800"],["1080x1080","منشور مربع 1080 × 1080"],["1080x1920","قصة 1080 × 1920"],["1920x1080","عرض 1920 × 1080"],["1123x794","A4 أفقي"],["794x1123","A4 عمودي"]].forEach(([v,label])=>artboard.append(node("option",{value:v},label)));artboard.value=prior.artboard||"1200x800";const background=node("input",{id:"graphicBackground",type:"color",value:prior.background||"#ffffff","aria-label":"لون خلفية اللوحة"}),transparent=node("input",{id:"graphicTransparent",type:"checkbox","aria-label":"خلفية شفافة"});transparent.checked=Boolean(prior.transparent);
 const fillField=action("التعبئة");fillField.append(fill);const strokeField=action("الحدود");strokeField.append(stroke);const widthField=action("السماكة");widthField.append(strokeWidth);const textField=action("النص");textField.append(textValue);const fontField=action("حجم الخط");fontField.append(fontSize);
 const undo=btn("تراجع",undoGraphic),redo=btn("إعادة",redoGraphic),remove=btn("حذف",removeSelected),duplicate=btn("نسخ",duplicateSelected),front=btn("إلى الأمام",bringFront),back=btn("إلى الخلف",sendBack),alignH=btn("توسيط أفقي",alignHorizontal),alignV=btn("توسيط عمودي",alignVertical),alignLeft=btn("محاذاة لليسار",alignLeftEdge),alignTop=btn("محاذاة للأعلى",alignTopEdge),distributeH=btn("توزيع أفقي",()=>distributeItems("x")),distributeV=btn("توزيع عمودي",()=>distributeItems("y"));
 const exportSvg=btn("تصدير SVG",()=>{const blob=new XMLSerializer().serializeToString(svg);download("lova-graphic-design.svg",blob,"image/svg+xml")});
 const exportPng=btn("تصدير PNG",exportAsPng);
 const artboardField=action("مقاس اللوحة");artboardField.append(artboard);const backgroundField=action("الخلفية");backgroundField.append(background);const transparentField=action("شفافية");transparentField.append(transparent);toolbar.append(tool,artboardField,backgroundField,transparentField,fillField,strokeField,widthField,textField,fontField,undo,redo,remove,duplicate,front,back,alignH,alignV,alignLeft,alignTop,distributeH,distributeV,exportSvg,exportPng);stage.append(toolbar);
 const wrap=node("div",{class:"graphic-studio-canvas-wrap"}),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("id","graphicSvg");svg.setAttribute("viewBox","0 0 1200 800");svg.setAttribute("role","img");svg.setAttribute("aria-label","لوحة التصميم الجرافيكي");svg.setAttribute("tabindex","0");svg.classList.add("graphic-studio-canvas");wrap.append(svg);stage.append(wrap);
 const status=node("p",{class:"graphic-studio-status","aria-live":"polite"},"اختر أداة ثم ارسم على اللوحة.");
 const bg=document.createElementNS("http://www.w3.org/2000/svg","rect");bg.setAttribute("width",artboard.value.split("x")[0]);bg.setAttribute("height",artboard.value.split("x")[1]);bg.setAttribute("fill",transparent.checked?"none":background.value);bg.dataset.background="true";svg.setAttribute("viewBox","0 0 "+artboard.value.replace("x"," "));svg.append(bg);stage.append(status);
 const ns="http://www.w3.org/2000/svg",allowed=new Set(["g","rect","ellipse","circle","line","path","polygon","polyline","text"]);
 function safeClone(source){
  const tag=String(source.tagName||"").toLowerCase();if(!allowed.has(tag))return null;
  const copy=document.createElementNS(ns,tag);
  for(const attr of Array.from(source.attributes||[])){const name=attr.name.toLowerCase();if(name.startsWith("on")||["href","xlink:href","style"].includes(name))continue;if(!/^(id|class|x|y|x1|x2|y1|y2|cx|cy|rx|ry|r|width|height|points|d|fill|stroke|stroke-width|stroke-linecap|stroke-linejoin|fill-opacity|opacity|font-size|font-family|font-weight|text-anchor|transform|data-item|data-kind|data-x|data-y)$/.test(name))continue;copy.setAttribute(attr.name,attr.value)}
  if(tag==="text")copy.textContent=source.textContent||"";
  for(const child of Array.from(source.children||[])){const safe=safeClone(child);if(safe)copy.append(safe)}
  return copy;
 }
 if(prior.svg){const parsed=new DOMParser().parseFromString('<svg xmlns="'+ns+'">'+prior.svg+"</svg>","image/svg+xml");if(!parsed.querySelector("parsererror"))for(const child of Array.from(parsed.documentElement.children)){const safe=safeClone(child);if(safe?.tagName.toLowerCase()==="g"&&safe.hasAttribute("data-item"))svg.append(safe)}}
 let selected=null,drawing=null,drag=null;const selectedItems=new Set();
 const graphicHistory=[];let graphicHistoryIndex=-1;
 function historySnapshot(){return{items:Array.from(svg.querySelectorAll("[data-item]")).map(el=>el.outerHTML).join(""),viewBox:svg.getAttribute("viewBox"),artboard:artboard.value,background:background.value,transparent:transparent.checked}}
 function refreshHistoryButtons(){undo.disabled=graphicHistoryIndex<=0;redo.disabled=graphicHistoryIndex>=graphicHistory.length-1}
 function commit(){save();const snapshot=historySnapshot();if(JSON.stringify(graphicHistory[graphicHistoryIndex])===JSON.stringify(snapshot))return;graphicHistory.splice(graphicHistoryIndex+1);graphicHistory.push(snapshot);if(graphicHistory.length>60)graphicHistory.shift();graphicHistoryIndex=graphicHistory.length-1;refreshHistoryButtons()}
 function restoreGraphicHistory(index){if(index<0||index>=graphicHistory.length)return;graphicHistoryIndex=index;const snapshot=graphicHistory[index];svg.querySelectorAll("[data-item]").forEach(el=>el.remove());const parsed=new DOMParser().parseFromString('<svg xmlns="'+ns+'">'+snapshot.items+"</svg>","image/svg+xml");if(!parsed.querySelector("parsererror"))for(const child of Array.from(parsed.documentElement.children)){const safe=safeClone(child);if(safe)svg.append(safe)}svg.setAttribute("viewBox",snapshot.viewBox);artboard.value=snapshot.artboard;background.value=snapshot.background;transparent.checked=snapshot.transparent;bg.setAttribute("fill",transparent.checked?"none":background.value);choose(null);save();refreshHistoryButtons();status.textContent="تم استرجاع نسخة من سجل التعديلات."}
 function undoGraphic(){restoreGraphicHistory(graphicHistoryIndex-1)}
 function redoGraphic(){restoreGraphicHistory(graphicHistoryIndex+1)}
 function point(event){const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:q.x,y:q.y}}
 function choose(group,additive=false){if(!additive){selectedItems.forEach(item=>item.classList.remove("is-selected"));selectedItems.clear()}if(group){if(additive&&selectedItems.has(group)){selectedItems.delete(group);group.classList.remove("is-selected")}else{selectedItems.add(group);group.classList.add("is-selected");selected=group}}else if(!additive){selected=null}if(!selectedItems.has(selected))selected=Array.from(selectedItems).at(-1)||null;if(selected){fill.value=selected.querySelector("text,rect,ellipse,polygon,path")?.getAttribute("fill")||"#687747";stroke.value=selected.querySelector("*")?.getAttribute("stroke")||"#46533b";strokeWidth.value=selected.querySelector("*")?.getAttribute("stroke-width")||2;const text=selected.querySelector("text");if(text){textValue.value=text.textContent;fontSize.value=text.getAttribute("font-size")||36}}const active=selectedItems.size>0;remove.disabled=!active;duplicate.disabled=!active;front.disabled=!active;back.disabled=!active;alignH.disabled=!active;alignV.disabled=!active;alignLeft.disabled=!active;alignTop.disabled=!active;distributeH.disabled=selectedItems.size<3;distributeV.disabled=selectedItems.size<3}
 function group(kind){const g=document.createElementNS(ns,"g");g.dataset.item="1";g.dataset.kind=kind;g.dataset.x="0";g.dataset.y="0";svg.append(g);choose(g);return g}
 function style(shape,{noFill=false}={}){shape.setAttribute("fill",noFill?"none":fill.value);shape.setAttribute("stroke",stroke.value);shape.setAttribute("stroke-width",strokeWidth.value||2);shape.setAttribute("stroke-linecap","round");shape.setAttribute("stroke-linejoin","round")}
 function addText(p){const g=group("text"),el=document.createElementNS(ns,"text");el.setAttribute("x",p.x);el.setAttribute("y",p.y);el.setAttribute("font-size",fontSize.value||36);el.setAttribute("font-family","Arial, sans-serif");el.setAttribute("font-weight","600");el.setAttribute("fill",fill.value);el.textContent=textValue.value||"نص جديد";g.append(el);commit();status.textContent="أُضيف النص إلى التصميم."}
 function addShape(kind,start,end){
  const g=group(kind);let el;
  if(kind==="rect"){el=document.createElementNS(ns,"rect");el.setAttribute("x",Math.min(start.x,end.x));el.setAttribute("y",Math.min(start.y,end.y));el.setAttribute("width",Math.max(1,Math.abs(end.x-start.x)));el.setAttribute("height",Math.max(1,Math.abs(end.y-start.y)));el.setAttribute("rx","6");style(el)}
  else if(kind==="ellipse"){el=document.createElementNS(ns,"ellipse");el.setAttribute("cx",(start.x+end.x)/2);el.setAttribute("cy",(start.y+end.y)/2);el.setAttribute("rx",Math.max(1,Math.abs(end.x-start.x)/2));el.setAttribute("ry",Math.max(1,Math.abs(end.y-start.y)/2));style(el)}
  else if(kind==="line"){el=document.createElementNS(ns,"line");el.setAttribute("x1",start.x);el.setAttribute("y1",start.y);el.setAttribute("x2",end.x);el.setAttribute("y2",end.y);style(el,{noFill:true})}
  else if(kind==="triangle"){el=document.createElementNS(ns,"polygon");el.setAttribute("points",start.x+","+end.y+" "+((start.x+end.x)/2)+","+start.y+" "+end.x+","+end.y);style(el)}
  else if(kind==="freehand"){el=document.createElementNS(ns,"path");el.setAttribute("d","M "+start.x+" "+start.y+" L "+end.x+" "+end.y);style(el,{noFill:true})}
  if(el)g.append(el);return g;
 }
 function updateDrawing(p){if(!drawing)return;const kind=drawing.kind,el=drawing.group.firstElementChild,s=drawing.start;if(kind==="freehand"){el.setAttribute("d",el.getAttribute("d")+" L "+p.x+" "+p.y);drawing.start=p;return}if(kind==="rect"){el.setAttribute("x",Math.min(s.x,p.x));el.setAttribute("y",Math.min(s.y,p.y));el.setAttribute("width",Math.max(1,Math.abs(p.x-s.x)));el.setAttribute("height",Math.max(1,Math.abs(p.y-s.y)))}else if(kind==="ellipse"){el.setAttribute("cx",(s.x+p.x)/2);el.setAttribute("cy",(s.y+p.y)/2);el.setAttribute("rx",Math.max(1,Math.abs(p.x-s.x)/2));el.setAttribute("ry",Math.max(1,Math.abs(p.y-s.y)/2))}else if(kind==="line"){el.setAttribute("x2",p.x);el.setAttribute("y2",p.y)}else if(kind==="triangle"){el.setAttribute("points",s.x+","+p.y+" "+((s.x+p.x)/2)+","+s.y+" "+p.x+","+p.y)}}
 function applyStyle(){if(!selectedItems.size)return;for(const item of selectedItems)for(const el of item.children){if(el.tagName.toLowerCase()==="text"||!["line","path"].includes(el.tagName.toLowerCase()))el.setAttribute("fill",fill.value);el.setAttribute("stroke",stroke.value);el.setAttribute("stroke-width",strokeWidth.value||2)}commit()}
 function removeSelected(){if(!selectedItems.size)return;for(const item of selectedItems)item.remove();choose(null);commit()}
 function duplicateSelected(){if(!selectedItems.size)return;const copies=Array.from(selectedItems).map(item=>{const copy=item.cloneNode(true);copy.classList.remove("is-selected");copy.dataset.x=String(Number(item.dataset.x||0)+24);copy.dataset.y=String(Number(item.dataset.y||0)+24);copy.setAttribute("transform","translate("+copy.dataset.x+" "+copy.dataset.y+")");item.after(copy);return copy});choose(null);copies.forEach(item=>choose(item,true));commit()}
 function moveGraphicItem(item,dx,dy){const x=Number(item.dataset.x||0)+dx,y=Number(item.dataset.y||0)+dy;item.dataset.x=String(x);item.dataset.y=String(y);item.setAttribute("transform","translate("+x+" "+y+")")}
 function itemBounds(item){const b=item.getBBox();return{x:b.x+Number(item.dataset.x||0),y:b.y+Number(item.dataset.y||0),width:b.width,height:b.height}}
 function alignHorizontal(){if(!selectedItems.size)return;const width=Number(svg.viewBox.baseVal.width),bounds=Array.from(selectedItems).map(itemBounds),center=(Math.min(...bounds.map(b=>b.x))+Math.max(...bounds.map(b=>b.x+b.width)))/2;selectedItems.forEach(item=>moveGraphicItem(item,width/2-center,0));commit();status.textContent="تم توسيط التحديد أفقياً."}
 function alignVertical(){if(!selectedItems.size)return;const height=Number(svg.viewBox.baseVal.height),bounds=Array.from(selectedItems).map(itemBounds),center=(Math.min(...bounds.map(b=>b.y))+Math.max(...bounds.map(b=>b.y+b.height)))/2;selectedItems.forEach(item=>moveGraphicItem(item,0,height/2-center));commit();status.textContent="تم توسيط التحديد عمودياً."}
 function alignLeftEdge(){if(!selectedItems.size)return;const left=Math.min(...Array.from(selectedItems).map(item=>itemBounds(item).x));selectedItems.forEach(item=>moveGraphicItem(item,24-left,0));commit();status.textContent="تمت محاذاة التحديد إلى اليسار."}
 function alignTopEdge(){if(!selectedItems.size)return;const top=Math.min(...Array.from(selectedItems).map(item=>itemBounds(item).y));selectedItems.forEach(item=>moveGraphicItem(item,0,24-top));commit();status.textContent="تمت محاذاة التحديد إلى الأعلى."}
 function distributeItems(axis){const items=Array.from(selectedItems);if(items.length<3)return;const key=axis==="x"?"x":"y",size=axis==="x"?"width":"height",ordered=items.map(item=>({item,b:itemBounds(item)})).sort((a,b)=>a.b[key]-b.b[key]);const first=ordered[0],last=ordered.at(-1),start=first.b[key],end=last.b[key]+last.b[size],total=ordered.reduce((sum,entry)=>sum+entry.b[size],0),gap=(end-start-total)/(ordered.length-1);let cursor=start;for(const entry of ordered){const delta=cursor-entry.b[key];moveGraphicItem(entry.item,axis==="x"?delta:0,axis==="y"?delta:0);cursor+=entry.b[size]+gap}commit();status.textContent=axis==="x"?"تم توزيع العناصر أفقياً بمسافات متساوية.":"تم توزيع العناصر عمودياً بمسافات متساوية."}
 function bringFront(){if(!selectedItems.size)return;Array.from(selectedItems).forEach(item=>svg.append(item));commit()}
 function sendBack(){if(!selectedItems.size)return;const ordered=Array.from(svg.querySelectorAll('[data-item="1"]')).filter(item=>selectedItems.has(item));const first=svg.querySelector('[data-item="1"]');if(first&&!selectedItems.has(first))ordered.forEach(item=>svg.insertBefore(item,first));commit()}
 function exportAsPng(){const serialized=new XMLSerializer().serializeToString(svg),url=URL.createObjectURL(new Blob([serialized],{type:"image/svg+xml"})),img=new Image();img.onload=()=>{const canvas=document.createElement("canvas");const viewBox=svg.getAttribute("viewBox").trim().split(/\s+/).map(Number);canvas.width=Math.round(viewBox[2]*2);canvas.height=Math.round(viewBox[3]*2);const ctx=canvas.getContext("2d");ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(blob)download("lova-graphic-design.png",blob,"image/png");URL.revokeObjectURL(url)},"image/png")};img.onerror=()=>{URL.revokeObjectURL(url);status.textContent="تعذر تحويل SVG إلى PNG."};img.src=url}
 svg.addEventListener("pointerdown",event=>{
  const p=point(event),hit=event.target.closest("[data-item]");
  if(tool.value==="select"){choose(hit,event.shiftKey||event.ctrlKey||event.metaKey);if(hit&&selectedItems.has(hit)){drag={start:p,positions:Array.from(selectedItems).map(item=>({item,x:Number(item.dataset.x||0),y:Number(item.dataset.y||0)}))};svg.setPointerCapture(event.pointerId)}return}
  if(tool.value==="text"){addText(p);return}
  drawing={kind:tool.value,start:p,group:addShape(tool.value,p,p)};svg.setPointerCapture(event.pointerId);
 });
 svg.addEventListener("pointermove",event=>{
  const p=point(event);if(drawing){updateDrawing(p);return}
  if(drag){const dx=p.x-drag.start.x,dy=p.y-drag.start.y;drag.positions.forEach(pos=>{pos.item.dataset.x=String(pos.x+dx);pos.item.dataset.y=String(pos.y+dy);pos.item.setAttribute("transform","translate("+pos.item.dataset.x+" "+pos.item.dataset.y+")")})}
 });
 svg.addEventListener("pointerup",()=>{if(drawing){drawing=null;commit();status.textContent="تم إنشاء عنصر متجهي قابل للتحرير."}if(drag){drag=null;commit()}});
 svg.addEventListener("keydown",event=>{const key=event.key.toLowerCase();if((event.ctrlKey||event.metaKey)&&key==="z"){event.preventDefault();event.shiftKey?redoGraphic():undoGraphic();return}if((event.ctrlKey||event.metaKey)&&key==="y"){event.preventDefault();redoGraphic();return}if(!selected)return;if(key==="delete"||key==="backspace"){event.preventDefault();removeSelected();status.textContent="تم حذف العنصر المحدد."}else if((event.ctrlKey||event.metaKey)&&key==="d"){event.preventDefault();duplicateSelected();status.textContent="تم نسخ العنصر المحدد."}else if(["arrowup","arrowdown","arrowleft","arrowright"].includes(key)){event.preventDefault();const step=event.shiftKey?10:1,x=Number(selected.dataset.x||0),y=Number(selected.dataset.y||0);selected.dataset.x=String(x+(key==="arrowleft"?-step:key==="arrowright"?step:0));selected.dataset.y=String(y+(key==="arrowup"?-step:key==="arrowdown"?step:0));selected.setAttribute("transform","translate("+selected.dataset.x+" "+selected.dataset.y+")");commit();}});
 artboard.addEventListener("change",()=>{const [width,height]=artboard.value.split("x");svg.setAttribute("viewBox","0 0 "+width+" "+height);bg.setAttribute("width",width);bg.setAttribute("height",height);commit()});background.addEventListener("input",()=>{if(!transparent.checked)bg.setAttribute("fill",background.value);commit()});transparent.addEventListener("change",()=>{bg.setAttribute("fill",transparent.checked?"none":background.value);commit()});
 fill.addEventListener("input",applyStyle);stroke.addEventListener("input",applyStyle);strokeWidth.addEventListener("change",applyStyle);
 textValue.addEventListener("change",()=>{const t=selected?.querySelector("text");if(t){t.textContent=textValue.value;commit()}});
 fontSize.addEventListener("change",()=>{const t=selected?.querySelector("text");if(t){t.setAttribute("font-size",fontSize.value);commit()}});
 graphicHistory.push(historySnapshot());graphicHistoryIndex=0;refreshHistoryButtons();
}
function showVector(){
 const s=saved("vector");header("استوديو الرسوم المتجهة","أنشئ عناصر SVG، وحددها واسحبها لتحريكها، غيّر لونها أو احذفها، ثم صدّر الرسم.");
 const bar=node("div",{class:"integrated-editor-controls"}),color=node("input",{id:"vectorColor",type:"color",value:"#687747"}),txt=node("input",{id:"vectorText",placeholder:"النص المراد إضافته"}),remove=btn("حذف العنصر المحدد",()=>{if(selected){selected.remove();selected=null;save()}});remove.disabled=true;
 bar.append(node("label",{},"اللون "),color,txt,btn("مستطيل",()=>add("rect")),btn("دائرة",()=>add("circle")),btn("نص",()=>add("text")),remove,btn("تصدير SVG",()=>download("lova-design.svg",new XMLSerializer().serializeToString($("vectorSvg")),"image/svg+xml")));stage.append(bar);
 const svg=node("svg",{id:"vectorSvg",class:"vector-canvas",viewBox:"0 0 900 520",xmlns:"http://www.w3.org/2000/svg"});svg.innerHTML='<rect width="900" height="520" fill="white"/>'+(s.svg||"");stage.append(svg);
 let selected=null,drag=null;
 function choose(el){if(selected)selected.removeAttribute("stroke-dasharray");selected=el;if(selected)selected.setAttribute("stroke-dasharray","5 4");remove.disabled=!selected;color.value=selected?.getAttribute("fill")||"#687747"}
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function position(el,x,y){if(el.tagName==="rect"||el.tagName==="text"){el.setAttribute("x",x);el.setAttribute("y",y)}else if(el.tagName==="circle"){el.setAttribute("cx",x);el.setAttribute("cy",y)}}
 function coords(el){return el.tagName==="circle"?[Number(el.getAttribute("cx")),Number(el.getAttribute("cy"))]:[Number(el.getAttribute("x")),Number(el.getAttribute("y"))]}
 svg.querySelectorAll("[data-item]").forEach(bindItem);
 svg.addEventListener("pointerdown",ev=>{const el=ev.target.closest("[data-item]");if(!el)return;choose(el);const p=point(ev),[x,y]=coords(el);drag={el,dx:p.x-x,dy:p.y-y};svg.setPointerCapture(ev.pointerId)});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;const p=point(ev);position(drag.el,p.x-drag.dx,p.y-drag.dy)});
 svg.addEventListener("pointerup",()=>{if(drag){drag=null;save()}});
 color.addEventListener("input",()=>{if(selected){selected.setAttribute("fill",color.value);save()}});
 function bindItem(el){el.style.cursor="move";el.addEventListener("click",ev=>{ev.stopPropagation();choose(el)})}
 function add(type){const el=document.createElementNS("http://www.w3.org/2000/svg",type),index=svg.querySelectorAll("[data-item]").length,x=70+index*25,y=90+index*25;if(type==="rect"){el.setAttribute("x",x);el.setAttribute("y",y);el.setAttribute("width","180");el.setAttribute("height","110");el.setAttribute("rx","8")}if(type==="circle"){el.setAttribute("cx",x);el.setAttribute("cy",y);el.setAttribute("r","55")}if(type==="text"){el.setAttribute("x",x);el.setAttribute("y",y);el.setAttribute("font-size","30");el.textContent=$("vectorText").value||"نص جديد"}el.setAttribute("fill",color.value);el.dataset.item="1";svg.append(el);bindItem(el);choose(el);save()}
}
function showData(){
 const s=saved("data");let rows=Array.isArray(s.rows)?s.rows:[["البند","الكمية","القيمة"],["","",""],["","",""],["","",""]];let headers=Array.isArray(s.headers)&&s.headers.length?s.headers:Array.from({length:Math.max(3,rows[0]?.length||3)},(_,i)=>"عمود "+(i+1));
 header("استوديو الجداول والبيانات","جدول قابل للتحرير مع استيراد وتصدير CSV، إدارة الصفوف والأعمدة، وحسابات العمود المحدد.");
 const bar=node("div",{class:"integrated-editor-controls"}),column=node("select",{"aria-label":"العمود المطلوب حسابه"});bar.append(btn("إضافة صف",()=>addRow()),btn("إضافة عمود",addCol),btn("حذف آخر عمود",removeCol),btn("مجموع العمود",()=>calc("sum")),btn("متوسط العمود",()=>calc("avg")),btn("استيراد CSV",()=>file.click()),btn("تصدير CSV",exportCsv));headers.forEach((h,i)=>column.append(node("option",{value:String(i)},"العمود "+(i+1)+" — "+h)));bar.append(column);stage.append(bar);
 const file=node("input",{type:"file",accept:".csv,text/csv","aria-label":"استيراد ملف CSV"});file.hidden=true;stage.append(file);
 const table=node("table",{class:"integrated-data-table"}),head=node("thead"),headRow=node("tr"),body=node("tbody");table.append(head,body);stage.append(table);const summary=node("p",{class:"integrated-data-summary"},"اختر عموداً ثم نفّذ عملية الجمع أو المتوسط.");stage.append(summary);
 function refreshHeaders(){headRow.replaceChildren();headers.forEach((name,index)=>{const th=node("th"),input=node("input",{type:"text","aria-label":"اسم العمود "+(index+1)});input.value=name;input.addEventListener("input",()=>{headers[index]=input.value;refreshColumnChoices();save()});th.append(input);headRow.append(th)});headRow.append(node("th",{},"إجراء"));refreshColumnChoices()}
 function refreshColumnChoices(){const previous=column.value;column.replaceChildren();headers.forEach((h,i)=>column.append(node("option",{value:String(i)},"العمود "+(i+1)+" — "+h)));if(Number(previous)<headers.length)column.value=previous}
 function renderRows(){body.replaceChildren();rows.forEach((values,index)=>{const row=node("tr");headers.forEach((_,i)=>{const td=node("td"),input=node("input",{type:"text","aria-label":"صف "+(index+1)+" عمود "+(i+1)});input.value=values[i]??"";input.addEventListener("input",save);td.append(input);row.append(td)});const action=node("td"),del=btn("حذف",()=>{rows.splice(index,1);renderRows();save()});action.append(del);row.append(action);body.append(row)})}
 function addRow(values=[]){rows.push(headers.map((_,i)=>values[i]??""));renderRows();save()}
 function addCol(){headers.push("عمود "+(headers.length+1));rows.forEach(r=>r.push(""));refreshHeaders();renderRows();save()}
 function removeCol(){if(headers.length<=1){summary.textContent="يجب أن يبقى عمود واحد على الأقل.";return}headers.pop();rows.forEach(r=>r.pop());refreshHeaders();renderRows();save()}
 function calc(mode){const index=Number(column.value),values=rows.map(r=>String(r[index]??"").trim()).filter(v=>v!=="").map(v=>Number(v.replace(",","."))).filter(Number.isFinite);if(!values.length){summary.textContent="لا توجد قيم رقمية في العمود المحدد.";return}const total=values.reduce((a,b)=>a+b,0);summary.textContent=(mode==="sum"?"مجموع ":"متوسط ")+headers[index]+": "+(mode==="sum"?total:total/values.length)}
 function parseCsv(text){text=text.replace(/^\uFEFF/,"");const out=[];let row=[],value="",quoted=false;for(let i=0;i<text.length;i++){const ch=text[i];if(quoted){if(ch==='"'&&text[i+1]==='"'){value+='"';i++}else if(ch==='"')quoted=false;else value+=ch}else if(ch==='"')quoted=true;else if(ch===","){row.push(value);value=""}else if(ch==="\n"){row.push(value.replace(/\r$/,""));out.push(row);row=[];value=""}else value+=ch}if(value.length||row.length){row.push(value.replace(/\r$/,""));out.push(row)}return out.filter(r=>r.some(v=>v!==""))}
 file.addEventListener("change",async()=>{const selected=file.files?.[0];if(!selected)return;try{const parsed=parseCsv(await selected.text());if(!parsed.length)throw new Error("الملف فارغ");const width=Math.max(...parsed.map(r=>r.length));headers=Array.from({length:width},(_,i)=>parsed[0][i]||"عمود "+(i+1));rows=parsed.slice(1).map(r=>Array.from({length:width},(_,i)=>r[i]??""));refreshHeaders();renderRows();summary.textContent="تم استيراد "+rows.length+" صفاً من "+selected.name;save()}catch(e){summary.textContent="تعذر استيراد CSV: "+e.message}file.value=""});
 function exportCsv(){const allRows=[headers,...rows];const csv="\uFEFF"+allRows.map(r=>r.map(v=>'"'+String(v??"").replace(/"/g,'""')+'"').join(",")).join("\r\n");download("lova-data.csv",csv,"text/csv;charset=utf-8")}
 refreshHeaders();renderRows();
}


let draftingDocument=null;

function showDrafting(){
 const prior=saved("drafting");
 draftingDocument=prior.model||createDraftingDocument({id:(currentProject?.id||"draft")+"-drafting",title:(currentProject?.name||"مشروع معماري")+" — لوحة الرسم"});
 if(!validateDraftingDocument(draftingDocument).valid)draftingDocument=createDraftingDocument({id:(currentProject?.id||"draft")+"-drafting"});
 if(currentProject?.previewOnly&&!prior.model){let demo=createDraftingDocument({id:"lova-drafting-preview-model",title:"مخطط سكني تجريبي"});const add=(id,entity,layerId="construction")=>{demo=addDraftingEntity(demo,{id,...entity,layerId})};add("outer-walls",{type:"rectangle",x:260,y:210,width:520,height:340,stroke:4});add("partition-1",{type:"line",x:520,y:210,x2:520,y2:550,stroke:4});add("partition-2",{type:"line",x:520,y:390,x2:780,y2:390,stroke:4});add("window-top",{type:"line",x:390,y:210,x2:500,y2:210,color:"#687747",stroke:5});add("window-bottom",{type:"line",x:610,y:550,x2:720,y2:550,color:"#687747",stroke:5});add("door-swing",{type:"arc",cx:520,cy:390,radius:70,startAngle:0,endAngle:90,color:"#E98235"});add("door-leaf",{type:"line",x:520,y:390,x2:590,y2:390,color:"#E98235",stroke:3});add("room-label-1",{type:"text",x:345,y:350,text:"المعيشة",fontSize:24,color:"#687747"},"annotations");add("room-label-2",{type:"text",x:620,y:300,text:"غرفة نوم",fontSize:22,color:"#687747"},"annotations");add("room-label-3",{type:"text",x:610,y:470,text:"مطبخ",fontSize:22,color:"#687747"},"annotations");add("dimension-width",{type:"dimension",x:260,y:610,x2:780,y2:610,color:"#687747"},"dimensions");add("dimension-height",{type:"dimension",x:840,y:210,x2:840,y2:550,color:"#687747"},"dimensions");add("title-note",{type:"text",x:260,y:155,text:"مخطط سكني تجريبي — الوحدات بالمليمتر",fontSize:20},"annotations");draftingDocument=demo;}
 let activeLayer=draftingDocument.data.activeLayerId||"construction",selectedId="",start=null,preview=null,drag=null,panDrag=null,cadCommand=null,cadCommandSelection=[];
 const width=1200,height=850,ns="http://www.w3.org/2000/svg",history=[structuredClone(draftingDocument)];let historyIndex=0;
 const checkpoint=()=>{const snap=JSON.stringify(draftingDocument);if(JSON.stringify(history[historyIndex])===snap)return;history.splice(historyIndex+1);history.push(JSON.parse(snap));if(history.length>80)history.shift();historyIndex=history.length-1};
 const restore=index=>{if(index<0||index>=history.length)return;historyIndex=index;draftingDocument=structuredClone(history[index]);selectedId="";render();renderLayers();renderProperties();save()};
 header("LOVA Drafting Studio","رسم معماري متجهي قابل للتحرير: ارسم، حدّد، اسحب، اضبط الإحداثيات، استخدم الالتقاط الشبكي والطبقات، ثم صدّر اللوحة. لرسم القوس: ابدأ من مركزه واسحب باتجاه نصف القطر المطلوب.");
 const controls=node("div",{class:"integrated-editor-controls"});
 const tool=node("select",{"aria-label":"أداة الرسم المعماري",id:"draftingTool"});
 [["select","تحديد وتحريك"],["measure","مسطرة قياس"],["compass","فرجار — دائرة من المركز"],["triangle","قالب مثلث"],["pencil","قلم حر"],["polyline","خط متعدد النقاط"],["curve","منحنى ناعم"],["arc","قوس ربع دائري"],["line","خط إنشائي"],["rectangle","مستطيل"],["ellipse","دائرة / بيضاوي"],["dimension","بُعد خطي"],["text","تسمية"],["eraser","ممحاة"]].forEach(([v,t])=>tool.append(node("option",{value:v},t)));
 const paperSize=node("select",{"aria-label":"حجم ورقة الطباعة"});[["A4","A4"],["A3","A3"],["A2","A2"]].forEach(([v,t])=>paperSize.append(node("option",{value:v},t)));paperSize.value=draftingDocument.data.sheet.paperSize||"A3";const orientation=node("select",{"aria-label":"اتجاه ورقة الطباعة"});[["landscape","أفقي"],["portrait","عمودي"]].forEach(([v,t])=>orientation.append(node("option",{value:v},t)));orientation.value=draftingDocument.data.sheet.orientation||"landscape";const scale=node("select",{"aria-label":"مقياس الطباعة الفعلي","title":"يحدد المقياس الحقيقي عند تصدير ورقة الطباعة."});[["1:20","1:20"],["1:50","1:50"],["1:100","1:100"],["1:200","1:200"]].forEach(([v,t])=>scale.append(node("option",{value:v},t)));scale.value=draftingDocument.data.sheet.scale||"1:100";function saveSheet(){try{draftingDocument=updateDraftingSheet(draftingDocument,{paperSize:paperSize.value,orientation:orientation.value,scale:scale.value});checkpoint();save()}catch(e){setStatus(e.message)}}paperSize.addEventListener("change",saveSheet);orientation.addEventListener("change",saveSheet);scale.addEventListener("change",saveSheet);
 const constraint=node("select",{"aria-label":"القيد الهندسي"});[["free","حر"],["horizontal","أفقي"],["vertical","عمودي"],["diagonal-45","زاوية 45°"],["fixed-angle","زاوية ثابتة"]].forEach(([v,t])=>constraint.append(node("option",{value:v},t)));
 const angleInput=node("input",{type:"number",value:"30",step:"1","aria-label":"زاوية الرسم الثابتة بالدرجات",title:"زاوية القيد الثابت بالدرجات"});const panLabel=node("label",{class:"drafting-toggle"},"تحريك اللوحة");const panToggle=node("input",{type:"checkbox","aria-label":"وضع تحريك اللوحة"});panLabel.prepend(panToggle);const snapLabel=node("label",{class:"drafting-toggle"},"التقاط للشبكة");const snap=node("input",{type:"checkbox",checked:true,"aria-label":"التقاط للشبكة"});snapLabel.prepend(snap);const gridSpacing=node("select",{"aria-label":"دقة شبكة الالتقاط","title":"حدد المسافة بين نقاط شبكة الرسم."});[["1","10 سم"],["2","20 سم"],["5","50 سم"],["10","1 متر"],["20","2 متر"],["50","5 أمتار"]].forEach(([value,label])=>gridSpacing.append(node("option",{value},label)));gridSpacing.value=String(draftingDocument.data.gridSpacing||10);gridSpacing.addEventListener("change",()=>{try{draftingDocument=updateDraftingGridSpacing(draftingDocument,Number(gridSpacing.value));updateDraftingGridVisual();checkpoint();save();setStatus("تم حفظ دقة شبكة الالتقاط وتحديث خطوط الشبكة المرئية.")}catch(e){setStatus(e.message)}});const objectSnapLabel=node("label",{class:"drafting-toggle"},"التقاط لنقاط العناصر");const objectSnap=node("input",{type:"checkbox",checked:true,"aria-label":"التقاط لنقاط العناصر"});objectSnapLabel.prepend(objectSnap);
 const color=node("input",{type:"color",value:"#30352B","aria-label":"لون الخط"});const lineStyle=node("select",{"aria-label":"نمط الخط","title":"متصل أو متقطع أو محور أو منقط."});[["continuous","متصل"],["dashed","متقطع"],["center","محور"],["dotted","منقط"]].forEach(([value,label])=>lineStyle.append(node("option",{value},label)));
 const stroke=node("select",{"aria-label":"سماكة القلم"});[["1","رفيع"],["2","متوسط"],["4","سميك"],["6","ثقيل"]].forEach(([v,t])=>stroke.append(node("option",{value:v},t)));const plotWeight=node("select",{"aria-label":"سماكة الطباعة بالملليمتر","title":"سماكة الخط النهائية على الورق."});[["0.13","0.13 مم"],["0.18","0.18 مم"],["0.25","0.25 مم"],["0.35","0.35 مم"],["0.50","0.50 مم"],["0.70","0.70 مم"]].forEach(([v,t])=>plotWeight.append(node("option",{value:v},t)));plotWeight.value="0.25";const fillPattern=node("select",{"aria-label":"نمط التعبئة","title":"يطبق على الأشكال المغلقة الجديدة فقط."});[["none","بلا تعبئة"],["solid","مصمت"],["diagonal","تهشير قطري"],["cross","تهشير متقاطع"]].forEach(([v,t])=>fillPattern.append(node("option",{value:v},t)));
 const dxfInput=node("input",{type:"file",accept:".dxf,text/plain","aria-label":"استيراد ملف DXF"});dxfInput.hidden=true;dxfInput.addEventListener("change",async()=>{const file=dxfInput.files?.[0];if(!file)return;try{const result=importDraftingDxf(draftingDocument,await file.text());draftingDocument=result.document;selectedId="";checkpoint();render();renderLayers();renderProperties();save();setStatus("استوردنا "+result.imported+" عنصراً من ملف DXF. راجع الطبقة النشطة قبل متابعة التحرير.")}catch(e){setStatus("تعذر استيراد DXF: "+e.message)}finally{dxfInput.value=""}});
 const cameraZoomLabel=node("label",{class:"drafting-camera-zoom"},"تقريب العرض");const cameraZoomRange=node("input",{type:"range",min:"25",max:"400",step:"5",value:"100","aria-label":"مستوى تقريب مساحة الرسم"});const cameraZoomValue=node("output",{class:"drafting-camera-zoom-value"},"100%");cameraZoomLabel.append(cameraZoomRange,cameraZoomValue);
 controls.append(tool,paperSize,orientation,scale,constraint,angleInput,panLabel,btn("تكبير +",()=>zoomAt(.8)),btn("تصغير −",()=>zoomAt(1.25)),cameraZoomLabel,btn("ملاءمة الرسم",fitDrawing),btn("إعادة ضبط العرض",()=>{viewBoxState={x:0,y:0,width,height};applyViewBox();setStatus("تمت إعادة عرض اللوحة إلى الإطار الأساسي دون تغيير عناصر المشروع.")}),snapLabel,gridSpacing,objectSnapLabel,color,lineStyle,stroke,plotWeight,fillPattern,btn("تراجع",()=>restore(historyIndex-1)),btn("إعادة",()=>restore(historyIndex+1)),btn("حذف المحدد",()=>{if(!selectedId)return;try{draftingDocument=removeDraftingEntity(draftingDocument,selectedId);selectedId="";checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("نسخ المحدد",()=>{if(!selectedId)return;try{draftingDocument=duplicateDraftingEntity(draftingDocument,selectedId,10,10);selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save();setStatus("تم إنشاء نسخة قابلة للتحرير.")}catch(e){setStatus(e.message)}}),btn("تدوير المحدد",()=>{if(!selectedId)return;const value=Number(prompt("زاوية الدوران بالدرجات:", "90"));if(!Number.isFinite(value))return;try{draftingDocument=rotateDraftingEntity(draftingDocument,selectedId,value);checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("تحجيم SCALE",()=>{if(!selectedId)return;const value=Number(prompt("عامل التحجيم (مثلاً 2 للتكبير للضعف أو 0.5 للتصغير للنصف):","2"));if(!Number.isFinite(value))return;try{draftingDocument=scaleDraftingEntity(draftingDocument,selectedId,value);checkpoint();render();renderProperties();save();setStatus("تم تحجيم العنصر مع الحفاظ على قابلية تحريره.")}catch(e){setStatus(e.message)}}),btn("عكس المحدد",()=>{if(!selectedId)return;const axis=prompt("اكتب vertical للعكس حول محور رأسي أو horizontal حول محور أفقي:", "vertical");if(!axis)return;const value=Number(prompt("إحداثي محور العكس:", "0"));if(!Number.isFinite(value))return;try{draftingDocument=mirrorDraftingEntity(draftingDocument,selectedId,axis,value);checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("إزاحة خط",()=>{if(!selectedId)return;const value=Number(prompt("مسافة الإزاحة بوحدات الرسم (10 وحدات = متر):", "10"));if(!Number.isFinite(value))return;try{draftingDocument=offsetDraftingLine(draftingDocument,selectedId,value);selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("قص TRIM — اختيار خطين",()=>beginCadCommand("trim")),btn("تمديد EXTEND — اختيار خطين",()=>beginCadCommand("extend")),btn("شطف CHAMFER — اختيار خطين",()=>beginCadCommand("chamfer")),btn("تدوير زاوية FILLET — اختيار خطين",()=>beginCadCommand("fillet")),btn("مصفوفة ARRAY",()=>{if(!selectedId)return;const count=Number(prompt("عدد النسخ الإضافية (1–100):","3")),dx=Number(prompt("المسافة الأفقية بين النسخ:","20")),dy=Number(prompt("المسافة العمودية بين النسخ:","0"));try{draftingDocument=arrayDraftingEntity(draftingDocument,selectedId,count,dx,dy);selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("إدراج مكوّن معماري",()=>{const type=prompt("نوع المكوّن: door / window / column / staircase","door");if(!type)return;const x=Number(prompt("إحداثي X بوحدات الرسم:","100")),y=Number(prompt("إحداثي Y بوحدات الرسم:","100")),width=Number(prompt("العرض بوحدات الرسم:","90")),height=Number(prompt("الارتفاع بوحدات الرسم:","210"));try{const result=insertDraftingComponent(draftingDocument,{type:type.trim().toLowerCase(),x,y,width,height,layerId:activeLayer});draftingDocument=result.document;selectedId=result.entityIds[0]||"";checkpoint();render();renderLayers();renderProperties();save();setStatus("أُدرج المكوّن كعناصر هندسية قابلة للتحرير: "+result.entityIds.length+" عناصر.")}catch(e){setStatus("تعذر إدراج المكوّن: "+e.message)}}),btn("تصدير SVG",exportSvg),btn("تصدير ورقة A3 بمقياس حقيقي",exportPrintSvg),btn("تصدير DXF",()=>download("lova-drafting.dxf",exportDraftingDxf(draftingDocument),"application/dxf")),btn("استيراد DXF",()=>dxfInput.click()),dxfInput,btn("تصدير JSON",()=>download("lova-drafting.json",JSON.stringify(draftingDocument,null,2),"application/json")));

 const cadCommandInput=node("input",{type:"text",class:"drafting-command-input",placeholder:"LINE 0 0 100 0 | ARC 50 50 20 0 90 | MOVE 10 5 | TRIM line-id cutter-id","title":"حدد عنصرًا ثم استخدم MOVE dx dy أو COPY dx dy أو ROTATE degrees أو SCALE factor أو MIRROR vertical 0 أو OFFSET distance. لأوامر TRIM/EXTEND/CHAMFER/FILLET حدد الخط الأول واكتب معرّف الخط الثاني ثم القيمة المطلوبة.","aria-label":"سطر أوامر الرسم الهندسي",autocomplete:"off",spellcheck:"false"});
 const cadCommandRun=()=>{const raw=cadCommandInput.value.trim();if(!raw)return;const parts=raw.split(/[\s,]+/),command=(parts.shift()||"").toUpperCase(),values=parts.map(Number);try{
  if(command==="ZOOM"&&parts[0]?.toUpperCase()==="EXTENTS"){fitDrawing();setStatus("تم ملاءمة حدود الرسم ضمن مساحة العرض.");}
  else if(command==="UNDO"){restore(historyIndex-1);}
  else if(command==="REDO"){restore(historyIndex+1);}
  else if(["MOVE","COPY","ROTATE","SCALE","MIRROR","OFFSET"].includes(command)){
   if(!selectedId)throw new Error("حدد عنصرًا أولًا.");
   const expected={MOVE:2,COPY:2,ROTATE:1,SCALE:1,MIRROR:2,OFFSET:1}[command];
   if(command==="MIRROR"){if(parts.length!==2||!["vertical","horizontal"].includes(parts[0].toLowerCase())||!Number.isFinite(Number(parts[1])))throw new Error("صيغة MIRROR: MIRROR vertical 0 أو MIRROR horizontal 0.");}else if(values.length!==expected||!values.every(Number.isFinite))throw new Error("عدد القيم المدخلة غير صحيح لهذا الأمر.");
   if(command==="MOVE")draftingDocument=translateDraftingEntity(draftingDocument,selectedId,values[0],values[1]);
   if(command==="COPY"){draftingDocument=duplicateDraftingEntity(draftingDocument,selectedId,values[0],values[1]);selectedId=draftingDocument.data.entities.at(-1).id;}
   if(command==="ROTATE")draftingDocument=rotateDraftingEntity(draftingDocument,selectedId,values[0]);
   if(command==="SCALE")draftingDocument=scaleDraftingEntity(draftingDocument,selectedId,values[0]);
   if(command==="MIRROR")draftingDocument=mirrorDraftingEntity(draftingDocument,selectedId,parts[0].toLowerCase(),Number(parts[1]));
   if(command==="OFFSET"){draftingDocument=offsetDraftingLine(draftingDocument,selectedId,values[0]);selectedId=draftingDocument.data.entities.at(-1).id;}
   checkpoint();render();renderLayers();renderProperties();save();setStatus("تم تنفيذ "+command+" على العنصر المحدد.");
  }
  else if(["TRIM","EXTEND","CHAMFER","FILLET"].includes(command)){
   if(!selectedId)throw new Error("حدد الخط الأول في مساحة الرسم.");
   const cutterId=parts[0],other=parts[1];
   if(!cutterId||cutterId===selectedId)throw new Error("اكتب معرّف الخط الثاني بعد الأمر.");
   if(command==="TRIM"||command==="EXTEND"){
    const side=other|| (command==="TRIM"?"start":"end");
    draftingDocument=command==="TRIM"?trimDraftingLine(draftingDocument,selectedId,cutterId,side):extendDraftingLine(draftingDocument,selectedId,cutterId,side);
   }else{
    const distance=Number(other);
    if(parts.length!==2||!Number.isFinite(distance)||distance<=0)throw new Error("أدخل معرّف الخط الثاني ومسافة موجبة.");
    draftingDocument=command==="CHAMFER"?chamferDraftingLines(draftingDocument,selectedId,cutterId,distance):filletDraftingLines(draftingDocument,selectedId,cutterId,distance);
    selectedId=draftingDocument.data.entities.at(-1).id;
   }
   checkpoint();render();renderLayers();renderProperties();save();setStatus("تم تنفيذ "+command+" بنجاح.");
  }
  else if(command==="DELETE"||command==="ERASE"){if(!selectedId)throw new Error("حدد عنصرًا أولًا.");draftingDocument=removeDraftingEntity(draftingDocument,selectedId);selectedId="";checkpoint();render();renderLayers();renderProperties();save();}
  else {
   const specs={LINE:{count:4,type:"line"},RECTANGLE:{count:4,type:"rectangle"},RECT:{count:4,type:"rectangle"},CIRCLE:{count:3,type:"circle"},ELLIPSE:{count:4,type:"ellipse"},DIMENSION:{count:4,type:"dimension"},ARC:{count:5,type:"arc"}};
   const spec=specs[command];if(!spec)throw new Error("الأمر غير معروف. الأوامر المدعومة: LINE, RECTANGLE, ELLIPSE, CIRCLE, DIMENSION, ARC, MOVE, COPY, ROTATE, SCALE, MIRROR, OFFSET, TRIM, EXTEND, CHAMFER, FILLET, ZOOM EXTENTS, UNDO, REDO, DELETE.");
   if(values.length!==spec.count||!values.every(Number.isFinite))throw new Error("عدد الإحداثيات غير صحيح أو يحتوي قيمة غير رقمية.");
   const [x,y,a,b]=values;let entity;
   if(spec.type==="arc"){const [cx,cy,radius,startAngle,endAngle]=values;if(radius<=0||startAngle===endAngle)throw new Error("صيغة ARC: ARC cx cy radius startAngle endAngle، بنصف قطر موجب وزاويتين مختلفتين.");entity={type:"arc",cx,cy,radius,startAngle,endAngle};}
   else if(spec.type==="line"||spec.type==="dimension")entity={type:spec.type,x,y,x2:a,y2:b};
   else if(spec.type==="rectangle"||spec.type==="ellipse"){if(a===0||b===0)throw new Error("أبعاد الشكل يجب أن تكون غير صفرية.");entity={type:spec.type,x,y,width:Math.abs(a),height:Math.abs(b)};if(a<0)entity.x=x+a;if(b<0)entity.y=y+b;}
   else {if(a<=0)throw new Error("نصف قطر الدائرة يجب أن يكون موجبًا.");entity={type:"ellipse",x:x-a,y:y-a,width:a*2,height:a*2};}
   draftingDocument=addDraftingEntity(draftingDocument,{id:"cad-command-"+Date.now()+"-"+draftingDocument.data.entities.length,...entity,layerId:activeLayer,color:color.value,stroke:Number(stroke.value),lineStyle:lineStyle.value,lineWeightMm:Number(plotWeight.value),fillPattern:"none"});
   selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save();setStatus("نُفّذ الأمر "+command+" وأُضيف العنصر إلى الطبقة النشطة.");
  }
  cadCommandInput.value="";
 }catch(error){setStatus("تعذر تنفيذ الأمر: "+error.message)}};
 cadCommandInput.addEventListener("keydown",event=>{if(event.key==="Enter"){cadCommandRun();event.preventDefault()}});
 controls.append(node("span",{class:"drafting-command-label"},"سطر الأوامر"),cadCommandInput,btn("تنفيذ ↵",cadCommandRun));
 stage.append(controls);
 const layout=node("div",{class:"drafting-layout"}),layerPanel=node("aside",{class:"drafting-layers"});layerPanel.append(node("strong",{},"الطبقات"));
 const layerNameInput=node("input",{type:"text",placeholder:"اسم طبقة جديدة","aria-label":"اسم طبقة الرسم"});const layerTools=node("div",{class:"drafting-layer-tools"});layerTools.append(layerNameInput,btn("إضافة طبقة",()=>{const name=layerNameInput.value.trim();if(!name){setStatus("اكتب اسم الطبقة أولاً.");return}try{draftingDocument=addDraftingLayer(draftingDocument,{name});activeLayer=draftingDocument.data.layers.at(-1).id;draftingDocument.data.activeLayerId=activeLayer;layerNameInput.value="";checkpoint();renderLayers();save()}catch(e){setStatus(e.message)}}),btn("إعادة تسمية",()=>{const layer=draftingDocument.data.layers.find(x=>x.id===activeLayer);if(!layer)return;const name=prompt("الاسم الجديد للطبقة:",layer.name);if(name===null)return;try{draftingDocument=updateDraftingLayer(draftingDocument,activeLayer,{name});checkpoint();renderLayers();save()}catch(e){setStatus(e.message)}}),btn("حذف الطبقة",()=>{if(draftingDocument.data.layers.length<=1){setStatus("يجب إبقاء طبقة واحدة على الأقل.");return}const target=draftingDocument.data.layers.find(x=>x.id!==activeLayer&&!x.locked);if(!target){setStatus("افتح طبقة وجهة لنقل العناصر إليها.");return}if(!confirm("سيتم نقل عناصر الطبقة إلى "+target.name+" ثم حذفها. متابعة؟"))return;try{draftingDocument=removeDraftingLayer(draftingDocument,activeLayer,{moveEntitiesTo:target.id});activeLayer=draftingDocument.data.activeLayerId;selectedId="";checkpoint();renderLayers();render();renderProperties();save()}catch(e){setStatus(e.message)}}));const layerList=node("div",{class:"drafting-layer-list"});layerPanel.append(layerTools,layerList);
 const properties=node("section",{class:"drafting-properties"});properties.append(node("strong",{},"خصائص العنصر"));
 const propFields=node("div",{class:"drafting-property-fields"});properties.append(propFields);layerPanel.append(properties);
 const canvasWrap=node("div",{class:"drafting-canvas-wrap"}),svg=document.createElementNS(ns,"svg");svg.setAttribute("viewBox","0 0 "+width+" "+height);svg.setAttribute("role","img");svg.setAttribute("aria-label","لوحة الرسم المعماري");svg.setAttribute("tabindex","0");svg.classList.add("drafting-canvas");
 svg.innerHTML='<defs><marker id="draftDimensionArrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0L6 3L0 6Z" fill="#687747"/></marker><pattern id="draftGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#343a30" stroke-width="1"/></pattern><pattern id="draftGridMajor" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M100 0H0V100" fill="none" stroke="#4b5541" stroke-width="1.3"/></pattern><pattern id="draftFillDiagonal" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M-2 2L2 -2 M0 10L10 0 M8 12L12 8" fill="none" stroke="#687747" stroke-width="1.2"/></pattern><pattern id="draftFillCross" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M-2 2L2 -2 M0 10L10 0 M8 12L12 8 M-2 8L2 12 M0 0L10 10 M8 -2L12 2" fill="none" stroke="#687747" stroke-width="1"/></pattern></defs><rect width="1200" height="850" fill="#171916"/><rect width="1200" height="850" fill="url(#draftGrid)"/><rect width="1200" height="850" fill="url(#draftGridMajor)"/><rect x="25" y="25" width="1150" height="800" fill="none" stroke="#687747" stroke-width="1.5"/>';function updateDraftingGridVisual(){const step=Math.max(.1,Number(gridSpacing.value)||10),major=step*5,minorPattern=svg.querySelector("#draftGrid"),majorPattern=svg.querySelector("#draftGridMajor");minorPattern?.setAttribute("width",String(step));minorPattern?.setAttribute("height",String(step));minorPattern?.querySelector("path")?.setAttribute("d","M"+step+" 0H0V"+step);majorPattern?.setAttribute("width",String(major));majorPattern?.setAttribute("height",String(major));majorPattern?.querySelector("path")?.setAttribute("d","M"+major+" 0H0V"+major)}updateDraftingGridVisual();
 canvasWrap.append(svg);layout.append(layerPanel,canvasWrap);stage.append(layout);let viewBoxState={x:0,y:0,width,height};function updateZoomControls(){const percent=Math.round(width/viewBoxState.width*100);cameraZoomRange.value=String(Math.max(25,Math.min(400,percent)));cameraZoomValue.textContent=percent+"%"}function applyViewBox(){svg.setAttribute("viewBox",[viewBoxState.x,viewBoxState.y,viewBoxState.width,viewBoxState.height].join(" "));updateZoomControls()}function setZoomPercent(value){const percent=Number(value);if(!Number.isFinite(percent)||percent<=0)return;const factor=100/percent,center={x:viewBoxState.x+viewBoxState.width/2,y:viewBoxState.y+viewBoxState.height/2};viewBoxState={x:center.x-width*factor/2,y:center.y-height*factor/2,width:width*factor,height:height*factor};applyViewBox()}cameraZoomRange.addEventListener("input",()=>setZoomPercent(cameraZoomRange.value));function zoomAt(factor,anchor=null){const center=anchor||{x:viewBoxState.x+viewBoxState.width/2,y:viewBoxState.y+viewBoxState.height/2},nextWidth=Math.max(120,Math.min(4800,viewBoxState.width*factor)),nextHeight=Math.max(85,Math.min(3400,viewBoxState.height*factor)),ratioX=nextWidth/viewBoxState.width,ratioY=nextHeight/viewBoxState.height;viewBoxState={x:center.x-(center.x-viewBoxState.x)*ratioX,y:center.y-(center.y-viewBoxState.y)*ratioY,width:nextWidth,height:nextHeight};applyViewBox()}function fitDrawing(){const nodes=[...svg.querySelectorAll("[data-entity]")];if(!nodes.length){viewBoxState={x:0,y:0,width,height};applyViewBox();return}let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity;try{for(const n of nodes){const b=n.getBBox();left=Math.min(left,b.x);top=Math.min(top,b.y);right=Math.max(right,b.x+b.width);bottom=Math.max(bottom,b.y+b.height)}}catch{setStatus("تعذر حساب حدود الرسم لملاءمة العرض.");return}const pad=Math.max(40,(right-left+bottom-top)*.06),w=Math.max(120,right-left+pad*2),h=Math.max(85,bottom-top+pad*2),ratio=width/height;let vw=w,vh=h;if(vw/vh>ratio)vh=vw/ratio;else vw=vh*ratio;viewBoxState={x:(left+right-vw)/2,y:(top+bottom-vh)/2,width:vw,height:vh};applyViewBox()}svg.addEventListener("wheel",event=>{event.preventDefault();zoomAt(event.deltaY<0?.85:1.18,point(event))},{passive:false});
 const statusLine=node("p",{class:"drafting-status"},"لوحة رسم متريّة • 10 وحدات رسم = متر واحد • تصدير A3 يضبط المقياس فعلياً ويمنع تصدير رسم لا يتسع للورقة.");stage.append(statusLine);
 function point(event){const p=svg.createSVGPoint();p.x=event.clientX;p.y=event.clientY;const m=svg.getScreenCTM();if(!m)return{x:0,y:0};const q=p.matrixTransform(m.inverse());return{x:q.x,y:q.y}}
 function beginCadCommand(command){cadCommand=command;cadCommandSelection=[];setStatus(({trim:"TRIM",extend:"EXTEND",chamfer:"CHAMFER",fillet:"FILLET"})[command]+" — اختر الخط الأول ثم الخط الثاني مباشرة من اللوحة.");}
 function completeCadCommand(){const [target,other]=cadCommandSelection.map(id=>draftingDocument.data.entities.find(item=>item.id===id));const command=cadCommand;cadCommand=null;cadCommandSelection=[];try{if(command==="trim"){const keep=prompt("أي جزء تريد الاحتفاظ به من الخط الأول؟ اكتب start أو end:","start");if(!keep)return;draftingDocument=trimDraftingLine(draftingDocument,target.id,other.id,keep)}else if(command==="extend"){const endpoint=prompt("أي طرف تريد تمديده؟ اكتب start أو end:","end");if(!endpoint)return;draftingDocument=extendDraftingLine(draftingDocument,target.id,other.id,endpoint)}else if(command==="chamfer"){const distance=Number(prompt("مسافة الشطف بوحدات الرسم (10 وحدات = متر):","10"));if(!Number.isFinite(distance))return;draftingDocument=chamferDraftingLines(draftingDocument,target.id,other.id,distance)}else if(command==="fillet"){const radius=Number(prompt("نصف قطر التدوير بوحدات الرسم (10 وحدات = متر):","10"));if(!Number.isFinite(radius))return;draftingDocument=filletDraftingLines(draftingDocument,target.id,other.id,radius);selectedId=draftingDocument.data.entities.at(-1).id}checkpoint();render();renderProperties();save();setStatus("اكتمل أمر "+command.toUpperCase()+" على الخطين المحددين.")}catch(e){setStatus("تعذر تنفيذ الأمر: "+e.message)}}
 function snapped(p){const step=Math.max(.1,Number(gridSpacing.value)||10);return snap.checked?{x:Math.round(p.x/step)*step,y:Math.round(p.y/step)*step}:{x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10}}
 function objectSnapTolerance(){const rect=svg.getBoundingClientRect();return rect.width>0?12*viewBoxState.width/rect.width:2}
 function objectSnapped(p,excludeId=null){if(!objectSnap.checked)return p;const hit=findDraftingSnapPoint(draftingDocument,p,objectSnapTolerance(),excludeId);return hit?{x:hit.x,y:hit.y}:p}
 function el(tag,attrs){const n=document.createElementNS(ns,tag);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n}
 const snapIndicator=el("circle",{r:9,fill:"none",stroke:"#E98235","stroke-width":2,"stroke-dasharray":"3 2","data-snap-indicator":"1","pointer-events":"none"});snapIndicator.style.display="none";svg.append(snapIndicator);
 function render(){
  svg.querySelectorAll("[data-entity]").forEach(n=>n.remove());
  for(const item of draftingDocument.data.entities){
   const layer=draftingDocument.data.layers.find(l=>l.id===item.layerId);if(layer&&!layer.visible)continue;
   let shape;const dashPatterns={continuous:null,dashed:"12 7",center:"18 5 3 5",dotted:"2 6"};const common={fill:"none",stroke:item.color||layer?.color||"#30352B","stroke-width":item.stroke||2,...(dashPatterns[item.lineStyle||layer?.lineStyle]?[{"stroke-dasharray":dashPatterns[item.lineStyle||layer?.lineStyle]}]:{}),"stroke-linecap":"round","stroke-linejoin":"round","data-entity":item.id,"vector-effect":"non-scaling-stroke"};
   if(item.type==="line")shape=el("line",{...common,x1:item.x,y1:item.y,x2:item.x2,y2:item.y2});
   else if(item.type==="rectangle")shape=el("rect",{...common,fill:item.fillPattern==="solid"?(item.color||layer?.color||"#687747"):item.fillPattern==="diagonal"?"url(#draftFillDiagonal)":item.fillPattern==="cross"?"url(#draftFillCross)":"none",x:item.x,y:item.y,width:item.width,height:item.height,transform:`rotate(${item.rotation||0} ${item.x+item.width/2} ${item.y+item.height/2})`});
   else if(item.type==="ellipse")shape=el("ellipse",{...common,fill:item.fillPattern==="solid"?(item.color||layer?.color||"#687747"):item.fillPattern==="diagonal"?"url(#draftFillDiagonal)":item.fillPattern==="cross"?"url(#draftFillCross)":"none",cx:item.x+item.width/2,cy:item.y+item.height/2,rx:Math.abs(item.width/2),ry:Math.abs(item.height/2),transform:`rotate(${item.rotation||0} ${item.x+item.width/2} ${item.y+item.height/2})`});
   else if(["pencil","polyline","curve"].includes(item.type))shape=el("path",{...common,fill:item.closed?(item.fillPattern==="solid"?(item.color||layer?.color||"#687747"):item.fillPattern==="diagonal"?"url(#draftFillDiagonal)":item.fillPattern==="cross"?"url(#draftFillCross)":"none"):"none",d:(item.path||"")+(item.closed?" Z":"")});
   else if(item.type==="arc"){const a=item.startAngle*Math.PI/180,b=item.endAngle*Math.PI/180,sx=item.cx+item.radius*Math.cos(a),sy=item.cy+item.radius*Math.sin(a),ex=item.cx+item.radius*Math.cos(b),ey=item.cy+item.radius*Math.sin(b),raw=item.endAngle-item.startAngle,delta=((raw%360)+360)%360,full=Math.abs(raw)>=359.999&&delta<.001,d=full?"M "+sx+" "+sy+" A "+item.radius+" "+item.radius+" 0 1 1 "+(item.cx-item.radius*Math.cos(a))+" "+(item.cy-item.radius*Math.sin(a))+" A "+item.radius+" "+item.radius+" 0 1 1 "+sx+" "+sy:"M "+sx+" "+sy+" A "+item.radius+" "+item.radius+" 0 "+(delta>180?1:0)+" 1 "+ex+" "+ey;shape=el("path",{...common,d})}
   else if(item.type==="dimension"){const dx=item.x2-item.x,dy=item.y2-item.y,length=Math.hypot(dx,dy)||1,nx=dy/length,ny=-dx/length,offset=item.dimensionTextOffset??8,tick=8,tx=(item.x+item.x2)/2+nx*offset,ty=(item.y+item.y2)/2+ny*offset,ink=item.color||layer?.color||"#687747";shape=el("g",{...common});shape.append(el("line",{x1:item.x,y1:item.y,x2:item.x2,y2:item.y2,stroke:ink,"stroke-width":1.5,"marker-start":"url(#draftDimensionArrow)","marker-end":"url(#draftDimensionArrow)"}),el("line",{x1:item.x-nx*tick,y1:item.y-ny*tick,x2:item.x+nx*tick,y2:item.y+ny*tick,stroke:ink}),el("line",{x1:item.x2-nx*tick,y1:item.y2-ny*tick,x2:item.x2+nx*tick,y2:item.y2+ny*tick,stroke:ink}));const label=el("text",{x:tx,y:ty,fill:ink,"font-size":item.dimensionTextHeight||15,"text-anchor":"middle",stroke:"none"});const precision=Math.max(0,Math.min(4,Number.isInteger(item.dimensionPrecision)?item.dimensionPrecision:2));label.textContent=(item.dimensionPrefix||"")+(length/10).toFixed(precision)+(item.dimensionSuffix??" م");shape.append(label)}
   else if(item.type==="text"){shape=el("text",{...common,x:item.x,y:item.y,fill:item.color||layer?.color||"#30352B","font-size":item.fontSize||20,"text-anchor":({left:"start",center:"middle",right:"end"})[item.textAlign]||"start",transform:item.rotation?`rotate(${item.rotation} ${item.x} ${item.y})`:undefined,stroke:"none"});shape.textContent=item.text||"ملاحظة"}
   if(shape){if(item.id===selectedId){shape.setAttribute("stroke","#E98235");shape.setAttribute("stroke-width",Math.max(3,Number(item.stroke||2)+1))}svg.append(shape)}
  }
  renderDraftingGrips();
 }

 function renderDraftingGrips(){
  svg.querySelectorAll("[data-drafting-grip]").forEach(n=>n.remove());
  const item=draftingDocument.data.entities.find(e=>e.id===selectedId);if(!item)return;
  const layer=draftingDocument.data.layers.find(l=>l.id===item.layerId);if(layer?.locked||!layer?.visible)return;
  let points=[];
  if(item.type==="line"||item.type==="dimension")points=[["start",item.x,item.y],["end",item.x2,item.y2]];
  else if(item.type==="rectangle"||item.type==="ellipse")points=[["nw",item.x,item.y],["ne",item.x+item.width,item.y],["sw",item.x,item.y+item.height],["se",item.x+item.width,item.y+item.height]];
  else if(["pencil","polyline","curve"].includes(item.type))points=parseDraftingPath(item.path).map((p,i)=>["vertex-"+i,p.x,p.y]);
  else if(item.type==="arc"){const a=item.startAngle*Math.PI/180,b=item.endAngle*Math.PI/180,raw=item.endAngle-item.startAngle,delta=Math.abs(raw)>=359.999&&Math.abs(raw%360)<.001?360:((raw%360)+360)%360,middle=a+delta*Math.PI/360;points=[["arc-center",item.cx,item.cy],["arc-radius",item.cx+item.radius*Math.cos(middle),item.cy+item.radius*Math.sin(middle)],["arc-start",item.cx+item.radius*Math.cos(a),item.cy+item.radius*Math.sin(a)],["arc-end",item.cx+item.radius*Math.cos(b),item.cy+item.radius*Math.sin(b)]]}
  else return;
  for(const [handle,x,y] of points)svg.append(el("circle",{cx:x,cy:y,r:7,fill:"#fff",stroke:"#E98235","stroke-width":2,"data-drafting-grip":handle,"data-grip-entity":item.id,"vector-effect":"non-scaling-stroke"}));
 }
 function renderProperties(){
  propFields.replaceChildren();const item=draftingDocument.data.entities.find(e=>e.id===selectedId);
  if(!item){propFields.append(node("p",{class:"drafting-empty"},"حدد عنصراً لعرض إحداثياته وتعديل أبعاده."));return}
  const layer=draftingDocument.data.layers.find(entry=>entry.id===item.layerId);
  const metrics=calculateDraftingEntityMetrics(item),metricParts=[];if(metrics.length!==null)metricParts.push("الطول: "+metrics.length.toFixed(2)+" م");if(metrics.area!==null)metricParts.push("المساحة: "+metrics.area.toFixed(2)+" م²");if(metricParts.length)propFields.append(node("p",{class:"drafting-empty"},metricParts.join(" • ")));
  const styleLabel=node("label",{},"لون العنصر"),styleColor=node("input",{type:"color",value:item.color||layer?.color||"#30352B","aria-label":"لون العنصر"});styleColor.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{color:styleColor.value});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(styleLabel,styleColor);
  const weightLabel=node("label",{},"سماكة الخط على الشاشة"),weight=node("select",{"aria-label":"سماكة خط العنصر"});[["1","رفيع"],["2","متوسط"],["4","سميك"],["6","ثقيل"]].forEach(([v,t])=>weight.append(node("option",{value:v},t)));weight.value=String(item.stroke||2);weight.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{stroke:Number(weight.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(weightLabel,weight);const printWeightLabel=node("label",{},"سماكة الطباعة (مم)"),printWeight=node("select",{"aria-label":"سماكة الطباعة للعنصر"});[0.13,0.18,0.25,0.35,0.5,0.7].forEach(v=>printWeight.append(node("option",{value:String(v)},v.toFixed(2)+" مم")));printWeight.value=String(item.lineWeightMm||layer?.lineWeightMm||0.25);printWeight.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{lineWeightMm:Number(printWeight.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(printWeightLabel,printWeight);const lineStyleLabel=node("label",{},"نمط الخط"),entityLineStyle=node("select",{"aria-label":"نمط خط العنصر"});[["continuous","متصل"],["dashed","متقطع"],["center","محور"],["dotted","منقط"]].forEach(([value,label])=>entityLineStyle.append(node("option",{value},label)));entityLineStyle.value=item.lineStyle||layer?.lineStyle||"continuous";entityLineStyle.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{lineStyle:entityLineStyle.value});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(lineStyleLabel,entityLineStyle);
  const layerLabel=node("label",{},"طبقة العنصر"),layerSelect=node("select",{"aria-label":"نقل العنصر إلى طبقة"});draftingDocument.data.layers.forEach(layer=>{const option=node("option",{value:layer.id},layer.name);option.disabled=layer.locked&&layer.id!==item.layerId;layerSelect.append(option)});layerSelect.value=item.layerId;layerSelect.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{layerId:layerSelect.value});checkpoint();render();renderLayers();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(layerLabel,layerSelect);
  const fields=["x","y","x2","y2","width","height","rotation","cx","cy","radius","startAngle","endAngle"].filter(k=>Number.isFinite(item[k]));
  fields.forEach(key=>{const label=node("label",{},({x:"X",y:"Y",x2:"X النهاية",y2:"Y النهاية",width:"العرض",height:"الارتفاع",rotation:"زاوية الدوران",cx:"مركز القوس X",cy:"مركز القوس Y",radius:"نصف القطر",startAngle:"زاوية البداية",endAngle:"زاوية النهاية"})[key]);const input=node("input",{type:"number",step:"0.1",value:String(Math.round(item[key]*10)/10)});input.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{[key]:Number(input.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(label,input)});
  if(["pencil","polyline","curve"].includes(item.type)){
   const closedLabel=node("label",{},"إغلاق المسار لتكوين شكل مغلق"),closedToggle=node("input",{type:"checkbox","aria-label":"إغلاق المسار"});closedToggle.checked=Boolean(item.closed);closedToggle.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{closed:closedToggle.checked});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(closedLabel,closedToggle);
   const pathTools=node("div",{class:"drafting-path-tools"});
   pathTools.append(btn("إضافة نقطة وسطية",()=>{try{const points=parseDraftingPath(item.path);if(points.length<2)return;const segment=Number(prompt("رقم المقطع بين النقاط (يبدأ من 1):","1"))-1;draftingDocument=insertDraftingPathPoint(draftingDocument,item.id,segment);checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}),btn("حذف نقطة",()=>{try{const points=parseDraftingPath(item.path);const index=Number(prompt("رقم النقطة للحذف (يبدأ من 1):",String(points.length)))-1;draftingDocument=removeDraftingPathPoint(draftingDocument,item.id,index);checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}));
   propFields.append(node("p",{class:"drafting-empty"},"اسحب مقابض النقاط البرتقالية لتعديل المسار مباشرة."),pathTools);
  }
  if(item.type==="arc")propFields.append(node("p",{class:"drafting-empty"},"اسحب مركز القوس أو مقبض نصف القطر أو طرفي القوس لتعديل هندسته."));
  if(item.type==="text"){const label=node("label",{},"النص"),input=node("input",{type:"text",value:item.text||""});input.addEventListener("change",()=>{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{text:input.value});checkpoint();render();renderProperties();save()});propFields.append(label,input);const sizeLabel=node("label",{},"حجم النص"),size=node("input",{type:"number",min:"1",max:"500",step:"0.5",value:String(item.fontSize||20)});size.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{fontSize:Math.max(1,Math.min(500,Number(size.value)))});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(sizeLabel,size);const alignLabel=node("label",{},"محاذاة النص"),align=node("select",{"aria-label":"محاذاة النص"});[["left","يسار"],["center","وسط"],["right","يمين"]].forEach(([value,caption])=>align.append(node("option",{value},caption)));align.value=item.textAlign||"left";align.addEventListener("change",()=>{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{textAlign:align.value});checkpoint();render();renderProperties();save()});propFields.append(alignLabel,align);propFields.append(node("p",{class:"drafting-empty"},"يمكنك تعديل زاوية النص من حقل زاوية الدوران أعلاه."))}
  if(item.type==="dimension"){
   const lines=draftingDocument.data.entities.filter(e=>e.type==="line");
   const label=node("label",{},"ربط البعد بخط هندسي");
   const targetSelect=node("select",{"aria-label":"الخط المرتبط بالبعد"});
   lines.forEach(line=>targetSelect.append(node("option",{value:line.id},line.id)));
   if(item.targetEntityId&&lines.some(line=>line.id===item.targetEntityId))targetSelect.value=item.targetEntityId;
   const linkButton=btn("ربط / تحديث البعد",()=>{try{if(!targetSelect.value)throw new Error("أضف خطاً هندسياً أولاً.");draftingDocument=associateDraftingDimension(draftingDocument,item.id,targetSelect.value);checkpoint();render();renderProperties();save();setStatus("أصبح البعد مرتبطاً بالخط ويتحدث عند تعديل هندسته.")}catch(e){setStatus(e.message)}});
   if(!lines.length)targetSelect.disabled=true;
   propFields.append(label,targetSelect,linkButton);
   const dimensionTextHeightLabel=node("label",{},"ارتفاع نص البعد"),dimensionTextHeight=node("input",{type:"number",min:"1",max:"200",step:"0.5",value:String(item.dimensionTextHeight||15)});dimensionTextHeight.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{dimensionTextHeight:Math.max(1,Math.min(200,Number(dimensionTextHeight.value)))});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(dimensionTextHeightLabel,dimensionTextHeight);const dimensionOffsetLabel=node("label",{},"إزاحة نص البعد"),dimensionOffset=node("input",{type:"number",min:"0",max:"200",step:"0.5",value:String(item.dimensionTextOffset??8)});dimensionOffset.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{dimensionTextOffset:Math.max(0,Math.min(200,Number(dimensionOffset.value)))});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(dimensionOffsetLabel,dimensionOffset);
   const dimensionFields=[
    ["بادئة البعد","dimensionPrefix",item.dimensionPrefix||""],
    ["لاحقة البعد","dimensionSuffix",item.dimensionSuffix??" م"]
   ];
   dimensionFields.forEach(([caption,key,value])=>{const fieldLabel=node("label",{},caption),field=node("input",{type:"text",value,"aria-label":caption});field.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{[key]:field.value});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});propFields.append(fieldLabel,field)});
   const precisionLabel=node("label",{},"المنازل العشرية للبعد"),precisionSelect=node("select",{"aria-label":"المنازل العشرية للبعد"});
   [0,1,2,3,4].forEach(value=>precisionSelect.append(node("option",{value:String(value)},String(value))));
   precisionSelect.value=String(Number.isInteger(item.dimensionPrecision)?item.dimensionPrecision:2);
   precisionSelect.addEventListener("change",()=>{try{draftingDocument=updateDraftingEntity(draftingDocument,item.id,{dimensionPrecision:Number(precisionSelect.value)});checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}});
   propFields.append(precisionLabel,precisionSelect);
   if(item.targetEntityId)propFields.append(node("p",{class:"drafting-empty"},"هذا البعد مرتبط بالخط "+item.targetEntityId+" ويتتبع نقاطه."));
  }
  const hint=node("p",{class:"drafting-empty"},"اسحب العنصر لتحريكه. مفاتيح الأسهم تحركه بمقدار 0.1 متر؛ مع Shift بمقدار 1 متر.");propFields.append(hint);
 }
 function renderLayers(){layerList.replaceChildren();draftingDocument.data.layers.forEach((layer,index)=>{const row=node("div",{class:"drafting-layer-row"});const pick=btn((activeLayer===layer.id?"● ":"○ ")+layer.name,()=>{activeLayer=layer.id;draftingDocument.data.activeLayerId=layer.id;color.value=layer.color||"#30352B";lineStyle.value=layer.lineStyle||"continuous";plotWeight.value=String(layer.lineWeightMm||0.25);renderLayers();save();setStatus("الطبقة النشطة: "+layer.name+" — تم تحميل لونها ونمطها وسماكة الطباعة الافتراضية.")});pick.classList.toggle("active",activeLayer===layer.id);const visible=node("input",{type:"checkbox","aria-label":"إظهار "+layer.name});visible.checked=layer.visible;visible.addEventListener("change",()=>{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{visible:visible.checked});checkpoint();render();save()});const locked=node("input",{type:"checkbox","aria-label":"قفل "+layer.name});locked.checked=layer.locked;locked.addEventListener("change",()=>{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{locked:locked.checked});checkpoint();renderLayers();save()});const up=btn("↑",()=>{try{draftingDocument=reorderDraftingLayer(draftingDocument,layer.id,"up");checkpoint();renderLayers();save();setStatus("تم رفع الطبقة في ترتيب القائمة.")}catch(e){setStatus(e.message)}}),down=btn("↓",()=>{try{draftingDocument=reorderDraftingLayer(draftingDocument,layer.id,"down");checkpoint();renderLayers();save();setStatus("تم خفض الطبقة في ترتيب القائمة.")}catch(e){setStatus(e.message)}});up.disabled=index===0;down.disabled=index===draftingDocument.data.layers.length-1;up.setAttribute("aria-label","رفع طبقة "+layer.name);down.setAttribute("aria-label","خفض طبقة "+layer.name);const color=node("input",{type:"color",value:layer.color||"#30352B","aria-label":"لون الطبقة "+layer.name});color.addEventListener("change",()=>{try{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{color:color.value});checkpoint();render();save();setStatus("تم تحديث لون الطبقة وعرض عناصرها.")}catch(e){setStatus(e.message)}});const lineStyle=node("select",{"aria-label":"نمط خطوط الطبقة "+layer.name});[["continuous","متصل"],["dashed","متقطع"],["center","محور"],["dotted","منقط"]].forEach(([value,label])=>lineStyle.append(node("option",{value},label)));lineStyle.value=layer.lineStyle||"continuous";lineStyle.addEventListener("change",()=>{try{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{lineStyle:lineStyle.value});checkpoint();render();save();setStatus("تم تحديث نمط خطوط الطبقة.")}catch(e){setStatus(e.message)}});const weight=node("select",{"aria-label":"سماكة طباعة الطبقة "+layer.name});[0.13,0.18,0.25,0.35,0.5,0.7].forEach(value=>weight.append(node("option",{value:String(value)},value.toFixed(2)+" مم")));weight.value=String(layer.lineWeightMm||0.25);weight.addEventListener("change",()=>{try{draftingDocument=updateDraftingLayer(draftingDocument,layer.id,{lineWeightMm:Number(weight.value)});checkpoint();render();save();setStatus("تم تحديث سماكة طباعة الطبقة.")}catch(e){setStatus(e.message)}});row.append(pick,visible,locked,color,lineStyle,weight,up,down);layerList.append(row)})}
 function exportSvg(){const out=svg.cloneNode(true);out.querySelectorAll("[data-entity]").forEach(n=>n.removeAttribute("data-entity"));out.querySelectorAll("[data-drafting-grip],[data-snap-indicator],[data-preview]").forEach(n=>n.remove());out.setAttribute("xmlns",ns);out.setAttribute("width","1200");out.setAttribute("height","850");out.setAttribute("viewBox","0 0 1200 850");download("lova-drafting.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")}
 function exportPrintSvg(){
  const denominator=Number((draftingDocument.data.sheet.scale||"1:100").split(":")[1]);if(![20,50,100,200].includes(denominator)){setStatus("مقياس الطباعة غير مدعوم.");return}
  const sizes={A4:[297,210],A3:[420,297],A2:[594,420]},paper=draftingDocument.data.sheet.paperSize||"A3",orientationValue=draftingDocument.data.sheet.orientation||"landscape";
  if(!sizes[paper]){setStatus("حجم الورق غير مدعوم.");return}
  let [paperWidth,paperHeight]=sizes[paper];if(orientationValue==="portrait")[paperWidth,paperHeight]=[paperHeight,paperWidth];
  const margin=10,usableWidth=paperWidth-margin*2,usableHeight=paperHeight-margin*2;
  const visible=draftingDocument.data.entities.filter(item=>draftingDocument.data.layers.find(layer=>layer.id===item.layerId)?.visible!==false);
  if(!visible.length){setStatus("أضف عناصر إلى اللوحة قبل تصديرها.");return}
  const nodes=visible.map(item=>svg.querySelector('[data-entity="'+CSS.escape(item.id)+'"]')).filter(Boolean);
  if(nodes.length!==visible.length){setStatus("تعذر حساب حدود جميع العناصر؛ أعد رسم اللوحة ثم حاول.");return}
  let bounds={left:Infinity,top:Infinity,right:-Infinity,bottom:-Infinity};
  try{for(const element of nodes){const b=element.getBBox();bounds.left=Math.min(bounds.left,b.x);bounds.top=Math.min(bounds.top,b.y);bounds.right=Math.max(bounds.right,b.x+b.width);bounds.bottom=Math.max(bounds.bottom,b.y+b.height)}}catch(e){setStatus("تعذر حساب حدود الطباعة في هذا المتصفح.");return}
  const factor=100/denominator,printWidth=(bounds.right-bounds.left)*factor,printHeight=(bounds.bottom-bounds.top)*factor;
  if(printWidth>usableWidth||printHeight>usableHeight){setStatus("الرسم أكبر من ورقة "+paper+" عند "+draftingDocument.data.sheet.scale+". اختر ورقة أكبر أو مقياساً أصغر؛ لن يتم تغيير المقياس تلقائياً.");return}
  const out=el("svg",{xmlns:ns,width:paperWidth+"mm",height:paperHeight+"mm",viewBox:"0 0 "+paperWidth+" "+paperHeight,version:"1.1"});
  out.append(el("rect",{x:0,y:0,width:paperWidth,height:paperHeight,fill:"#fff"}),el("rect",{x:margin,y:margin,width:usableWidth,height:usableHeight,fill:"none",stroke:"#687747","stroke-width":.25}));
  const group=el("g",{transform:"translate("+(paperWidth/2-(bounds.left+bounds.right)/2*factor)+" "+(paperHeight/2-(bounds.top+bounds.bottom)/2*factor)+") scale("+factor+")"});
  nodes.forEach((element,index)=>{const copy=element.cloneNode(true);copy.removeAttribute("data-entity");copy.removeAttribute("vector-effect");copy.querySelectorAll("[data-drafting-grip],[data-snap-indicator],[data-preview]").forEach(n=>n.remove());const weight=Number(visible[index].lineWeightMm||({1:.13,2:.25,4:.5,6:.7})[visible[index].stroke||2]||.25),sourceWeight=weight/factor;copy.setAttribute("stroke-width",String(sourceWeight));if(copy.tagName.toLowerCase()==="text")copy.setAttribute("font-size",String(2.5/factor));copy.querySelectorAll("line,path,rect,ellipse,text").forEach(child=>{child.removeAttribute("vector-effect");child.setAttribute("stroke-width",String(sourceWeight));if(child.tagName.toLowerCase()==="text")child.setAttribute("font-size",String(2.5/factor))});group.append(copy)});
  out.append(group);
  const title=el("text",{x:paperWidth/2,y:paperHeight-4,"font-size":2.5,"text-anchor":"middle",fill:"#30352B"});title.textContent=(draftingDocument.title||"LOVA Drafting")+" • "+paper+" • "+draftingDocument.data.sheet.scale+" • اطبع بالحجم الفعلي 100%";out.append(title);
  download("lova-drafting-"+paper+"-"+draftingDocument.data.sheet.scale.replace(":","-")+".svg",new XMLSerializer().serializeToString(out),"image/svg+xml");setStatus("تم تجهيز ورقة "+paper+" بمقياس هندسي "+draftingDocument.data.sheet.scale+". اطبع بالحجم الفعلي 100% وألغِ Fit to page.");
 }
 svg.addEventListener("pointerdown",event=>{
  const p=objectSnapped(snapped(point(event))),mode=tool.value;if(panToggle.checked&&mode==="select"){panDrag={clientX:event.clientX,clientY:event.clientY,view:{...viewBoxState}};svg.setPointerCapture(event.pointerId);return}
  if(mode==="measure"){if(!start){svg.querySelectorAll("[data-measurement]").forEach(n=>n.remove());start=p;preview=[p];setStatus("نقطة البداية محددة؛ اختر نقطة النهاية لقياس المسافة.")}else{const end=p,distance=Math.hypot(end.x-start.x,end.y-start.y),group=node("g",{"data-measurement":"1"}),line=el("line",{x1:start.x,y1:start.y,x2:end.x,y2:end.y,stroke:"#E98235","stroke-width":2,"stroke-dasharray":"7 5"}),label=el("text",{x:(start.x+end.x)/2,y:(start.y+end.y)/2-10,fill:"#E98235","font-size":18,"font-weight":700,"text-anchor":"middle","paint-order":"stroke",stroke:"#fff","stroke-width":4},(distance/10).toFixed(2)+" م");group.append(line,label);svg.append(group);start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove());setStatus("المسافة المقاسة: "+(distance/10).toFixed(2)+" متر. القياس مؤقت ولا يغيّر عناصر المشروع.")}return}
  if(mode==="polyline"){if(!start){start=p;preview=[p]}else{const last=preview.at(-1);if(Math.hypot(p.x-last.x,p.y-last.y)>1)preview.push(p)}drawPreview();return}
  if(mode==="text"){const text=prompt("اكتب التسمية المعمارية:");if(text){draftingDocument=addDraftingEntity(draftingDocument,{type:"text",x:p.x,y:p.y,text,color:color.value,lineWeightMm:Number(plotWeight.value),layerId:activeLayer});selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}return}
  if(mode==="select"){
   if(cadCommand){const hit=event.target.closest("[data-entity]");const id=hit?.getAttribute("data-entity");const item=draftingDocument.data.entities.find(entity=>entity.id===id);if(!item||item.type!=="line"){setStatus("اختر خطاً إنشائياً واضحاً.");return}if(cadCommandSelection.includes(id)){setStatus("اختر خطاً ثانياً مختلفاً.");return}if(draftingDocument.data.layers.find(layer=>layer.id===item.layerId)?.locked){setStatus("افتح طبقة الخط قبل تنفيذ الأمر.");return}cadCommandSelection.push(id);selectedId=id;render();if(cadCommandSelection.length===1){setStatus("تم اختيار الخط الأول: "+id+" — اختر الخط الثاني.")}else completeCadCommand();return}
   const grip=event.target.closest("[data-drafting-grip]");if(grip&&grip.getAttribute("data-grip-entity")===selectedId){drag={id:selectedId,grip:grip.getAttribute("data-drafting-grip"),origin:p,base:structuredClone(draftingDocument)};svg.setPointerCapture(event.pointerId);return}
   const hit=event.target.closest("[data-entity]");selectedId=hit?.getAttribute("data-entity")||"";render();renderProperties();
   if(selectedId){const item=draftingDocument.data.entities.find(e=>e.id===selectedId);if(draftingDocument.data.layers.find(l=>l.id===item.layerId)?.locked){setStatus("العنصر في طبقة مقفلة؛ افتح الطبقة لتحريكه.");return}drag={id:selectedId,origin:point(event),base:structuredClone(draftingDocument)};svg.setPointerCapture(event.pointerId)}
   return;
  }
  if(mode==="eraser"){const hit=event.target.closest("[data-entity]");if(hit){try{draftingDocument=removeDraftingEntity(draftingDocument,hit.getAttribute("data-entity"));selectedId="";checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}return}
  if(draftingDocument.data.layers.find(l=>l.id===activeLayer)?.locked){setStatus("هذه الطبقة مقفلة. افتحها قبل الرسم.");return}
  start=p;preview=mode==="pencil"?[p]:null;svg.setPointerCapture(event.pointerId);
 });
 svg.addEventListener("pointermove",event=>{
  if(panDrag){const rect=svg.getBoundingClientRect(),dx=(event.clientX-panDrag.clientX)/Math.max(1,rect.width)*panDrag.view.width,dy=(event.clientY-panDrag.clientY)/Math.max(1,rect.height)*panDrag.view.height;viewBoxState={...panDrag.view,x:panDrag.view.x-dx,y:panDrag.view.y-dy};applyViewBox();return}
  const raw=snapped(point(event)),snapHit=objectSnap.checked?findDraftingSnapPoint(draftingDocument,raw,objectSnapTolerance(),drag?.id):null,p=snapHit?{x:snapHit.x,y:snapHit.y}:raw;if(snapHit){snapIndicator.setAttribute("cx",String(snapHit.x));snapIndicator.setAttribute("cy",String(snapHit.y));snapIndicator.style.display=""}else snapIndicator.style.display="none";
  if(drag){try{if(drag.grip)draftingDocument=resizeDraftingEntity(drag.base,drag.id,drag.grip,p);else draftingDocument=translateDraftingEntity(drag.base,drag.id,p.x-drag.origin.x,p.y-drag.origin.y);render()}catch(e){setStatus(e.message)}return}
  if(!start)return;if(tool.value==="measure"){drawPreview([start,p]);return}if(tool.value==="compass"||tool.value==="triangle"){drawPreview([start,p]);return}if(tool.value==="polyline"&&preview?.length){drawPreview([...preview,p]);return}if(["pencil","curve"].includes(tool.value)){preview.push(p);drawPreview()}
 });
 function pathFromPoints(points){return points.map((p,i)=>(i?"L":"M")+p.x+" "+p.y).join(" ")}
 function smoothPath(points){if(points.length<3)return pathFromPoints(points);const out=[points[0]];for(let i=0;i<points.length-1;i++){const p0=points[Math.max(0,i-1)],p1=points[i],p2=points[i+1],p3=points[Math.min(points.length-1,i+2)];for(let j=1;j<=8;j++){const t=j/8,t2=t*t,t3=t2*t;out.push({x:.5*((2*p1.x)+(-p0.x+p2.x)*t+(2*p0.x-5*p1.x+4*p2.x-p3.x)*t2+(-p0.x+3*p1.x-3*p2.x+p3.x)*t3),y:.5*((2*p1.y)+(-p0.y+p2.y)*t+(2*p0.y-5*p1.y+4*p2.y-p3.y)*t2+(-p0.y+3*p1.y-3*p2.y+p3.y)*t3)})}}return pathFromPoints(out)}
 function drawPreview(points=preview){svg.querySelectorAll("[data-preview]").forEach(n=>n.remove());if(!points?.length)return;if(tool.value==="compass"){const center=points[0],edge=points.at(-1),radius=Math.hypot(edge.x-center.x,edge.y-center.y);svg.append(el("circle",{cx:center.x,cy:center.y,radius,fill:"none",stroke:color.value,"stroke-width":Number(stroke.value),"data-preview":"1"}));return}if(tool.value==="triangle"){const a=points[0],b=points.at(-1),d="M "+a.x+" "+b.y+" L "+((a.x+b.x)/2)+" "+a.y+" L "+b.x+" "+b.y+" Z";svg.append(el("path",{d,fill:"none",stroke:color.value,"stroke-width":Number(stroke.value),"data-preview":"1"}));return}const d=tool.value==="curve"?smoothPath(points):pathFromPoints(points);svg.append(el("path",{d,fill:"none",stroke:color.value,"stroke-width":Number(stroke.value),"data-preview":"1"}))}
 svg.addEventListener("pointercancel",event=>{if(panDrag){panDrag=null;return}if(drag){draftingDocument=structuredClone(drag.base);drag=null;render();renderProperties()}start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove())});
 svg.addEventListener("pointerup",event=>{
  if(panDrag){panDrag=null;return}if(drag){if(JSON.stringify(draftingDocument)!==JSON.stringify(drag.base)){checkpoint();save()}drag=null;render();renderProperties();return}
  if(tool.value==="polyline"||tool.value==="measure")return;
  if(!start)return;let end=objectSnapped(snapped(point(event)));const mode=tool.value;if((mode==="line"||mode==="dimension")&&constraint.value!=="free")end=constrainDraftingPoint(start,end,constraint.value,Number(angleInput.value));let item={type:mode,x:start.x,y:start.y,x2:end.x,y2:end.y,color:color.value,stroke:Number(stroke.value),lineWeightMm:Number(plotWeight.value),layerId:activeLayer};
  if(mode==="compass"){const radius=Math.hypot(end.x-start.x,end.y-start.y);item={type:"ellipse",x:start.x-radius,y:start.y-radius,width:radius*2,height:radius*2,color:color.value,stroke:Number(stroke.value),lineStyle:lineStyle.value,fillPattern:fillPattern.value,lineWeightMm:Number(plotWeight.value),layerId:activeLayer}}else if(mode==="triangle"){const left=Math.min(start.x,end.x),right=Math.max(start.x,end.x),top=Math.min(start.y,end.y),bottom=Math.max(start.y,end.y),points=[{x:left,y:bottom},{x:(left+right)/2,y:top},{x:right,y:bottom}];item={type:"polyline",x:left,y:top,path:pathFromPoints(points),closed:true,color:color.value,stroke:Number(stroke.value),lineStyle:lineStyle.value,fillPattern:fillPattern.value,lineWeightMm:Number(plotWeight.value),layerId:activeLayer}}else if(mode==="rectangle"||mode==="ellipse"){item.width=end.x-start.x;item.height=end.y-start.y;if(item.width<0){item.x=end.x;item.width=-item.width}if(item.height<0){item.y=end.y;item.height=-item.height}}
  if(["pencil","polyline","curve"].includes(mode))item={...item,path:mode==="curve"?smoothPath(preview||[start,end]):pathFromPoints(preview||[start,end])};
  if(mode==="rectangle"||mode==="ellipse")item.fillPattern=fillPattern.value;
  if(mode==="arc"){const radius=Math.hypot(end.x-start.x,end.y-start.y),startAngle=Math.atan2(end.y-start.y,end.x-start.x)*180/Math.PI;item={type:"arc",cx:start.x,cy:start.y,radius,startAngle,endAngle:startAngle+Math.max(1,Math.min(359,Number(angleInput.value)||90)),color:color.value,stroke:Number(stroke.value),layerId:activeLayer}}
  if(["line","rectangle","ellipse","dimension","pencil","polyline","curve","arc","triangle"].includes(mode)){item.lineStyle=lineStyle.value;item.lineWeightMm=Number(plotWeight.value);try{draftingDocument=addDraftingEntity(draftingDocument,item);selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();render();renderProperties();save()}catch(e){setStatus(e.message)}}
  start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove())
 });
 svg.addEventListener("dblclick",event=>{if(tool.value==="polyline"){finishPolyline();event.preventDefault()}});
 function finishPolyline(){if(tool.value!=="polyline"||!preview||preview.length<2){setStatus("أضف نقطتين على الأقل لإنهاء المسار.");return}const points=preview;try{draftingDocument=addDraftingEntity(draftingDocument,{type:"polyline",path:pathFromPoints(points),x:points[0].x,y:points[0].y,color:color.value,stroke:Number(stroke.value),lineStyle:lineStyle.value,lineWeightMm:Number(plotWeight.value),layerId:activeLayer});selectedId=draftingDocument.data.entities.at(-1).id;checkpoint();start=null;preview=null;render();renderProperties();save();setStatus("تم إنشاء مسار متعدد النقاط قابل لتحرير كل رأس.")}catch(e){setStatus(e.message)}}
 svg.addEventListener("keydown",event=>{
  if(event.target!==svg)return;
  if(tool.value==="polyline"&&event.key==="Enter"){finishPolyline();event.preventDefault();return}if(tool.value==="polyline"&&event.key==="Escape"){start=null;preview=null;svg.querySelectorAll("[data-preview]").forEach(n=>n.remove());setStatus("تم إلغاء المسار متعدد النقاط.");event.preventDefault();return}
  if(event.key==="Delete"||event.key==="Backspace"){if(selectedId){try{draftingDocument=removeDraftingEntity(draftingDocument,selectedId);selectedId="";checkpoint();render();renderProperties();save();event.preventDefault()}catch(e){setStatus(e.message)}}return}
  if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.key)&&selectedId){const step=event.shiftKey?10:1,dx=event.key==="ArrowLeft"?-step:event.key==="ArrowRight"?step:0,dy=event.key==="ArrowUp"?-step:event.key==="ArrowDown"?step:0;try{draftingDocument=translateDraftingEntity(draftingDocument,selectedId,dx,dy);checkpoint();render();renderProperties();save();event.preventDefault()}catch(e){setStatus(e.message)}}
  if(event.ctrlKey&&event.key.toLowerCase()==="z"){restore(historyIndex-1);event.preventDefault()}
  if(event.ctrlKey&&event.key.toLowerCase()==="y"){restore(historyIndex+1);event.preventDefault()}
 });
 renderLayers();render();renderProperties();
}

let architectureModel=null;


function showArchitecture(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-draft",title:currentProject?.name||"مخطط معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 const history=[structuredClone(architectureModel)];let historyIndex=0;function recordHistory(){const snapshot=JSON.stringify(architectureModel);if(JSON.stringify(history[historyIndex])===snapshot)return;history.splice(historyIndex+1);history.push(JSON.parse(snapshot));if(history.length>60)history.shift();historyIndex=history.length-1}function restoreHistory(index){if(index<0||index>=history.length)return;historyIndex=index;architectureModel=structuredClone(history[historyIndex]);activeLevelId=architectureModel.data.levels[0]?.id||"level-1";selectedId="";updateGrid();refreshAxisList();refreshLevels();draw();save();recordHistory()}
 header("LOVA Architecture Studio","مخطط معماري ثنائي الأبعاد بمقياس متري. أنشئ مستويات، وارسم الجدران والغرف والأبواب والنوافذ والأعمدة، ثم حرّك العناصر وعدّل أبعادها وصدّر الملف.");
 let selectedId="",activeLevelId=architectureModel.data.levels[0]?.id||"level-1",drag=null;
 let scale=50;const ns="http://www.w3.org/2000/svg";
 const bar=node("div",{class:"integrated-editor-controls"});
 const tool=node("select",{"aria-label":"أداة المعمار","class":"architecture-tool-select-accessible"});
 const architectureToolOptions=[["select","تحديد وتحريك"],["wall","جدار"],["room","غرفة"],["door","باب"],["window","نافذة"],["column","عمود"],["slab","بلاطة"],["roof","سطح سقف"],["beam","كمرة"],["stair","درج"],["dimension","قياس"],["text","نص / تسمية"]];
 architectureToolOptions.forEach(([v,t])=>tool.append(node("option",{value:v},t)));
 const toolPalette=node("div",{class:"architecture-drawing-tool-palette","role":"group","aria-label":"أدوات الرسم المعماري"});
 const toolButtons=new Map();
 architectureToolOptions.forEach(([value,label])=>{const action=btn(label,()=>{tool.value=value;tool.dispatchEvent(new Event("change"));});action.classList.add("architecture-drawing-tool-button");action.setAttribute("aria-pressed","false");toolButtons.set(value,action);toolPalette.append(action)});
 function syncArchitectureToolButtons(){for(const [value,action] of toolButtons){const active=tool.value===value;action.classList.toggle("is-active",active);action.setAttribute("aria-pressed",String(active))}}
 tool.addEventListener("change",syncArchitectureToolButtons);
 syncArchitectureToolButtons();
 
 const grid=node("select",{"aria-label":"شبكة القياس"}),zoom=node("select",{"aria-label":"مقياس التكبير"}),viewMode=node("select",{"aria-label":"نمط العرض"});viewMode.append(node("option",{value:"2d"},"مسقط 2D"),node("option",{value:"front"},"واجهة أمامية"),node("option",{value:"section"},"مسقط أفقي مقطوع"),node("option",{value:"vsection"},"قطاع رأسي"),node("option",{value:"3d"},"منظور 3D"));[[25,"50%"],[35,"70%"],[50,"100%"],[75,"150%"],[100,"200%"]].forEach(([v,t])=>zoom.append(node("option",{value:v},t)));zoom.value="50";
 [["0.1","10 سم"],["0.2","20 سم"],["0.5","50 سم"],["1","1 متر"]].forEach(([v,t])=>grid.append(node("option",{value:v},t)));
 grid.value=String(architectureModel.data.grid);
 const facadeAxis=node("select",{"aria-label":"اتجاه الواجهة"});facadeAxis.append(node("option",{value:"y"},"واجهة على محور Y"),node("option",{value:"x"},"واجهة على محور X"));const facadeY=node("input",{type:"number",step:"0.1",value:"0","aria-label":"موضع مستوى الواجهة بالمتر",title:"موضع مستوى الواجهة بالمتر"}),sectionZ=node("input",{type:"number",step:"0.1",min:"0",value:"1.2","aria-label":"ارتفاع مستوى القطع عن الطابق بالمتر",title:"ارتفاع مستوى القطع عن الطابق بالمتر"}),cameraAngle=node("input",{type:"number",min:"0",max:"359",step:"15",value:"45","aria-label":"زاوية كاميرا المنظور"}),cameraZoom=node("select",{"aria-label":"تكبير المنظور ثلاثي الأبعاد"});[[14,"صغير"],[18,"متوسط"],[22,"عادي"],[28,"كبير"],[34,"كبير جداً"]].forEach(([v,t])=>cameraZoom.append(node("option",{value:v},t)));cameraZoom.value="22";const lightingAzimuth=node("input",{type:"number",min:"0",max:"359",step:"15",value:"315","aria-label":"زاوية ضوء الشمس"}),lightingElevation=node("input",{type:"number",min:"0",max:"90",step:"5",value:"35","aria-label":"ارتفاع ضوء الشمس"}),lightingAmbient=node("input",{type:"number",min:"0",max:"1",step:"0.05",value:"0.38","aria-label":"الإضاءة المحيطية"});const levels=node("select",{"aria-label":"المستوى المعماري"}),layerSelect=node("select",{"aria-label":"طبقة الرسم"});
 const levelName=node("input",{type:"text",placeholder:"اسم المستوى","aria-label":"اسم المستوى"}),levelElevation=node("input",{type:"number",step:"0.1",placeholder:"المنسوب م","aria-label":"منسوب المستوى بالمتر"}),moveToLevel=node("select",{"aria-label":"نقل العناصر إلى مستوى"});
 const levelAdd=btn("إضافة مستوى",()=>{const name=levelName.value.trim()||"مستوى جديد";const id="level-"+(architectureModel.data.levels.length+1)+"-"+Date.now();const elevation=levelElevation.value===""?architectureModel.data.levels.length*3:Number(levelElevation.value);try{architectureModel=addArchitectureLevel(architectureModel,{id,name,elevation});activeLevelId=id;levelName.value="";levelElevation.value="";refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const levelRename=btn("تسمية المستوى",()=>{const value=levelName.value.trim();if(!value){setStatus("اكتب اسم المستوى الجديد.");return}try{architectureModel=updateArchitectureLevel(architectureModel,activeLevelId,{name:value,elevation:levelElevation.value===""?architectureModel.data.levels.find(x=>x.id===activeLevelId).elevation:Number(levelElevation.value)});levelName.value="";levelElevation.value="";refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const levelRemove=btn("حذف المستوى",()=>{if(architectureModel.data.levels.length<=1){setStatus("لا يمكن حذف المستوى الأخير.");return}const hasElements=architectureModel.data.elements.some(x=>x.levelId===activeLevelId),destination=moveToLevel.value;if(hasElements&&!destination){setStatus("اختر مستوى لنقل العناصر إليه قبل الحذف.");return}try{architectureModel=removeArchitectureLevel(architectureModel,activeLevelId,{moveElementsTo:destination});activeLevelId=architectureModel.data.levels[0].id;refreshLevels();draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const del=btn("حذف العنصر",()=>{if(!selectedId)return;try{architectureModel=removeArchitectureElement(architectureModel,selectedId);selectedId="";draw();save();recordHistory()}catch(e){setStatus(e.message)}});
 const duplicate=btn("نسخ العنصر",()=>{if(!selectedId)return;try{architectureModel=duplicateArchitectureElement(architectureModel,selectedId);selectedId=architectureModel.data.elements.at(-1).id;draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}});
 const undo=btn("تراجع",()=>restoreHistory(historyIndex-1)),redo=btn("إعادة",()=>restoreHistory(historyIndex+1));
 const rotateLeft=btn("تدوير −15°",()=>rotateSelected(-15)),rotateRight=btn("تدوير +15°",()=>rotateSelected(15));
 const importJson=node("input",{type:"file",accept:"application/json,.json","aria-label":"استيراد مخطط JSON"});importJson.addEventListener("change",async()=>{const file=importJson.files?.[0];if(!file)return;try{const parsed=JSON.parse(await file.text());const check=validateArchitectureModel(parsed);if(!check.valid)throw new Error(check.errors.join("، "));architectureModel=migrateArchitectureLayers(parsed);activeLevelId=architectureModel.data.levels[0].id;selectedId="";grid.value=String(parsed.data.grid);refreshLevels();draw();save();recordHistory();setStatus("تم استيراد المخطط والتحقق من بياناته.")}catch(e){setStatus("تعذر الاستيراد: "+e.message)}finally{importJson.value=""}});
 const exp=btn("تصدير SVG",()=>{const out=svg.cloneNode(true);out.setAttribute("xmlns", "http://www.w3.org/2000/svg");download("lova-architecture.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")});
 const json=btn("تصدير بيانات JSON",()=>download("lova-architecture.json",JSON.stringify(architectureModel,null,2),"application/json"));
  const sheetFormat=node("select",{"aria-label":"مقاس لوحة الإخراج"});[["A0","A0"],["A1","A1"],["A2","A2"],["A3","A3"]].forEach(([v,t])=>sheetFormat.append(node("option",{value:v},t)));
  const sheetOrientation=node("select",{"aria-label":"اتجاه اللوحة"});[["landscape","أفقي"],["portrait","عمودي"]].forEach(([v,t])=>sheetOrientation.append(node("option",{value:v},t)));
  const sheetMargin=node("select",{"aria-label":"هامش اللوحة بالملليمتر"});[[8,"8 مم"],[10,"10 مم"],[12,"12 مم"],[15,"15 مم"],[20,"20 مم"]].forEach(([v,t])=>sheetMargin.append(node("option",{value:v},t)));sheetMargin.value="12";
  const sheetTitle=node("input",{type:"text",value:"لوحة معمارية","aria-label":"عنوان الرسم"});const sheetDrawingNumber=node("input",{type:"text",value:"A-001","aria-label":"رقم الرسم"});const sheetDesigner=node("input",{type:"text",value:"","aria-label":"اسم المصمم"});const sheetDate=node("input",{type:"date",value:new Date().toISOString().slice(0,10),"aria-label":"تاريخ إصدار اللوحة"});
  const sectionCutHeight=node("input",{type:"number",min:"0",step:"0.1",value:"1.2","aria-label":"ارتفاع خط القطع بالمتر"});const sheetScale=node("select",{"aria-label":"مقياس لوحة الإخراج"});[[20,"1:20"],[50,"1:50"],[100,"1:100"],[200,"1:200"]].forEach(([v,t])=>sheetScale.append(node("option",{value:v},t)));sheetScale.value="100";
  const sheetPreview=node("div",{class:"architecture-sheet-preview","aria-label":"معاينة لوحة الطباعة"});sheetPreview.textContent="اضغط معاينة اللوحة لعرض الإخراج المتجهي قبل تنزيله.";
  function buildArchitectureSheet(){return createArchitectureSheetSvg(architectureModel,{format:sheetFormat.value,orientation:sheetOrientation.value,margin:Number(sheetMargin.value),scale:Number(sheetScale.value),levelId:activeLevelId,sectionHeight:Number(sectionCutHeight.value),title:sheetTitle.value,projectName:currentProject?.name||architectureModel.title,drawingNumber:sheetDrawingNumber.value,designer:sheetDesigner.value,issueDate:sheetDate.value})}
  const sheetPreviewButton=btn("معاينة اللوحة",()=>{try{sheetPreview.replaceChildren();sheetPreview.insertAdjacentHTML("afterbegin",buildArchitectureSheet());setStatus("تم تحديث معاينة لوحة الطباعة. راجع حدود المشاهد والبيانات قبل التصدير.")}catch(e){sheetPreview.textContent="تعذر إنشاء المعاينة: "+e.message;setStatus(e.message)}});
  const sheetExport=btn("تنزيل لوحة SVG",()=>{try{const output=buildArchitectureSheet();download("lova-architecture-sheet-"+sheetFormat.value+"-"+sheetOrientation.value+".svg",output,"image/svg+xml");setStatus("تم تنزيل لوحة SVG متجهية. لم يتم إنشاء PDF؛ يمكن فتح SVG وطباعته بالحجم الفعلي بعد مراجعة القياسات.")}catch(e){setStatus(e.message)}});
 const csv=btn("جدول الكميات CSV",()=>{const rows=[["المستوى","الطبقة","النوع","التسمية","X م","Y م","العرض الأفقي م","العمق الأفقي م","الارتفاع الرأسي م","الدوران °","المساحة م²","الحجم التقريبي م³"]];for(const el of architectureModel.data.elements){const level=architectureModel.data.levels.find(x=>x.id===el.levelId),layer=architectureModel.data.layers.find(x=>x.id===el.layerId),z=el.properties?.zHeight??defaultHeightUI(el.type),area=["room","slab"].includes(el.type)?el.width*el.height:"",volume=["wall","column","slab","beam"].includes(el.type)?el.width*el.height*z:"";rows.push([level?.name||"",layer?.name||"",el.type,el.label||"",el.x,el.y,el.width,el.height,z,el.rotation,area===""?"":area.toFixed(2),volume===""?"":volume.toFixed(3)])}const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};download("lova-architecture-quantities.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8")});
 const scheduleCsv=(filename,rows,columns)=>{const quote=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};const data=[columns.map(c=>c[0]),...rows.map(row=>columns.map(c=>row[c[1]]))];download(filename,"\uFEFF"+data.map(row=>row.map(quote).join(",")).join("\r\n"),"text/csv;charset=utf-8")};
 const openingSchedule=btn("جدول الأبواب والنوافذ CSV",()=>{try{const rows=calculateArchitectureOpeningSchedule(architectureModel);scheduleCsv("lova-opening-schedule.csv",rows,[["المستوى","levelName"],["النوع","type"],["التسمية","label"],["الجدار المضيف","hostWallLabel"],["العرض م","width"],["الارتفاع م","height"],["جلسة النافذة م","sillHeight"],["منسوب الرأس م","headElevation"],["المساحة م²","area"]]);setStatus("تم تصدير جدول الفتحات: "+rows.length+" عنصر.")}catch(e){setStatus("تعذر إنشاء جدول الفتحات: "+e.message)}});
 const finishSchedule=btn("جدول تشطيبات الغرف CSV",()=>{try{const rows=calculateArchitectureRoomFinishSchedule(architectureModel);scheduleCsv("lova-room-finishes.csv",rows,[["المستوى","levelName"],["الغرفة","roomName"],["الأرضية","floorFinish"],["الجدران","wallFinish"],["السقف","ceilingFinish"],["ارتفاع الجدران م","wallHeight"],["محيط الغرفة م","perimeter"],["مساحة الأرضية م²","floorArea"],["مساحة تشطيب الجدران م²","wallFinishArea"]]);setStatus("تم تصدير جدول التشطيبات: "+rows.length+" غرفة.")}catch(e){setStatus("تعذر إنشاء جدول التشطيبات: "+e.message)}});
 const structuralSchedule=btn("جدول العناصر الإنشائية CSV",()=>{try{const rows=calculateArchitectureStructuralSchedule(architectureModel);scheduleCsv("lova-structural-schedule.csv",rows,[["المستوى","levelName"],["النوع","type"],["التسمية","label"],["العرض م","width"],["العمق م","depth"],["الارتفاع م","vertical"],["مساحة المسقط م²","footprintArea"],["الحجم التقريبي م³","envelopeVolume"],["نوع السقف","roofProfile"],["مساحة السقف المائلة م²","roofSurfaceArea"]]);setStatus("تم تصدير جدول العناصر الإنشائية: "+rows.length+" عنصر.")}catch(e){setStatus("تعذر إنشاء الجدول الإنشائي: "+e.message)}});
 const bimSchedule=btn("جدول عناصر BIM وروابطها CSV",()=>{try{const rows=calculateArchitectureBimElementSchedule(architectureModel);scheduleCsv("lova-bim-element-schedule.csv",rows,[["معرّف العنصر","elementId"],["النوع","elementType"],["التسمية","label"],["الطابق","levelName"],["عدد العلاقات","relationshipCount"],["العلاقات الصادرة","outgoingCount"],["العلاقات الواردة","incomingCount"],["معرّفات العناصر المرتبطة","connectedElementIds"],["أسماء العناصر المرتبطة","connectedElementNames"],["أنواع العلاقات","relationshipTypes"],["معرّفات العناصر الداعمة","supportedByIds"],["معرّفات الغرف الحاوية","containedInIds"]]);setStatus("تم تصدير جدول BIM: "+rows.length+" عنصر مع روابطه.")}catch(e){setStatus("تعذر إنشاء جدول BIM: "+e.message)}});
 const modelAudit=btn("فحص النموذج المعماري",()=>{const warnings=analyzeArchitectureModel(architectureModel);if(!warnings.length){setStatus("اكتمل الفحص الأولي: لم تُكتشف تحذيرات ضمن قواعد الفحص الحالية.");return}const counts=warnings.reduce((acc,item)=>(acc[item.severity]=(acc[item.severity]||0)+1,acc),{});setStatus("نتيجة الفحص: "+warnings.length+" ملاحظة — تحذيرات: "+(counts.warning||0)+"، مراجعة: "+(counts.review||0)+"، معلومات: "+(counts.info||0)+". راجع تفاصيل العناصر في ملف التقرير.");scheduleCsv("lova-model-audit.csv",warnings,[["الخطورة","severity"],["الطابق","levelName"],["رمز الفحص","code"],["العنصر","elementId"],["العنصر المرتبط","relatedElementId"],["التفصيل","message"]])});
 const print=btn("طباعة / PDF — لوحة معمارية",()=>{const copy=svg.cloneNode(true);copy.setAttribute("xmlns",ns);const w=window.open("","_blank");if(!w){setStatus("اسمح بفتح نافذة الطباعة.");return}const esc=value=>String(value??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");const projectTitle=currentProject?.name||architectureModel.data.title||"مشروع معماري";const levelTitle=architectureModel.data.levels.find(x=>x.id===activeLevelId)?.name||"المستوى";const siteTitle=architectureModel.data.site?.name||"غير محدد";const scaleTitle=zoom.options[zoom.selectedIndex]?.textContent||"100%";const issued=new Date().toLocaleDateString("ar");w.document.write("<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>"+esc(projectTitle)+" — "+esc(levelTitle)+"</title><style>@page{size:A3 landscape;margin:10mm}*{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;color:#25291f}.sheet{min-height:180mm;display:flex;flex-direction:column;gap:7mm}.sheet-head{display:flex;justify-content:space-between;align-items:end;border-bottom:2px solid #687747;padding:0 0 4mm}.brand{font-size:20pt;font-weight:800;color:#687747}.meta{display:grid;grid-template-columns:repeat(3,1fr);gap:3mm;border:1px solid #c9cdbf;padding:4mm;font-size:10pt}.meta b{display:block;color:#687747;margin-bottom:1mm}.drawing{flex:1;min-height:120mm;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #d9ddd2;padding:3mm}.drawing svg{display:block;width:100%;height:auto;max-height:145mm}.sheet-foot{display:flex;justify-content:space-between;border-top:1px solid #c9cdbf;padding-top:3mm;font-size:9pt;color:#555}</style><main class='sheet'><header class='sheet-head'><div><div class='brand'>LOVA | Architecture Studio</div><div>لوحة توثيق معماري — "+esc(levelTitle)+"</div></div><strong>"+esc(projectTitle)+"</strong></header><section class='meta'><div><b>المشروع</b>"+esc(projectTitle)+"</div><div><b>الموقع</b>"+esc(siteTitle)+"</div><div><b>المستوى</b>"+esc(levelTitle)+"</div><div><b>نمط العرض</b>"+esc(viewMode.options[viewMode.selectedIndex]?.textContent||"مسقط 2D")+"</div><div><b>مقياس عرض اللوحة</b>"+esc(scaleTitle)+" — ليس مقياس طباعة معتمداً</div><div><b>تاريخ الإصدار</b>"+esc(issued)+"</div></section><div class='drawing'>"+new XMLSerializer().serializeToString(copy)+"</div><footer class='sheet-foot'><span>تم إعداد اللوحة باستخدام LOVA</span><span>مراجعة الأبعاد والمقياس قبل الاعتماد أو التنفيذ</span></footer></main></html>");w.document.close();w.focus();w.print()});
 function controlGroup(key,label,description,items){const group=node("section",{class:"architecture-control-group","aria-label":label,"data-arch-group":key});group.append(node("strong",{class:"architecture-control-group-title"},label));if(description)group.append(node("small",{class:"architecture-control-group-help"},description));const controls=node("div",{class:"architecture-control-group-items"});items.forEach(item=>{if(item instanceof HTMLInputElement||item instanceof HTMLSelectElement){item.title=item.getAttribute("aria-label")||label;controls.append(item)}else controls.append(item)});group.append(controls);bar.append(group);return group}
 controlGroup("drawing","أدوات الرسم","اختر أداة ظاهرة ثم اسحب على لوحة الرسم.",[toolPalette,tool]);
 controlGroup("view","الشبكة والعرض","تحكم بمقياس الرسم ونوع المشهد.",[grid,zoom,viewMode]);
 controlGroup("facade","إعدادات الواجهة","تظهر فقط في الواجهة الأمامية والقطاع الرأسي.",[facadeAxis,facadeY]);
 controlGroup("section","إعدادات المسقط المقطعي","حدد ارتفاع مستوى القطع الأفقي بالمتر.",[sectionZ]);
 controlGroup("camera","إعدادات المنظور ثلاثي الأبعاد","غيّر زاوية الكاميرا وحجم المشهد التوضيحي.",[cameraAngle,cameraZoom]);
  controlGroup("lighting","الإضاءة المعمارية","اضبط اتجاه ضوء الشمس وارتفاعه وشدة الإضاءة المحيطية في المعاينة.",[lightingAzimuth,lightingElevation,lightingAmbient]);
 controlGroup("levels","إدارة الطوابق","أضف الطوابق وسمّها وحدد منسوبها وانقل العناصر قبل حذف طابق يحتوي رسومات.",[levels,levelName,levelElevation,moveToLevel,levelAdd,levelRename,levelRemove]);
 controlGroup("edit","تعديل العنصر المحدد","حدد عنصراً في المسقط ثنائي الأبعاد لتفعيل أدوات التعديل.",[del,duplicate,undo,redo,rotateLeft,rotateRight]);
 controlGroup("export","استيراد وتصدير وطباعة","اضبط مقاس اللوحة A0–A3 واتجاهها وهوامشها وبيانات الرسم، ثم عاين الإخراج المتجهي قبل تنزيل SVG.",[importJson,exp,json,sheetFormat,sheetOrientation,sheetMargin,sheetTitle,sheetDrawingNumber,sheetDesigner,sheetDate,sheetScale,sectionCutHeight,sheetPreviewButton,sheetExport,csv,openingSchedule,finishSchedule,structuralSchedule,bimSchedule,modelAudit,print]);
 function updateViewControls(){/* Keep the selected program mode intact when the drawing view changes. */}
 stage.append(bar,sheetPreview);updateViewControls();
 const quickGuide=node("details",{class:"architecture-quick-guide"});quickGuide.append(node("summary",{},"دليل الاستخدام السريع واختصارات لوحة المفاتيح"));
 const guideText=node("div",{class:"architecture-quick-guide-content"});
 [["1","اختر أداة الرسم، مثل جدار أو غرفة أو باب، ثم اسحب على لوحة المسقط 2D."],["2","اختر تحديد وتحريك للنقر على عنصر، ثم غيّر خصائصه من لوحة خصائص العنصر."],["3","استخدم إدارة الطوابق لإضافة طابق وتحديد منسوبه. لا تحذف طابقاً يحتوي عناصر دون نقلها."],["4","تظهر إعدادات الواجهة أو القطع أو المنظور فقط عند اختيار نمط العرض الموافق."],["5","صدّر JSON للاحتفاظ بالمخطط القابل للاستيراد والتعديل؛ SVG للصورة المتجهة؛ CSV لجدول العناصر؛ والطباعة لحفظ PDF."]].forEach(([n,t])=>{const row=node("p",{});row.append(node("strong",{},n+"."),document.createTextNode(" "+t));guideText.append(row)});
 guideText.append(node("p",{},"اختصارات: Ctrl/Cmd + Z للتراجع، Ctrl/Cmd + Y للإعادة، Ctrl/Cmd + D لنسخ العنصر، Delete للحذف، وEscape لإلغاء التحديد أو الحركة."));
 quickGuide.append(guideText);stage.append(quickGuide);
 const siteDetails=node("details",{class:"architecture-site-settings"}),siteSummary=node("summary",{},"إعدادات الموقع والمحاور");siteDetails.append(siteSummary);const siteFields=node("div",{class:"architecture-site-fields"}),siteName=node("input",{type:"text",placeholder:"اسم الموقع","aria-label":"اسم الموقع"}),northAngle=node("input",{type:"number",min:"0",max:"359",step:"1","aria-label":"زاوية الشمال بالدرجات"});siteName.value=architectureModel.data.site?.name||"";northAngle.value=String(architectureModel.data.site?.northAngle||0);siteFields.append(node("label",{},"الموقع"),siteName,node("label",{},"زاوية الشمال °"),northAngle,btn("حفظ إعدادات الموقع",()=>{try{architectureModel=updateArchitectureSite(architectureModel,{name:siteName.value,northAngle:Number(northAngle.value)});save();recordHistory();draw();setStatus("تم حفظ إعدادات الموقع.")}catch(e){setStatus(e.message)}}));
 const axisName=node("input",{type:"text",placeholder:"اسم المحور مثل A أو 1","aria-label":"اسم المحور"}),axisOrientation=node("select",{"aria-label":"اتجاه المحور"});axisOrientation.append(node("option",{value:"x"},"أفقي"),node("option",{value:"y"},"عمودي"));const axisPosition=node("input",{type:"number",step:"0.1",value:"0","aria-label":"موضع المحور بالمتر"}),axisList=node("div",{class:"architecture-axis-list"});siteFields.append(node("strong",{},"شبكة المحاور"),axisName,axisOrientation,axisPosition,btn("إضافة محور",()=>{try{architectureModel=addArchitectureAxis(architectureModel,{id:"axis-"+Date.now(),name:axisName.value,orientation:axisOrientation.value,position:Number(axisPosition.value)});axisName.value="";refreshAxisList();draw();save();recordHistory()}catch(e){setStatus(e.message)}}),axisList);siteDetails.append(siteFields);stage.append(siteDetails);
 const layout=node("div",{class:"architecture-studio-layout"}),wrap=node("div",{class:"architecture-studio-canvas"});
 const svg=node("svg",{viewBox:"0 0 1200 760",role:"img","aria-label":"لوحة المخطط المعماري"});svg.style.width="100%";svg.style.minHeight="400px";svg.style.background="#fff";svg.style.touchAction="none";
 svg.innerHTML='<defs><pattern id="archGrid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#edf0e9"/></pattern></defs><rect width="1200" height="760" fill="url(#archGrid)"/>';wrap.append(svg);
 const inspector=node("aside",{class:"architecture-inspector"});inspector.append(node("strong",{},"لوحة خصائص العنصر المحدد"));
 const fields={},geometryGroup=node("section",{class:"architecture-inspector-group"});geometryGroup.append(node("strong",{},"الموضع والأبعاد الهندسية"));
 for(const [key,label] of [["x","الموضع الأفقي X (م)"],["y","الموضع الرأسي Y (م)"],["width","العرض الأفقي (م)"],["height","العمق الأفقي (م)"],["rotation","زاوية الدوران (درجة)"]]){const row=node("label",{class:"architecture-field"},label),input=node("input",{type:"number",step:"0.1","aria-label":label});fields[key]=input;row.append(input);geometryGroup.append(row)}
 inspector.append(geometryGroup);
 const detailGroup=node("section",{class:"architecture-inspector-group"});detailGroup.append(node("strong",{},"التسمية والخصائص الرأسية"));
 const elementLabel=node("input",{type:"text",placeholder:"مثال: جدار الواجهة الشمالية","aria-label":"اسم العنصر أو وصفه"}),roofTypeSelect=node("select",{"aria-label":"نوع هندسة السقف"}),roofRiseInput=node("input",{type:"number",min:"0",step:"0.1",value:"0.8","aria-label":"ارتفاع قمة السقف فوق الحواف بالمتر"}),wallThicknessInput=node("input",{type:"number",min:"0.05",step:"0.05",value:"0.2","aria-label":"سماكة الجدار بالمتر"}),elementHeightInput=node("input",{type:"number",min:"0.01",step:"0.1",value:"3","aria-label":"ارتفاع العنصر بالمتر"}),elementSillInput=node("input",{type:"number",min:"0",step:"0.1",value:"0.9","aria-label":"ارتفاع جلسة النافذة بالمتر"}),openingHostSelect=node("select",{"aria-label":"الجدار المضيف للباب أو النافذة"});[[ "flat","مسطح"],["mono-pitch","مائل باتجاه واحد"],["gable","جملون"],["hip","هرمي مائل / Hip"]].forEach(([v,t])=>roofTypeSelect.append(node("option",{value:v},t)));const materialSelect=node("select",{"aria-label":"الخامة المعمارية ثلاثية الأبعاد"});[["concrete","خرسانة"],["brick","طوب"],["glass","زجاج"],["timber","خشب"],["stone","حجر"],["metal","معدن"],["plaster","لياسة / دهان"],["roof","تشطيب خارجي"]].forEach(([value,label])=>materialSelect.append(node("option",{value},label)));
 const labelRow=node("label",{class:"architecture-field"},"اسم العنصر / الوصف");labelRow.append(elementLabel);detailGroup.append(labelRow);const roofTypeRow=node("label",{class:"architecture-field","data-arch-property":"roof-profile"},"هندسة السقف");roofTypeRow.hidden=true;roofTypeRow.append(roofTypeSelect);detailGroup.append(roofTypeRow);const roofRiseRow=node("label",{class:"architecture-field","data-arch-property":"roof-rise"},"ارتفاع الميل فوق الحواف (م)");roofRiseRow.hidden=true;roofRiseRow.append(roofRiseInput);detailGroup.append(roofRiseRow);
 const thicknessRow=node("label",{class:"architecture-field","data-arch-property":"thickness"},"سماكة الجدار (م)");thicknessRow.hidden=true;thicknessRow.append(wallThicknessInput);detailGroup.append(thicknessRow);
 const heightRow=node("label",{class:"architecture-field"},"ارتفاع العنصر الرأسي (م)");heightRow.append(elementHeightInput);detailGroup.append(heightRow);
 const sillRow=node("label",{class:"architecture-field","data-arch-property":"sill"},"ارتفاع جلسة النافذة عن الأرض (م)");sillRow.hidden=true;sillRow.append(elementSillInput);detailGroup.append(sillRow);const hostRow=node("label",{class:"architecture-field","data-arch-property":"host"},"الجدار المضيف للفتحة");hostRow.hidden=true;hostRow.append(openingHostSelect);detailGroup.append(hostRow);const materialRow=node("label",{class:"architecture-field"},"الخامة في المنظور ثلاثي الأبعاد");materialRow.append(materialSelect);detailGroup.append(materialRow);
 const meshEditor=node("section",{class:"architecture-mesh-editor"});meshEditor.append(node("strong",{},"تحرير رؤوس المجسم ثلاثي الأبعاد"),node("small",{},"حدد عنصراً قابلاً للتحويل إلى مجسم، ثم اختر رأساً وعدّل إحداثياته بالمتر."));
 const meshVertexSelect=node("select",{"aria-label":"الرأس المراد تعديله"});for(let i=0;i<8;i++)meshVertexSelect.append(node("option",{value:String(i)},"الرأس "+(i+1)));
 const meshVertexX=node("input",{type:"number",step:"0.01","aria-label":"إحداثي الرأس X بالمتر"}),meshVertexY=node("input",{type:"number",step:"0.01","aria-label":"إحداثي الرأس Y بالمتر"}),meshVertexZ=node("input",{type:"number",step:"0.01","aria-label":"إحداثي الرأس Z بالمتر"});
 const meshVertexFields=node("div",{class:"architecture-mesh-vertex-fields"});for(const [label,input] of [["X",meshVertexX],["Y",meshVertexY],["Z",meshVertexZ]]){const row=node("label",{class:"architecture-field"},label+" (م)");row.append(input);meshVertexFields.append(row)}
 const meshVertexStatus=node("p",{class:"architecture-mesh-status","aria-live":"polite"},"لا يوجد تعديل رؤوس بعد.");
 function currentEditableSolid(item){const level=architectureModel.data.levels.find(entry=>entry.id===item.levelId);const base=level?.elevation||0;return item.properties?.meshData?structuredClone(item.properties.meshData):createArchitectureSolid(item,base)}
 function loadMeshVertex(){const item=architectureModel.data.elements.find(entry=>entry.id===selectedId);if(!item||!["wall","column","slab","beam","stair","door","window","room"].includes(item.type)){meshVertexStatus.textContent="اختر جداراً أو عنصراً إنشائياً أو فتحة قابلة للتحويل إلى مجسم.";return}try{const solid=currentEditableSolid(item),vertex=solid.vertices[Number(meshVertexSelect.value)]||solid.vertices[0];meshVertexX.value=vertex.x;meshVertexY.value=vertex.y;meshVertexZ.value=vertex.z;meshVertexStatus.textContent="المجسم يحتوي "+solid.vertices.length+" رؤوس و"+solid.faces.length+" أوجه."}catch(error){meshVertexStatus.textContent=error.message}}
 function applyMeshVertex(){const item=architectureModel.data.elements.find(entry=>entry.id===selectedId);if(!item)return;try{const solid=currentEditableSolid(item),index=Number(meshVertexSelect.value),updated=moveArchitectureSolidVertex(solid,index,{x:Number(meshVertexX.value),y:Number(meshVertexY.value),z:Number(meshVertexZ.value)});architectureModel=updateArchitectureElement(architectureModel,selectedId,{properties:{...item.properties,meshData:{vertices:updated.vertices,faces:updated.faces}}});draw();loadMeshVertex();save();recordHistory();meshVertexStatus.textContent="تم حفظ تعديل الرأس داخل بيانات المشروع القابلة للتحرير."}catch(error){meshVertexStatus.textContent=error.message;setStatus(error.message)}}
 meshVertexSelect.addEventListener("change",loadMeshVertex);meshEditor.append(meshVertexSelect,meshVertexFields,btn("تطبيق تعديل الرأس",applyMeshVertex),meshVertexStatus);detailGroup.append(meshEditor);
 const bimRelationPanel=node("section",{class:"architecture-bim-relations"});
 bimRelationPanel.append(node("strong",{},"علاقات BIM بين عناصر المشروع"),node("small",{},"اربط العناصر بعلاقات دلالية محفوظة داخل ملف المشروع، مثل الاحتواء والدعم والاتصال."));
 const bimSource=node("select",{"aria-label":"العنصر المصدر للعلاقة"}),bimTarget=node("select",{"aria-label":"العنصر المرتبط"}),bimType=node("select",{"aria-label":"نوع علاقة BIM"});
 [["connected_to","متصل بـ"],["supported_by","مدعوم بواسطة"],["contained_in","موجود داخل غرفة"],["references","مرتبط مرجعياً بـ"]].forEach(([value,label])=>bimType.append(node("option",{value},label)));
 const bimRelationList=node("div",{class:"architecture-bim-relation-list","aria-live":"polite"});
 const bimRelationStatus=node("p",{class:"architecture-mesh-status","aria-live":"polite"},"العلاقات تحفظ مع النموذج نفسه.");
 function refreshBimRelations(){
  const elements=architectureModel.data.elements||[],previousSource=bimSource.value,previousTarget=bimTarget.value;
  for(const [selectElement,preferred] of [[bimSource,selectedId||previousSource],[bimTarget,previousTarget]]){
   selectElement.replaceChildren();elements.forEach(item=>selectElement.append(node("option",{value:item.id},(item.label||({wall:"جدار",door:"باب",window:"نافذة",room:"غرفة",column:"عمود",beam:"كمرة",slab:"بلاطة",roof:"سقف",stair:"درج"})[item.type]||item.type)+" · "+item.id)));
   if(elements.some(item=>item.id===preferred))selectElement.value=preferred;
  }
  bimRelationList.replaceChildren();
  const names=new Map(elements.map(item=>[item.id,(item.label||item.type)+" · "+item.id]));
  const relations=architectureModel.data.relationships||[];
  if(!relations.length)bimRelationList.append(node("small",{},"لا توجد علاقات BIM مضافة بعد."));
  for(const relation of relations){
   const row=node("div",{class:"architecture-bim-relation-row"});
   const typeLabel=({connected_to:"متصل بـ",supported_by:"مدعوم بواسطة",contained_in:"موجود داخل",references:"مرجع إلى"})[relation.type]||relation.type;
   row.append(node("span",{},(names.get(relation.sourceId)||relation.sourceId)+" — "+typeLabel+" — "+(names.get(relation.targetId)||relation.targetId)));
   row.append(btn("إزالة",()=>{try{architectureModel=removeArchitectureBimRelationship(architectureModel,relation.id);refreshBimRelations();save();recordHistory();setStatus("تم حذف علاقة BIM دون حذف العناصر.")}catch(error){bimRelationStatus.textContent=error.message}}));
   bimRelationList.append(row);
  }
  const check=validateArchitectureBimRelationships(architectureModel);
  bimRelationStatus.textContent=check.valid?"عدد العلاقات المحفوظة: "+check.relationshipCount:check.errors.join(" • ");
 }
 const addBimRelation=btn("إضافة علاقة BIM",()=>{try{
  if(!bimSource.value||!bimTarget.value)throw new Error("أضف عنصرين إلى المشروع أولاً.");
  architectureModel=addArchitectureBimRelationship(architectureModel,{id:"bim-rel-"+Date.now(),sourceId:bimSource.value,targetId:bimTarget.value,type:bimType.value});
  refreshBimRelations();save();recordHistory();setStatus("تم حفظ علاقة BIM داخل النموذج.");
 }catch(error){bimRelationStatus.textContent=error.message;setStatus(error.message)}});
 const exportBimGraph=btn("تصدير شبكة العلاقات JSON",()=>{const graph=calculateArchitectureBimGraph(architectureModel);download("lova-bim-relationships.json",JSON.stringify(graph,null,2),"application/json")});
 bimRelationPanel.append(bimSource,bimType,bimTarget,addBimRelation,exportBimGraph,bimRelationList,bimRelationStatus);
 detailGroup.append(bimRelationPanel);refreshBimRelations();
 inspector.append(detailGroup);
 const classificationGroup=node("section",{class:"architecture-inspector-group"});classificationGroup.append(node("strong",{},"تصنيف العنصر وطبقة الرسم"));
 const layerRow=node("label",{class:"architecture-field"},"طبقة العنصر");layerRow.append(layerSelect);classificationGroup.append(layerRow);inspector.append(classificationGroup);
 const layerPanel=node("section",{class:"architecture-layer-panel"});layerPanel.append(node("strong",{},"إدارة الطبقات — إظهار وقفل"));inspector.append(layerPanel);
 const info=node("p",{class:"integrated-data-summary"},"حدد عنصراً من المسقط ثنائي الأبعاد لعرض خصائصه. بعض الخصائص لا تنطبق على جميع أنواع العناصر.");
 inspector.append(btn("تطبيق التعديلات على العنصر",applyFields),info);layout.append(wrap,isoWrap,inspector);stage.append(layout);
 const summary=node("div",{class:"integrated-calculator-results"});stage.append(summary);
 const schedulePanel=node("section",{class:"architecture-opening-schedule"});
 const scheduleHeading=node("div",{class:"architecture-schedule-heading"});
 const scheduleTitle=node("strong",{},"جدول الأبواب والنوافذ");
 const scheduleExport=btn("تصدير جدول الفتحات CSV",exportOpeningSchedule);
 const scheduleTable=node("table",{class:"architecture-schedule-table"});
 const scheduleHead=node("thead"),scheduleBody=node("tbody");
 const headerRow=node("tr");
 ["المستوى","النوع","التسمية","الجدار المضيف","العرض (م)","الارتفاع (م)","جلسة النافذة (م)","منسوب الرأس (م)","المساحة (م²)"].forEach(label=>headerRow.append(node("th",{},label)));
 scheduleHead.append(headerRow);scheduleTable.append(scheduleHead,scheduleBody);
 scheduleHeading.append(scheduleTitle,scheduleExport);
 schedulePanel.append(scheduleHeading,scheduleTable);
 stage.append(schedulePanel);
 const roomSchedulePanel=node("section",{class:"architecture-opening-schedule architecture-room-schedule"});
 const roomScheduleHeading=node("div",{class:"architecture-schedule-heading"});
 const roomScheduleTitle=node("strong",{},"جدول الغرف والمساحات");
 const roomScheduleExport=btn("تصدير جدول الغرف CSV",exportRoomSchedule);
 const roomScheduleTable=node("table",{class:"architecture-schedule-table"});
 const roomScheduleHead=node("thead"),roomScheduleBody=node("tbody"),roomHeader=node("tr");
 ["الطابق","اسم الغرفة","العرض (م)","الطول (م)","المساحة (م²)","المحيط (م)"].forEach(label=>roomHeader.append(node("th",{},label)));
 roomScheduleHead.append(roomHeader);roomScheduleTable.append(roomScheduleHead,roomScheduleBody);
 roomScheduleHeading.append(roomScheduleTitle,roomScheduleExport);
 roomSchedulePanel.append(roomScheduleHeading,roomScheduleTable);stage.append(roomSchedulePanel);
 const finishPanel=node("section",{class:"architecture-opening-schedule architecture-room-schedule"});
 const finishHeading=node("div",{class:"architecture-schedule-heading"});
 const finishTitle=node("strong",{},"جدول تشطيبات الغرف");
 const finishExport=btn("تصدير جدول التشطيبات CSV",exportFinishSchedule);
 const finishTable=node("table",{class:"architecture-schedule-table"});
 const finishHead=node("thead"),finishBody=node("tbody"),finishHeader=node("tr");
 ["الطابق","الغرفة","تشطيب الأرضية","تشطيب الجدران","تشطيب السقف","ارتفاع التشطيب (م)","مساحة الجدران التقديرية (م²)"].forEach(label=>finishHeader.append(node("th",{},label)));
 finishHead.append(finishHeader);finishTable.append(finishHead,finishBody);
 finishHeading.append(finishTitle,finishExport);finishPanel.append(finishHeading,finishTable);
 finishPanel.append(node("p",{class:"architecture-quantity-note"},"التشطيبات تحفظ ضمن خصائص الغرفة. مساحة الجدران تقديرية = محيط الغرفة × ارتفاع التشطيب، ولا تخصم الأبواب والنوافذ أو التداخلات."));
 stage.append(finishPanel);
 const finishOptions={
  floor:[["porcelain","بورسلان"],["ceramic","سيراميك"],["parquet","باركيه"],["stone","حجر طبيعي"],["concrete","خرسانة مصقولة"],["carpet","موكيت"],["other","أخرى"]],
  wall:[["paint","دهان"],["ceramic","سيراميك"],["stone","حجر"],["wallpaper","ورق جدران"],["wood","كسوة خشبية"],["other","أخرى"]],
  ceiling:[["paint","دهان"],["gypsum","جبس بورد"],["suspended","سقف مستعار"],["exposed","خرسانة ظاهرة"],["other","أخرى"]]
 };
 const finishName=(kind,value)=>finishOptions[kind].find(option=>option[0]===value)?.[1]||"غير محدد";
 function renderFinishSchedule(){
  finishBody.replaceChildren();
  const rooms=calculateArchitectureRoomFinishSchedule(architectureModel);
  if(!rooms.length){const row=node("tr"),cell=node("td",{colspan:"7"},"أضف غرفاً إلى المسقط لإدارة تشطيباتها.");row.append(cell);finishBody.append(row);return}
  for(const room of rooms){
   const item=architectureModel.data.elements.find(entry=>entry.id===room.id),props=item?.properties||{},row=node("tr");
   const choose=(kind,label)=>{const key="finish"+kind[0].toUpperCase()+kind.slice(1),select=node("select",{"aria-label":label+" — "+room.roomName});select.append(node("option",{value:""},"غير محدد"));for(const [value,name] of finishOptions[kind])select.append(node("option",{value},name));select.value=props[key]||"";select.addEventListener("change",()=>saveRoomFinish(room.id,{[key]:select.value}));return select};
   const height=node("input",{type:"number",min:"0.1",max:"20",step:"0.05",value:String(room.wallHeight),"aria-label":"ارتفاع تشطيب الجدران — "+room.roomName});
   height.addEventListener("change",()=>{const value=Number(height.value);if(!Number.isFinite(value)||value<=0||value>20){setStatus("ارتفاع التشطيب يجب أن يكون بين 0.1 و20 متراً.");height.value=String(room.wallHeight);return}saveRoomFinish(room.id,{finishWallHeight:value})});
   row.append(node("td",{},room.levelName),node("td",{},room.roomName));
   for(const kind of ["floor","wall","ceiling"]){const cell=node("td");cell.append(choose(kind,"تشطيب "+kind));row.append(cell)}
   const heightCell=node("td");heightCell.append(height);row.append(heightCell,node("td",{},room.wallFinishArea.toFixed(2)));finishBody.append(row);
  }
 }
 function saveRoomFinish(id,patch){
  const item=architectureModel.data.elements.find(entry=>entry.id===id);if(!item)return;
  try{architectureModel=updateArchitectureElement(architectureModel,id,{properties:{...item.properties,...patch}});renderFinishSchedule();save();recordHistory();setStatus("تم حفظ تشطيبات الغرفة ضمن المشروع.")}
  catch(error){setStatus("تعذر حفظ التشطيبات: "+error.message)}
 }
 function exportFinishSchedule(){
  const rows=[["الطابق","الغرفة","تشطيب الأرضية","تشطيب الجدران","تشطيب السقف","ارتفاع التشطيب م","مساحة الجدران التقديرية م2"]];
  for(const room of calculateArchitectureRoomFinishSchedule(architectureModel))rows.push([room.levelName,room.roomName,room.floorFinish,room.wallFinish,room.ceilingFinish,room.wallHeight,room.wallFinishArea.toFixed(2)]);
  const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  download("lova-room-finishes.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8");
 }

 function roomRows(){return architectureModel.data.elements.filter(item=>item.type==="room").map(item=>({item,level:architectureModel.data.levels.find(level=>level.id===item.levelId),area:item.width*item.height,perimeter:2*(item.width+item.height)}))}
 function exportRoomSchedule(){
  const rows=[["الطابق","اسم الغرفة","العرض م","الطول م","المساحة م2","المحيط م"]];
  for(const {item,level,area,perimeter} of roomRows())rows.push([level?.name||"",item.label||"غرفة",item.width,item.height,area,perimeter]);
  const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  download("lova-room-area-schedule.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8");
 }
 function renderRoomSchedule(){
  roomScheduleBody.replaceChildren();const rows=roomRows();
  if(!rows.length){const row=node("tr"),cell=node("td",{colspan:"6"},"أضف عناصر من نوع غرفة ليظهر جدول المساحات هنا.");row.append(cell);roomScheduleBody.append(row);return}
  for(const {item,level,area,perimeter} of rows){const row=node("tr");[level?.name||"—",item.label||"غرفة",item.width.toFixed(2),item.height.toFixed(2),area.toFixed(2),perimeter.toFixed(2)].forEach(value=>row.append(node("td",{},value)));roomScheduleBody.append(row)}
 }
 const quantityPanel=node("section",{class:"architecture-opening-schedule architecture-quantity-schedule"});
 const quantityHeading=node("div",{class:"architecture-schedule-heading"});
 const quantityTitle=node("strong",{},"جدول الكميات التقديري");
 const quantityExport=btn("تصدير جدول الكميات CSV",exportQuantitySchedule);
 const quantityTable=node("table",{class:"architecture-schedule-table"});
 const quantityHead=node("thead"),quantityBody=node("tbody"),quantityHeader=node("tr");
 ["الطابق","البند","العدد","الطول (م)","المساحة (م²)","الحجم (م³)"].forEach(label=>quantityHeader.append(node("th",{},label)));
 quantityHead.append(quantityHeader);quantityTable.append(quantityHead,quantityBody);
 quantityHeading.append(quantityTitle,quantityExport);quantityPanel.append(quantityHeading,quantityTable);
 quantityPanel.append(node("p",{class:"architecture-quantity-note"},"كميات تقديرية من أبعاد العناصر المسجلة؛ أحجام الجدران والإنشاءات إجمالية ولا تخصم الفتحات أو التداخلات، ولا تصلح وحدها للتسعير أو التنفيذ."));stage.append(quantityPanel);
 const structuralPanel=node("section",{class:"architecture-opening-schedule architecture-quantity-schedule"});
 const structuralHeading=node("div",{class:"architecture-schedule-heading"});
 const structuralTitle=node("strong",{},"جدول العناصر الإنشائية وأبعادها");
 const structuralExport=btn("تصدير جدول العناصر الإنشائية CSV",exportStructuralSchedule);
 const structuralTable=node("table",{class:"architecture-schedule-table"});
 const structuralHead=node("thead"),structuralBody=node("tbody"),structuralHeader=node("tr");
 ["الطابق","العنصر","الاسم","العرض الأفقي (م)","العمق الأفقي (م)","الارتفاع الرأسي (م)","المسقط (م²)","الحجم الصندوقي (م³)","نوع السقف","مساحة سطح السقف (م²)"].forEach(label=>structuralHeader.append(node("th",{},label)));
 structuralHead.append(structuralHeader);structuralTable.append(structuralHead,structuralBody);
 structuralHeading.append(structuralTitle,structuralExport);structuralPanel.append(structuralHeading,structuralTable);
 structuralPanel.append(node("p",{class:"architecture-quantity-note"},"الحجم الصندوقي تقدير هندسي أولي من أبعاد العنصر، وليس تحليلاً إنشائياً أو حجماً صافياً للخرسانة؛ لا يتضمن التسليح أو الوصلات أو الخصومات."));
 stage.append(structuralPanel);
 const qaPanel=node("section",{class:"architecture-opening-schedule architecture-quantity-schedule"});
 const qaHeading=node("div",{class:"architecture-schedule-heading"});
 const qaTitle=node("strong",{},"فحص جودة النموذج المعماري");
 const qaExport=btn("تصدير تقرير الفحص CSV",exportArchitectureQa);
 const qaBody=node("div",{class:"architecture-qa-list","aria-live":"polite"});
 qaHeading.append(qaTitle,qaExport);qaPanel.append(qaHeading,qaBody);
 qaPanel.append(node("p",{class:"architecture-quantity-note"},"فحص مساعد أولي لاكتشاف بعض الفتحات غير المرتبطة بالجدران، وتجاوز ارتفاع الجدار، وتداخل مستطيلات الغرف، ونقص بيانات التشطيبات. لا يثبت السلامة الإنشائية ولا يغني عن المراجعة الهندسية."));
 stage.append(qaPanel);
 function renderArchitectureQa(){
  qaBody.replaceChildren();
  const warnings=analyzeArchitectureModel(architectureModel);
  const summary=node("p",{class:"integrated-data-summary"},"الملاحظات: "+warnings.length+" • تحذيرات: "+warnings.filter(item=>item.severity==="warning").length+" • مراجعة: "+warnings.filter(item=>item.severity==="review").length+" • معلومات: "+warnings.filter(item=>item.severity==="info").length);
  qaBody.append(summary);
  if(!warnings.length){qaBody.append(node("p",{class:"architecture-qa-clear"},"لم تُكتشف ملاحظات ضمن نطاق الفحوصات الحالية."));return}
  for(const item of warnings){const row=node("div",{class:"architecture-qa-item"});row.append(node("strong",{},({warning:"تحذير",review:"مراجعة",info:"معلومة"})[item.severity]||"ملاحظة"),node("span",{},item.levelName+" · "+item.elementId),node("p",{},item.message));qaBody.append(row)}
 }
 function exportArchitectureQa(){
  const rows=[["الخطورة","الرمز","الطابق","معرّف العنصر","معرّف العنصر المرتبط","الملاحظة"]];
  for(const item of analyzeArchitectureModel(architectureModel))rows.push([item.severity,item.code,item.levelName,item.elementId,item.relatedElementId||"",item.message]);
  const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  download("lova-architecture-quality-report.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8");
 }

 function renderStructuralSchedule(){
  structuralBody.replaceChildren();
  const rows=calculateArchitectureStructuralSchedule(architectureModel);
  if(!rows.length){const row=node("tr"),cell=node("td",{colspan:"8"},"أضف أعمدة أو كمرات أو بلاطات أو سلالم لإظهار الجدول.");row.append(cell);structuralBody.append(row);return}
  for(const item of rows){const row=node("tr");[item.levelName,({column:"عمود",beam:"كمرة",slab:"بلاطة",roof:"سطح سقف",stair:"درج"})[item.type]||item.type,item.label,item.width.toFixed(2),item.depth.toFixed(2),item.vertical.toFixed(2),item.footprintArea.toFixed(2),item.envelopeVolume.toFixed(3),item.roofProfile?({flat:"مسطح", "mono-pitch":"مائل باتجاه واحد",gable:"جملون",hip:"هرمي"}[item.roofProfile]||item.roofProfile):"—",item.roofSurfaceArea?.toFixed(2)||"—"].forEach(value=>row.append(node("td",{},value)));structuralBody.append(row)}
 }
 function exportStructuralSchedule(){
  const rows=[["الطابق","العنصر","الاسم","العرض الأفقي م","العمق الأفقي م","الارتفاع الرأسي م","المسقط م2","الحجم الصندوقي م3","نوع السقف","مساحة سطح السقف م2"]];
  for(const item of calculateArchitectureStructuralSchedule(architectureModel))rows.push([item.levelName,({column:"عمود",beam:"كمرة",slab:"بلاطة",stair:"درج"})[item.type]||item.type,item.label,item.width,item.depth,item.vertical,item.footprintArea,item.envelopeVolume,item.roofProfile||"",item.roofSurfaceArea??""]);
  const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  download("lova-structural-elements.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8");
 }

 function quantityRows(){const rows=[];for(const level of architectureModel.data.levels){const elements=architectureModel.data.elements.filter(item=>item.levelId===level.id);const add=(label,items,measure)=>{if(items.length)rows.push({level:level.name,label,count:items.length,total:items.reduce((sum,item)=>sum+measure(item),0)})};const walls=elements.filter(item=>item.type==="wall");add("الجدران — طول",walls,item=>Math.max(item.width,item.height));add("الجدران — حجم إجمالي",walls,item=>Math.max(item.width,item.height)*Math.min(item.width,item.height)*(item.properties?.zHeight??defaultHeightUI("wall")));const slabs=elements.filter(item=>item.type==="slab");add("البلاطات — مساحة",slabs,item=>item.width*item.height);add("البلاطات — حجم",slabs,item=>item.width*item.height*(item.properties?.zHeight??defaultHeightUI("slab")));const roofs=elements.filter(item=>item.type==="roof");add("أسطح السقف — مساحة",roofs,item=>item.width*item.height);add("أسطح السقف — حجم صندوقي",roofs,item=>item.width*item.height*(item.properties?.zHeight??defaultHeightUI("roof")));for(const [type,label] of [["column","الأعمدة"],["beam","الكمرات"],["stair","السلالم"]])add(label+" — حجم تقديري",elements.filter(item=>item.type===type),item=>item.width*item.height*(item.properties?.zHeight??defaultHeightUI(type)));for(const [type,label] of [["door","الأبواب"],["window","النوافذ"]])add(label,elements.filter(item=>item.type===type),()=>1)}return rows}
 function exportQuantitySchedule(){const rows=[["الطابق","البند","عدد العناصر","الكمية","الوحدة"]];for(const row of quantityRows()){const unit=row.label.includes("طول")?"م":row.label.includes("مساحة")?"م2":row.label.includes("حجم")?"م3":"قطعة";rows.push([row.level,row.label,row.count,row.total,unit])}const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};download("lova-architecture-quantity-schedule.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8")}
 function renderQuantitySchedule(){quantityBody.replaceChildren();const rows=quantityRows();if(!rows.length){const row=node("tr"),cell=node("td",{colspan:"6"},"أضف عناصر معمارية ليظهر جدول الكميات.");row.append(cell);quantityBody.append(row);return}for(const entry of rows){const row=node("tr"),length=entry.label.includes("طول"),area=entry.label.includes("مساحة"),volume=entry.label.includes("حجم");[entry.level,entry.label,String(entry.count),length?entry.total.toFixed(2):"—",area?entry.total.toFixed(2):"—",volume?entry.total.toFixed(2):"—"].forEach(value=>row.append(node("td",{},value)));quantityBody.append(row)}}
 function openingRows(){return architectureModel.data.elements.filter(item=>item.type==="door"||item.type==="window").map(item=>({item,level:architectureModel.data.levels.find(level=>level.id===item.levelId)}))}
 function exportOpeningSchedule(){
  const rows=[["المستوى","النوع","التسمية","الجدار المضيف","معرف الجدار","العرض م","الارتفاع م","جلسة النافذة م","منسوب الرأس م","المساحة م2"]];
  for(const opening of calculateArchitectureOpeningSchedule(architectureModel))rows.push([opening.levelName,opening.type==="door"?"باب":"نافذة",opening.label,opening.hostWallLabel,opening.hostWallId,opening.width,opening.height,opening.type==="window"?opening.sillHeight:"",opening.headElevation,opening.area])
  const safe=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  download("lova-opening-schedule.csv","\uFEFF"+rows.map(row=>row.map(safe).join(",")).join("\r\n"),"text/csv;charset=utf-8");
 }
 function renderOpeningSchedule(){
  scheduleBody.replaceChildren();
  const rows=openingRows();
  if(!rows.length){const row=node("tr"),cell=node("td",{colspan:"9"},"لا توجد أبواب أو نوافذ في هذا المشروع بعد.");row.append(cell);scheduleBody.append(row);return}
  for(const opening of calculateArchitectureOpeningSchedule(architectureModel)){const row=node("tr");[opening.levelName,opening.type==="door"?"باب":"نافذة",opening.label||"—",opening.hostWallLabel||opening.hostWallId||"غير مرتبط",opening.width.toFixed(2),opening.height.toFixed(2),opening.type==="window"?opening.sillHeight.toFixed(2):"—",opening.headElevation.toFixed(2),opening.area.toFixed(2)].forEach(value=>row.append(node("td",{},value)));scheduleBody.append(row)}
 }

 function gridStep(){return Number(grid.value)||.1}
 function updateGrid(){const pattern=svg.querySelector("#archGrid");if(!pattern)return;const size=Math.max(2,gridStep()*scale);pattern.setAttribute("width",size);pattern.setAttribute("height",size);const path=pattern.querySelector("path");if(path)path.setAttribute("d","M"+size+" 0H0V"+size)}
 function rotateSelected(degrees){if(!selectedId)return;const item=architectureModel.data.elements.find(x=>x.id===selectedId);if(!item)return;try{architectureModel=updateArchitectureElement(architectureModel,selectedId,{rotation:((item.rotation+degrees)%360+360)%360});draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}}
 function refreshAxisList(){axisList.replaceChildren();for(const axis of architectureModel.data.axes||[]){const row=node("div",{class:"architecture-axis-row"},axis.name+" · "+(axis.orientation==="x"?"أفقي":"عمودي")+" · "+axis.position+" م");row.append(btn("حذف",()=>{try{architectureModel=removeArchitectureAxis(architectureModel,axis.id);refreshAxisList();draw();save();recordHistory()}catch(e){setStatus(e.message)}}));axisList.append(row)}}
 function refreshLevels(){levels.replaceChildren();moveToLevel.replaceChildren();layerSelect.replaceChildren();architectureModel.data.layers.forEach(layer=>layerSelect.append(node("option",{value:layer.id},layer.name)));if(!architectureModel.data.layers.some(layer=>layer.id===layerSelect.value))layerSelect.value=architectureModel.data.layers[0]?.id||"";refreshLayerPanel();architectureModel.data.levels.filter(l=>l.id!==activeLevelId).forEach(l=>moveToLevel.append(node("option",{value:l.id},l.name)));architectureModel.data.levels.forEach(l=>levels.append(node("option",{value:l.id},l.name+" · منسوب "+l.elevation+" م")));levels.value=activeLevelId}
 function defaultHeightUI(type){return ARCHITECTURE_DEFAULT_HEIGHTS[type]||1}
 function loadFields(){const item=architectureModel.data.elements.find(x=>x.id===selectedId);if(!item)return;for(const k of Object.keys(fields))fields[k].value=item[k]??0;loadMeshVertex();refreshBimRelations();elementLabel.value=item.label||"";wallThicknessInput.value=item.properties?.thickness??.2;elementHeightInput.value=item.properties?.zHeight??defaultHeightUI(item.type);elementSillInput.value=item.properties?.sillHeight??.9;roofTypeSelect.value=item.properties?.roofType||"flat";roofRiseInput.value=item.properties?.roofRise??.8;roofTypeRow.hidden=item.type!=="roof";roofRiseRow.hidden=item.type!=="roof";materialSelect.value=item.properties?.material||"concrete";layerSelect.value=item.layerId||layerForTypeUI(item.type);const isWall=item.type==="wall",isWindow=item.type==="window",isOpening=item.type==="door"||isWindow;wallThicknessInput.closest("[data-arch-property]").hidden=!isWall;elementSillInput.closest("[data-arch-property]").hidden=!isWindow;hostRow.hidden=!isOpening;openingHostSelect.replaceChildren(node("option",{value:""},"— غير مرتبط —"));architectureModel.data.elements.filter(x=>x.type==="wall"&&x.levelId===item.levelId).forEach(wall=>openingHostSelect.append(node("option",{value:wall.id},(wall.label||"جدار")+" · "+wall.id)));openingHostSelect.value=item.wallId||""}
 function layerForTypeUI(type){return ({wall:"walls",door:"openings",window:"openings",room:"spaces",column:"structure",slab:"structure",beam:"structure",stair:"structure",roof:"structure",dimension:"dimensions",text:"annotations"})[type]||"annotations"}
 function refreshLayerPanel(){layerPanel.replaceChildren(node("strong",{},"الطبقات — إظهار وقفل"));for(const layer of architectureModel.data.layers){const row=node("div",{class:"architecture-layer-row"}),visible=node("input",{type:"checkbox","aria-label":"إظهار "+layer.name}),locked=node("input",{type:"checkbox","aria-label":"قفل "+layer.name});visible.checked=layer.visible!==false;locked.checked=layer.locked===true;visible.addEventListener("change",()=>{architectureModel=updateArchitectureLayer(architectureModel,layer.id,{visible:visible.checked});draw();save();recordHistory()});locked.addEventListener("change",()=>{architectureModel=updateArchitectureLayer(architectureModel,layer.id,{locked:locked.checked});save();recordHistory()});const showLabel=node("label",{},"إظهار"),lockLabel=node("label",{},"قفل");showLabel.prepend(visible);lockLabel.prepend(locked);row.append(node("span",{},layer.name),showLabel,lockLabel);layerPanel.append(row)}}
 function applyFields(){if(!selectedId)return;const patch={};for(const k of ["x","y","width","height"])patch[k]=Number(fields[k].value);patch.rotation=Number(fields.rotation.value)||0;patch.layerId=layerSelect.value;const current=architectureModel.data.elements.find(x=>x.id===selectedId);patch.label=elementLabel.value.trim();patch.properties={...(current?.properties||{})};patch.properties.material=materialSelect.value;if(current?.type==="roof"){patch.properties.roofType=roofTypeSelect.value;patch.properties.roofRise=Math.min(Math.max(0,Number(roofRiseInput.value)||0),Math.max(current.width,current.height))}if(current?.type==="wall")patch.properties.thickness=Math.max(.05,Number(wallThicknessInput.value)||.2);if(["wall","door","window","column","slab","beam","stair","roof"].includes(current?.type))patch.properties.zHeight=Math.max(.01,Number(elementHeightInput.value)||defaultHeightUI(current.type));if(current?.type==="window")patch.properties.sillHeight=Math.max(0,Number(elementSillInput.value)||0);if(current?.type==="door"||current?.type==="window")patch.wallId=openingHostSelect.value||null;try{architectureModel=updateArchitectureElement(architectureModel,selectedId,patch);draw();save();recordHistory()}catch(e){setStatus(e.message)}}
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:q.x/scale,y:q.y/scale}}
 function draw(){
  svg.querySelectorAll("[data-arch-element],[data-arch-axis],[data-arch-north],[data-arch-3d],[data-arch3d],[data-arch-elevation]").forEach(el=>el.remove());
  if(viewMode.value==="3d"){draw3D();drawSummary();return}if(viewMode.value==="front"){drawFrontElevation();drawSummary();return}if(viewMode.value==="section"){drawSectionPlan();drawSummary();return}if(viewMode.value==="vsection"){drawVerticalSection();drawSummary();return}
  for(const axis of architectureModel.data.axes||[]){const g=document.createElementNS(ns,"g");g.dataset.archAxis="true";const line=document.createElementNS(ns,"line");if(axis.orientation==="x"){line.setAttribute("x1",0);line.setAttribute("y1",axis.position*scale);line.setAttribute("x2",1200);line.setAttribute("y2",axis.position*scale)}else{line.setAttribute("x1",axis.position*scale);line.setAttribute("y1",0);line.setAttribute("x2",axis.position*scale);line.setAttribute("y2",760)}line.setAttribute("stroke","#9ba58a");line.setAttribute("stroke-width","1.4");line.setAttribute("stroke-dasharray","9 5");g.append(line);const label=document.createElementNS(ns,"text");label.setAttribute("x",axis.orientation==="x"?8:axis.position*scale+5);label.setAttribute("y",axis.orientation==="x"?axis.position*scale-5:18);label.setAttribute("font-size","13");label.setAttribute("fill","#52633a");label.textContent=axis.name;g.append(label);svg.append(g)}
  const north=document.createElementNS(ns,"g");north.dataset.archNorth="true";const angle=(architectureModel.data.site?.northAngle||0)*Math.PI/180,nx=1120+Math.sin(angle)*34,ny=78-Math.cos(angle)*34,needle=document.createElementNS(ns,"line");needle.setAttribute("x1",1120);needle.setAttribute("y1",78);needle.setAttribute("x2",nx);needle.setAttribute("y2",ny);needle.setAttribute("stroke","#e98235");needle.setAttribute("stroke-width","4");north.append(needle);const northLabel=document.createElementNS(ns,"text");northLabel.setAttribute("x",1114);northLabel.setAttribute("y",35);northLabel.setAttribute("font-size","18");northLabel.setAttribute("font-weight","bold");northLabel.setAttribute("fill","#e98235");northLabel.textContent="N";north.append(northLabel);svg.append(north);const scaleBar=document.createElementNS(ns,"g");scaleBar.dataset.archScaleBar="true";const barX=34,barY=718,barLength=scale;const scaleLine=document.createElementNS(ns,"line");scaleLine.setAttribute("x1",barX);scaleLine.setAttribute("y1",barY);scaleLine.setAttribute("x2",barX+barLength);scaleLine.setAttribute("y2",barY);scaleLine.setAttribute("stroke","#435331");scaleLine.setAttribute("stroke-width","3");scaleBar.append(scaleLine);for(const x of [barX,barX+barLength]){const tick=document.createElementNS(ns,"line");tick.setAttribute("x1",x);tick.setAttribute("x2",x);tick.setAttribute("y1",barY-6);tick.setAttribute("y2",barY+6);tick.setAttribute("stroke","#435331");tick.setAttribute("stroke-width","2");scaleBar.append(tick)}const scaleLabel=document.createElementNS(ns,"text");scaleLabel.setAttribute("x",barX+barLength/2);scaleLabel.setAttribute("y",barY-10);scaleLabel.setAttribute("text-anchor","middle");scaleLabel.setAttribute("font-size","13");scaleLabel.setAttribute("fill","#435331");scaleLabel.textContent="1 m";scaleBar.append(scaleLabel);svg.append(scaleBar);
  for(const el of architectureModel.data.elements.filter(x=>x.levelId===activeLevelId&&architectureModel.data.layers.find(layer=>layer.id===x.layerId)?.visible!==false)){
   const g=document.createElementNS(ns,"g");g.dataset.archElement=el.id;g.style.cursor="pointer";
   const rect=document.createElementNS(ns,"rect");rect.setAttribute("x",el.x*scale);rect.setAttribute("y",el.y*scale);rect.setAttribute("width",el.width*scale);rect.setAttribute("height",el.height*scale);g.setAttribute("transform","rotate("+el.rotation+" "+((el.x+el.width/2)*scale)+" "+((el.y+el.height/2)*scale)+")");
   const colors={wall:"#687747",door:"#e98235",window:"#9db9c7",room:"#e9eddf",column:"#596477",slab:"#c8b99e",roof:"#7c806f",beam:"#8d755a",stair:"#d8c8ad"};if(el.type==="dimension"){const horizontal=el.width>=el.height,x1=el.x*scale,y1=el.y*scale,x2=horizontal?(el.x+el.width)*scale:x1,y2=horizontal?y1:(el.y+el.height)*scale;const line=document.createElementNS(ns,"line");line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);line.setAttribute("stroke","#263238");line.setAttribute("stroke-width","2");g.append(line);const label=document.createElementNS(ns,"text");label.setAttribute("x",(x1+x2)/2+4);label.setAttribute("y",(y1+y2)/2-8);label.setAttribute("font-size","14");label.setAttribute("font-weight","bold");label.textContent=el.label||((horizontal?el.width:el.height).toFixed(2)+" m");g.append(label)}else if(el.type==="text"){const label=document.createElementNS(ns,"text");label.setAttribute("x",el.x*scale);label.setAttribute("y",el.y*scale+18);label.setAttribute("font-size","18");label.textContent=el.label||"نص";g.append(label)}else{
    const stroke=selectedId===el.id?"#e98235":"#53613c",horizontal=el.width>=el.height,x=el.x*scale,y=el.y*scale,w=el.width*scale,h=el.height*scale;
    const addLine=(x1,y1,x2,y2,width=2)=>{const line=document.createElementNS(ns,"line");line.setAttribute("x1",x1);line.setAttribute("y1",y1);line.setAttribute("x2",x2);line.setAttribute("y2",y2);line.setAttribute("stroke",stroke);line.setAttribute("stroke-width",width);g.append(line)};
    if(el.type==="wall"){
     const openings=architectureModel.data.elements.filter(item=>item.levelId===el.levelId&&(item.type==="door"||item.type==="window"));
     const segments=calculateWallOpeningSegments(el,openings),horizontalWall=el.width>=el.height;
     rect.setAttribute("fill",colors.wall);rect.setAttribute("fill-opacity","0.88");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width",selectedId===el.id?"4":"2");
     for(const [a,b] of segments){const part=rect.cloneNode(false);if(horizontalWall){part.setAttribute("x",a*scale);part.setAttribute("y",el.y*scale);part.setAttribute("width",(b-a)*scale);part.setAttribute("height",el.height*scale)}else{part.setAttribute("x",el.x*scale);part.setAttribute("y",a*scale);part.setAttribute("width",el.width*scale);part.setAttribute("height",(b-a)*scale)}g.append(part)}
    }else if(el.type==="door"){
     const opening=horizontal?w:h,baseX=horizontal?x:x+w/2,baseY=horizontal?y+h/2:y;
     addLine(baseX,baseY,baseX+(horizontal?opening:0),baseY+(horizontal?0:opening),3);
     const leaf=document.createElementNS(ns,"path");leaf.setAttribute("d",horizontal?"M "+x+" "+(y+h/2)+" A "+opening+" "+opening+" 0 0 1 "+(x+opening)+" "+(y+h/2-opening):"M "+(x+w/2)+" "+y+" A "+opening+" "+opening+" 0 0 0 "+(x+w/2+opening)+" "+(y+opening));leaf.setAttribute("fill","none");leaf.setAttribute("stroke",stroke);leaf.setAttribute("stroke-width","1.5");g.append(leaf);
    }else if(el.type==="window"){
     if(horizontal){addLine(x,y+h/2-3,x+w,y+h/2-3,3);addLine(x,y+h/2+3,x+w,y+h/2+3,3);addLine(x,y+h/2-7,x,y+h/2+7,2);addLine(x+w,y+h/2-7,x+w,y+h/2+7,2)}
     else{addLine(x+w/2-3,y,x+w/2-3,y+h,3);addLine(x+w/2+3,y,x+w/2+3,y+h,3);addLine(x+w/2-7,y,x+w/2+7,y,2);addLine(x+w/2-7,y+h,x+w/2+7,y+h,2)}
    }else if(el.type==="stair"){
     rect.setAttribute("fill",colors.stair);rect.setAttribute("fill-opacity",".35");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width","2");g.append(rect);
     const count=Math.max(3,Math.min(14,Math.round((horizontal?w:h)/18)));for(let n=1;n<count;n++){if(horizontal)addLine(x+w*n/count,y,x+w*n/count,y+h,1.3);else addLine(x,y+h*n/count,x+w,y+h*n/count,1.3)}
     addLine(horizontal?x:x+w/2,horizontal?y+h/2:y,horizontal?x+w:x+w/2,horizontal?y+h/2:y+h,1.2);
    }else{
     rect.setAttribute("fill",colors[el.type]||"#687747");rect.setAttribute("fill-opacity",el.type==="wall"?"0.88":"0.42");rect.setAttribute("stroke",stroke);rect.setAttribute("stroke-width",selectedId===el.id?"4":"2");g.append(rect);
     if(el.type==="wall"&&el.properties?.thickness){const inner=document.createElementNS(ns,"rect");inner.setAttribute("x",x+2);inner.setAttribute("y",y+2);inner.setAttribute("width",Math.max(0,w-4));inner.setAttribute("height",Math.max(0,h-4));inner.setAttribute("fill","none");inner.setAttribute("stroke","#fff");inner.setAttribute("stroke-width","1");g.append(inner)}
    }
    const label=document.createElementNS(ns,"text");label.setAttribute("x",x+4);label.setAttribute("y",y+14);label.setAttribute("font-size","12");label.setAttribute("fill","#263238");const names={wall:"جدار",door:"باب",window:"نافذة",room:"غرفة",column:"عمود",slab:"بلاطة",beam:"كمرة",stair:"درج"};label.textContent=(el.label||names[el.type]||el.type)+" "+el.width.toFixed(2)+"×"+el.height.toFixed(2)+"م"+(el.type==="room"?" · "+(el.width*el.height).toFixed(2)+" م²":"");g.append(label);
   }svg.append(g);
  }
  function drawSummary(){const scope=viewMode.value==="3d"?undefined:activeLevelId,stats=calculateArchitectureSummary(architectureModel,scope),visible=architectureModel.data.elements.filter(x=>!scope||x.levelId===scope),area=stats.roomArea;
  summary.replaceChildren();[["النطاق",scope?(architectureModel.data.levels.find(x=>x.id===scope)?.name||"—"):"المبنى كاملاً"],["عدد العناصر",String(stats.elementCount)],["الغرف ومساحتها",stats.roomCount+" • "+area.toFixed(2)+" م²"],["طول الجدران التقديري",stats.wallLength.toFixed(2)+" م"],["محيط الغرف",stats.roomPerimeter.toFixed(2)+" م"],["مساحة البلاطات",stats.slabArea.toFixed(2)+" م²"],["الحجم التقريبي",stats.approximateVolume.toFixed(2)+" م³"],["دقة الشبكة",gridStep()+" م"]].forEach(([k,v])=>{const el=node("div",{class:"integrated-calculator-result"});el.append(node("span",{},k),node("strong",{},v));summary.append(el)});
  info.textContent="العناصر في النطاق: "+visible.length+" • "+(validateArchitectureModel(architectureModel).valid?"بيانات سليمة":"يوجد خطأ في البيانات");
  renderOpeningSchedule();
  renderRoomSchedule();
  renderQuantitySchedule();
  renderFinishSchedule();
  renderStructuralSchedule();
  renderArchitectureQa();
 }
 function drawProjectionDimension(group,x1,y1,x2,y2,label,vertical=false){
  const color="#b36b2e",line=(ax,ay,bx,by,width=1.25)=>{const item=document.createElementNS(ns,"line");item.setAttribute("x1",ax);item.setAttribute("y1",ay);item.setAttribute("x2",bx);item.setAttribute("y2",by);item.setAttribute("stroke",color);item.setAttribute("stroke-width",width);group.append(item)};
  const text=document.createElementNS(ns,"text");text.setAttribute("fill",color);text.setAttribute("font-size","11");text.setAttribute("font-weight","600");
  if(vertical){const x=x1;line(x,y1,x,y2);line(x-4,y1+4,x+4,y1-4);line(x-4,y2+4,x+4,y2-4);text.setAttribute("x",x+7);text.setAttribute("y",(y1+y2)/2);text.textContent=label}
  else{const y=y1;line(x1,y,x2,y);line(x1,y-5,x1,y+5);line(x2,y-5,x2,y+5);text.setAttribute("x",(x1+x2)/2);text.setAttribute("y",y-6);text.setAttribute("text-anchor","middle");text.textContent=label}
  group.append(text);
 }
 function drawFrontElevation(){
  const group=document.createElementNS(ns,"g");group.dataset.archElevation="true";
  const axis=facadeAxis.value,plane=Number(facadeY.value)||0,level=architectureModel.data.levels.find(item=>item.id===activeLevelId),baseY=690-(level?.elevation||0)*scale,background="#fff",alongY=axis==="y";
  const addRect=(x,y,w,h,fill,stroke="#53613c",width=1.5)=>{if(w<=0||h<=0)return;const r=document.createElementNS(ns,"rect");r.setAttribute("x",x);r.setAttribute("y",y);r.setAttribute("width",w);r.setAttribute("height",h);r.setAttribute("fill",fill);r.setAttribute("stroke",stroke);r.setAttribute("stroke-width",width);group.append(r)};
  const intersects=el=>Math.abs(((alongY?el.y:el.x)+(alongY?el.height:el.width)/2)-plane)<=Math.max(.15,(alongY?el.height:el.width)/2);
  const facade=selectArchitectureFacadeElements(architectureModel,activeLevelId,axis,plane);
  const walls=facade.filter(el=>el.type==="wall"&&(alongY?el.width>=el.height:el.height>el.width));
  for(const wall of walls){
   const start=(alongY?wall.x:wall.y)*scale,span=(alongY?wall.width:wall.height)*scale,h=(wall.properties?.zHeight||defaultHeightUI("wall"))*scale,x=start,w=span,y=baseY-h;
   addRect(x,y,w,h,"#687747");
   const wallCross=alongY?wall.y+wall.height/2:wall.x+wall.width/2,wallBand=alongY?wall.height:wall.width,openings=facade.filter(item=>(item.type==="door"||item.type==="window")&&(alongY?item.width>=item.height:item.height>item.width)&&Math.abs((alongY?item.y+item.height/2:item.x+item.width/2)-wallCross)<=(wallBand+(alongY?item.height:item.width))/2+.15);
   for(const opening of openings){
    const openingStart=(alongY?opening.x:opening.y)*scale,openingSpan=(alongY?opening.width:opening.height)*scale,openingHeight=(opening.properties?.zHeight||defaultHeightUI(opening.type))*scale,sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9)*scale:0;
    const left=Math.max(x,openingStart),right=Math.min(x+w,openingStart+openingSpan),openingBottom=Math.min(baseY-sill,baseY),openingTop=Math.max(y,openingBottom-openingHeight);
    if(right<=left||openingBottom<=openingTop)continue;
    addRect(left,openingTop,right-left,openingBottom-openingTop,background,"#e98235",2);
    if(opening.type==="window"){const mid=openingTop+(openingBottom-openingTop)/2;const frame=document.createElementNS(ns,"line");frame.setAttribute("x1",left);frame.setAttribute("x2",right);frame.setAttribute("y1",mid);frame.setAttribute("y2",mid);frame.setAttribute("stroke","#9db9c7");frame.setAttribute("stroke-width","3");group.append(frame)}
   }
   const dimensionY=baseY+22,dimensionX=x+w+22;
   const ext=(ax,ay,bx,by)=>{const l=document.createElementNS(ns,"line");l.setAttribute("x1",ax);l.setAttribute("y1",ay);l.setAttribute("x2",bx);l.setAttribute("y2",by);l.setAttribute("stroke","#b36b2e");l.setAttribute("stroke-width","1");group.append(l)};
   ext(x,baseY,x,dimensionY+4);ext(x+w,baseY,x+w,dimensionY+4);
   drawProjectionDimension(group,x,dimensionY,x+w,dimensionY,(alongY?wall.width:wall.height).toFixed(2)+" م");
   ext(x+w,y,x+w+dimensionX-(x+w),y);ext(x+w,baseY,x+w+dimensionX-(x+w),baseY);
   drawProjectionDimension(group,dimensionX,y,dimensionX,baseY,(wall.properties?.zHeight||defaultHeightUI("wall")).toFixed(2)+" م",true);
  }
  for(const el of facade.filter(item=>["column","beam","slab","roof"].includes(item.type))){
   const x=(alongY?el.x:el.y)*scale,w=(alongY?el.width:el.height)*scale,h=(el.properties?.zHeight||defaultHeightUI(el.type))*scale;
   addRect(x,baseY-h,w,h,({column:"#596477",beam:"#8d755a",slab:"#c8b99e",roof:"#7c806f"})[el.type]);
  }
  for(const el of facade.filter(item=>item.type==="stair"&&(alongY?item.width>=item.height:item.height>item.width))){
   const start=(alongY?el.x:el.y)*scale,span=(alongY?el.width:el.height)*scale,height=(el.properties?.zHeight||defaultHeightUI("stair"))*scale,steps=Math.max(3,Math.min(24,Math.round(el.properties?.steps||Math.max(el.width,el.height)/.28))),run=span/steps,rise=height/steps,points=[[start,baseY]];
   for(let n=0;n<steps;n++){const x=start+(n+1)*run,y=baseY-n*rise;points.push([x,y],[x,y-rise])}
   points.push([start,baseY]);const shape=document.createElementNS(ns,"polygon");shape.setAttribute("points",points.map(p=>p.join(",")).join(" "));shape.setAttribute("fill","#d8c8ad");shape.setAttribute("stroke","#53613c");shape.setAttribute("stroke-width","1.5");group.append(shape);
  }
  const ground=document.createElementNS(ns,"line");ground.setAttribute("x1",0);ground.setAttribute("x2",1200);ground.setAttribute("y1",baseY);ground.setAttribute("y2",baseY);ground.setAttribute("stroke","#7c806f");ground.setAttribute("stroke-width","2");group.append(ground);
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="واجهة أمامية • "+(level?.name||"")+" • "+(alongY?"مستوى Y":"مستوى X")+" = "+plane.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="واجهة إسقاطية أولية • غيّر اتجاه ومستوى القطع لإظهار الجدار المقابل • ليست رسماً تنفيذياً معتمداً";group.append(note);svg.append(group);
 }
 function drawSectionPlan(){
  const group=document.createElementNS(ns,"g");group.dataset.archSection="true";
  const level=architectureModel.data.levels.find(item=>item.id===activeLevelId),cut=Number(sectionZ.value)||0;
  const cuts=selectArchitectureSectionElements(architectureModel,activeLevelId,cut);
  const openings=cuts.filter(el=>el.type==="door"||el.type==="window");
  for(const el of cuts){
   if(el.type==="wall"){
    const segments=calculateWallOpeningSegments(el,openings),horizontal=el.width>=el.height;
    for(const [a,b] of segments){const r=document.createElementNS(ns,"rect");r.setAttribute("x",(horizontal?a:el.x)*scale);r.setAttribute("y",(horizontal?el.y:a)*scale);r.setAttribute("width",(horizontal?b-a:el.width)*scale);r.setAttribute("height",(horizontal?el.height:b-a)*scale);r.setAttribute("fill","#687747");r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.5");group.append(r)}
   }else if(["column","slab","beam","stair"].includes(el.type)){
    const r=document.createElementNS(ns,"rect");r.setAttribute("x",el.x*scale);r.setAttribute("y",el.y*scale);r.setAttribute("width",el.width*scale);r.setAttribute("height",el.height*scale);r.setAttribute("fill",({column:"#596477",slab:"#c8b99e",roof:"#7c806f",beam:"#8d755a",stair:"#d8c8ad"})[el.type]);r.setAttribute("fill-opacity",el.type==="slab"?"0.65":"0.9");r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.5");group.append(r);
   }else if(el.type==="room"){
    const r=document.createElementNS(ns,"rect");r.setAttribute("x",el.x*scale);r.setAttribute("y",el.y*scale);r.setAttribute("width",el.width*scale);r.setAttribute("height",el.height*scale);r.setAttribute("fill","#e9eddf");r.setAttribute("fill-opacity","0.25");r.setAttribute("stroke","#9ba58a");r.setAttribute("stroke-dasharray","5 4");group.append(r);
   }
  }
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="مسقط مقطعي أفقي • "+(level?.name||"")+" • Z = "+cut.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="يعرض العناصر التي يقطعها مستوى أفقي عند الارتفاع المحدد • الفتحات تظهر فقط عندما يمر مستوى القطع ضمن ارتفاعها";group.append(note);svg.append(group);
 }
 function drawVerticalSection(){
  const group=document.createElementNS(ns,"g");group.dataset.archSection="true";
  const axis=facadeAxis.value,plane=Number(facadeY.value)||0,level=architectureModel.data.levels.find(item=>item.id===activeLevelId),baseY=690-(level?.elevation||0)*scale,alongY=axis==="y",facade=selectArchitectureFacadeElements(architectureModel,activeLevelId,axis,plane);
  const addCut=(x,y,w,h,fill="#9aa38b")=>{if(w<=0||h<=0)return;const r=document.createElementNS(ns,"rect");r.setAttribute("x",x);r.setAttribute("y",y);r.setAttribute("width",w);r.setAttribute("height",h);r.setAttribute("fill",fill);r.setAttribute("stroke","#435331");r.setAttribute("stroke-width","1.8");group.append(r)};
  const walls=facade.filter(el=>el.type==="wall");
  for(const wall of walls){
   const start=(alongY?wall.x:wall.y)*scale,span=(alongY?wall.width:wall.height)*scale,height=(wall.properties?.zHeight||defaultHeightUI("wall"))*scale,top=baseY-height;
   addCut(start,top,span,height,"#8d967d");
   const wallCross=alongY?wall.y+wall.height/2:wall.x+wall.width/2,wallBand=alongY?wall.height:wall.width;for(const opening of facade.filter(item=>(item.type==="door"||item.type==="window")&&Math.abs((alongY?item.y+item.height/2:item.x+item.width/2)-wallCross)<=(wallBand+(alongY?item.height:item.width))/2+.15)){
    const openStart=(alongY?opening.x:opening.y)*scale,openSpan=(alongY?opening.width:opening.height)*scale,sill=opening.type==="window"?Number(opening.properties?.sillHeight??.9)*scale:0,openHeight=(opening.properties?.zHeight||defaultHeightUI(opening.type))*scale,left=Math.max(start,openStart),right=Math.min(start+span,openStart+openSpan),bottom=baseY-sill,openingTop=Math.max(top,bottom-openHeight);
    if(right<=left||bottom<=openingTop)continue;
    const gap=document.createElementNS(ns,"rect");gap.setAttribute("x",left);gap.setAttribute("y",openingTop);gap.setAttribute("width",right-left);gap.setAttribute("height",bottom-openingTop);gap.setAttribute("fill","#fff");gap.setAttribute("stroke","#e98235");gap.setAttribute("stroke-width","2");group.append(gap);
   }
   const dimY=baseY+22,dimX=start+span+22,extension=(ax,ay,bx,by)=>{const l=document.createElementNS(ns,"line");l.setAttribute("x1",ax);l.setAttribute("y1",ay);l.setAttribute("x2",bx);l.setAttribute("y2",by);l.setAttribute("stroke","#b36b2e");l.setAttribute("stroke-width","1");group.append(l)};
   extension(start,baseY,start,dimY+4);extension(start+span,baseY,start+span,dimY+4);
   drawProjectionDimension(group,start,dimY,start+span,dimY,(alongY?wall.width:wall.height).toFixed(2)+" م");
   extension(start+span,top,dimX,top);extension(start+span,baseY,dimX,baseY);
   drawProjectionDimension(group,dimX,top,dimX,baseY,(wall.properties?.zHeight||defaultHeightUI("wall")).toFixed(2)+" م",true);
  }
  for(const el of facade.filter(item=>["column","beam","slab","roof","stair"].includes(item.type))){
   const x=(alongY?el.x:el.y)*scale,w=(alongY?el.width:el.height)*scale,h=(el.properties?.zHeight||defaultHeightUI(el.type))*scale;
   addCut(x,baseY-h,w,h,({column:"#596477",beam:"#8d755a",slab:"#c8b99e",stair:"#d8c8ad"})[el.type]);
  }
  const ground=document.createElementNS(ns,"line");ground.setAttribute("x1",0);ground.setAttribute("x2",1200);ground.setAttribute("y1",baseY);ground.setAttribute("y2",baseY);ground.setAttribute("stroke","#7c806f");ground.setAttribute("stroke-width","2");group.append(ground);
  const title=document.createElementNS(ns,"text");title.setAttribute("x",20);title.setAttribute("y",30);title.setAttribute("font-size","16");title.setAttribute("font-weight","bold");title.setAttribute("fill","#52633a");title.textContent="قطاع رأسي • "+(level?.name||"")+" • "+(alongY?"Y":"X")+" = "+plane.toFixed(2)+" م";group.append(title);
  const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="إسقاط رأسي أولي للعناصر التي يتقاطع معها مستوى القطاع • راجع تفاصيل الفتحات والتقاطعات يدوياً";group.append(note);svg.append(group);
 }
 function shadeHex(hex,factor){const value=String(hex).replace("#","");if(!/^[0-9a-f]{6}$/i.test(value))return hex;const rgb=[0,2,4].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(value.slice(i,i+2),16)*factor))));return "#"+rgb.map(v=>v.toString(16).padStart(2,"0")).join("")}
 function projectArchitecture3DPoint(x,y,z,angle,px){const rx=x*Math.cos(angle)-y*Math.sin(angle),ry=x*Math.sin(angle)+y*Math.cos(angle);return{x:600+(rx-ry)*px,y:175+(rx+ry)*px*.5-z*px}}
 function unprojectArchitecture3DPoint(screenX,screenY,z,angle,px){const u=(screenX-600)/px,v=(175-screenY)/px,b=2*(v+z),rx=(u+b)/2,ry=(b-u)/2;return{x:rx*Math.cos(angle)+ry*Math.sin(angle),y:-rx*Math.sin(angle)+ry*Math.cos(angle)}}
 function svgPointerPoint(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function draw3D(){const lightSettings={azimuth:Number(lightingAzimuth.value)||315,elevation:Number(lightingElevation.value)||35,ambient:Math.max(0,Math.min(1,Number(lightingAmbient.value)||0))};const px=Number(cameraZoom.value)||22,cameraDegrees=Number(cameraAngle.value),angle=(Number.isFinite(cameraDegrees)?cameraDegrees:45)*Math.PI/180,project=(x,y,z)=>projectArchitecture3DPoint(x,y,z,angle,px);const ordered=architectureModel.data.elements.filter(el=>architectureModel.data.layers.find(layer=>layer.id===el.layerId)?.visible!==false&&!["dimension","text"].includes(el.type)).slice().sort((a,b)=>{const la=architectureModel.data.levels.find(l=>l.id===a.levelId)?.elevation||0,lb=architectureModel.data.levels.find(l=>l.id===b.levelId)?.elevation||0;return (a.x+a.y+la)-(b.x+b.y+lb)});for(const el of ordered){const level=architectureModel.data.levels.find(l=>l.id===el.levelId),z0=level?.elevation||0,zH=el.properties?.zHeight||defaultHeightUI(el.type),ang=(el.rotation||0)*Math.PI/180,cx=el.x+el.width/2,cy=el.y+el.height/2,rotate=(x,y)=>({x:cx+(x-cx)*Math.cos(ang)-(y-cy)*Math.sin(ang),y:cy+(x-cx)*Math.sin(ang)+(y-cy)*Math.cos(ang)}),base=[[el.x,el.y],[el.x+el.width,el.y],[el.x+el.width,el.y+el.height],[el.x,el.y+el.height]].map(p=>rotate(p[0],p[1]));const low=base.map(p=>project(p.x,p.y,z0)),top=base.map(p=>project(p.x,p.y,z0+zH)),g=document.createElementNS(ns,"g");g.dataset.arch3d=el.id;const materialColors={concrete:"#aeb2aa",brick:"#b66b4e",glass:"#9db9c7",timber:"#a77b4c",stone:"#8d8a80",metal:"#64727b",plaster:"#e8e2d5",roof:"#687747"},color=materialColors[el.properties?.material]||({wall:"#687747",door:"#e98235",window:"#9db9c7",room:"#dfe6d2",column:"#596477",slab:"#c8b99e",beam:"#8d755a",stair:"#d8c8ad"})[el.type]||"#9aa38b";const poly=(points,fill,opacity)=>{const elp=document.createElementNS(ns,"polygon");elp.setAttribute("points",points.map(p=>p.x+","+p.y).join(" "));elp.setAttribute("fill",fill);elp.setAttribute("fill-opacity",opacity);elp.setAttribute("stroke",selectedId===el.id?"#e98235":"#435331");elp.setAttribute("stroke-width",selectedId===el.id?"2.8":"1.2");g.append(elp)};if(el.properties?.meshData?.vertices?.length&&el.properties?.meshData?.faces?.length){const mesh=el.properties.meshData;for(const face of mesh.faces){const worldPoints=face.map(index=>mesh.vertices[index]);if(worldPoints.some(point=>!point||![point.x,point.y,point.z].every(Number.isFinite)))continue;const points=worldPoints.map(point=>project(point.x,point.y,point.z)),lit=calculateArchitectureFaceLighting(worldPoints,lightSettings);poly(points,shadeHex(color,lit),.92)}}else if(el.type==="room"){poly(top,color,.16);poly([top[0],top[1],top[2],top[3]],"none",0)}else if(el.type==="roof"){const faces=calculateArchitectureRoofFaces(el,z0);for(const face of faces){const points=face.vertices.map(p=>project(p.x,p.y,p.z)),lit=calculateArchitectureFaceLighting(face.vertices,lightSettings);poly(points,shadeHex(color,lit),.92)}}else if(el.type==="stair"){const steps=Math.max(3,Math.min(24,Math.round(el.properties?.steps||Math.max(el.width,el.height)/.28))),alongX=el.width>=el.height;for(let step=0;step<steps;step++){const t0=step/steps,t1=(step+1)/steps,local=alongX?[[el.x+el.width*t0,el.y],[el.x+el.width*t1,el.y],[el.x+el.width*t1,el.y+el.height],[el.x+el.width*t0,el.y+el.height]]:[[el.x,el.y+el.height*t0],[el.x+el.width,el.y+el.height*t0],[el.x+el.width,el.y+el.height*t1],[el.x,el.y+el.height*t1]],height=z0+zH*(step+1)/steps,points=local.map(p=>{const r=rotate(p[0],p[1]);return project(r.x,r.y,height)});poly(points,color,.95)}}else if(el.type==="wall"){const openings=architectureModel.data.elements.filter(item=>(item.type==="door"||item.type==="window")&&item.wallId===el.id);const solid=createArchitectureWallSolidWithOpenings(el,openings,z0);for(const face of solid.faces){const worldPoints=face.map(index=>solid.vertices[index]),points=worldPoints.map(p=>project(p.x,p.y,p.z)),lit=calculateArchitectureFaceLighting(worldPoints,lightSettings);poly(points,shadeHex(color,lit),.94)}}else{const solid=createArchitectureSolid(el,z0);const faces=solid.faces.map(face=>({face,depth:face.reduce((sum,index)=>sum+solid.vertices[index].z,0)/face.length})).sort((a,b)=>a.depth-b.depth);for(const entry of faces){const worldPoints=entry.face.map(index=>solid.vertices[index]),points=worldPoints.map(p=>project(p.x,p.y,p.z)),lit=calculateArchitectureFaceLighting(worldPoints,lightSettings);poly(points,shadeHex(color,lit),entry.depth<=z0+.0001?.72:.9)}}if(selectedId===el.id&&["column","slab","beam","stair","room","door","window"].includes(el.type)){const editable=el.properties?.meshData?.vertices?.length?el.properties.meshData:createArchitectureSolid(el,z0);editable.vertices.forEach((vertex,index)=>{const screen=project(vertex.x,vertex.y,vertex.z),grip=document.createElementNS(ns,"circle");grip.dataset.arch3dVertex=String(index);grip.setAttribute("cx",screen.x);grip.setAttribute("cy",screen.y);grip.setAttribute("r","7");grip.setAttribute("fill","#e98235");grip.setAttribute("stroke","#fff");grip.setAttribute("stroke-width","2");grip.style.cursor="grab";g.append(grip)})}const label=document.createElementNS(ns,"text"),center=project(cx,cy,z0+zH+.12);label.setAttribute("x",center.x);label.setAttribute("y",center.y);label.setAttribute("font-size","11");label.setAttribute("text-anchor","middle");label.setAttribute("fill","#263238");label.textContent=(el.label||el.type)+" · "+(level?.name||"");g.append(label);svg.append(g)}const note=document.createElementNS(ns,"text");note.setAttribute("x",20);note.setAttribute("y",735);note.setAttribute("font-size","12");note.setAttribute("fill","#6b705f");note.textContent="منظور أكسونومتري توضيحي • ارتفاعات العناصر بالمتر • ليس نموذج BIM تنفيذياً";svg.append(note)}
 }
 svg.addEventListener("pointerdown",ev=>{if(viewMode.value==="3d"){const vertexGrip=ev.target.closest("[data-arch3d-vertex]");if(vertexGrip){const hit3d=vertexGrip.closest("[data-arch3d]"),item=architectureModel.data.elements.find(entry=>entry.id===hit3d?.dataset.arch3d),layer=architectureModel.data.layers.find(entry=>entry.id===item?.layerId);if(!item||layer?.locked){setStatus("لا يمكن تعديل رأس هذا العنصر؛ تحقق من الطبقة أو العنصر.");return}try{const solid=currentEditableSolid(item);drag={meshVertex:true,itemId:item.id,index:Number(vertexGrip.dataset.arch3dVertex),original:structuredClone(solid),originalMeshData:item.properties?.meshData?structuredClone(item.properties.meshData):null};selectedId=item.id;loadFields();svg.setPointerCapture(ev.pointerId);setStatus("اسحب مقبض الرأس لتعديل المجسم مباشرة في المنظور ثلاثي الأبعاد.")}catch(error){setStatus(error.message)}return}const hit3d=ev.target.closest("[data-arch3d]");if(!hit3d){selectedId="";drag={cameraOrbit:true,startX:ev.clientX,originAngle:Number(cameraAngle.value)||45};svg.setPointerCapture(ev.pointerId);draw();setStatus("اسحب أفقياً لتدوير الكاميرا حول النموذج.");return}if(hit3d){const item=architectureModel.data.elements.find(entry=>entry.id===hit3d.dataset.arch3d),layer=architectureModel.data.layers.find(entry=>entry.id===item?.layerId);if(layer?.locked){setStatus("هذه الطبقة مقفلة. أزل القفل لتحرير خصائصها.");return}selectedId=item?.id||"";loadFields();draw();setStatus("تم تحديد العنصر من المنظور ثلاثي الأبعاد؛ عدّل خصائصه من لوحة الخصائص.");return}selectedId="";draw();return}if(viewMode.value!=="2d"){setStatus("هذا المشهد للمعاينة فقط؛ استخدم المسقط 2D للتحرير الهندسي.");return}const hit=ev.target.closest("[data-arch-element]");if(tool.value==="select"){if(hit){const hitItem=architectureModel.data.elements.find(x=>x.id===hit.dataset.archElement),hitLayer=architectureModel.data.layers.find(x=>x.id===hitItem?.layerId);if(hitLayer?.locked){setStatus("هذه الطبقة مقفلة. أزل القفل لتحرير عناصرها.");return}selectedId=hit.dataset.archElement;loadFields();const p=point(ev),item=architectureModel.data.elements.find(x=>x.id===selectedId);drag={id:selectedId,start:p,origin:{x:item.x,y:item.y}};svg.setPointerCapture(ev.pointerId)}else selectedId="";draw();return}const p=point(ev);drag={drawType:tool.value,start:p};svg.setPointerCapture(ev.pointerId)});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;if(drag.cameraOrbit){const angle=((drag.originAngle+(ev.clientX-drag.startX)*.55)%360+360)%360;cameraAngle.value=String(Math.round(angle));draw();return}if(drag.meshVertex){const item=architectureModel.data.elements.find(entry=>entry.id===drag.itemId);if(!item)return;const original=drag.original.vertices[drag.index],screen=svgPointerPoint(ev),angle=(Number(cameraAngle.value)||45)*Math.PI/180,px=Number(cameraZoom.value)||22,target=unprojectArchitecture3DPoint(screen.x,screen.y,original.z,angle,px);try{const updated=moveArchitectureSolidVertex(drag.original,drag.index,{x:target.x,y:target.y,z:original.z});architectureModel=updateArchitectureElement(architectureModel,item.id,{properties:{...item.properties,meshData:{vertices:updated.vertices,faces:updated.faces}}});draw()}catch(error){setStatus(error.message)}return}const p=point(ev);if(drag.drawType){return}const item=architectureModel.data.elements.find(x=>x.id===drag.id);if(!item)return;item.x=Math.max(0,drag.origin.x+p.x-drag.start.x);item.y=Math.max(0,drag.origin.y+p.y-drag.start.y);draw()});
 svg.addEventListener("pointerup",ev=>{if(!drag)return;if(drag.cameraOrbit){drag=null;setStatus("تم تحديث زاوية الكاميرا. يمكنك ضبطها رقمياً من أدوات الكاميرا.");return}if(drag.meshVertex){drag=null;draw();save();recordHistory();loadMeshVertex();setStatus("تم حفظ تعديل الرأس ثلاثي الأبعاد ضمن بيانات المجسم القابلة للتحرير.");return}const p=point(ev);if(drag.drawType){const d=drag;let x=Math.min(d.start.x,p.x),y=Math.min(d.start.y,p.y),width=Math.abs(p.x-d.start.x),height=Math.abs(p.y-d.start.y);const wallThickness=Math.max(.05,Number(wallThicknessInput.value)||.2);let snapped=null;if(d.drawType==="wall"){if(width>=height){width=Math.max(.05,width);height=wallThickness;y=Math.max(0,(d.start.y+p.y)/2-wallThickness/2)}else{height=Math.max(.05,height);width=wallThickness;x=Math.max(0,(d.start.x+p.x)/2-wallThickness/2)}}if(d.drawType==="door"||d.drawType==="window"){try{snapped=snapArchitectureOpeningToWall(architectureModel,{type:d.drawType,levelId:activeLevelId,x,y,width,height});({x,y,width,height}=snapped);setStatus("تم محاذاة الفتحة مع الجدار "+snapped.wallId+"؛ عدّل أبعادها من لوحة الخصائص.")}catch(e){drag=null;draw();setStatus(e.message);return}}if(width<.05||height<.05){drag=null;setStatus("اسحب لتحديد أبعاد العنصر.");return}try{architectureModel=addArchitectureElement(architectureModel,{type:d.drawType,x,y,width,height,levelId:activeLevelId,layerId:layerSelect.value,label:d.drawType==="room"?"غرفة جديدة":d.drawType==="wall"?"جدار جديد":d.drawType==="dimension"?(width>=height?width:height).toFixed(2)+" م":d.drawType==="text"?"نص جديد":"",wallId:(d.drawType==="door"||d.drawType==="window")?snapped.wallId:undefined,properties:{thickness:d.drawType==="wall"?wallThickness:Math.max(.05,Number(wallThicknessInput.value)||.2),zHeight:defaultHeightUI(d.drawType)}});selectedId=architectureModel.data.elements.at(-1).id;loadFields()}catch(e){setStatus(e.message)}}else{const moved=architectureModel.data.elements.find(x=>x.id===drag.id);if(moved){architectureModel=updateArchitectureElement(architectureModel,drag.id,{x:moved.x,y:moved.y});loadFields()}}drag=null;draw();save();recordHistory()});
 grid.addEventListener("change",()=>{architectureModel.data.grid=gridStep();architectureModel.revision++;updateGrid();draw();save();recordHistory()});
 viewMode.addEventListener("change",()=>{drag=null;selectedId="";tool.value="select";syncArchitectureToolButtons();updateViewControls();draw()});facadeAxis.addEventListener("change",draw);facadeY.addEventListener("change",draw);sectionZ.addEventListener("change",draw);cameraAngle.addEventListener("change",draw);cameraZoom.addEventListener("change",draw);lightingAzimuth.addEventListener("change",draw);lightingElevation.addEventListener("change",draw);lightingAmbient.addEventListener("change",draw);
 zoom.addEventListener("change",()=>{scale=Number(zoom.value)||50;updateGrid();draw()});
 levels.addEventListener("change",()=>{activeLevelId=levels.value;selectedId="";draw()});
 layerSelect.addEventListener("change",()=>{if(selectedId){try{architectureModel=updateArchitectureElement(architectureModel,selectedId,{layerId:layerSelect.value});draw();save();recordHistory()}catch(e){setStatus(e.message);loadFields()}}});
 svg.addEventListener("keydown",ev=>{if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="z"){ev.preventDefault();restoreHistory(historyIndex-1)}else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="y"){ev.preventDefault();restoreHistory(historyIndex+1)}else if((ev.ctrlKey||ev.metaKey)&&ev.key.toLowerCase()==="d"&&selectedId){ev.preventDefault();try{architectureModel=duplicateArchitectureElement(architectureModel,selectedId);selectedId=architectureModel.data.elements.at(-1).id;draw();loadFields();save();recordHistory()}catch(e){setStatus(e.message)}}else if((ev.key==="Delete"||ev.key==="Backspace")&&selectedId){ev.preventDefault();try{architectureModel=removeArchitectureElement(architectureModel,selectedId);selectedId="";draw();save();recordHistory()}catch(e){setStatus(e.message)}}else if(ev.key==="Escape"){if(drag?.cameraOrbit){cameraAngle.value=String(drag.originAngle)}else if(drag?.meshVertex){const moving=architectureModel.data.elements.find(item=>item.id===drag.itemId);if(moving)architectureModel=updateArchitectureElement(architectureModel,moving.id,{properties:{...moving.properties,meshData:drag.originalMeshData||undefined}})}else if(drag?.id){const moving=architectureModel.data.elements.find(item=>item.id===drag.id);if(moving){moving.x=drag.origin.x;moving.y=drag.origin.y}}drag=null;selectedId="";draw()}});svg.addEventListener("pointercancel",()=>{if(drag?.cameraOrbit){cameraAngle.value=String(drag.originAngle)}else if(drag?.meshVertex){const moving=architectureModel.data.elements.find(item=>item.id===drag.itemId);if(moving)architectureModel=updateArchitectureElement(architectureModel,moving.id,{properties:{...moving.properties,meshData:drag.originalMeshData||undefined}})}else if(drag?.id){const moving=architectureModel.data.elements.find(item=>item.id===drag.id);if(moving){moving.x=drag.origin.x;moving.y=drag.origin.y}}drag=null;draw();save()});svg.setAttribute("tabindex","0");
 refreshLevels();draw();
 // Compose the native Architecture Studio into a clear three-column workspace.
 const workspaceShell=node("section",{class:"architecture-workspace-shell","aria-label":"مساحة عمل Architecture Studio"});
 const appHeader=node("header",{class:"architecture-app-header"});
 const brand=node("div",{class:"architecture-app-brand"});brand.append(node("strong",{},"LOVA"),node("span",{},"ARCHITECT PRO"));
 const menu=node("nav",{class:"architecture-app-menu","aria-label":"القوائم الرئيسية"});
 const menuActions=[["ملف","export"],["تحرير","edit"],["عرض","view"],["إدراج","drawing"],["تعليق","comment"],["أنماط","styles"],["أدوات ذكية","smart"],["إظهار","show"],["تصدير","export"]];
 menuActions.forEach(([label,target])=>{const action=btn(label,()=>{if(target==="comment"){tool.value="text";tool.dispatchEvent(new Event("change"));leftRail.scrollIntoView({block:"start",behavior:"smooth"});return}if(target==="styles"){document.querySelector(".architecture-style-presets")?.scrollIntoView({block:"nearest",behavior:"smooth"});return}if(target==="smart"){modelAudit.click();return}const group=bar.querySelector('[data-arch-group="'+target+'"]');if(group){group.hidden=false;group.scrollIntoView({block:"nearest",behavior:"smooth"})}if(target==="show"){bar.querySelectorAll("[data-arch-group]").forEach(item=>item.hidden=false);leftRail.scrollTo({top:0,behavior:"smooth"})}});action.classList.add("architecture-menu-action");menu.append(action)});
 const architecturePrograms=[["architecture","النمط الأساسي"],["drafting","الرسم اليدوي"],["cad","CAD"],["plan","المخططات"],["decor3d","النموذج ثلاثي الأبعاد"],["decor","الإخراج البصري"]];
 const architectureModeConfig={
  architecture:{view:"2d",groups:["drawing","view","facade","section","camera","lighting","levels","edit","export"],tools:["select","wall","room","door","window","column","slab","roof","beam","stair","dimension","text"],label:"النمط الأساسي"},
  drafting:{view:"2d",groups:["drawing","view","levels","edit","export"],tools:["select","wall","room","door","window","dimension","text"],label:"الرسم اليدوي"},
  cad:{view:"2d",groups:["drawing","view","levels","edit","export"],tools:["select","wall","room","door","window","column","slab","roof","beam","stair","dimension","text"],label:"CAD"},
  plan:{view:"2d",groups:["drawing","view","levels","edit","export"],tools:["select","wall","room","door","window","column","slab","beam","stair","dimension","text"],label:"المخططات"},
  decor3d:{view:"3d",groups:["drawing","view","camera","lighting","levels","edit","export"],tools:["select"],label:"النموذج ثلاثي الأبعاد"},
  decor:{view:"3d",groups:["view","camera","lighting","export"],tools:["select","text"],label:"الإخراج البصري"}
 };
 let activeArchitectureMode="architecture";
 const toolHeading=node("strong",{class:"architecture-sidebar-heading"},"ARCHITECTURE TOOLS");
 const toolProgramSwitcher=node("nav",{class:"architecture-tools-program-switcher","aria-label":"أنماط العمل داخل Architecture Studio"});
 const modeButtons=new Map();
 function setArchitectureMode(mode,{resetView=true}={}){
  const config=architectureModeConfig[mode]||architectureModeConfig.architecture;
  activeArchitectureMode=mode in architectureModeConfig?mode:"architecture";
  workspaceShell.dataset.architectureMode=activeArchitectureMode;
  toolProgramSwitcher.dataset.activeMode=activeArchitectureMode;
  for(const [id,button] of modeButtons){const active=id===activeArchitectureMode;button.classList.toggle("is-active",active);button.setAttribute("aria-pressed",String(active))}
  for(const [value,button] of toolButtons)button.hidden=!config.tools.includes(value);
  for(const option of tool.options)option.disabled=!config.tools.includes(option.value);
  if(!config.tools.includes(tool.value))tool.value="select";
  syncArchitectureToolButtons();
  if(resetView&&viewMode.value!==config.view){viewMode.value=config.view;viewMode.dispatchEvent(new Event("change"))}
  else {draw();updateViewControls()}
  // The generic view refresh exposes every group; re-apply the selected mode afterwards.
  for(const group of bar.querySelectorAll("[data-arch-group]"))group.hidden=!config.groups.includes(group.dataset.archGroup);
  for(const [value,button] of toolButtons)button.hidden=!config.tools.includes(value);
  svg.dataset.architectureMode=activeArchitectureMode;
  workspaceShell.dataset.architectureView=config.view;
  setStatus("النمط الحالي: "+config.label+" — المشروع نفسه مستمر دون تبديل الصفحة أو إنشاء نسخة منفصلة.");
 }
 architecturePrograms.forEach(([id,label])=>{const action=btn(label,()=>setArchitectureMode(id));action.classList.add("architecture-tools-program-button");action.dataset.programId=id;action.setAttribute("aria-pressed",String(id==="architecture"));modeButtons.set(id,action);toolProgramSwitcher.append(action)});
 const bodyGrid=node("div",{class:"architecture-workspace-grid"});
 const leftRail=node("aside",{class:"architecture-left-rail","aria-label":"أدوات الهندسة المعمارية"});
 leftRail.append(toolHeading,toolProgramSwitcher,bar,quickGuide,siteDetails);
 const centerColumn=node("main",{class:"architecture-center-column","aria-label":"لوحة التصميم"});
 centerColumn.append(wrap);
 const rightRail=node("aside",{class:"architecture-right-rail","aria-label":"الأنماط والخصائص والطبقات"});
 const presets=node("section",{class:"architecture-style-presets"});
 presets.append(node("strong",{class:"architecture-sidebar-heading"},"STYLE PRESETS"));
 [["مسقط تقني","2d"],["منظور 3D","3d"],["واجهة","front"],["قطاع","section"]].forEach(([label,value])=>{const action=btn(label,()=>{viewMode.value=value;viewMode.dispatchEvent(new Event("change"))});action.classList.add("architecture-preset-button");presets.append(action)});
 rightRail.append(presets,summary,inspector);
 bodyGrid.append(leftRail,centerColumn,rightRail);
 const statusBar=node("footer",{class:"architecture-status-bar"});
 statusBar.append(node("span",{},"PROJECT: "+(currentProject?.name||architectureModel.title||"Untitled")),node("span",{},"UNITS: Meters"),node("span",{},"Grid: "+grid.value+" m"),node("span",{},"Snap: On"),node("span",{},"Zoom: 100%"),node("span",{class:"architecture-save-indicator"},"● محفوظ محلياً"));
 workspaceShell.append(appHeader,bodyGrid,statusBar);
 stage.replaceChildren(workspaceShell);
 setArchitectureMode("architecture",{resetView:false});
}

let interiorModel=null;
function showBimStudio(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-bim",title:currentProject?.name||"مشروع معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-bim-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 header("LOVA BIM Studio","إدارة علاقات عناصر النموذج المعماري: اربط العناصر، حدّد علاقات الدعم والاحتواء، راجع سلامة الروابط، واستخرج جدولاً قابلاً للتصدير. يعتمد هذا الاستوديو على عناصر مشروع Architecture نفسه.");
 const toolbar=node("div",{class:"integrated-editor-controls architecture-bim-toolbar"});
 const source=node("select",{"aria-label":"العنصر المصدر"}),target=node("select",{"aria-label":"العنصر الهدف"}),type=node("select",{"aria-label":"نوع علاقة BIM"});
 [["connected_to","متصل بـ"],["supported_by","مدعوم بواسطة"],["contained_in","موجود داخل غرفة"],["references","مرجع إلى"]].forEach(([value,label])=>type.append(node("option",{value},label)));
 const add=btn("إضافة علاقة BIM",addRelationship),exportGraph=btn("تصدير شبكة العلاقات JSON",()=>{const graph=calculateArchitectureBimGraph(architectureModel);download("lova-bim-graph.json",JSON.stringify(graph,null,2),"application/json;charset=utf-8")});
 const exportSchedule=btn("تصدير جدول عناصر BIM CSV",()=>{const rows=calculateArchitectureBimElementSchedule(architectureModel),columns=[["معرّف العنصر","elementId"],["النوع","elementType"],["التسمية","label"],["الطابق","levelName"],["عدد العلاقات","relationshipCount"],["العلاقات الصادرة","outgoingCount"],["العلاقات الواردة","incomingCount"],["العناصر المرتبطة","connectedElementIds"],["أنواع العلاقات","relationshipTypes"]],quote=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"'};download("lova-bim-elements.csv","\uFEFF"+[columns.map(c=>c[0]),...rows.map(row=>columns.map(c=>row[c[1]]))].map(row=>row.map(quote).join(",")).join("\r\n"),"text/csv;charset=utf-8")});
 toolbar.append(source,target,type,add,exportGraph,exportSchedule);stage.append(toolbar);
 const summary=node("p",{class:"integrated-data-summary","aria-live":"polite"}),errors=node("div",{class:"architecture-bim-validation"}),relations=node("section",{class:"architecture-bim-relations"}),relationTitle=node("strong",{},"علاقات النموذج"),relationList=node("div",{class:"architecture-bim-relation-list"}),scheduleTitle=node("strong",{},"جدول عناصر BIM"),schedule=node("div",{class:"architecture-bim-schedule"}),qaTitle=node("strong",{},"فحص النموذج المعماري"),qa=node("div",{class:"architecture-bim-qa"});
 relations.append(relationTitle,relationList);stage.append(summary,errors,relations,scheduleTitle,schedule,qaTitle,qa);
 const labels=new Map(architectureModel.data.elements.map(item=>[item.id,(item.label||item.type)+" · "+item.id]));
 function refreshOptions(){
  const previousSource=source.value,previousTarget=target.value;
  for(const selectBox of [source,target]){selectBox.replaceChildren();architectureModel.data.elements.forEach(item=>selectBox.append(node("option",{value:item.id},labels.get(item.id)||item.id)))}
  if(architectureModel.data.elements.some(item=>item.id===previousSource))source.value=previousSource;
  if(architectureModel.data.elements.some(item=>item.id===previousTarget))target.value=previousTarget;
  add.disabled=architectureModel.data.elements.length<2;
 }
 function render(){
  refreshOptions();relationList.replaceChildren();const graph=calculateArchitectureBimGraph(architectureModel),validation=validateArchitectureBimRelationships(architectureModel),rows=calculateArchitectureBimElementSchedule(architectureModel);
  summary.textContent="عناصر النموذج: "+graph.nodes.length+" • العلاقات: "+graph.edges.length+" • حالة العلاقات: "+(validation.valid?"سليمة":"تحتاج مراجعة");
  errors.replaceChildren();
  if(validation.valid)errors.append(node("p",{class:"architecture-bim-valid"},"اجتاز فحص علاقات BIM دون أخطاء."));
  else validation.errors.forEach(message=>errors.append(node("p",{class:"architecture-bim-error"},message)));
  if(!graph.edges.length)relationList.append(node("p",{},"لا توجد علاقات بعد. اختر عنصرين مختلفين ثم أضف العلاقة المناسبة."));
  for(const edge of graph.edges){
   const row=node("div",{class:"architecture-bim-relation-row"}),sourceItem=architectureModel.data.elements.find(item=>item.id===edge.sourceId),targetItem=architectureModel.data.elements.find(item=>item.id===edge.targetId),labelsByType={connected_to:"متصل بـ",supported_by:"مدعوم بواسطة",contained_in:"موجود داخل",references:"مرجع إلى"};
   row.append(node("span",{},(sourceItem?.label||sourceItem?.type||edge.sourceId)+" → "+(labelsByType[edge.type]||edge.type)+" → "+(targetItem?.label||targetItem?.type||edge.targetId)),btn("حذف العلاقة",()=>removeRelationship(edge.id)));
   relationList.append(row);
  }
  schedule.replaceChildren();
  const table=node("table",{class:"integrated-data-table"}),thead=node("thead"),headRow=node("tr"),tbody=node("tbody");
  ["العنصر","النوع","الطابق","واردة","صادرة","العناصر المرتبطة"].forEach(label=>headRow.append(node("th",{},label)));thead.append(headRow);table.append(thead,tbody);
  if(!rows.length){const row=node("tr"),cell=node("td",{colspan:"6"},"أضف عناصر إلى Architecture Studio أولاً.");row.append(cell);tbody.append(row)}
  rows.forEach(item=>{const row=node("tr");[item.label,item.elementType,item.levelName,String(item.incomingCount),String(item.outgoingCount),item.connectedElementIds||"—"].forEach(value=>row.append(node("td",{},value)));tbody.append(row)});schedule.append(table);
  qa.replaceChildren();const warnings=analyzeArchitectureModel(architectureModel);
  if(!warnings.length)qa.append(node("p",{class:"architecture-bim-valid"},"لم تُكتشف ملاحظات ضمن فحوصات النموذج الحالية."));
  else warnings.forEach(item=>{const row=node("p",{class:"architecture-bim-qa-row"},item.severity+" · "+item.code+" · "+item.elementId+" — "+item.message);qa.append(row)});
 }
 function addRelationship(){
  if(!source.value||!target.value||source.value===target.value){setStatus("اختر عنصرين مختلفين قبل إضافة العلاقة.");return}
  try{architectureModel=addArchitectureBimRelationship(architectureModel,{id:"bim-"+crypto.randomUUID(),sourceId:source.value,targetId:target.value,type:type.value});render();save();setStatus("تمت إضافة علاقة BIM وحفظها مع نموذج Architecture.");}
  catch(error){setStatus("تعذر إضافة العلاقة: "+(error.message||"تحقق من نوع العلاقة والعناصر المحددة."))}
 }
 function removeRelationship(id){
  try{architectureModel=removeArchitectureBimRelationship(architectureModel,id);render();save();setStatus("تم حذف علاقة BIM من النموذج.");}
  catch(error){setStatus("تعذر حذف العلاقة: "+(error.message||"خطأ غير معروف"))}
 }
 render();
}
function showQuantitiesStudio(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-quantities",title:currentProject?.name||"مشروع معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-quantities-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 header("LOVA Quantities & Schedules Studio","حصر كميات وجداول مستخرجة مباشرة من نموذج Architecture نفسه: فتحات الأبواب والنوافذ، مساحات التشطيبات، العناصر الإنشائية، علاقات BIM، وملاحظات جودة النموذج. النتائج هندسية أولية وليست مستند اعتماد أو تسعير.");
 const controls=node("div",{class:"integrated-editor-controls architecture-quantities-controls"});
 const level=node("select",{id:"quantitiesLevel","aria-label":"تصفية حسب الطابق"});level.append(node("option",{value:"all"},"كل الطوابق"));architectureModel.data.levels.forEach(item=>level.append(node("option",{value:item.id},item.name)));level.value=saved("quantities").levelId||"all";
 const refresh=btn("تحديث الجداول",render),exportAll=btn("تصدير جميع الجداول CSV",exportBundle);
 controls.append(level,refresh,exportAll);
 const summary=node("div",{class:"architecture-quantities-summary","aria-live":"polite"}),tables=node("div",{class:"architecture-quantities-tables"}),qa=node("section",{class:"architecture-quantities-qa"});
 stage.append(controls,summary,tables,qa);
 const sections=[
  {id:"openings",title:"جدول الأبواب والنوافذ",columns:[["النوع","type"],["التسمية","label"],["الطابق","levelName"],["الجدار المضيف","hostWallLabel"],["العرض (م)","width"],["الارتفاع (م)","height"],["جلسة النافذة (م)","sillHeight"],["المساحة (م²)","area"]],get:()=>calculateArchitectureOpeningSchedule(architectureModel)},
  {id:"finishes",title:"حصر تشطيبات الغرف",columns:[["الغرفة","roomName"],["الطابق","levelName"],["تشطيب الأرضية","floorFinish"],["تشطيب الجدران","wallFinish"],["تشطيب السقف","ceilingFinish"],["المحيط (م)","perimeter"],["الأرضية (م²)","floorArea"],["الجدران (م²)","wallFinishArea"],["السقف (م²)","ceilingArea"]],get:()=>calculateArchitectureRoomFinishSchedule(architectureModel)},
  {id:"structure",title:"جدول العناصر الإنشائية",columns:[["العنصر","label"],["النوع","type"],["الطابق","levelName"],["العرض (م)","width"],["العمق (م)","depth"],["الارتفاع (م)","vertical"],["المسقط (م²)","footprintArea"],["الحجم الغلافي (م³)","envelopeVolume"],["مساحة السقف المائل (م²)","roofSurfaceArea"]],get:()=>calculateArchitectureStructuralSchedule(architectureModel)},
  {id:"bim",title:"جدول علاقات BIM",columns:[["العنصر","label"],["النوع","elementType"],["الطابق","levelName"],["العلاقات","relationshipCount"],["واردة","incomingCount"],["صادرة","outgoingCount"],["العناصر المرتبطة","connectedElementNames"],["أنواع العلاقات","relationshipTypes"]],get:()=>calculateArchitectureBimElementSchedule(architectureModel)}
 ];
 function filtered(section){
  const rows=section.get();return level.value==="all"?rows:rows.filter(row=>row.levelId===level.value);
 }
 function csv(section,rows){
  const quote=value=>{let v=String(value??"");if(/^[=+@-]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  return "\uFEFF"+[section.columns.map(c=>c[0]),...rows.map(row=>section.columns.map(c=>row[c[1]]))].map(row=>row.map(quote).join(",")).join("\r\n");
 }
 function exportSection(section){
  const rows=filtered(section);download("lova-"+section.id+"-schedule.csv",csv(section,rows),"text/csv;charset=utf-8");setStatus("تم تصدير "+section.title+" بصيغة CSV.");
 }
 function exportBundle(){
  sections.forEach(section=>{const rows=filtered(section);download("lova-"+section.id+"-schedule.csv",csv(section,rows),"text/csv;charset=utf-8")});
  setStatus("تم تجهيز ملفات CSV للجداول الأربعة.");
 }
 function cellValue(value){
  if(value===null||value===undefined||value==="")return "—";
  return typeof value==="number"?Number(value.toFixed(3)).toString():String(value);
 }
 function render(){
  tables.replaceChildren();
  let allOpenings=[],allFinishes=[],allStructure=[],allBim=[];
  try{
   for(const section of sections){
    const rows=filtered(section);
    if(section.id==="openings")allOpenings=rows;if(section.id==="finishes")allFinishes=rows;if(section.id==="structure")allStructure=rows;if(section.id==="bim")allBim=rows;
    const panel=node("section",{class:"architecture-quantities-panel"});
    const heading=node("div",{class:"architecture-quantities-heading"});heading.append(node("strong",{},section.title),btn("تصدير CSV",()=>exportSection(section)));
    const tableWrap=node("div",{class:"architecture-quantities-table-wrap"}),table=node("table",{class:"integrated-data-table"}),thead=node("thead"),headRow=node("tr"),tbody=node("tbody");
    section.columns.forEach(([label])=>headRow.append(node("th",{},label)));thead.append(headRow);table.append(thead,tbody);
    if(!rows.length){const row=node("tr"),empty=node("td",{colspan:String(section.columns.length)},"لا توجد عناصر مسجلة في هذا الجدول ضمن الطابق المحدد.");row.append(empty);tbody.append(row)}
    rows.forEach(item=>{const row=node("tr");section.columns.forEach(([,key])=>row.append(node("td",{},cellValue(item[key]))));tbody.append(row)});
    tableWrap.append(table);panel.append(heading,tableWrap);tables.append(panel);
   }
   const sum=(rows,key)=>rows.reduce((total,row)=>total+(Number(row[key])||0),0);
   summary.replaceChildren();
   const metrics=[["الفتحات",allOpenings.length],["الغرف",allFinishes.length],["العناصر الإنشائية",allStructure.length],["عناصر BIM",allBim.length],["مساحة الأرضيات",sum(allFinishes,"floorArea").toFixed(2)+" م²"],["مساحة تشطيب الجدران",sum(allFinishes,"wallFinishArea").toFixed(2)+" م²"],["مساحة فتحات",sum(allOpenings,"area").toFixed(2)+" م²"],["الحجم الغلافي للعناصر",sum(allStructure,"envelopeVolume").toFixed(2)+" م³"]];
   metrics.forEach(([label,value])=>{const card=node("div",{class:"architecture-quantities-metric"});card.append(node("span",{},label),node("strong",{},String(value)));summary.append(card)});
   const warnings=analyzeArchitectureModel(architectureModel);qa.replaceChildren(node("strong",{},"فحص جودة النموذج"));
   const relevant=level.value==="all"?warnings:warnings.filter(item=>item.levelName===(architectureModel.data.levels.find(entry=>entry.id===level.value)?.name||""));
   qa.append(node("p",{},relevant.length?("الملاحظات: "+relevant.length):"لم تظهر ملاحظات ضمن الفحوصات الحالية."));
   relevant.forEach(item=>qa.append(node("p",{class:"architecture-quantities-warning"},item.severity+" · "+item.code+" · "+item.elementId+" — "+item.message)));
  }catch(error){tables.replaceChildren(node("p",{class:"architecture-quantities-error"},"تعذر حساب الجداول: "+(error.message||"تحقق من أبعاد العناصر.")));summary.textContent="لم تكتمل عملية الحصر؛ لم يتم إخفاء خطأ الحساب."}
 }
 level.addEventListener("change",()=>{render();save()});render();
}
function showRenderStudio(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-render",title:currentProject?.name||"مشروع معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-render-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 const settings=saved("render").camera||{};
 header("LOVA Rendering Studio","معاينة إظهار معماري متجهية داخل LOVA. اضبط زاوية الكاميرا والإضاءة والمواد، واختر الطابق ثم صدّر المشهد SVG. هذه معاينة هندسية وليست محرك إظهار فوتوغرافي.");
 const toolbar=node("div",{class:"integrated-editor-controls architecture-render-controls"});
 const level=node("select",{id:"renderLevel","aria-label":"مستوى العرض"});level.append(node("option",{value:"all"},"كل الطوابق"));architectureModel.data.levels.forEach(item=>level.append(node("option",{value:item.id},item.name)));level.value=settings.levelId||"all";
 const materialElement=node("select",{id:"renderMaterialElement","aria-label":"العنصر لتغيير مادته"});
 architectureModel.data.elements.forEach(item=>materialElement.append(node("option",{value:item.id},(item.label||item.type)+" · "+item.id)));
 const materialPreset=node("select",{id:"renderMaterialPreset","aria-label":"خامة العنصر"});
 const materialOptions=[["concrete","خرسانة"],["brick","طوب"],["glass","زجاج"],["timber","خشب"],["stone","حجر"],["metal","معدن"],["plaster","لياسة"],["exterior finish","تشطيب خارجي"]];
 materialOptions.forEach(([value,label])=>materialPreset.append(node("option",{value},label)));
 const initialMaterial=architectureModel.data.elements.find(item=>item.id===materialElement.value)?.properties?.material;
 if(materialOptions.some(([value])=>value===initialMaterial))materialPreset.value=initialMaterial;
 const applyMaterial=btn("تطبيق الخامة على العنصر",()=>{try{const item=architectureModel.data.elements.find(entry=>entry.id===materialElement.value);if(!item)throw new Error("اختر عنصراً معمارياً أولاً.");architectureModel=updateArchitectureElement(architectureModel,item.id,{properties:{...item.properties,material:materialPreset.value}});draw();save();setStatus("تم تطبيق الخامة وحفظها مع العنصر في المشروع.");}catch(error){setStatus("تعذر تطبيق الخامة: "+error.message)}});
 const cameraAzimuth=node("input",{id:"renderCameraAzimuth",type:"range",min:"0",max:"360",step:"1",value:String(settings.azimuth??35),"aria-label":"زاوية الكاميرا الأفقية"}),cameraElevation=node("input",{id:"renderCameraElevation",type:"range",min:"10",max:"80",step:"1",value:String(settings.elevation??35),"aria-label":"ارتفاع الكاميرا"});
 const sunAzimuth=node("input",{id:"renderSunAzimuth",type:"range",min:"0",max:"360",step:"1",value:String(settings.sunAzimuth??315),"aria-label":"اتجاه ضوء الشمس"}),sunElevation=node("input",{id:"renderSunElevation",type:"range",min:"0",max:"90",step:"1",value:String(settings.sunElevation??35),"aria-label":"ارتفاع ضوء الشمس"}),ambient=node("input",{id:"renderAmbient",type:"range",min:"0",max:"1",step:"0.01",value:String(settings.ambient??.38),"aria-label":"الإضاءة المحيطية"});
 const field=(label,input)=>{const wrap=node("label",{class:"architecture-render-field"},label);wrap.append(input);return wrap};
 const preview=node("div",{class:"architecture-render-preview"}),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 1200 760");svg.setAttribute("role","img");svg.setAttribute("aria-label","معاينة الإظهار المعماري");svg.classList.add("architecture-render-canvas");preview.append(svg);
 const summary=node("p",{class:"integrated-data-summary","aria-live":"polite"},"حدد طابقاً أو غيّر الإضاءة لتحديث المعاينة.");
 const selectedInfo=node("p",{class:"architecture-render-selection"},"انقر على وجه في المشهد لعرض العنصر المرتبط به.");
 const exportButton=btn("تصدير مشهد SVG",()=>{try{const output=new XMLSerializer().serializeToString(svg);download("lova-architecture-render.svg",output,"image/svg+xml");setStatus("تم تصدير معاينة الإظهار بصيغة SVG.")}catch(error){setStatus("تعذر تصدير المشهد: "+error.message)}});
 toolbar.append(level,materialElement,materialPreset,applyMaterial,field("زاوية الكاميرا",cameraAzimuth),field("ارتفاع الكاميرا",cameraElevation),field("اتجاه الشمس",sunAzimuth),field("ارتفاع الشمس",sunElevation),field("الإضاءة المحيطية",ambient),exportButton);
 stage.append(toolbar,summary,selectedInfo,preview);
 const materials={concrete:"#aeb3aa",brick:"#a65e49",glass:"#8ab6c5",timber:"#a8794d",stone:"#928f86",metal:"#78838a",plaster:"#ded9c9","exterior finish":"#9aa07c"};
 const defaults={wall:"#d9d5c9",column:"#aeb3aa",slab:"#c8b99e",beam:"#8d755a",stair:"#c9b99d",room:"#dfe5d3",door:"#b17a50",window:"#8ab6c5",roof:"#7c806f"};
 function shade(hex,factor){const raw=hex.replace("#",""),rgb=[0,2,4].map(i=>parseInt(raw.slice(i,i+2),16));return "#"+rgb.map(v=>Math.max(0,Math.min(255,Math.round(v*factor))).toString(16).padStart(2,"0")).join("")}
 function draw(){
  svg.replaceChildren();const activeLevel=level.value,items=architectureModel.data.elements.filter(item=>(activeLevel==="all"||item.levelId===activeLevel)&&architectureModel.data.layers.find(layer=>layer.id===item.layerId)?.visible!==false);
  const sun={azimuth:Number(sunAzimuth.value),elevation:Number(sunElevation.value),ambient:Number(ambient.value)},az=Number(cameraAzimuth.value)*Math.PI/180,el=Number(cameraElevation.value)*Math.PI/180;
  const project=point=>({x:point.x*Math.cos(az)-point.y*Math.sin(az),depth:point.x*Math.sin(az)+point.y*Math.cos(az),y:(point.x*Math.sin(az)+point.y*Math.cos(az))*Math.sin(el)-point.z*Math.cos(el)});
  const faces=[];
  for(const item of items){
   const base=architectureModel.data.levels.find(entry=>entry.id===item.levelId)?.elevation||0;
   const material=item.properties?.material||"concrete",color=materials[material]||defaults[item.type]||"#aeb3aa";
   try{
    if(item.type==="roof"){
     for(const face of calculateArchitectureRoofFaces(item,base)){faces.push({id:item.id,label:item.label||item.type,type:item.type,color,vertices:face.vertices,depth:face.vertices.reduce((sum,p)=>sum+project(p).depth,0)/face.vertices.length})}
    }else if(["wall","column","slab","beam","stair","door","window","room"].includes(item.type)){
     const hostedOpenings=items.filter(opening=>(opening.type==="door"||opening.type==="window")&&opening.wallId===item.id);const solid=item.type==="wall"?createArchitectureWallSolidWithOpenings(item,hostedOpenings,base):(item.properties?.meshData?.vertices?.length?item.properties.meshData:createArchitectureSolid(item,base));
     for(const face of solid.faces){const vertices=face.map(index=>solid.vertices[index]);faces.push({id:item.id,label:item.label||item.type,type:item.type,color,vertices,depth:vertices.reduce((sum,p)=>sum+project(p).depth,0)/vertices.length})}
    }
   }catch(error){/* Invalid or unsupported elements are excluded from this preview and counted below. */}
  }
  const projected=faces.flatMap(face=>face.vertices.map(project));
  if(!projected.length){svg.append(Object.assign(document.createElementNS("http://www.w3.org/2000/svg","text"),{textContent:"أضف عناصر معمارية إلى المشروع لعرض المجسمات هنا."}));svg.lastChild.setAttribute("x","600");svg.lastChild.setAttribute("y","380");svg.lastChild.setAttribute("text-anchor","middle");summary.textContent="لا توجد عناصر ثلاثية الأبعاد قابلة للعرض في النطاق المحدد.";return}
  const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x)),minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y)),spanX=Math.max(.01,maxX-minX),spanY=Math.max(.01,maxY-minY),scale=Math.min(1080/spanX,640/spanY),offsetX=600-(minX+maxX)*scale/2,offsetY=380+(minY+maxY)*scale/2;
  faces.sort((a,b)=>a.depth-b.depth);
  for(const face of faces){
   const points=face.vertices,light=calculateArchitectureFaceLighting(points,sun),brightness=.55+light*.65,screen=points.map(p=>{const q=project(p);return (offsetX+q.x*scale)+","+(offsetY-q.y*scale)}).join(" ");
   const polygon=document.createElementNS("http://www.w3.org/2000/svg","polygon");polygon.setAttribute("points",screen);polygon.setAttribute("fill",shade(face.color,brightness));if(face.type==="door"||face.type==="window")polygon.setAttribute("fill-opacity","0.22");polygon.setAttribute("stroke","#58614d");polygon.setAttribute("stroke-width","1");polygon.dataset.renderElement=face.id;polygon.style.cursor="pointer";svg.append(polygon);
  }
  summary.textContent="العناصر المعروضة: "+new Set(faces.map(face=>face.id)).size+" • الأسطح: "+faces.length+" • مستوى العرض: "+(activeLevel==="all"?"كل الطوابق":architectureModel.data.levels.find(item=>item.id===activeLevel)?.name||"—")+" • إضاءة محلية محسوبة من اتجاه السطح.";
 }
 svg.addEventListener("click",event=>{const hit=event.target.closest("[data-render-element]");if(!hit)return;const item=architectureModel.data.elements.find(entry=>entry.id===hit.dataset.renderElement);if(item)selectedInfo.textContent="العنصر: "+(item.label||item.type)+" • النوع: "+item.type+" • الطابق: "+(architectureModel.data.levels.find(entry=>entry.id===item.levelId)?.name||"—")+" • الأبعاد: "+item.width+" × "+item.height+" م • الارتفاع: "+(item.properties?.zHeight||"—")+" م";});
 [level,cameraAzimuth,cameraElevation,sunAzimuth,sunElevation,ambient].forEach(input=>input.addEventListener("input",()=>{draw();save()}));
 draw();
}
function showSheetsStudio(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-sheets",title:currentProject?.name||"مشروع معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-sheets-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 const settings=saved("sheets").settings||{};
 header("LOVA Sheets & Documentation Studio","جهّز لوحة توثيق معمارية من نموذج المشروع نفسه. اختر مقاس الورق والاتجاه والمقياس والطابق، ثم راجع المسقط والواجهات والقطاع الأفقي عند مستوى القطع قبل تصدير SVG.");
 const controls=node("div",{class:"integrated-editor-controls architecture-sheets-controls"});
 const select=(id,label,options,initial)=>{const wrap=node("label",{class:"architecture-sheets-field"},label),input=node("select",{id,"aria-label":label});options.forEach(([value,text])=>input.append(node("option",{value},text)));input.value=String(initial);wrap.append(input);return input};
 const numeric=(id,label,initial,min,max,step)=>{const wrap=node("label",{class:"architecture-sheets-field"},label),input=node("input",{id,type:"number",value:String(initial),min:String(min),max:String(max),step:String(step),"aria-label":label});wrap.append(input);return input};
 const textField=(id,label,initial)=>{const wrap=node("label",{class:"architecture-sheets-field"},label),input=node("input",{id,type:"text",value:String(initial),"aria-label":label});wrap.append(input);return input};
 const format=select("sheetFormat","مقاس الورق",[["A0","A0"],["A1","A1"],["A2","A2"],["A3","A3"]],settings.format||"A3");
 const orientation=select("sheetOrientation","اتجاه الورقة",[["landscape","أفقي"],["portrait","عمودي"]],settings.orientation||"landscape");
 const margin=select("sheetMargin","الهامش (مم)",[["8","8"],["10","10"],["12","12"],["15","15"],["20","20"]],settings.margin||"12");
 const scale=select("sheetScale","مقياس الرسم",[["20","1:20"],["50","1:50"],["100","1:100"],["200","1:200"]],settings.scale||"100");
 const level=select("sheetLevel","مستوى الطابق",architectureModel.data.levels.map(item=>[item.id,item.name]),settings.levelId||architectureModel.data.levels[0]?.id||"");
 const sectionHeight=numeric("sheetSectionHeight","ارتفاع مستوى القطع (م)",settings.sectionHeight??1.2,0,100,.1);
 const title=textField("sheetTitle","عنوان اللوحة",settings.title||"لوحة معمارية");
 const projectName=textField("sheetProjectName","اسم المشروع",settings.projectName||currentProject?.name||"مشروع LOVA");
 const drawingNumber=textField("sheetDrawingNumber","رقم اللوحة",settings.drawingNumber||"A-001");
 const designer=textField("sheetDesigner","المصمم",settings.designer||"");
 const preview=node("div",{class:"architecture-sheets-preview","aria-live":"polite"});
 const status=node("p",{class:"architecture-sheets-status","aria-live":"polite"});
 const exportButton=btn("تصدير اللوحة SVG",()=>{const svg=preview.querySelector("svg");if(!svg){setStatus("أنشئ معاينة صحيحة قبل التصدير.");return}download("lova-"+(drawingNumber.value||"architecture-sheet")+".svg",new XMLSerializer().serializeToString(svg),"image/svg+xml");setStatus("تم تصدير اللوحة المعمارية SVG بالحجم الورقي المحدد.")});
 controls.append(format,orientation,margin,scale,level,sectionHeight,title,projectName,drawingNumber,designer,exportButton);
 stage.append(controls,status,preview);
 function renderSheet(){
  try{
   const svg=createArchitectureSheetSvg(architectureModel,{format:format.value,orientation:orientation.value,margin:Number(margin.value),scale:Number(scale.value),levelId:level.value,sectionHeight:Number(sectionHeight.value),title:title.value,projectName:projectName.value,drawingNumber:drawingNumber.value,designer:designer.value});
   preview.innerHTML=svg;status.textContent="المعاينة جاهزة • "+format.value+" • "+(orientation.value==="landscape"?"أفقي":"عمودي")+" • مقياس 1:"+scale.value+" • جميع المشاهد الأربعة ضمن اللوحة.";
  }catch(error){preview.replaceChildren();status.textContent="تعذر إنشاء اللوحة: "+(error.message||"راجع المقياس أو أبعاد المشاهد.") ;}
 }
 [format,orientation,margin,scale,level,sectionHeight,title,projectName,drawingNumber,designer].forEach(input=>input.addEventListener("change",()=>{renderSheet();save()}));
 renderSheet();
}
function showEnvironmentStudio(){
 const prior=saved("environment").settings||{};
 header("LOVA Environmental Analysis Studio","دراسة موضع الشمس وطول الظل وفق إحداثيات الموقع والتاريخ والوقت. الحساب فلكي تقريبي؛ لا يمثل محاكاة مناخية أو تحليلاً ثلاثي الأبعاد للتظليل.");
 const controls=node("div",{class:"integrated-editor-controls architecture-environment-controls"});
 const field=(label,input)=>{const wrap=node("label",{class:"architecture-sheets-field"},label);wrap.append(input);return wrap};
 const latitude=node("input",{id:"environmentLatitude",type:"number",min:"-90",max:"90",step:"0.0001",value:prior.latitude??"33.5","aria-label":"خط العرض"});
 const longitude=node("input",{id:"environmentLongitude",type:"number",min:"-180",max:"180",step:"0.0001",value:prior.longitude??"36.3","aria-label":"خط الطول"});
 const dateTime=node("input",{id:"environmentDateTime",type:"datetime-local",value:prior.dateTime||new Date().toISOString().slice(0,16),"aria-label":"التاريخ والوقت المحلي"});
 const height=node("input",{id:"environmentHeight",type:"number",min:"0",max:"1000",step:"0.1",value:prior.objectHeight??"3","aria-label":"ارتفاع العنصر بالمتر"});
 const result=node("section",{class:"architecture-environment-result","aria-live":"polite"});
 let latest=null;
 function analyze(){
  try{
   latest=calculateSolarPosition({latitude:Number(latitude.value),longitude:Number(longitude.value),dateTime:dateTime.value,objectHeight:Number(height.value)});
   const rows=[["ارتفاع الشمس",latest.solarAltitudeDegrees.toFixed(2)+"°"],["اتجاه الشمس من الشمال",latest.solarAzimuthDegrees.toFixed(2)+"°"],["حالة الشمس",latest.aboveHorizon?"فوق الأفق":"تحت الأفق"],["اتجاه الظل",latest.shadowAzimuthDegrees.toFixed(2)+"°"],["طول الظل",latest.shadowLengthMetres===null?"لا يوجد ظل محسوب":latest.shadowLengthMetres.toFixed(2)+" م"]];
   result.replaceChildren(node("h3",{},"نتائج الدراسة الشمسية"),...rows.map(([label,value])=>{const row=node("div",{class:"architecture-environment-metric"});row.append(node("strong",{},label),node("span",{},value));return row}),node("p",{},"طريقة الحساب: "+latest.method),node("p",{},"تنبيه: النتائج تقريبية ولا تشمل العوائق أو التضاريس أو الانكسار الجوي."));
   save();
  }catch(error){latest=null;result.replaceChildren(node("p",{role:"alert"},"تعذر الحساب: "+(error.message||"تحقق من المدخلات.")))}
 }
 const exportButton=btn("تصدير تقرير الدراسة JSON",()=>{if(!latest){setStatus("نفّذ التحليل أولاً.");return}download("lova-solar-study.json",JSON.stringify(latest,null,2),"application/json;charset=utf-8")});
 controls.append(field("خط العرض °",latitude),field("خط الطول °",longitude),field("التاريخ والوقت",dateTime),field("ارتفاع العنصر (م)",height),btn("تحليل الشمس والظل",analyze),exportButton);
 stage.append(controls,result);
 [latitude,longitude,dateTime,height].forEach(input=>input.addEventListener("change",analyze));
 analyze();
}
let modelMakingDocument=null;
let siteLandscapeDocument=null,siteLandscapePlanting=null;

function showSiteLandscapeStudio(){
 const prior=saved("site");siteLandscapeDocument=prior.document||createSiteLandscapeDocument({name:(currentProject?.name||"مشروع معماري")+" — الموقع العام"});siteLandscapePlanting=prior.planting||null;const doc=siteLandscapeDocument;let selectedId="",planting=siteLandscapePlanting;
 header("LOVA Site & Landscape Studio","خطّط الموقع الخارجي بالمتر: مبنى ومساحات خضراء وأحواض زراعة وأشجار ومسارات ورصف ومياه ومواقف وتصريف. احسب توزيع النباتات والجريان السطحي وصدّر المخطط.");
 const controls=node("div",{class:"integrated-editor-controls architecture-sheets-controls"});
 const field=(label,input)=>{const wrap=node("label",{class:"architecture-sheets-field"},label);wrap.append(input);return wrap};
 const num=(label,value,min="0",step=".1")=>{const input=node("input",{type:"number",min,step,"aria-label":label});input.value=String(value);return input};
 const siteWidth=num("عرض الموقع",doc.site.width,".1"),siteDepth=num("عمق الموقع",doc.site.depth,".1"),north=num("زاوية الشمال",doc.site.northAngle,"-360","1");
 const type=node("select",{"aria-label":"نوع عنصر الموقع"});[["building","مبنى"],["lawn","مسطح عشبي"],["planting-bed","حوض زراعة"],["tree","شجرة"],["path","مسار مشاة"],["paving","رصف"],["water","عنصر مائي"],["parking","موقف سيارات"],["drainage","منطقة تصريف"],["fence","سياج"]].forEach(([v,t])=>type.append(node("option",{value:v},t)));
 const label=node("input",{type:"text","aria-label":"اسم العنصر",placeholder:"اسم العنصر"});label.value="عنصر جديد";
 const x=num("الإحداثي X",2),y=num("الإحداثي Y",2),width=num("العرض",5,".01"),height=num("الارتفاع أو العمق",4,".01"),rotation=num("زاوية الدوران",0,"-360","1"),coefficient=num("معامل الجريان",.5,"0",".01");
 const features=node("div",{class:"model-making-parts"}),preview=node("section",{class:"architecture-environment-result","aria-live":"polite"}),summary=node("section",{class:"architecture-environment-result"}),plantSpacing=num("مسافة الزراعة بالمتر",4,".1"),plantMargin=num("هامش حوض الزراعة",1,"0"),rainfall=num("مطر التصميم بالملليمتر",20,"0");
 const plantingBed=node("select",{"aria-label":"حوض الزراعة"}),plantResult=node("div",{class:"architecture-environment-result"});
 const add=btn("إضافة عنصر للموقع",()=>{try{const item=addSiteFeature(doc,{type:type.value,label:label.value,x:Number(x.value),y:Number(y.value),width:Number(width.value),height:Number(height.value),rotation:Number(rotation.value),properties:{runoffCoefficient:Number(coefficient.value)}});selectedId=item.id;save();refresh();setStatus("أُضيف العنصر إلى مخطط الموقع.")}catch(error){setStatus("تعذر إضافة العنصر: "+error.message)}});
 const update=btn("حفظ تعديل العنصر المحدد",()=>{try{if(!selectedId)throw new Error("اختر عنصراً من القائمة أولاً.");updateSiteFeature(doc,selectedId,{type:type.value,label:label.value,x:Number(x.value),y:Number(y.value),width:Number(width.value),height:Number(height.value),rotation:Number(rotation.value),properties:{runoffCoefficient:Number(coefficient.value)}});save();refresh();setStatus("تم تحديث العنصر المحدد.")}catch(error){setStatus("تعذر التحديث: "+error.message)}});
 function load(item){selectedId=item.id;type.value=item.type;label.value=item.label;x.value=item.x;y.value=item.y;width.value=item.width;height.value=item.height;rotation.value=item.rotation||0;coefficient.value=item.properties.runoffCoefficient??({building:.95,lawn:.2,"planting-bed":.15,tree:.1,path:.65,paving:.85,water:0,parking:.8,drainage:.25,fence:0}[item.type]??.5);setStatus("تم اختيار "+item.label+" للتحرير.")}
 function refresh(){
  const stats=calculateSiteLandscapeSummary(doc),runoff=calculateSurfaceRunoff(doc,{rainfallMm:Number(rainfall.value)||0});
  summary.replaceChildren(node("h3",{},"ملخص الموقع"),...[[ "مساحة الموقع",stats.siteArea.toFixed(2)+" م²"],["المساحات الخضراء",stats.greenArea.toFixed(2)+" م²"],["مسطح المباني",stats.builtArea.toFixed(2)+" م²"],["الممرات والرصف والمواقف",stats.hardscapeArea.toFixed(2)+" م²"],["الأشجار",String(stats.treeCount)],["تقدير جريان المطر",runoff.runoffLitres.toFixed(1)+" لتر ("+runoff.runoffCubicMetres.toFixed(3)+" م³)"]].map(([k,v])=>{const row=node("div",{class:"architecture-environment-metric"});row.append(node("strong",{},k),node("span",{},v));return row}),node("p",{},runoff.limitations));
  features.replaceChildren(node("h3",{},"عناصر الموقع ("+doc.features.length+")"));
  doc.features.forEach(item=>{const row=node("div",{class:"model-making-part-row"});row.append(node("span",{},item.label+" · "+item.type+" · "+item.width+" × "+item.height+" م"),btn("تحديد",()=>load(item)),btn("حذف",()=>{removeSiteFeature(doc,item.id);if(selectedId===item.id)selectedId="";save();refresh()}));features.append(row)});
  plantingBed.replaceChildren();doc.features.filter(item=>["planting-bed","lawn"].includes(item.type)).forEach(item=>plantingBed.append(node("option",{value:item.id},item.label+" · "+item.width+"×"+item.height+"م")));
  if(plantingBed.options.length){if(planting?.featureId&&Array.from(plantingBed.options).some(o=>o.value===planting.featureId))plantingBed.value=planting.featureId;else planting=null}
  const svg=createSiteLandscapeSvg(doc),image=node("img",{alt:"مخطط الموقع العام",src:"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg)});image.style.width="100%";image.style.maxHeight="560px";image.style.objectFit="contain";image.style.background="#f8f5ed";image.style.border="1px solid #d8d2c4";preview.replaceChildren(node("h3",{},"معاينة المخطط"),image);
 }
 const applySite=btn("تحديث حدود الموقع",()=>{const old={...doc.site};try{doc.site.width=Number(siteWidth.value);doc.site.depth=Number(siteDepth.value);doc.site.northAngle=((Number(north.value)%360)+360)%360;if(!validateSiteLandscapeDocument(doc).valid)throw new Error(validateSiteLandscapeDocument(doc).errors.join(" "));save();refresh();setStatus("تم تحديث حدود الموقع.")}catch(error){doc.site=old;setStatus("تعذر تحديث الحدود: "+error.message)}});
 const layout=btn("حساب توزيع النباتات",()=>{try{if(!plantingBed.value)throw new Error("أضف حوض زراعة أو مسطحاً عشبيّاً أولاً.");planting=calculatePlantingLayout(doc,plantingBed.value,{spacing:Number(plantSpacing.value),margin:Number(plantMargin.value)});siteLandscapePlanting=planting;plantResult.replaceChildren(node("h3",{},"توزيع النباتات"),node("p",{},planting.count+" نبتة · "+planting.rows+" صفوف × "+planting.columns+" أعمدة · تباعد "+planting.spacing+" م"),node("p",{},planting.points.slice(0,12).map(p=>"("+p.x.toFixed(2)+", "+p.y.toFixed(2)+")").join(" · ")+(planting.count>12?" · ...":"")));save()}catch(error){plantResult.replaceChildren(node("p",{role:"alert"},error.message))}});
 const exportSvg=btn("تصدير مخطط الموقع SVG",()=>download("lova-site-landscape.svg",createSiteLandscapeSvg(doc),"image/svg+xml;charset=utf-8"));
 const exportJson=btn("تصدير المشروع JSON",()=>download("lova-site-landscape.json",JSON.stringify({document:doc,planting},null,2),"application/json;charset=utf-8"));
 const exportRunoff=btn("تصدير تقرير الجريان CSV",()=>{const r=calculateSurfaceRunoff(doc,{rainfallMm:Number(rainfall.value)}),rows=[["العنصر","النوع","المساحة م2","معامل الجريان","الجريان لتر"],...r.surfaces.map(v=>[v.label,v.type,v.area,v.runoffCoefficient,v.runoffLitres])];download("lova-site-runoff.csv","\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\n"),"text/csv;charset=utf-8")});
 controls.append(field("عرض الموقع (م)",siteWidth),field("عمق الموقع (م)",siteDepth),field("زاوية الشمال",north),applySite,node("h3",{},"إضافة / تعديل عنصر"),field("النوع",type),field("اسم العنصر",label),field("X",x),field("Y",y),field("العرض (م)",width),field("العمق (م)",height),field("الدوران °",rotation),field("معامل الجريان 0–1",coefficient),add,update,node("h3",{},"تخطيط الزراعة والجريان"),field("حوض الزراعة",plantingBed),field("تباعد النباتات (م)",plantSpacing),field("هامش الحوض (م)",plantMargin),layout,field("مطر التصميم (مم)",rainfall),btn("تحديث حساب الجريان",()=>{save();refresh()}),exportSvg,exportJson,exportRunoff);
 stage.append(controls,features,preview,summary,plantResult);refresh();
}


function showModelMakingStudio(){
 const prior=saved("modelmaking");modelMakingDocument=prior.document||createModelMakingDocument({name:(currentProject?.name||"مشروع معماري")+" — مجسم"});
 header("LOVA Model Making Studio","صمّم أجزاء المجسم المعماري بمقاسات قابلة للتحرير، حدّد المقياس والخامات، أنشئ قائمة القص، واختبر توزيع القطع على لوح التصنيع.");
 const controls=node("div",{class:"integrated-editor-controls model-making-controls"});
 const num=(id,label,value)=>{const wrap=node("label",{class:"model-making-field"},label),input=node("input",{id,type:"number",min:"0.1",step:"0.1","aria-label":label});input.value=String(value);wrap.append(input);return input};
 const scale=num("modelMakingScale","مقياس الرسم (1 :)",modelMakingDocument.scale),thickness=num("modelMakingThickness","سماكة المادة",modelMakingDocument.defaultThickness);
 const unit=node("select",{id:"modelMakingUnit","aria-label":"وحدة الأبعاد"});[["mm","ملليمتر"],["cm","سنتيمتر"],["m","متر"]].forEach(([v,t])=>unit.append(node("option",{value:v},t)));unit.value=modelMakingDocument.unit;
 const material=node("select",{id:"modelMakingMaterial","aria-label":"المادة"});[["foam-board","فوم بورد"],["card","كرتون مقوى"],["wood","خشب"],["acrylic","أكريليك"]].forEach(([v,t])=>material.append(node("option",{value:v},t)));material.value=modelMakingDocument.defaultMaterial;
 const name=node("input",{id:"modelMakingPartName",placeholder:"اسم الجزء","aria-label":"اسم الجزء"});name.value="جزء جديد";
 const width=num("modelMakingPartWidth","العرض",80),height=num("modelMakingPartHeight","الارتفاع",40),quantity=num("modelMakingQuantity","الكمية",1),allowance=num("modelMakingAllowance","سماحة الطي",0);
 const sheetWidth=num("modelMakingSheetWidth","عرض لوح القص",300),sheetHeight=num("modelMakingSheetHeight","ارتفاع لوح القص",200),margin=num("modelMakingMargin","هامش اللوح",5),gap=num("modelMakingGap","الفاصل بين القطع",2);
 const parts=node("div",{class:"model-making-parts"}),result=node("section",{class:"model-making-results","aria-live":"polite"});
 function refresh(){const rows=createModelCutList(modelMakingDocument),materials=summarizeModelMaterials(modelMakingDocument);parts.replaceChildren(node("h3",{},"أجزاء المجسم ("+rows.length+")"));rows.forEach(p=>{const row=node("div",{class:"model-making-part-row"});row.append(node("span",{},p.name+" — "+p.width+" × "+p.height+" "+modelMakingDocument.unit+" — ×"+p.quantity),btn("حذف",()=>{modelMakingDocument.parts=modelMakingDocument.parts.filter(x=>x.id!==p.id);save();refresh()}));parts.append(row)});const layout=layoutModelCutSheet(modelMakingDocument,{sheetWidth:Number(sheetWidth.value),sheetHeight:Number(sheetHeight.value),margin:Number(margin.value),gap:Number(gap.value)});const summary=node("p",{},layout.fits?"توزيع ناجح: "+layout.placements.length+" قطعة على اللوح.":"اللوح لا يتسع للجزء: "+(layout.unplaced?.name||layout.unplaced?.partId||"غير محدد"));const mat=node("ul",{});materials.forEach(m=>mat.append(node("li",{},m.material+" — سماكة "+m.thickness+" — "+m.pieces+" قطعة — مساحة قص "+m.area.toFixed(2))));const svg=node("svg",{viewBox:"0 0 "+Number(sheetWidth.value)+" "+Number(sheetHeight.value),role:"img","aria-label":"توزيع قطع المجسم على لوح القص"});svg.style.width="100%";svg.style.maxHeight="420px";svg.style.background="#fff";svg.style.border="1px solid #d8d2c4";svg.append(node("rect",{x:0,y:0,width:Number(sheetWidth.value),height:Number(sheetHeight.value),fill:"#fff",stroke:"#687747","stroke-width":1}));layout.placements.forEach((p,i)=>{svg.append(node("rect",{x:p.x,y:p.y,width:p.width,height:p.height,fill:"#F3EBDD",stroke:"#687747","stroke-width":.7}));svg.append(node("text",{x:p.x+2,y:p.y+Math.min(10,p.height/2),"font-size":Math.min(7,p.height/3)},""+(i+1)))});result.replaceChildren(node("h3",{},"معاينة التصنيع"),summary,node("p",{},"المقياس 1:"+modelMakingDocument.scale+" • الوحدة "+modelMakingDocument.unit),node("h4",{},"حصر المواد"),mat,svg)}
 const apply=btn("تحديث إعدادات المجسم",()=>{try{modelMakingDocument.scale=Number(scale.value);modelMakingDocument.unit=unit.value;modelMakingDocument.defaultMaterial=material.value;modelMakingDocument.defaultThickness=Number(thickness.value);if(modelMakingDocument.scale<=0||modelMakingDocument.defaultThickness<=0)throw new Error("يجب أن تكون القيم أكبر من صفر");save();refresh()}catch(e){setStatus("تحقق من الإعدادات: "+e.message)}});
 const add=btn("إضافة الجزء إلى المجسم",()=>{try{addModelPart(modelMakingDocument,{name:name.value,width:Number(width.value),height:Number(height.value),quantity:Number(quantity.value),foldAllowance:Number(allowance.value),material:material.value,thickness:Number(thickness.value)});save();refresh();setStatus("أُضيف الجزء إلى نموذج التصنيع.")}catch(e){setStatus("تعذر إضافة الجزء: "+e.message)}});
 const exportCut=btn("تصدير قائمة القص CSV",()=>{const rows=createModelCutList(modelMakingDocument),csv=["id,name,material,thickness,width,height,cutWidth,cutHeight,quantity",...rows.map(p=>[p.id,p.name,p.material,p.thickness,p.width,p.height,p.cutWidth,p.cutHeight,p.quantity].map(v=>'"'+String(v).replaceAll('"','""')+'"').join(","))].join("\n");download("lova-model-cut-list.csv","\uFEFF"+csv,"text/csv;charset=utf-8")});
 controls.append(field("مقياس الرسم",scale),field("الوحدة",unit),field("المادة",material),field("السماكة",thickness),apply,node("h3",{},"إضافة جزء"),field("اسم الجزء",name),field("العرض",width),field("الارتفاع",height),field("الكمية",quantity),field("سماحة الطي",allowance),add,node("h3",{},"لوح القص"),field("عرض اللوح",sheetWidth),field("ارتفاع اللوح",sheetHeight),field("الهامش",margin),field("الفاصل",gap),exportCut);stage.append(controls,parts,result);[sheetWidth,sheetHeight,margin,gap].forEach(input=>input.addEventListener("change",refresh));refresh();
}

function showModel3DStudio(){
 const prior=saved("architecture").model;
 architectureModel=prior||createArchitectureModel({id:currentProject?.id||"architecture-model3d",title:currentProject?.name||"مشروع معماري"});
 if(!validateArchitectureModel(architectureModel).valid)architectureModel=createArchitectureModel({id:currentProject?.id||"architecture-model3d-recovered"});
 architectureModel=migrateArchitectureLayers(architectureModel);
 header("LOVA 3D Modeling Studio","حرّر شبكة مجسمات العناصر المعمارية الموجودة في المشروع. عدّل الرؤوس بالإحداثيات المترية، حرّك المجسم كاملاً، راجع سلامة الشبكة ومساحتها وحجمها، ثم احفظ التغييرات داخل نموذج Architecture نفسه.");
 const toolbar=node("div",{class:"integrated-editor-controls architecture-model3d-controls"});
 const element=node("select",{id:"model3dElement","aria-label":"العنصر المعماري"}),vertex=node("select",{id:"model3dVertex","aria-label":"رأس المجسم"});
 const x=node("input",{id:"model3dX",type:"number",step:"0.01","aria-label":"إحداثي X"}),y=node("input",{id:"model3dY",type:"number",step:"0.01","aria-label":"إحداثي Y"}),z=node("input",{id:"model3dZ",type:"number",step:"0.01","aria-label":"إحداثي Z"});
 const dx=node("input",{id:"model3dDX",type:"number",step:"0.01",value:"0","aria-label":"إزاحة X"}),dy=node("input",{id:"model3dDY",type:"number",step:"0.01",value:"0","aria-label":"إزاحة Y"}),dz=node("input",{id:"model3dDZ",type:"number",step:"0.01",value:"0","aria-label":"إزاحة Z"});
 const field=(label,input)=>{const wrap=node("label",{class:"architecture-model3d-field"},label);wrap.append(input);return wrap};
 const apply=btn("تطبيق تعديل الرأس",applyVertex),translate=btn("تحريك المجسم",translateMesh),reset=btn("إعادة توليد المجسم",resetMesh),exportMesh=btn("تصدير الشبكة JSON",()=>{if(!mesh){setStatus("اختر عنصراً صالحاً قبل التصدير.");return}download("lova-mesh-"+(mesh.id||"element")+".json",JSON.stringify(mesh,null,2),"application/json;charset=utf-8")});
 toolbar.append(field("العنصر",element),field("الرأس",vertex),field("X (م)",x),field("Y (م)",y),field("Z (م)",z),apply,field("ΔX (م)",dx),field("ΔY (م)",dy),field("ΔZ (م)",dz),translate,reset,exportMesh);
 const metrics=node("p",{class:"architecture-model3d-metrics","aria-live":"polite"},"اختر عنصراً معمارياً لبدء تحرير مجسمه.");
 const status=node("p",{class:"architecture-model3d-status","aria-live":"polite"});
 const preview=node("div",{class:"architecture-model3d-preview"}),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 1100 700");svg.setAttribute("role","img");svg.setAttribute("aria-label","معاينة شبكة المجسم ثلاثي الأبعاد");preview.append(svg);
 stage.append(toolbar,metrics,status,preview);
 let mesh=null;
 const supported=new Set(["wall","column","slab","beam","stair","door","window","room"]);
 function generate(item){
  const level=architectureModel.data.levels.find(entry=>entry.id===item.levelId),base=level?.elevation||0;
  if(item.properties?.meshData){const stored=structuredClone(item.properties.meshData);if(validateArchitectureSolid(stored).valid)return stored}
  if(item.type==="wall"){const openings=architectureModel.data.elements.filter(opening=>(opening.type==="door"||opening.type==="window")&&opening.wallId===item.id);return createArchitectureWallSolidWithOpenings(item,openings,base)}
  return createArchitectureSolid(item,base);
 }
 function loadVertex(){
  if(!mesh)return;vertex.replaceChildren();mesh.vertices.forEach((point,index)=>vertex.append(node("option",{value:String(index)},"الرأس "+(index+1)+" · "+index)));
  vertex.disabled=!mesh.vertices.length;vertex.value=String(Math.min(Number(vertex.value)||0,Math.max(0,mesh.vertices.length-1)));
  const point=mesh.vertices[Number(vertex.value)]||mesh.vertices[0];if(point){x.value=point.x.toFixed(3);y.value=point.y.toFixed(3);z.value=point.z.toFixed(3)}
 }
 function draw(){
  svg.replaceChildren();if(!mesh||!mesh.faces.length){metrics.textContent="لا توجد شبكة قابلة للعرض.";return}
  const projected=mesh.vertices.map(p=>{const a=35*Math.PI/180,e=30*Math.PI/180;return{x:p.x*Math.cos(a)-p.y*Math.sin(a),depth:p.x*Math.sin(a)+p.y*Math.cos(a),y:(p.x*Math.sin(a)+p.y*Math.cos(a))*Math.sin(e)-p.z*Math.cos(e)}});
  const minX=Math.min(...projected.map(p=>p.x)),maxX=Math.max(...projected.map(p=>p.x)),minY=Math.min(...projected.map(p=>p.y)),maxY=Math.max(...projected.map(p=>p.y)),scale=Math.min(980/Math.max(.01,maxX-minX),590/Math.max(.01,maxY-minY)),ox=550-(minX+maxX)*scale/2,oy=350+(minY+maxY)*scale/2;
  const faces=mesh.faces.map((face,index)=>({face,index,depth:face.reduce((sum,id)=>sum+projected[id].depth,0)/face.length})).sort((a,b)=>a.depth-b.depth);
  for(const item of faces){const points=item.face.map(id=>projected[id]),world=item.face.map(id=>mesh.vertices[id]),light=calculateArchitectureFaceLighting(world,{azimuth:315,elevation:35,ambient:.3}),factor=.55+light*.55,hex=Math.round(104*factor).toString(16).padStart(2,"0")+Math.round(119*factor).toString(16).padStart(2,"0")+Math.round(71*factor).toString(16).padStart(2,"0");const polygon=document.createElementNS("http://www.w3.org/2000/svg","polygon");polygon.setAttribute("points",points.map(p=>(ox+p.x*scale)+","+(oy-p.y*scale)).join(" "));polygon.setAttribute("fill","#"+hex);polygon.setAttribute("stroke","#46533b");polygon.setAttribute("stroke-width","1.2");svg.append(polygon)}
  const valid=validateArchitectureSolid(mesh),size=calculateArchitectureSolidMetrics(mesh);metrics.textContent="الرؤوس: "+valid.vertexCount+" • الأوجه: "+valid.faceCount+" • المساحة السطحية: "+size.surfaceArea.toFixed(3)+" م² • الحجم: "+size.volume.toFixed(3)+" م³ • حالة الشبكة: "+(valid.valid?"سليمة":"غير صالحة");
 }
 function loadElement(){
  const item=architectureModel.data.elements.find(entry=>entry.id===element.value);
  if(!item){mesh=null;vertex.replaceChildren();draw();status.textContent="لا توجد عناصر معمارية قابلة للتحويل إلى مجسم. أضف جداراً أو عموداً أو بلاطة أو عنصراً إنشائياً أولاً.";return}
  try{mesh=generate(item);loadVertex();draw();status.textContent="تم تحميل شبكة العنصر. أي تعديل يُحفظ داخل خصائص العنصر في نموذج Architecture."; }
  catch(error){mesh=null;draw();status.textContent="تعذر إنشاء المجسم: "+(error.message||"تحقق من أبعاد العنصر.")}
 }
 function refreshElements(preferred){
  const old=preferred||element.value;element.replaceChildren();const items=architectureModel.data.elements.filter(item=>supported.has(item.type));
  items.forEach(item=>element.append(node("option",{value:item.id},(item.label||item.type)+" · "+item.type+" · "+item.id)));
  element.disabled=!items.length;
  if(items.some(item=>item.id===old))element.value=old;else if(items.length)element.value=items[0].id;
  loadElement();
 }
 function persistMesh(updated,message){
  const item=architectureModel.data.elements.find(entry=>entry.id===element.value);if(!item||!updated)return;
  try{
   const checked=validateArchitectureSolid(updated);if(!checked.valid)throw new Error(checked.errors.join(" "));
   mesh=updated;architectureModel=updateArchitectureElement(architectureModel,item.id,{properties:{...item.properties,meshData:structuredClone(updated)}});
   loadVertex();draw();save();status.textContent=message;
  }catch(error){status.textContent="لم يُحفظ التعديل: "+(error.message||"شبكة غير صالحة");}
 }
 function applyVertex(){
  if(!mesh)return;try{const updated=moveArchitectureSolidVertex(mesh,Number(vertex.value),{x:Number(x.value),y:Number(y.value),z:Number(z.value)});persistMesh(updated,"تم تطبيق تعديل الرأس والتحقق من سلامة المجسم وحفظه مع المشروع.");}
  catch(error){status.textContent="تعذر تعديل الرأس: "+(error.message||"إحداثيات غير صالحة");}
 }
 function translateMesh(){
  if(!mesh)return;try{const updated=translateArchitectureSolid(mesh,{x:Number(dx.value),y:Number(dy.value),z:Number(dz.value)});persistMesh(updated,"تم تحريك المجسم وحفظ إحداثياته الجديدة.");}
  catch(error){status.textContent="تعذر تحريك المجسم: "+(error.message||"قيمة إزاحة غير صالحة");}
 }
 function resetMesh(){
  const item=architectureModel.data.elements.find(entry=>entry.id===element.value);if(!item)return;
  architectureModel=updateArchitectureElement(architectureModel,item.id,{properties:{...item.properties,meshData:undefined}});
  try{mesh=item.type==="wall"?createArchitectureWallSolidWithOpenings(item,architectureModel.data.elements.filter(opening=>(opening.type==="door"||opening.type==="window")&&opening.wallId===item.id),architectureModel.data.levels.find(l=>l.id===item.levelId)?.elevation||0):createArchitectureSolid(item,architectureModel.data.levels.find(l=>l.id===item.levelId)?.elevation||0);persistMesh(mesh,"أُعيد توليد الشبكة من أبعاد العنصر الأصلية.");}
  catch(error){status.textContent="تعذر إعادة التوليد: "+error.message}
 }
 element.addEventListener("change",()=>{loadElement();save()});vertex.addEventListener("change",loadVertex);
 apply.addEventListener("click",applyVertex);translate.addEventListener("click",translateMesh);reset.addEventListener("click",resetMesh);
 refreshElements(saved("model3d").mesh?.elementId);
}
function showElectricalStudio(){
 const prior=saved("electrical"),priorInputs={...(prior.inputs||{})};
 header("LOVA Electrical & Electronics Studio","حاسبات كهربائية وإلكترونية تعليمية: قانون أوم، شبكات المقاومات، تحديد مقاومة LED، دوائر RC، والقدرة أحادية الطور. أدخل القيم بوحداتها الظاهرة واحفظ التقرير.");
 const toolbar=node("div",{class:"integrated-editor-controls electrical-studio-controls"}),calculator=node("select",{id:"electricalCalculator","aria-label":"نوع الحساب"});
 [["ohms","قانون أوم والقدرة"],["network","شبكة المقاومات"],["led","مقاومة LED"],["rc","دائرة RC"],["ac","القدرة أحادية الطور"]].forEach(([v,label])=>calculator.append(node("option",{value:v},label)));
 const fields=node("div",{class:"lova-studio-fields electrical-studio-fields"}),results=node("div",{class:"lova-studio-results electrical-studio-results","aria-live":"polite"}),status=node("p",{class:"electrical-studio-status","aria-live":"polite"});
 const definitions={
 ohms:[["voltageV","الجهد (V)",12,.001,1e6,.01],["resistanceOhm","المقاومة (Ω)",1000,.001,1e12,.1]],
 network:[["resistorsOhm","قيم المقاومات بالأوم — افصل بفاصلة","100, 220, 330",null,null,null],["connection","طريقة التوصيل — series أو parallel","series",null,null,null]],
 led:[["supplyVoltageV","جهد المصدر (V)",12,.01,1000,.01],["forwardVoltageV","جهد LED الأمامي (V)",2,.01,1000,.01],["currentMA","تيار LED المطلوب (mA)",20,.01,10000,.01]],
 rc:[["resistanceKOhm","المقاومة (kΩ)",10,.001,1e9,.01],["capacitanceMicroF","السعة (µF)",100,.001,1e9,.01]],
 ac:[["voltageRmsV","الجهد الفعال RMS (V)",230,.01,1e6,.01],["currentRmsA","التيار الفعال RMS (A)",5,0,1e8,.01],["powerFactor","معامل القدرة",.85,0,1,.01]]
 };
 let lastReport=null;
 const calculate=btn("احسب النتائج",runCalculation),exportButton=btn("تصدير تقرير JSON",()=>{if(!lastReport){setStatus("احسب النتائج أولاً.");return}download("lova-electrical-report.json",JSON.stringify(lastReport,null,2),"application/json;charset=utf-8")});
 toolbar.append(calculator,calculate,exportButton);stage.append(toolbar,fields,results,status,node("p",{class:"electrical-studio-disclaimer"},"تنبيه: الحسابات مبسطة لدوائر مثالية. لا تشمل حدود القدرة الحرارية الفعلية، تفاوت المكونات، العزل، الحماية، التوافقيات أو متطلبات السلامة الكهربائية. لا تستخدم هذه النتائج وحدها في تمديدات أو تجهيزات حقيقية."));
 function renderFields(){fields.replaceChildren();const values=priorInputs[calculator.value]||{};for(const [name,label,initial,min,max,step] of definitions[calculator.value]){const row=node("label",{class:"electrical-studio-field"},label),isText=typeof initial==="string",input=node("input",{type:isText?"text":"number",name,...(isText?{}:{min:String(min),max:String(max),step:String(step)}),value:String(values[name]??initial),"data-electrical-field":"true","aria-label":label});row.append(input);fields.append(row)}results.replaceChildren();status.textContent="أدخل القيم ثم اضغط احسب النتائج."}
 function readValues(){return Object.fromEntries(Array.from(fields.querySelectorAll("[data-electrical-field]")).map(input=>[input.name,input.type==="number"?Number(input.value):input.value]))}
 function addResult(label,value,unit){const row=node("div",{class:"electrical-studio-result"});row.append(node("span",{},label),node("strong",{},Number(value).toLocaleString("en-US",{maximumFractionDigits:4})+(unit?" "+unit:"")));results.append(row)}
 function runCalculation(){results.replaceChildren();const values=readValues();try{let result,assumptions;
  if(calculator.value==="ohms"){result=calculateOhmsLaw(values);addResult("التيار",result.currentA,"A");addResult("القدرة",result.powerW,"W");assumptions="مصدر جهد مستمر ومقاومة أومية مثالية."}
  else if(calculator.value==="network"){const resistorsOhm=String(values.resistorsOhm).split(/[,;\s]+/).filter(Boolean).map(Number);result=calculateResistorNetwork({resistorsOhm,connection:values.connection});addResult("عدد المقاومات",result.resistorCount,"");addResult("المقاومة المكافئة",result.equivalentOhm,"Ω");assumptions="مقاومات مثالية؛ لا يشمل تأثير الحرارة أو التفاوت."}
  else if(calculator.value==="led"){result=calculateLedResistor(values);addResult("المقاومة الحسابية",result.requiredOhm,"Ω");addResult("أقرب قيمة E12 لا تقل عن المطلوب",result.recommendedOhm,"Ω");addResult("قدرة المقاومة عند القيمة المختارة",result.resistorPowerW,"W");assumptions="LED واحد على مصدر مستمر؛ تحقق من حدود التيار والقدرة الفعلية للمكونات."}
  else if(calculator.value==="rc"){result=calculateRcTimeConstant(values);addResult("ثابت الزمن τ",result.tauMs,"ms");addResult("زمن 3τ",result.threeTauMs,"ms");addResult("زمن 5τ",result.fiveTauMs,"ms");assumptions="دائرة RC من الدرجة الأولى؛ 5τ تقريباً للوصول إلى حالة الاستقرار."}
  else{result=calculateSinglePhaseAcPower(values);addResult("القدرة الظاهرية",result.apparentVA,"VA");addResult("القدرة الفعالة",result.realW,"W");addResult("القدرة المتفاعلة",result.reactiveVAR,"var");assumptions="نظام أحادي الطور وقيم RMS ومعامل قدرة مدخل؛ لا يشمل التشوه التوافقي."}
  priorInputs[calculator.value]=values;lastReport={calculator:calculator.value,inputs:values,results:result,assumptions,generatedAt:new Date().toISOString()};status.textContent="اكتمل الحساب. راجع الافتراضات وحدود الاستخدام.";save();
 }catch(error){results.replaceChildren();lastReport=null;status.textContent="تعذر الحساب: "+(error.message||"راجع القيم والوحدات.")}}
 calculator.value=prior.calculator||"ohms";calculator.addEventListener("change",()=>{lastReport=null;renderFields()});renderFields();if(prior.calculator)runCalculation();
}
function showMechanicalStudio(){
 const prior=saved("mechanical"),priorInputs={...(prior.inputs||{})};
 header("LOVA Mechanical Engineering Studio","حاسبات ميكانيكية مبسطة بوحدات SI: نسب نقل التروس، التواء الأعمدة الدائرية، النوابض الحلزونية، وقدرة المحركات. النتائج تقديرية تعليمية وليست اعتماداً لتصميم آلة.");
 const toolbar=node("div",{class:"integrated-editor-controls mechanical-studio-controls"}),calculator=node("select",{id:"mechanicalCalculator","aria-label":"نوع الحساب"});
 [["gear","نقل الحركة بالتروس"],["shaft","التواء عمود دائري مصمت"],["spring","نابض حلزوني"],["motor","قدرة المحرك"]].forEach(([v,label])=>calculator.append(node("option",{value:v},label)));
 const fields=node("div",{class:"lova-studio-fields mechanical-studio-fields"}),results=node("div",{class:"lova-studio-results mechanical-studio-results","aria-live":"polite"}),status=node("p",{class:"mechanical-studio-status","aria-live":"polite"});
 const definitions={
 gear:[["inputRpm","سرعة الإدخال (rpm)",1500,.01,100000,.1],["inputTorqueNm","عزم الإدخال (N·m)",20,0,1e7,.1],["driverTeeth","عدد أسنان الترس القائد",20,1,10000,1],["drivenTeeth","عدد أسنان الترس المقاد",60,1,10000,1],["efficiencyPercent","الكفاءة (%)",90,.01,100,.1]],
 shaft:[["torqueNm","عزم الالتواء (N·m)",100,0,1e8,.1],["diameterMm","قطر العمود (mm)",20,.01,10000,.01],["lengthM","طول العمود (m)",2,0,1e6,.01],["shearModulusGPa","معامل القص G (GPa)",80,.01,1000,.1]],
 spring:[["loadN","الحمل (N)",100,0,1e8,.1],["wireDiameterMm","قطر السلك (mm)",5,.01,1000,.01],["meanCoilDiameterMm","قطر اللفة المتوسط (mm)",50,.01,10000,.01],["activeCoils","عدد اللفات الفعالة",8,1,10000,1],["shearModulusGPa","معامل القص G (GPa)",79,.01,1000,.1]],
 motor:[["torqueNm","عزم المحرك (N·m)",20,0,1e8,.1],["rpm","سرعة الدوران (rpm)",1500,0,1e7,.1]]
 };
 let lastReport=null;
 const calculate=btn("احسب النتائج",runCalculation),exportButton=btn("تصدير تقرير JSON",()=>{if(!lastReport){setStatus("احسب النتائج أولاً.");return}download("lova-mechanical-report.json",JSON.stringify(lastReport,null,2),"application/json;charset=utf-8")});
 toolbar.append(calculator,calculate,exportButton);stage.append(toolbar,fields,results,status,node("p",{class:"mechanical-studio-disclaimer"},"تنبيه: الحسابات تفترض نماذج مثالية (تروس بسيطة، عمود دائري مصمت، نابض حلزوني منتظم، وقدرة ميكانيكية عند العمود). لا تشمل التعب أو الاهتزاز أو الرنين أو التفاوتات أو عوامل الأمان أو معايير التصنيع."));
 function renderFields(){fields.replaceChildren();const values=priorInputs[calculator.value]||{};for(const [name,label,initial,min,max,step] of definitions[calculator.value]){const row=node("label",{class:"mechanical-studio-field"},label),input=node("input",{type:"number",name,min:String(min),max:String(max),step:String(step),value:String(values[name]??initial),"data-mechanical-field":"true","aria-label":label});row.append(input);fields.append(row)}results.replaceChildren();status.textContent="أدخل القيم ثم اضغط احسب النتائج."}
 function readValues(){return Object.fromEntries(Array.from(fields.querySelectorAll("[data-mechanical-field]")).map(input=>[input.name,Number(input.value)]))}
 function addResult(label,value,unit){const row=node("div",{class:"mechanical-studio-result"});row.append(node("span",{},label),node("strong",{},Number(value).toLocaleString("en-US",{maximumFractionDigits:4})+(unit?" "+unit:"")));results.append(row)}
 function runCalculation(){
  results.replaceChildren();const values=readValues();
  try{let result,assumptions;
   if(calculator.value==="gear"){result=calculateGearDrive(values);addResult("نسبة النقل",result.ratio,"");addResult("سرعة الخرج",result.outputRpm,"rpm");addResult("عزم الخرج",result.outputTorqueNm,"N·m");assumptions="زوج تروس خارجي مثالي مع كفاءة كلية مدخلة؛ لا يشمل خسائر المحامل أو المرونة أو التآكل."}
   else if(calculator.value==="shaft"){result=calculateShaftTorsion(values);addResult("العزم القطبي J",result.polarMomentM4,"m⁴");addResult("إجهاد القص الأقصى",result.maximumShearStressMPa,"MPa");addResult("زاوية الالتواء",result.twistDegrees,"°");assumptions="عمود دائري مصمت، مادة متجانسة، التواء مرن خطي، وعزم ثابت على الطول."}
   else if(calculator.value==="spring"){result=calculateHelicalSpring(values);addResult("ثابت النابض",result.springRateNPerMm,"N/mm");addResult("الانحراف",result.deflectionMm,"mm");addResult("معامل Wahl",result.wahlFactor,"");addResult("إجهاد القص المصحح",result.maximumShearStressMPa,"MPa");assumptions="نابض حلزوني أسطواني منتظم مع عدد لفات فعال مدخل؛ لا يشمل إجهادات التعب أو النهايات أو التلامس بين اللفات."}
   else{result=calculateMotorPower(values);addResult("القدرة",result.powerW,"W");addResult("القدرة",result.powerKW,"kW");assumptions="قدرة ميكانيكية على عمود الدوران من العزم والسرعة؛ لا تمثل القدرة الكهربائية الداخلة أو كفاءة المحرك."}
   priorInputs[calculator.value]=values;lastReport={calculator:calculator.value,inputs:values,results:result,assumptions,generatedAt:new Date().toISOString()};status.textContent="اكتمل الحساب. راجع الافتراضات وحدود الاستخدام.";save();
  }catch(error){results.replaceChildren();lastReport=null;status.textContent="تعذر الحساب: "+(error.message||"راجع القيم والوحدات.")}
 }
 calculator.value=prior.calculator||"gear";calculator.addEventListener("change",()=>{lastReport=null;renderFields()});renderFields();if(prior.calculator)runCalculation();
}
function showCivilStudio(){
 const prior=saved("civil"),priorInputs={...(prior.inputs||{})};
 header("LOVA Civil & Structural Studio","حاسبات مدنية وإنشائية تعليمية بوحدات واضحة وافتراضات معلنة. النتائج تقديرية للمراجعة الأكاديمية الأولية وليست تصميماً تنفيذياً أو اعتماداً لسلامة المنشآت.");
 const toolbar=node("div",{class:"integrated-editor-controls civil-studio-controls"});
 const calculator=node("select",{id:"civilCalculator","aria-label":"نوع الحساب"});
 [["beam","كمرة بسيطة الارتكاز"],["concrete","حجم الخرسانة"],["rebar","وزن حديد التسليح"],["footing","ضغط تربة الأساس"],["column","الإجهاد المحوري للعمود"],["earthwork","حساب الحفر والردم"],["survey","حساب الإحداثيات المساحية"],["roadCurve","الهندسة الأفقية للطرق — منحنى دائري"]].forEach(([v,label])=>calculator.append(node("option",{value:v},label)));
 const fields=node("div",{class:"lova-studio-fields civil-studio-fields"}),results=node("div",{class:"lova-studio-results civil-studio-results","aria-live":"polite"}),status=node("p",{class:"civil-studio-status","aria-live":"polite"});
 const definitions={
  beam:[["spanM","البحر L (م)",6,.1,500,.1],["udlKNPerM","حمل موزع w (كيلو نيوتن/م)",5,0,100000,.1],["pointLoadKN","حمل نقطي P (كيلو نيوتن)",10,0,1000000,.1],["pointLoadPositionM","موضع الحمل النقطي a من المسند الأيسر (م)",3,0,500,.1],["elasticModulusGPa","معامل المرونة E (جيجا باسكال)",25,.1,500,.1],["inertiaCm4","عزم العطالة I (سم⁴)",50000,.001,1e12,1]],
  concrete:[["lengthM","الطول (م)",5,.01,10000,.01],["widthM","العرض (م)",4,.01,10000,.01],["heightM","السماكة / الارتفاع (م)",.15,.01,10000,.01],["quantity","عدد العناصر",1,1,100000,1]],
  rebar:[["diameterMm","قطر السيخ (مم)",16,1,100,1],["lengthM","طول السيخ (م)",12,.01,10000,.01],["quantity","عدد الأسياخ",10,1,100000,1]],
  footing:[["axialLoadKN","الحمل المحوري (كيلو نيوتن)",500,0,1e8,1],["lengthM","طول القاعدة (م)",2,.01,1000,.01],["widthM","عرض القاعدة (م)",2,.01,1000,.01],["allowablePressureKPa","ضغط التربة المسموح (كيلو باسكال)",150,.01,1e7,.1]],
  column:[["axialLoadKN","الحمل المحوري (كيلو نيوتن)",500,0,1e8,1],["widthMm","عرض المقطع (مم)",300,.1,10000,1],["depthMm","عمق المقطع (مم)",300,.1,10000,1]],
  earthwork:[["areaStartM2","مساحة المقطع الأول (م²)",12,0,1e7,.1],["areaEndM2","مساحة المقطع الثاني (م²)",18,0,1e7,.1],["lengthM","المسافة بين المقطعين (م)",20,.01,1e7,.1],["segments","عدد المقاطع",1,1,100000,1]],
  survey:[["startEastingM","الإحداثي الشرقي الابتدائي (م)",100,-1e9,1e9,.01],["startNorthingM","الإحداثي الشمالي الابتدائي (م)",200,-1e9,1e9,.01],["distanceM","المسافة (م)",10,0,1e7,.01],["azimuthDeg","السمت من الشمال باتجاه عقارب الساعة (°)",45,0,360,.1]],
  roadCurve:[["radiusM","نصف قطر المنحنى R (م)",250,1,100000,.1],["deflectionAngleDeg","زاوية الانحراف Δ (درجة)",45,.01,179.99,.01]]
 };
 let lastReport=null;
 const calculate=btn("احسب النتائج",runCalculation),exportButton=btn("تصدير تقرير JSON",()=>{if(!lastReport){setStatus("احسب النتائج أولاً.");return}download("lova-civil-report.json",JSON.stringify(lastReport,null,2),"application/json;charset=utf-8")});
 toolbar.append(calculator,calculate,exportButton);stage.append(toolbar,fields,results,status,node("p",{class:"civil-studio-disclaimer"},"تنبيه هندسي: هذه حاسبات مبسطة لحالات مثالية وللتعلم والتقدير الأولي فقط. لا تشمل جميع حالات التحميل أو الكود المحلي أو معاملات الأمان أو تفاصيل التنفيذ، ولا تُستخدم لاعتماد منشأ حقيقي."));
 function renderFields(){
  fields.replaceChildren();const inputs=priorInputs[calculator.value]||{};
  for(const [name,label,initial,min,max,step] of definitions[calculator.value]){
   const row=node("label",{class:"civil-studio-field"},label),input=node("input",{type:"number",name,min:String(min),max:String(max),step:String(step),value:String(inputs[name]??initial),"data-civil-field":"true","aria-label":label});row.append(input);fields.append(row);
  }
  results.replaceChildren();status.textContent="أدخل القيم ثم اضغط احسب النتائج.";
 }
 function readValues(){return Object.fromEntries(Array.from(fields.querySelectorAll("[data-civil-field]")).map(input=>[input.name,Number(input.value)]))}
 function addResult(label,value,unit){const row=node("div",{class:"civil-studio-result"});row.append(node("span",{},label),node("strong",{},Number(value).toLocaleString("en-US",{maximumFractionDigits:3})+(unit?" "+unit:"")));results.append(row)}
 function renderBeamDiagrams(result){
 const wrap=node("section",{class:"civil-beam-diagrams"}),svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 900 370");svg.setAttribute("role","img");svg.setAttribute("aria-label","مخططا القص والعزم للكمرة");svg.classList.add("civil-beam-diagram-svg");
 const line=(x1,y1,x2,y2,dash)=>{const el=document.createElementNS("http://www.w3.org/2000/svg","line");for(const [key,value] of Object.entries({x1,y1,x2,y2}))el.setAttribute(key,value);el.setAttribute("stroke","#9ca58f");el.setAttribute("stroke-width","1");if(dash)el.setAttribute("stroke-dasharray","5 5");svg.append(el)};
 const label=(x,y,value)=>{const el=document.createElementNS("http://www.w3.org/2000/svg","text");el.setAttribute("x",x);el.setAttribute("y",y);el.setAttribute("fill","#4e5c3c");el.setAttribute("font-size","13");el.textContent=value;svg.append(el)};
 const maxShear=Math.max(1e-9,...result.stations.map(p=>Math.abs(p.shearKN))),maxMoment=Math.max(1e-9,...result.stations.map(p=>Math.abs(p.momentKNm))),left=65,right=850,width=right-left,span=result.stations.at(-1).xM,xMap=x=>left+x/span*width;
 label(65,20,"مخطط قوة القص V (kN)");line(left,100,right,100);result.pointLoads.forEach(load=>line(xMap(load.positionM),32,xMap(load.positionM),332,true));
 const shearPoints=result.stations.map(p=>xMap(p.xM)+","+(100-p.shearKN/maxShear*55)).join(" ");
 const shear=document.createElementNS("http://www.w3.org/2000/svg","polyline");shear.setAttribute("points",shearPoints);shear.setAttribute("fill","none");shear.setAttribute("stroke","#687747");shear.setAttribute("stroke-width","3");svg.append(shear);
 label(65,190,"مخطط عزم الانحناء M (kN·m)");line(left,300,right,300);
 const momentPoints=result.stations.map(p=>xMap(p.xM)+","+(300-p.momentKNm/maxMoment*75)).join(" ");
 const moment=document.createElementNS("http://www.w3.org/2000/svg","polyline");moment.setAttribute("points",momentPoints);moment.setAttribute("fill","none");moment.setAttribute("stroke","#e98235");moment.setAttribute("stroke-width","3");svg.append(moment);
 label(left,355,"0 m");label(xMap(span/2)-12,355,(span/2).toFixed(2)+" m");label(right-30,355,span+" m");wrap.append(svg);results.append(wrap);
}
 function runCalculation(){
  results.replaceChildren();const values=readValues();try{
   let result,assumptions;
   if(calculator.value==="beam"){
    result=calculateSimplySupportedBeam(values);
    addResult("رد الفعل الأيسر",result.leftReactionKN,"kN");addResult("رد الفعل الأيمن",result.rightReactionKN,"kN");addResult("أقصى قوة قص",result.maximumShearKN,"kN");addResult("أقصى عزم انحناء",result.maximumMomentKNm,"kN·m");addResult("الهبوط عند المنتصف",result.midspanDeflectionMm,"mm");addResult("أقصى هبوط على البحر (أخذ عينات)",result.maximumDeflectionMm,"mm");const totalAppliedLoad=values.udlKNPerM*values.spanM+result.pointLoads.reduce((sum,load)=>sum+load.loadKN,0);const reactionSum=result.leftReactionKN+result.rightReactionKN;addResult("مجموع ردود الأفعال",reactionSum,"kN");addResult("مجموع الأحمال الرأسية",totalAppliedLoad,"kN");addResult("فرق الاتزان الرأسي",reactionSum-totalAppliedLoad,"kN");renderBeamDiagrams(result);
    assumptions="كمرة بسيطة الارتكاز؛ حمل موزع منتظم على كامل البحر، وحمل نقطي عند الموضع المدخل a = "+values.pointLoadPositionM+" m من المسند الأيسر؛ تحليل مرن خطي ومقطع ثابت. الهبوط الأقصى مأخوذ من محطات أخذ عينات عددها 101 إضافة إلى مواضع الأحمال، لذلك قد لا يلتقط القيمة القصوى الدقيقة بين المحطات.";
   }else if(calculator.value==="concrete"){
    result=calculateConcreteVolume(values);addResult("حجم العنصر الواحد",result.unitVolumeM3,"m³");addResult("الحجم الإجمالي",result.totalVolumeM3,"m³");
    assumptions="أشكال منشورية مستطيلة دون خصم الفتحات أو حساب الهدر.";
   }else if(calculator.value==="rebar"){
    result=calculateRebarMass(values);addResult("وزن المتر الطولي",result.massPerMeterKg,"kg/m");addResult("الطول الإجمالي",result.totalLengthM,"m");addResult("الوزن الإجمالي",result.totalMassKg,"kg");
    assumptions="وزن نظري تقريبي باستخدام العلاقة d²/162 كغ/م، دون الوصلات أو الخطافات أو الهدر.";
   }else if(calculator.value==="footing"){
    result=calculateFootingBearingPressure(values);addResult("مساحة القاعدة",result.areaM2,"m²");addResult("ضغط التلامس المتوسط",result.actualPressureKPa,"kPa");addResult("نسبة الاستغلال",result.utilizationRatio*100,"%");addResult("الضغط المسموح",result.allowablePressureKPa,"kPa");
    assumptions="حمل محوري مركزي وتوزيع ضغط منتظم على قاعدة مستطيلة؛ لا يشمل اللامركزية أو الانقلاب أو الانزلاق أو الهبوط.";
    results.append(node("p",{class:result.withinAllowable?"civil-studio-pass":"civil-studio-review"},result.withinAllowable?"الضغط المتوسط أقل من القيمة المسموحة المدخلة.":"الضغط المتوسط يتجاوز القيمة المسموحة المدخلة."));
   }else if(calculator.value==="earthwork"){
    result=calculateEarthworkAverageEndArea(values);addResult("حجم المقطع الواحد",result.volumePerSegmentM3,"m³");addResult("الحجم الإجمالي",result.totalVolumeM3,"m³");
    assumptions="طريقة متوسط مساحتي الطرفين؛ لا تشمل الانتفاش أو الانكماش أو الهدر أو خصم المنشآت.";
   }else if(calculator.value==="survey"){
    result=calculateSurveyCoordinate(values);addResult("فرق الإحداثي الشرقي",result.deltaEastingM,"m");addResult("فرق الإحداثي الشمالي",result.deltaNorthingM,"m");addResult("الإحداثي الشرقي النهائي",result.endEastingM,"m");addResult("الإحداثي الشمالي النهائي",result.endNorthingM,"m");
    assumptions="حساب مسطح ثنائي الأبعاد؛ السمت من الشمال باتجاه عقارب الساعة دون تصحيح إسقاط أو ارتفاع.";
   }else if(calculator.value==="roadCurve"){
    result=calculateRoadCircularCurve(values);addResult("طول المماس T",result.tangentLengthM,"m");addResult("طول القوس L",result.curveLengthM,"m");addResult("البعد الخارجي E",result.externalDistanceM,"m");addResult("طول الوتر الطويل",result.longChordM,"m");
    assumptions="منحنى دائري أفقي بسيط لزاوية انحراف أقل من 180 درجة؛ لا يشمل الانتقاليات أو التوسعة أو الميل العرضي أو فحوصات الرؤية والسرعة التصميمية.";
   }else{
    result=calculateColumnAxialStress(values);addResult("مساحة المقطع",result.areaMm2,"mm²");addResult("الإجهاد المحوري المتوسط",result.axialStressMPa,"MPa");
    assumptions="إجهاد ضغط محوري متوسط لمقطع مستطيل منتظم؛ لا يشمل النحافة أو الانبعاج أو العزوم أو تصميم التسليح.";
   }
   priorInputs[calculator.value]=values;
   lastReport={calculator:calculator.value,inputs:values,results:result,assumptions,generatedAt:new Date().toISOString()};
   status.textContent="اكتمل الحساب. تم عرض فرق الاتزان الرأسي للتحقق العددي؛ راجع الافتراضات وحدود الاستخدام قبل الاستفادة من النتيجة.";save();
  }catch(error){results.replaceChildren();status.textContent="تعذر الحساب: "+(error.message||"راجع القيم والوحدات.");lastReport=null}
 }
 calculator.value=prior.calculator||"beam";calculator.addEventListener("change",()=>{lastReport=null;renderFields()});renderFields();
 if(prior.calculator){runCalculation()}
}
function showInterior(){
 const prior=saved("interior").model;
 interiorModel=prior||createInteriorModel({id:currentProject?.id||"interior-draft",title:currentProject?.name||"تصميم داخلي"});
 if(!validateInteriorModel(interiorModel).valid) interiorModel=createInteriorModel({id:currentProject?.id||"interior-recovered"});
 interiorModel=migrateInteriorModel(interiorModel);
 const history=createInteriorHistory(interiorModel,50);
 header("LOVA Interior Design Studio","صمّم الغرفة بالمتر، أضف الأثاث والتجهيزات والديكور والسجاد والموكيت، وعدّل الألوان والمقاسات ثم صدّر المخطط.");
 const toolbar=node("div",{class:"integrated-editor-controls"});
 const undoButton=btn("تراجع",undoEdit),redoButton=btn("إعادة",redoEdit);
 const mode=node("select",{"aria-label":"أداة التصميم الداخلي"});
 [["select","تحديد وتحريك"],["furniture","أثاث"],["fixture","تجهيزات"],["decoration","ديكور"],["rug","سجاد وموكيت"]].forEach(([v,t])=>mode.append(node("option",{value:v},t)));
 const preset=node("select",{"aria-label":"عنصر جاهز"});[["sofa","أريكة","furniture",2,.9],["sectional","كنبة زاوية","furniture",2.4,1.8],["armchair","كرسي استرخاء","furniture",.9,.9],["bed","سرير","furniture",2,1.6],["single-bed","سرير مفرد","furniture",1,2],["wardrobe","خزانة ملابس","furniture",1.8,.6],["dresser","خزانة أدراج","furniture",1.1,.5],["nightstand","كومودينو","furniture",.5,.45],["table","طاولة طعام","furniture",1.5,.9],["coffee-table","طاولة وسط","furniture",1,.6],["desk","مكتب عمل","furniture",1.2,.65],["chair","كرسي","furniture",.6,.6],["office-chair","كرسي مكتب","furniture",.65,.65],["bookcase","مكتبة كتب","furniture",1.2,.35],["tv-unit","وحدة تلفاز","furniture",1.6,.4],["cabinet","خزانة مطبخ","furniture",1.2,.55],["base-cabinet","خزانة سفلية للمطبخ","furniture",.9,.6],["wall-cabinet","خزانة علوية للمطبخ","furniture",.9,.35],["tall-pantry","خزانة مؤن طويلة","furniture",.7,.65],["kitchen-island","جزيرة مطبخ","furniture",1.8,.9],["countertop","سطح عمل","furniture",1.2,.62],["breakfast-stool","مقعد بار","furniture",.42,.42],["bathroom-vanity","خزانة مغسلة حمام","furniture",.9,.5],["bathroom-wall-cabinet","خزانة حمام معلقة","furniture",.65,.25],["fridge","ثلاجة","fixture",.75,.75],["dishwasher","غسالة صحون","fixture",.6,.6],["cooktop","موقد طبخ","fixture",.6,.55],["range-hood","شفاط مطبخ","fixture",.9,.4],["microwave","ميكروويف","fixture",.5,.4],["bidet","شطاف/بيديه","fixture",.6,.9],["shower-screen","حاجز دش زجاجي","fixture",.9,.06],["towel-warmer","مجفف مناشف جداري","fixture",.55,.12],["laundry-sink","حوض غسيل","fixture",.65,.55],["oven","فرن","fixture",.6,.6],["washing-machine","غسالة","fixture",.65,.65],["sink","مغسلة","fixture",.7,.55],["toilet","مرحاض","fixture",.7,1],["shower","دش","fixture",1,1],["bathtub","حوض استحمام","fixture",1.7,.75],["mirror","مرآة","decoration",.8,.08],["plant","نبتة","decoration",.5,.5],["lamp","مصباح","decoration",.35,.35],["floor-lamp","مصباح أرضي","decoration",.35,.35],["rug","سجادة","rug",1.6,2],["carpet","سجادة","rug",3,4],["moquette","موكيت","rug",4,5],["sisal-rug","سجادة سيزال","rug",2,3]].forEach(([v,t])=>preset.append(node("option",{value:v},t)));
 const roomW=node("input",{type:"number",min:"1",step:"0.1",value:interiorModel.data.room.width,"aria-label":"عرض الغرفة بالمتر"});
 const roomL=node("input",{type:"number",min:"1",step:"0.1",value:interiorModel.data.room.length,"aria-label":"طول الغرفة بالمتر"});
 const roomH=node("input",{type:"number",min:"2",max:"20",step:"0.05",value:interiorModel.data.room.wallHeight||2.8,"aria-label":"ارتفاع الغرفة بالمتر"});
 roomW.style.width=roomL.style.width=roomH.style.width="86px";
 const surfaceFinish=node("select",{"aria-label":"تشطيب سطح الأثاث والتجهيزات"});[["paint","دهان"],["wood","خشب طبيعي"],["laminate","لامينيت"],["lacquer","لكر"],["marble","رخام"],["granite","غرانيت"],["ceramic","سيراميك"],["glass","زجاج"],["stainless","ستانلس ستيل"],["fabric","قماش"],["leather","جلد"],["concrete","خرسانة مصقولة"]].forEach(([v,label])=>surfaceFinish.append(node("option",{value:v},label)));
 const color=node("input",{type:"color",value:"#687747","aria-label":"لون العنصر"});
 const name=node("input",{type:"text",placeholder:"اسم العنصر","aria-label":"اسم العنصر"});
 const pattern=node("select",{"aria-label":"نقشة السجاد والموكيت"});
 [["solid","سادة"],["stripes","خطوط"],["grid","شبكة"],["dots","نقاط"],["geometric","هندسي"],["woven","نسيج منسوج"],["sisal","سيزال طبيعي"],["plush","وبر ناعم"],["carpet-tile","بلاطات موكيت"],["persian","نقشة شرقية"]].forEach(([v,t])=>pattern.append(node("option",{value:v},t)));
 const rugMaterial=node("select",{"aria-label":"خامة السجاد والموكيت"});[["wool","صوف"],["nylon","نايلون"],["polypropylene","بولي بروبلين"],["cotton","قطن"],["sisal","سيزال"],["moquette","موكيت"]].forEach(([v,t])=>rugMaterial.append(node("option",{value:v},t)));
 const edgeStyle=node("select",{"aria-label":"تشطيب حافة السجادة"});[["bound","حافة مطوية"],["serged","حافة أوفرلوك"],["fringe","شرّابات"],["none","بلا حافة"]].forEach(([v,t])=>edgeStyle.append(node("option",{value:v},t)));
 const pileHeight=node("input",{type:"number",min:"0",max:"5",step:"0.1",value:"0.5","aria-label":"ارتفاع الوبرة بالسنتيمتر"});
 const repeat=node("input",{type:"number",min:"0.1",step:"0.1",value:"1","aria-label":"تكرار النقشة"});
 const patternAngle=node("input",{type:"number",min:"0",max:"360",step:"1",value:"0","aria-label":"اتجاه النقشة بالدرجات"});
 const borderColor=node("input",{type:"color",value:"#6d5943","aria-label":"لون حافة السجادة"}),borderWidth=node("input",{type:"number",min:"0",step:"0.01",value:"0.05","aria-label":"سماكة حافة السجادة"}),floorColor=node("input",{type:"color",value:interiorModel.data.materials.find(x=>x.kind==="floor")?.color||"#d8c8ad","aria-label":"لون الأرضية"}),wallColor=node("input",{type:"color",value:interiorModel.data.materials.find(x=>x.kind==="wall")?.color||"#eee9df","aria-label":"لون الجدران"});
 const ceilingColor=node("input",{type:"color",value:interiorModel.data.materials.find(x=>x.kind==="ceiling")?.color||"#f3f0e8","aria-label":"لون السقف"}),ceilingPattern=node("select",{"aria-label":"تشطيب السقف"});[["solid","سادة"],["gypsum","جبس بورد"],["wood","شرائح خشبية"],["stretch","سقف مشدود"],["acoustic","ألواح صوتية"],["coffered","سقف مزخرف غائر"]].forEach(([v,label])=>ceilingPattern.append(node("option",{value:v},label)));const ceilingRepeat=node("input",{type:"number",min:"0.25",max:"20",step:"0.25",value:String(interiorModel.data.materials.find(x=>x.kind==="ceiling")?.repeat||1),"aria-label":"كثافة نقشة السقف"});ceilingPattern.value=interiorModel.data.materials.find(x=>x.kind==="ceiling")?.pattern||"gypsum";
 const ceilingLayout=interiorModel.data.materials.find(x=>x.kind==="ceiling")?.layout||{};
 const ceilingShape=node("select",{"aria-label":"شكل الجبس بورد"});[["flat","سقف مستوٍ"],["perimeter","إطار محيطي مخفي"],["floating","سقف عائم"],["double","مستويان متداخلان"]].forEach(([v,label])=>ceilingShape.append(node("option",{value:v},label)));ceilingShape.value=ceilingLayout.shape||"perimeter";
 const ceilingCoveWidth=node("input",{type:"number",min:"0.05",max:"0.8",step:"0.01",value:String(ceilingLayout.coveWidth??.18),"aria-label":"عرض بيت النور بالمتر"});
 const ceilingDrop=node("input",{type:"number",min:"0.02",max:"0.5",step:"0.01",value:String(ceilingLayout.drop??.12),"aria-label":"هبوط السقف بالمتر"});
 const ceilingLevels=node("select",{"aria-label":"عدد مستويات السقف"});[["1","مستوى واحد"],["2","مستويان"],["3","ثلاثة مستويات"]].forEach(([v,label])=>ceilingLevels.append(node("option",{value:v},label)));ceilingLevels.value=String(ceilingLayout.levels||1);
 const ceilingLed=node("input",{type:"checkbox",checked:ceilingLayout.ledChannel??true,"aria-label":"مجرى إضاءة LED مخفية"});
 const ceilingLedLabel=node("label",{class:"architecture-field"},"إضاءة LED مخفية");ceilingLedLabel.append(ceilingLed);
 const ceilingDetailColor=node("input",{type:"color",value:ceilingLayout.detailColor||"#e8dfce","aria-label":"لون تفاصيل الجبس"});
 const saveCeilingLayout=btn("تطبيق تصميم الجبس بورد",()=>{try{interiorModel=configureInteriorCeilingLayout(interiorModel,{shape:ceilingShape.value,coveWidth:Number(ceilingCoveWidth.value),drop:Number(ceilingDrop.value),levels:Number(ceilingLevels.value),ledChannel:ceilingLed.checked,detailColor:ceilingDetailColor.value});draw();drawIso();commitEdit();setStatus("تم حفظ تصميم السقف: "+ceilingShape.options[ceilingShape.selectedIndex].text+"، "+ceilingLevels.value+" مستوى، "+(ceilingLed.checked?"مع مجرى LED مخفي":"دون LED")+". افتح المعاينة الإيزومترية وأظهر السقف الشفاف لرؤية تفاصيل المستويات.");}catch(error){setStatus("تعذر تطبيق تصميم السقف: "+error.message)}});
 const wallPattern=node("select",{"aria-label":"نقشة الجدران"});[["solid","دهان سادة"],["tiles","كسوة بلاط"],["wood","كسوة خشبية"],["stone","حجر طبيعي"],["wallpaper","ورق جدران"]].forEach(([v,t])=>wallPattern.append(node("option",{value:v},t)));const wallRepeat=node("input",{type:"number",min:"0.25",max:"20",step:"0.25",value:String(interiorModel.data.materials.find(x=>x.kind==="wall")?.repeat||1),"aria-label":"كثافة نقشة الجدران"});wallPattern.value=interiorModel.data.materials.find(x=>x.kind==="wall")?.pattern||"solid";
 const applyRoom=btn("تطبيق مقاسات الغرفة",()=>{try{interiorModel=updateInteriorRoom(interiorModel,{width:Number(roomW.value),length:Number(roomL.value),wallHeight:Number(roomH.value)});draw();commitEdit();setStatus("تم تحديث أبعاد الغرفة وارتفاع الجدران.")}catch(error){setStatus("تعذر تطبيق الأبعاد: "+error.message)}});
 const add=btn("إضافة عنصر",addDefault);
 const kitchenRun=btn("إنشاء مطبخ خطي جاهز",addKitchenRun);
 const bathroomSet=btn("إنشاء حمام جاهز",addBathroomSet);
 const exp=btn("تصدير SVG",()=>{const out=svg.cloneNode(true);out.setAttribute("xmlns","http://www.w3.org/2000/svg");download("lova-interior-plan.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")});
 const viewButton=btn("عرض ثلاثي الأبعاد",toggleView),exportIso=btn("تصدير معاينة 3D SVG",()=>{drawIso();const out=isoSvg.cloneNode(true);out.setAttribute("xmlns","http://www.w3.org/2000/svg");download("lova-interior-isometric.svg",new XMLSerializer().serializeToString(out),"image/svg+xml")});
 const json=btn("تصدير JSON",()=>download("lova-interior-project.json",JSON.stringify(interiorModel,null,2),"application/json"));
 const clearance=btn("فحص تداخل الأثاث",()=>{const report=analyzeInteriorClearances(interiorModel);if(report.valid){setStatus("فحص التداخل: لا توجد تصادمات بين "+report.checkedItems+" عناصر.");return}const details=report.collisions.map(pair=>pair.first.name+" ↔ "+pair.second.name+" ("+pair.penetrationDepth.toFixed(2)+" م)").join("؛ ");setStatus("تحذير: تم العثور على "+report.collisionCount+" حالات تداخل. "+details)});
 const schedule=btn("تصدير جدول العناصر CSV",()=>{const header=["النوع","الاسم","الموضع X م","الموضع Y م","العرض م","العمق م","الدوران درجة","اللون","النقشة","اتجاه النقشة درجة","تكرار النقشة","لون الحافة","سماكة الحافة م","الخامة","تشطيب الحافة","ارتفاع الوبرة سم","تشطيب العنصر","تكلفة العنصر"];const objects=interiorModel.data.objects.map(item=>["عنصر",item.name,item.x,item.y,item.width,item.depth,item.rotation||0,item.properties?.color||"","","","","","","","","",item.properties?.finish||"paint",item.properties?.cost||0]);const rugs=interiorModel.data.rugs.map(item=>["سجاد وموكيت",item.name,item.x,item.y,item.width,item.depth,item.rotation||0,item.color,item.pattern,item.patternAngle,item.repeat,item.borderColor,item.borderWidth,item.material||"wool",item.edgeStyle||"bound",item.pileHeight??.5,"",""]);const materials=interiorModel.data.materials.map(item=>[item.kind==="floor"?"خامة الأرضية":item.kind==="wall"?"خامة الجدران":"خامة السقف",item.name,"","","","","",item.color,item.pattern,"",item.repeat,"","","","","",""]);const rows=[header,...objects,...rugs,...materials];const csv="\\uFEFF"+rows.map(row=>row.map(value=>'"'+String(value??"").replace(/"/g,"'")+'"').join(",")).join("\\r\\n");download("lova-interior-schedule.csv",csv,"text/csv;charset=utf-8")});
 const floorPattern=node("select",{"aria-label":"نقشة الأرضية"});[["solid","سادة"],["tiles","بلاط"],["wood","ألواح خشبية"],["herringbone","متعرج"],["terrazzo","تيرازو"]].forEach(([v,t])=>floorPattern.append(node("option",{value:v},t)));const floorRepeat=node("input",{type:"number",min:"0.25",max:"20",step:"0.25",value:String(interiorModel.data.materials.find(x=>x.kind==="floor")?.repeat||1),"aria-label":"كثافة نقشة الأرضية"});floorPattern.value=interiorModel.data.materials.find(x=>x.kind==="floor")?.pattern||"solid";
   const floorInstall=node("select",{"aria-label":"طريقة تركيب الأرضية"});[["straight","تركيب مستقيم"],["diagonal","تركيب قطري"],["herringbone","تركيب متعرج"]].forEach(([v,label])=>floorInstall.append(node("option",{value:v},label)));
  const floorLayout=interiorModel.data.materials.find(x=>x.kind==="floor")?.layout||{};
  const floorTileW=node("input",{type:"number",min:"0.05",max:"5",step:"0.01",value:String(floorLayout.tileWidth??.6),"aria-label":"عرض البلاطة أو اللوح بالمتر"});
  const floorTileL=node("input",{type:"number",min:"0.05",max:"5",step:"0.01",value:String(floorLayout.tileLength??.6),"aria-label":"طول البلاطة أو اللوح بالمتر"});
  const floorJoint=node("input",{type:"number",min:"0",max:".05",step:".001",value:String(floorLayout.jointWidth??.003),"aria-label":"عرض فاصل البلاط بالمتر"});
  const floorOrientation=node("input",{type:"number",min:"0",max:"360",step:"1",value:String(floorLayout.orientation??0),"aria-label":"اتجاه تركيب الأرضية بالدرجات"});
  const floorWaste=node("input",{type:"number",min:"0",max:"50",step:"1",value:String(floorLayout.wastePercent??10),"aria-label":"هدر قص الأرضية بالمئة"});
  const floorPieces=node("input",{type:"number",min:"1",max:"1000",step:"1",value:String(floorLayout.piecesPerBox??4),"aria-label":"عدد القطع في العبوة"});
  const saveFloorLayout=btn("حفظ تخطيط الأرضية وحساب الكميات",()=>{try{interiorModel=configureInteriorFloorLayout(interiorModel,{installation:floorInstall.value,tileWidth:Number(floorTileW.value),tileLength:Number(floorTileL.value),jointWidth:Number(floorJoint.value),orientation:Number(floorOrientation.value),wastePercent:Number(floorWaste.value),piecesPerBox:Number(floorPieces.value)});draw();commitEdit();const q=calculateInteriorFlooringTakeoff(interiorModel);setStatus("تم حفظ تخطيط الأرضية: "+q.pieces+" قطعة تقريباً، "+q.boxes+" عبوة، مساحة "+q.area.toFixed(2)+" م².")}catch(error){setStatus("تعذر حفظ تخطيط الأرضية: "+error.message)}});
 const exportFloorTakeoff=btn("تصدير حصر الأرضيات CSV",()=>{const q=calculateInteriorFlooringTakeoff(interiorModel);const rows=[["البند","القيمة"],["المساحة م²",q.area],["مقاس القطعة م",q.tileWidth+" × "+q.tileLength],["طريقة التركيب",q.installation],["الاتجاه درجة",q.orientation],["الهدر %",q.wastePercent],["القطع المطلوبة",q.pieces],["القطع في العبوة",q.piecesPerBox],["عدد العبوات",q.boxes],["عرض الفاصل م",q.jointWidth],["طول الفواصل التقديري م",q.estimatedGroutJointLength]];const csv="\\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,"'")+'"').join(",")).join("\\r\\n");download("lova-flooring-takeoff.csv",csv,"text/csv;charset=utf-8")});
  const rugRollWidth=node("input",{type:"number",min:"1",max:"6",step:".1",value:"4","aria-label":"عرض لفة الموكيت بالمتر"});
  const rugRollWaste=node("input",{type:"number",min:"0",max:"50",step:"1",value:"10","aria-label":"هدر قص الموكيت بالمئة"});
  const rugTileWidth=node("input",{type:"number",min:".1",max:"2",step:".05",value:".5","aria-label":"عرض بلاطة الموكيت بالمتر"});
  const rugTileLength=node("input",{type:"number",min:".1",max:"2",step:".05",value:".5","aria-label":"طول بلاطة الموكيت بالمتر"});
  const rugTileWaste=node("input",{type:"number",min:"0",max:"50",step:"1",value:"8","aria-label":"هدر بلاطات الموكيت بالمئة"});
  const rugTilesPerBox=node("input",{type:"number",min:"1",max:"500",step:"1",value:"20","aria-label":"عدد بلاطات الموكيت في العبوة"});
  const rugTakeoff=btn("حساب قص الموكيت والسجاد",()=>{try{const q=calculateInteriorRugTakeoff(interiorModel,{rollWidth:Number(rugRollWidth.value),rollWastePercent:Number(rugRollWaste.value),tileWidth:Number(rugTileWidth.value),tileLength:Number(rugTileLength.value),tileWastePercent:Number(rugTileWaste.value),tilesPerBox:Number(rugTilesPerBox.value)});setStatus("الموكيت: "+q.lanes+" شرائط، "+q.rollLinearMeters.toFixed(2)+" متر طولي، "+q.seamLength.toFixed(2)+" متر فواصل. بلاطات الموكيت: "+q.tilePieces+" بلاطة / "+q.tileBoxes+" عبوة.")}catch(error){setStatus("تعذر حساب قص الموكيت: "+error.message)}});
  const exportRugTakeoff=btn("تصدير حصر السجاد والموكيت CSV",()=>{try{const q=calculateInteriorRugTakeoff(interiorModel,{rollWidth:Number(rugRollWidth.value),rollWastePercent:Number(rugRollWaste.value),tileWidth:Number(rugTileWidth.value),tileLength:Number(rugTileLength.value),tileWastePercent:Number(rugTileWaste.value),tilesPerBox:Number(rugTilesPerBox.value)});const rows=[["البند","القيمة"],["مساحة الغرفة م²",q.roomArea],["عرض اللفة م",q.rollWidth],["عدد الشرائط",q.lanes],["الطول الخطي للفة م",q.rollLinearMeters],["طول الفواصل م",q.seamLength],["مساحة شراء اللفة مع الهدر م²",q.rollPurchasedArea],["هدر اللفة %",q.rollWastePercent],["مساحة السجاد المضاف م²",q.rugArea],["عدد قطع السجاد",q.rugPieces],["محيط حواف السجاد م",q.rugPerimeters],["عدد بلاطات الموكيت",q.tilePieces],["عدد عبوات بلاطات الموكيت",q.tileBoxes]];const csv="\\uFEFF"+rows.map(row=>row.map(v=>'"'+String(v??"").replace(/"/g,"'")+'"').join(",")).join("\\r\\n");download("lova-rug-moquette-takeoff.csv",csv,"text/csv;charset=utf-8")}catch(error){setStatus("تعذر تصدير الحصر: "+error.message)}});
 const applyMaterials=btn("تطبيق الخامات",()=>{const floor=interiorModel.data.materials.find(x=>x.kind==="floor"),wall=interiorModel.data.materials.find(x=>x.kind==="wall"),ceiling=interiorModel.data.materials.find(x=>x.kind==="ceiling");try{interiorModel=updateInteriorItem(interiorModel,"materials",floor.id,{color:floorColor.value,pattern:floorPattern.value,repeat:Number(floorRepeat.value)});interiorModel=updateInteriorItem(interiorModel,"materials",wall.id,{color:wallColor.value,pattern:wallPattern.value,repeat:Number(wallRepeat.value)});interiorModel=updateInteriorItem(interiorModel,"materials",ceiling.id,{color:ceilingColor.value,pattern:ceilingPattern.value,repeat:Number(ceilingRepeat.value)});draw();commitEdit()}catch(error){setStatus("تعذر تطبيق الخامات: "+error.message)}});
 const lightPicker=node("select",{"aria-label":"مصدر الإضاءة المحدد"}),lightType=node("select",{"aria-label":"نوع الإضاءة"});[["ambient","إضاءة عامة"],["ceiling","سقفية"],["pendant","معلقة"],["wall","جدارية"],["floor","أرضية"],["spot","موجهة"]].forEach(([v,label])=>lightType.append(node("option",{value:v},label)));
 const lightIntensity=node("input",{type:"number",min:"0",max:"2",step:"0.05",value:"0.7","aria-label":"شدة الإضاءة"}),lightX=node("input",{type:"number",min:"0",step:"0.1","aria-label":"موضع الإضاءة X"}),lightY=node("input",{type:"number",min:"0",step:"0.1","aria-label":"موضع الإضاءة Y"}),lightZ=node("input",{type:"number",min:"0.1",max:"20",step:"0.1","aria-label":"ارتفاع الإضاءة"}),lightColor=node("input",{type:"color",value:"#ffe7a6","aria-label":"لون الإضاءة"});
 const lightControls=node("div",{class:"integrated-editor-controls"});lightControls.append(node("strong",{},"محاكاة توزيع الإضاءة"),lightPicker,lightType,lightIntensity,lightX,lightY,lightZ,lightColor,btn("إضافة مصدر إضاءة",addLight),btn("تطبيق الإضاءة",applyLight),btn("حذف مصدر الإضاءة",removeLight));stage.append(lightControls);
 const targetLux=node("input",{type:"number",min:"50",max:"1500",step:"10",value:"300","aria-label":"شدة الإضاءة المستهدفة باللوكس"});
 const fixtureLumens=node("input",{type:"number",min:"100",max:"100000",step:"100",value:"2400","aria-label":"التدفق الضوئي للمصباح باللومن"});
 const lightingUtilization=node("input",{type:"number",min:"0.01",max:"1",step:"0.01",value:"0.65","aria-label":"معامل الاستفادة"});
 const lightingMaintenance=node("input",{type:"number",min:"0.01",max:"1",step:"0.01",value:"0.8","aria-label":"معامل الصيانة"});
 const lightingPower=node("input",{type:"number",min:"0",max:"5000",step:"1",value:"24","aria-label":"قدرة المصباح بالواط"});
 const lightingPlan=btn("حساب عدد وحدات الإنارة",()=>{try{const q=calculateInteriorLightingPlan(interiorModel,{targetLux:Number(targetLux.value),lumensPerFixture:Number(fixtureLumens.value),utilization:Number(lightingUtilization.value),maintenance:Number(lightingMaintenance.value),powerPerFixture:Number(lightingPower.value)});setStatus("خطة الإضاءة: مساحة "+q.area.toFixed(2)+" م²، المطلوب "+q.requiredFixtures+" وحدة، أضف "+q.additionalFixtures+" وحدة، شدة محققة "+q.achievedLux.toFixed(0)+" لوكس، حمل "+q.totalPowerWatts.toFixed(0)+" واط.")}catch(error){setStatus("تعذر حساب خطة الإضاءة: "+error.message)}});
 const lightingPlanControls=node("div",{class:"integrated-editor-controls"});lightingPlanControls.append(node("strong",{},"حساب وحدات الإضاءة حسب مساحة الغرفة"),targetLux,fixtureLumens,lightingUtilization,lightingMaintenance,lightingPower,lightingPlan);stage.append(lightingPlanControls);
 const savedRates=interiorModel.data.estimates?.rates||{floor:0,wall:0,ceiling:0,rug:0,labor:0},wastePercent=node("input",{type:"number",min:"0",max:"100",step:"0.5",value:String(interiorModel.data.estimates?.wastePercent||0),"aria-label":"نسبة الهدر للمواد بالمئة"}),taxPercent=node("input",{type:"number",min:"0",max:"100",step:"0.5",value:String(interiorModel.data.estimates?.taxPercent||0),"aria-label":"نسبة الضريبة بالمئة"}),currency=node("select",{"aria-label":"عملة التقدير"});[["USD","دولار أمريكي"],["SYP","ليرة سورية"],["GBP","جنيه إسترليني"],["EUR","يورو"]].forEach(([v,label])=>currency.append(node("option",{value:v},label)));currency.value=interiorModel.data.estimates?.currency||"USD";
 const rateInputs={};for(const [key,label] of [["floor","سعر م² الأرضية"],["wall","سعر م² الجدران"],["ceiling","سعر م² السقف"],["rug","سعر م² السجاد"],["labor","أجرة التنفيذ لكل م²"]]){const input=node("input",{type:"number",min:"0",step:"0.01",value:String(savedRates[key]||0),"aria-label":label});rateInputs[key]=input}
 const estimateControls=node("div",{class:"integrated-editor-controls"});estimateControls.append(node("strong",{},"حساب التكلفة التقديرية"),currency,...Object.values(rateInputs),node("span",{},"هدر المواد %"),wastePercent,node("span",{},"الضريبة %"),taxPercent,btn("حفظ الأسعار وحساب التقدير",saveEstimateRates));stage.append(estimateControls);
 toolbar.append(undoButton,redoButton,mode,preset,node("span",{},"عرض م"),roomW,node("span",{},"طول م"),roomL,node("span",{},"ارتفاع م"),roomH,applyRoom,name,color,surfaceFinish,pattern,repeat,patternAngle,borderColor,borderWidth,rugMaterial,edgeStyle,pileHeight,floorColor,floorPattern,floorRepeat,floorInstall,floorTileW,floorTileL,floorJoint,floorOrientation,floorWaste,floorPieces,saveFloorLayout,exportFloorTakeoff,rugRollWidth,rugRollWaste,rugTileWidth,rugTileLength,rugTileWaste,rugTilesPerBox,rugTakeoff,exportRugTakeoff,wallColor,wallPattern,wallRepeat,ceilingColor,ceilingPattern,ceilingRepeat,ceilingShape,ceilingCoveWidth,ceilingDrop,ceilingLevels,ceilingLedLabel,ceilingDetailColor,saveCeilingLayout,applyMaterials,add,kitchenRun,bathroomSet,exp,viewButton,exportIso,json,schedule,clearance);stage.append(toolbar);
 const layout=node("div",{class:"architecture-studio-layout"}),wrap=node("div",{class:"architecture-studio-canvas"});
 const svg=node("svg",{viewBox:"0 0 1000 760",role:"application","aria-label":"مخطط التصميم الداخلي","tabindex":"0"});svg.style.width="100%";svg.style.minHeight="420px";svg.style.background="#fff";svg.style.touchAction="none";wrap.append(svg);
 const isoWrap=node("div",{class:"architecture-studio-canvas"});isoWrap.hidden=true;const isoCeiling=node("input",{type:"checkbox",checked:false,"aria-label":"إظهار السقف الشفاف"});const isoCeilingLabel=node("label",{class:"architecture-field"},"إظهار السقف الشفاف");isoCeilingLabel.append(isoCeiling);isoWrap.append(isoCeilingLabel);const isoSvg=node("svg",{viewBox:"0 0 1000 720",role:"img","aria-label":"معاينة إيزومترية ثلاثية الأبعاد للتصميم الداخلي"});isoSvg.style.width="100%";isoSvg.style.minHeight="420px";isoSvg.style.background="#fff";isoWrap.append(isoSvg);isoCeiling.addEventListener("change",drawIso);
 const inspector=node("aside",{class:"architecture-inspector"});inspector.append(node("strong",{},"خصائص العنصر المحدد"));
 const fields={};for(const [k,label] of [["x","الموضع X (م)"],["y","الموضع Y (م)"],["width","العرض (م)"],["depth","العمق (م)"],["height","الارتفاع (م)"],["rotation","الدوران (درجة)"]]){const row=node("label",{class:"architecture-field"},label),input=node("input",{type:"number",step:"0.1","aria-label":label});fields[k]=input;row.append(input);inspector.append(row)}
 const costInput=node("input",{type:"number",min:"0",step:"0.01",value:"0","aria-label":"تكلفة العنصر"}),costRow=node("label",{class:"architecture-field"},"تكلفة العنصر");costRow.append(costInput);inspector.append(costRow);
 const info=node("p",{class:"integrated-data-summary"},"اختر نوع العنصر ثم أضفه، أو حدّد عنصراً من المخطط.");inspector.append(btn("تطبيق خصائص العنصر",applySelected),btn("تدوير +90°",()=>rotateSelected(90)),btn("تدوير -90°",()=>rotateSelected(-90)),btn("نسخ العنصر",duplicateSelected),btn("حذف العنصر",removeSelected),info);layout.append(wrap,inspector);stage.append(layout);
 const summary=node("div",{class:"integrated-calculator-results"});stage.append(summary);
 let selected=null,drag=null,selectedLight=interiorModel.data.lights[0]?.id||null;const scale=65,margin=40,ns="http://www.w3.org/2000/svg";
 function updateHistoryButtons(){undoButton.disabled=!history.canUndo;redoButton.disabled=!history.canRedo}
 function commitEdit(){history.push(interiorModel);updateHistoryButtons();save()}
 function restoreEdit(snapshot){if(!snapshot)return;interiorModel=snapshot;selected=null;drag=null;draw();updateHistoryButtons();save()}
 function undoEdit(){restoreEdit(history.undo())}
 function redoEdit(){restoreEdit(history.redo())}
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;const q=p.matrixTransform(svg.getScreenCTM().inverse());return{x:(q.x-margin)/scale,y:(q.y-margin)/scale}}
 function find(id){return interiorModel.data.objects.find(x=>x.id===id)||interiorModel.data.rugs.find(x=>x.id===id)}
 function saveEstimateRates(){try{interiorModel=updateInteriorEstimateRates(interiorModel,{currency:currency.value,rates:Object.fromEntries(Object.entries(rateInputs).map(([key,input])=>[key,Number(input.value)])),wastePercent:Number(wastePercent.value),taxPercent:Number(taxPercent.value)});draw();commitEdit();setStatus("تم حفظ الأسعار والهدر والضريبة وحساب التكلفة.")}catch(error){setStatus("تعذر حفظ أسعار التقدير: "+error.message)}}
 function refreshLightPicker(){lightPicker.replaceChildren();for(const light of interiorModel.data.lights){const option=node("option",{value:light.id},light.name||light.id);lightPicker.append(option)}if(selectedLight&&interiorModel.data.lights.some(x=>x.id===selectedLight))lightPicker.value=selectedLight;else selectedLight=interiorModel.data.lights[0]?.id||null}
 function loadLight(){const light=interiorModel.data.lights.find(x=>x.id===selectedLight);if(!light)return;lightType.value=light.type;lightIntensity.value=light.intensity;lightX.value=light.x;lightY.value=light.y;lightZ.value=light.z;lightColor.value=light.color||"#ffe7a6"}
 function addLight(){let id="light-"+(interiorModel.data.lights.length+1);while(interiorModel.data.lights.some(x=>x.id===id))id+="-new";try{interiorModel=addInteriorLight(interiorModel,{id,type:"ceiling",name:"إضاءة جديدة",x:interiorModel.data.room.width/2,y:interiorModel.data.room.length/2,z:interiorModel.data.room.wallHeight,intensity:.7,color:"#ffe7a6"});selectedLight=id;refreshLightPicker();loadLight();draw();commitEdit();setStatus("تمت إضافة مصدر إضاءة قابل للتعديل.")}catch(error){setStatus(error.message)}}
 function applyLight(){if(!selectedLight){setStatus("أضف مصدر إضاءة أولاً.");return}try{interiorModel=updateInteriorItem(interiorModel,"lights",selectedLight,{type:lightType.value,intensity:Number(lightIntensity.value),x:Number(lightX.value),y:Number(lightY.value),z:Number(lightZ.value),color:lightColor.value});draw();commitEdit();setStatus("تم تحديث توزيع الإضاءة.")}catch(error){setStatus("تعذر تطبيق الإضاءة: "+error.message)}}
 function removeLight(){if(!selectedLight)return;interiorModel.data.lights=interiorModel.data.lights.filter(x=>x.id!==selectedLight);interiorModel.revision++;selectedLight=interiorModel.data.lights[0]?.id||null;refreshLightPicker();loadLight();draw();commitEdit();setStatus("تم حذف مصدر الإضاءة المحدد.")}
 function drawIso(){const scene=buildInteriorIsometricScene(interiorModel,{showCeiling:isoCeiling.checked});isoSvg.replaceChildren();const title=document.createElementNS(ns,"text");title.setAttribute("x","28");title.setAttribute("y","34");title.setAttribute("font-size","18");title.setAttribute("fill","#53613c");title.textContent="معاينة إيزومترية تخطيطية · "+scene.room.width+" × "+scene.room.length+" م · ارتفاع "+scene.room.height+" م";isoSvg.append(title);for(const face of scene.faces){const polygon=document.createElementNS(ns,"polygon");polygon.setAttribute("points",face.points.map(p=>p.x+","+p.y).join(" "));polygon.setAttribute("fill",face.fill);polygon.setAttribute("fill-opacity",face.kind==="ceiling"?.2:face.kind==="wall"?.72:face.kind==="rug"?.9:.94);polygon.setAttribute("stroke","#59634a");polygon.setAttribute("stroke-width",face.kind==="floor"?"2":"1.5");polygon.dataset.interiorId=face.id;isoSvg.append(polygon)}}
 function toggleView(){const showIso=isoWrap.hidden;isoWrap.hidden=!showIso;wrap.hidden=showIso;viewButton.textContent=showIso?"عرض المخطط":"عرض ثلاثي الأبعاد";if(showIso)drawIso()}
 lightPicker.addEventListener("change",()=>{selectedLight=lightPicker.value;loadLight()});
 function draw(){
  svg.replaceChildren();const w=interiorModel.data.room.width*scale,l=interiorModel.data.room.length*scale;
  const bg=document.createElementNS(ns,"rect");bg.setAttribute("x",margin);bg.setAttribute("y",margin);bg.setAttribute("width",w);bg.setAttribute("height",l);const floorMaterial=interiorModel.data.materials.find(x=>x.kind==="floor")||{},floorPatternId="interior-floor-pattern",floorPatternDef=document.createElementNS(ns,"pattern"),repeat=Math.min(20,Math.max(.25,Number(floorMaterial.repeat)||1)),floorLayout=floorMaterial.layout||{},tile=Math.min(240,Math.max(12,Math.sqrt((floorLayout.tileWidth||.6)*(floorLayout.tileLength||.6))*scale));floorPatternDef.setAttribute("id",floorPatternId);floorPatternDef.setAttribute("patternUnits","userSpaceOnUse");floorPatternDef.setAttribute("patternTransform",`rotate(${(Number(floorLayout.orientation)||0)+(floorLayout.installation==="diagonal"?45:0)} ${tile/2} ${tile/2})`);floorPatternDef.setAttribute("width",tile);floorPatternDef.setAttribute("height",tile);const baseTile=document.createElementNS(ns,"rect");baseTile.setAttribute("width",tile);baseTile.setAttribute("height",tile);baseTile.setAttribute("fill",floorMaterial.color||"#d8c8ad");floorPatternDef.append(baseTile);const floorInk="#8c806e";if(floorLayout.installation==="herringbone"||floorMaterial.pattern==="herringbone"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 0H${tile} M0 0V${tile}`);lines.setAttribute("stroke",floorInk);lines.setAttribute("stroke-width","1.5");lines.setAttribute("fill","none");floorPatternDef.append(lines)}else if(floorMaterial.pattern==="wood"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 ${tile/2}H${tile} M${tile/2} 0V${tile/2} M${tile/4} ${tile/2}V${tile}`);lines.setAttribute("stroke",floorInk);lines.setAttribute("stroke-opacity",".55");lines.setAttribute("stroke-width","1");lines.setAttribute("fill","none");floorPatternDef.append(lines)}else if(floorMaterial.pattern==="herringbone"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 0L${tile/2} ${tile/2}L0 ${tile} M${tile/2} 0L${tile} ${tile/2}L${tile/2} ${tile}`);lines.setAttribute("stroke",floorInk);lines.setAttribute("stroke-width","1.5");lines.setAttribute("fill","none");floorPatternDef.append(lines)}else if(floorMaterial.pattern==="terrazzo"){for(const [cx,cy,r] of [[.2,.25,.035],[.7,.3,.05],[.45,.75,.03],[.85,.85,.025]]){const chip=document.createElementNS(ns,"circle");chip.setAttribute("cx",tile*cx);chip.setAttribute("cy",tile*cy);chip.setAttribute("r",tile*r);chip.setAttribute("fill",floorInk);chip.setAttribute("fill-opacity",".45");floorPatternDef.append(chip)}}const wallMaterial=interiorModel.data.materials.find(x=>x.kind==="wall")||{},wallPatternId="interior-wall-pattern",wallPatternDef=document.createElementNS(ns,"pattern"),wallTile=Math.min(240,Math.max(12,120/Math.min(20,Math.max(.25,Number(wallMaterial.repeat)||1))));wallPatternDef.setAttribute("id",wallPatternId);wallPatternDef.setAttribute("patternUnits","userSpaceOnUse");wallPatternDef.setAttribute("width",wallTile);wallPatternDef.setAttribute("height",wallTile);const wallBase=document.createElementNS(ns,"rect");wallBase.setAttribute("width",wallTile);wallBase.setAttribute("height",wallTile);wallBase.setAttribute("fill",wallMaterial.color||"#eee9df");wallPatternDef.append(wallBase);const wallInk="#8a8174";if(wallMaterial.pattern==="tiles"||wallMaterial.pattern==="wallpaper"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 0H${wallTile} M0 0V${wallTile}`);lines.setAttribute("stroke",wallInk);lines.setAttribute("stroke-width","1.5");lines.setAttribute("fill","none");wallPatternDef.append(lines)}else if(wallMaterial.pattern==="wood"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 ${wallTile/3}H${wallTile} M0 ${wallTile*2/3}H${wallTile} M${wallTile/2} 0V${wallTile/3}`);lines.setAttribute("stroke",wallInk);lines.setAttribute("stroke-width","1");lines.setAttribute("fill","none");wallPatternDef.append(lines)}else if(wallMaterial.pattern==="stone"){const lines=document.createElementNS(ns,"path");lines.setAttribute("d",`M0 ${wallTile/2}H${wallTile} M${wallTile/2} 0V${wallTile/2} M${wallTile/3} ${wallTile/2}V${wallTile}`);lines.setAttribute("stroke",wallInk);lines.setAttribute("stroke-width","1.5");lines.setAttribute("fill","none");wallPatternDef.append(lines)}const defs=document.createElementNS(ns,"defs");defs.append(floorPatternDef,wallPatternDef);svg.append(defs);bg.setAttribute("fill",`url(#${floorPatternId})`);bg.setAttribute("stroke",`url(#${wallPatternId})`);bg.setAttribute("stroke-width","8");svg.append(bg);
  for(let x=0;x<=interiorModel.data.room.width;x+=.5){const p=document.createElementNS(ns,"path");p.setAttribute("d",`M${margin+x*scale} ${margin}V${margin+l}`);p.setAttribute("stroke","#687747");p.setAttribute("stroke-opacity",".16");svg.append(p)}
  for(let y=0;y<=interiorModel.data.room.length;y+=.5){const p=document.createElementNS(ns,"path");p.setAttribute("d",`M${margin} ${margin+y*scale}H${margin+w}`);p.setAttribute("stroke","#687747");p.setAttribute("stroke-opacity",".16");svg.append(p)}
  for(const light of interiorModel.data.lights){const id="interior-light-"+String(light.id).replace(/[^a-zA-Z0-9_-]/g,""),gradient=document.createElementNS(ns,"radialGradient");gradient.setAttribute("id",id);const center=document.createElementNS(ns,"stop");center.setAttribute("offset","0%");center.setAttribute("stop-color",light.color||"#ffe7a6");center.setAttribute("stop-opacity",String(Math.min(.65,Number(light.intensity||0)*.32)));const edge=document.createElementNS(ns,"stop");edge.setAttribute("offset","100%");edge.setAttribute("stop-color",light.color||"#ffe7a6");edge.setAttribute("stop-opacity","0");gradient.append(center,edge);defs.append(gradient);const pool=document.createElementNS(ns,"circle");pool.setAttribute("cx",margin+light.x*scale);pool.setAttribute("cy",margin+light.y*scale);pool.setAttribute("r",Math.max(8,Number(light.intensity||0)*scale*1.8));pool.setAttribute("fill",`url(#${id})`);pool.setAttribute("pointer-events","none");svg.append(pool);const marker=document.createElementNS(ns,"circle");marker.setAttribute("cx",margin+light.x*scale);marker.setAttribute("cy",margin+light.y*scale);marker.setAttribute("r","4");marker.setAttribute("fill",light.color||"#ffe7a6");marker.setAttribute("stroke","#6d5943");marker.setAttribute("stroke-width","1");marker.setAttribute("pointer-events","none");svg.append(marker)}
  const title=document.createElementNS(ns,"text");title.setAttribute("x",margin);title.setAttribute("y",22);title.setAttribute("font-size","16");title.textContent=`الغرفة ${interiorModel.data.room.width} × ${interiorModel.data.room.length} م`;svg.append(title);
  const rugDefs=document.createElementNS(ns,"defs");svg.append(rugDefs);
  for(const [rugIndex,rug] of interiorModel.data.rugs.entries()){
   const patternId="interior-rug-"+String(rug.id||rugIndex).replace(/[^a-zA-Z0-9_-]/g,"")+"-"+rugIndex,repeat=Math.min(8,Math.max(.2,Number(rug.repeat)||1)),tileSize=Math.min(180,Math.max(6,36/repeat)),pattern=document.createElementNS(ns,"pattern");
   pattern.setAttribute("id",patternId);pattern.setAttribute("patternUnits","userSpaceOnUse");pattern.setAttribute("width",tileSize);pattern.setAttribute("height",tileSize);pattern.setAttribute("patternTransform","rotate("+Number(rug.patternAngle||0)+" "+(tileSize/2)+" "+(tileSize/2)+")");
   const base=document.createElementNS(ns,"rect");base.setAttribute("width",tileSize);base.setAttribute("height",tileSize);base.setAttribute("fill",rug.color||"#b8a58d");pattern.append(base);
   const motif=document.createElementNS(ns,rug.pattern==="dots"?"circle":"path"),ink=rug.borderColor||"#6d5943";
   if(rug.pattern==="stripes"){motif.setAttribute("d","M "+(tileSize*.33)+" 0 V "+tileSize+" M "+(tileSize*.72)+" 0 V "+tileSize);motif.setAttribute("fill","none");}
   else if(rug.pattern==="grid"){motif.setAttribute("d","M 0 0 H "+tileSize+" M 0 0 V "+tileSize);motif.setAttribute("fill","none");}
   else if(rug.pattern==="dots"){motif.setAttribute("cx",tileSize/2);motif.setAttribute("cy",tileSize/2);motif.setAttribute("r",Math.max(1,tileSize*.09));motif.setAttribute("fill",ink);}
   else if(rug.pattern==="geometric"){motif.setAttribute("d","M 0 "+(tileSize/2)+" L "+(tileSize/2)+" 0 L "+tileSize+" "+(tileSize/2)+" L "+(tileSize/2)+" "+tileSize+" Z");motif.setAttribute("fill","none");}else if(rug.pattern==="woven"||rug.pattern==="sisal"){motif.setAttribute("d","M0 "+(tileSize*.25)+"H"+tileSize+" M0 "+(tileSize*.75)+"H"+tileSize+" M"+(tileSize*.25)+" 0V"+tileSize+" M"+(tileSize*.75)+" 0V"+tileSize);motif.setAttribute("fill","none");}else if(rug.pattern==="plush"){motif.setAttribute("d","M"+(tileSize*.25)+" "+(tileSize*.25)+"h.1 M"+(tileSize*.75)+" "+(tileSize*.25)+"h.1 M"+(tileSize*.25)+" "+(tileSize*.75)+"h.1 M"+(tileSize*.75)+" "+(tileSize*.75)+"h.1");motif.setAttribute("fill","none");}else if(rug.pattern==="carpet-tile"){motif.setAttribute("d","M0 0H"+tileSize+"V"+tileSize+"H0Z");motif.setAttribute("fill","none");}else if(rug.pattern==="persian"){motif.setAttribute("d","M"+(tileSize/2)+" 0L"+tileSize/2+" "+tileSize/2+"L"+(tileSize/2)+" "+tileSize+"L0 "+tileSize/2+"Z M"+(tileSize*.38)+" "+(tileSize/2)+"a"+(tileSize*.12)+" "+(tileSize*.12)+" 0 1 0 "+(tileSize*.24)+" 0a"+(tileSize*.12)+" "+(tileSize*.12)+" 0 1 0 "+(-tileSize*.24)+" 0");motif.setAttribute("fill","none");}if(rug.pattern!=="solid"){motif.setAttribute("stroke",ink);motif.setAttribute("stroke-width",Math.max(.8,tileSize*.045));pattern.append(motif)}
   rugDefs.append(pattern);
   const g=document.createElementNS(ns,"g");g.dataset.interiorId=rug.id;g.setAttribute("transform",`rotate(${Number(rug.rotation)||0} ${margin+(rug.x+rug.width/2)*scale} ${margin+(rug.y+rug.depth/2)*scale})`);const r=document.createElementNS(ns,"rect");
   r.setAttribute("x",margin+rug.x*scale);r.setAttribute("y",margin+rug.y*scale);r.setAttribute("width",rug.width*scale);r.setAttribute("height",rug.depth*scale);r.setAttribute("rx","5");r.setAttribute("fill","url(#"+patternId+")");r.setAttribute("fill-opacity",".95");const edgeStyle=rug.edgeStyle||"bound";r.setAttribute("stroke",edgeStyle==="none"?"none":selected===rug.id?"#e98235":rug.borderColor||"#6d5943");r.setAttribute("stroke-width",selected===rug.id?"5":Math.max(1,(rug.borderWidth||.05)*24));if(edgeStyle==="serged")r.setAttribute("stroke-dasharray","3 2");if(edgeStyle==="fringe"){r.setAttribute("stroke-dasharray","1 2");r.setAttribute("stroke-linecap","round")}g.append(r);
   const t=document.createElementNS(ns,"text");t.setAttribute("x",margin+rug.x*scale+6);t.setAttribute("y",margin+rug.y*scale+18);t.setAttribute("font-size","12");t.textContent=rug.name+" · "+(rug.material||"wool")+" · "+rug.pattern+" × "+rug.repeat+" · "+(rug.edgeStyle||"bound");g.append(t);svg.append(g);
  }
  for(const obj of interiorModel.data.objects){const g=document.createElementNS(ns,"g");g.dataset.interiorId=obj.id;g.setAttribute("transform",`rotate(${obj.rotation||0} ${margin+(obj.x+obj.width/2)*scale} ${margin+(obj.y+obj.depth/2)*scale})`);const r=document.createElementNS(ns,"rect");r.setAttribute("x",margin+obj.x*scale);r.setAttribute("y",margin+obj.y*scale);r.setAttribute("width",obj.width*scale);r.setAttribute("height",obj.depth*scale);r.setAttribute("rx","7");r.setAttribute("fill",obj.properties?.color||(obj.type==="furniture"?"#687747":obj.type==="fixture"?"#9db9c7":"#e98235"));r.setAttribute("fill-opacity",".82");r.setAttribute("stroke",selected===obj.id?"#e98235":"#53613c");r.setAttribute("stroke-width",selected===obj.id?"5":"2");g.append(r);const t=document.createElementNS(ns,"text");t.setAttribute("x",margin+obj.x*scale+5);t.setAttribute("y",margin+obj.y*scale+18);t.setAttribute("font-size","12");t.textContent=obj.name;g.append(t);svg.append(g)}
  const a=calculateInteriorAreas(interiorModel),estimate=calculateInteriorEstimate(interiorModel),floorTakeoff=calculateInteriorFlooringTakeoff(interiorModel),rugQuantities=calculateInteriorRugTakeoff(interiorModel);summary.replaceChildren();[["مساحة الأرضية",a.floorArea.toFixed(2)+" م²"],["قطع الأرضية المطلوبة مع الهدر",String(floorTakeoff.pieces)],["عدد عبوات الأرضية",String(floorTakeoff.boxes)],["طول فواصل الجص التقديري",floorTakeoff.estimatedGroutJointLength.toFixed(2)+" م"],["طريقة تركيب الأرضية",floorTakeoff.installation],["مساحة السجاد",a.rugArea.toFixed(2)+" م²"],["عدد قطع السجاد",String(rugQuantities.rugPieces)],["محيط حواف السجاد",rugQuantities.rugPerimeters.toFixed(2)+" م"],["شرائط الموكيت المطلوبة",String(rugQuantities.lanes)],["الطول الخطي للموكيت",rugQuantities.rollLinearMeters.toFixed(2)+" م"],["بلاطات الموكيت مع الهدر",String(rugQuantities.tilePieces)],["عبوات بلاطات الموكيت",String(rugQuantities.tileBoxes)],["إشغال الأثاث",a.furnitureFootprint.toFixed(2)+" م²"],["المساحة الحرة التقديرية",a.freeAreaEstimate.toFixed(2)+" م²"],["مصادر الإضاءة",String(interiorModel.data.lights.length)],["مساحة الجدران الإجمالية",a.wallArea.toFixed(2)+" م²"],["مساحة السقف",a.ceilingArea.toFixed(2)+" م²"],["تكلفة الأرضية",estimate.breakdown.floor.toFixed(2)+" "+estimate.currency],["تكلفة الجدران",estimate.breakdown.walls.toFixed(2)+" "+estimate.currency],["تكلفة السقف",estimate.breakdown.ceiling.toFixed(2)+" "+estimate.currency],["تكلفة السجاد",estimate.breakdown.rugs.toFixed(2)+" "+estimate.currency],["تكلفة العناصر",estimate.breakdown.objects.toFixed(2)+" "+estimate.currency],["أجور التنفيذ",estimate.breakdown.labor.toFixed(2)+" "+estimate.currency],["هدر المواد ("+(interiorModel.data.estimates?.wastePercent||0)+"%)",estimate.breakdown.waste.toFixed(2)+" "+estimate.currency],["المجموع قبل الضريبة",estimate.breakdown.subtotal.toFixed(2)+" "+estimate.currency],["الضريبة ("+(interiorModel.data.estimates?.taxPercent||0)+"%)",estimate.breakdown.tax.toFixed(2)+" "+estimate.currency],["التكلفة الإجمالية التقديرية",estimate.total.toFixed(2)+" "+estimate.currency]].forEach(([k,v])=>{const el=node("div",{class:"integrated-calculator-result"});el.append(node("span",{},k),node("strong",{},v));summary.append(el)});
  info.textContent="أثاث وتجهيزات وديكور: "+interiorModel.data.objects.length+" • سجاد وموكيت: "+interiorModel.data.rugs.length+" • مصادر الإضاءة: "+interiorModel.data.lights.length+" • "+(validateInteriorModel(interiorModel).valid?"البيانات سليمة":"تحقق من البيانات");
  if(!isoWrap.hidden)drawIso();
 }
 function findOpenPlacement(width,depth){const room=interiorModel.data.room,step=.25;for(let y=0;y<=room.length-depth+1e-9;y+=step){for(let x=0;x<=room.width-width+1e-9;x+=step){const candidate={x,y,width,depth,rotation:0};if(!interiorItemFitsRoom(candidate,room))continue;const overlaps=interiorModel.data.objects.some(item=>x<item.x+item.width-1e-6&&x+width>item.x+1e-6&&y<item.y+item.depth-1e-6&&y+depth>item.y+1e-6);if(!overlaps)return{x,y,width,depth}}}return null}
 function addKitchenRun(){
  try{
   const startX=0,wallY=0;
   const next=addInteriorKitchenRun(interiorModel,{startX,wallY,depth:.6});
   const added=next.data.objects.slice(interiorModel.data.objects.length);
   interiorModel=next;selected=added[0]?.id||null;draw();if(selected)load();commitEdit();
   setStatus("تم إنشاء مطبخ خطي من "+added.length+" وحدات متجاورة على الجدار العلوي. يمكنك تحديد كل وحدة وتعديل مقاساتها وتشطيبها.");
  }catch(error){setStatus("تعذر إنشاء المطبخ: "+error.message)}
 }
 function addBathroomSet(){
  try{
   const next=addInteriorBathroomSet(interiorModel);
   const added=next.data.objects.slice(interiorModel.data.objects.length);
   interiorModel=next;selected=added[0]?.id||null;draw();if(selected)load();commitEdit();
   setStatus("تم إنشاء توزيع حمام بأربع تجهيزات مستقلة: مغسلة ومرحاض ودش وغسالة. يمكن تحديد كل عنصر وتعديل موضعه ومقاساته وتشطيبه.");
  }catch(error){setStatus("تعذر إنشاء توزيع الحمام: "+error.message)}
 }
 function addDefault(){let type=mode.value;if(type==="select"){setStatus("اختر نوع العنصر أولاً.");return}const chosen=preset.options[preset.selectedIndex],v=preset.value,defs={sofa:["أريكة",2,.9,"furniture"],sectional:["كنبة زاوية",2.4,1.8,"furniture"],armchair:["كرسي استرخاء",.9,.9,"furniture"],bed:["سرير",2,1.6,"furniture"],"single-bed":["سرير مفرد",1,2,"furniture"],wardrobe:["خزانة ملابس",1.8,.6,"furniture"],dresser:["خزانة أدراج",1.1,.5,"furniture"],nightstand:["كومودينو",.5,.45,"furniture"],table:["طاولة طعام",1.5,.9,"furniture"],"coffee-table":["طاولة وسط",1,.6,"furniture"],desk:["مكتب عمل",1.2,.65,"furniture"],chair:["كرسي",.6,.6,"furniture"],"office-chair":["كرسي مكتب",.65,.65,"furniture"],bookcase:["مكتبة كتب",1.2,.35,"furniture"],"tv-unit":["وحدة تلفاز",1.6,.4,"furniture"],cabinet:["خزانة مطبخ",1.2,.55,"furniture"],"base-cabinet":["خزانة سفلية للمطبخ",.9,.6,"furniture"],"wall-cabinet":["خزانة علوية للمطبخ",.9,.35,"furniture"],"tall-pantry":["خزانة مؤن طويلة",.7,.65,"furniture"],"kitchen-island":["جزيرة مطبخ",1.8,.9,"furniture"],countertop:["سطح عمل",1.2,.62,"furniture"],"breakfast-stool":["مقعد بار",.42,.42,"furniture"],"bathroom-vanity":["خزانة مغسلة حمام",.9,.5,"furniture"],"bathroom-wall-cabinet":["خزانة حمام معلقة",.65,.25,"furniture"],fridge:["ثلاجة",.75,.75,"fixture"],dishwasher:["غسالة صحون",.6,.6,"fixture"],cooktop:["موقد طبخ",.6,.55,"fixture"],"range-hood":["شفاط مطبخ",.9,.4,"fixture"],microwave:["ميكروويف",.5,.4,"fixture"],bidet:["بيديه",.6,.9,"fixture"],"shower-screen":["حاجز دش زجاجي",.9,.06,"fixture"],"towel-warmer":["مجفف مناشف جداري",.55,.12,"fixture"],"laundry-sink":["حوض غسيل",.65,.55,"fixture"],oven:["فرن",.6,.6,"fixture"],"washing-machine":["غسالة",.65,.65,"fixture"],sink:["مغسلة",.7,.55,"fixture"],toilet:["مرحاض",.7,1,"fixture"],shower:["دش",1,1,"fixture"],bathtub:["حوض استحمام",1.7,.75,"fixture"],mirror:["مرآة",.8,.08,"decoration"],plant:["نبتة",.5,.5,"decoration"],lamp:["مصباح",.35,.35,"decoration"],"floor-lamp":["مصباح أرضي",.35,.35,"decoration"],rug:["سجادة",1.6,2,"rug"],carpet:["سجادة",3,4,"rug"],moquette:["موكيت",4,5,"rug"],"sisal-rug":["سجادة سيزال",2,3,"rug"]};const d=defs[v]||["عنصر",1,.8,type];if(type==="furniture"||type==="fixture"||type==="decoration")type=d[3];const p=type==="rug"?{x:Math.max(0,(interiorModel.data.room.width-d[1])/2),y:Math.max(0,(interiorModel.data.room.length-d[2])/2),width:d[1],depth:d[2]}:findOpenPlacement(d[1],d[2]);if(!p){setStatus("لا توجد مساحة فارغة كافية لهذا العنصر. غيّر المقاس أو حرّك بعض العناصر أولاً.");return}try{if(type==="rug")interiorModel=addInteriorRug(interiorModel,{name:name.value.trim()||d[0],...p,color:color.value,pattern:pattern.value,repeat:Number(repeat.value)||1,patternAngle:Number(patternAngle.value)||0,borderColor:borderColor.value,borderWidth:Number(borderWidth.value)||0.05,material:rugMaterial.value,edgeStyle:edgeStyle.value,pileHeight:Number(pileHeight.value)||0.5});else interiorModel=addInteriorObject(interiorModel,{type,name:name.value.trim()||d[0],...p,properties:{color:color.value,finish:surfaceFinish.value}});selected=(type==="rug"?interiorModel.data.rugs:interiorModel.data.objects).at(-1).id;draw();load();commitEdit()}catch(e){setStatus(e.message)}}
 function load(){const item=find(selected);if(!item)return;for(const k of Object.keys(fields))fields[k].value=item[k]??0;name.value=item.name||"";color.value=item.color||item.properties?.color||"#687747";surfaceFinish.value=item.properties?.finish||"paint";pattern.value=item.pattern||"solid";repeat.value=item.repeat||1;patternAngle.value=item.patternAngle??0;borderColor.value=item.borderColor||"#6d5943";borderWidth.value=item.borderWidth??.05;rugMaterial.value=item.material||"wool";edgeStyle.value=item.edgeStyle||"bound";pileHeight.value=item.pileHeight??.5;costInput.value=item.properties?.cost??item.cost??0}
 function applySelected(){const item=find(selected);if(!item){setStatus("حدد عنصراً أولاً.");return}const patch={};for(const k of ["x","y","width","depth"])patch[k]=Number(fields[k].value);patch.rotation=Number(fields.rotation.value)||0;const rugs=interiorModel.data.rugs.some(x=>x.id===selected);if(rugs){patch.name=name.value.trim()||"سجادة";patch.color=color.value;patch.pattern=pattern.value;patch.repeat=Number(repeat.value)||1;patch.patternAngle=Number(patternAngle.value)||0;patch.borderColor=borderColor.value;patch.borderWidth=Math.max(0,Number(borderWidth.value)||0);patch.material=rugMaterial.value;patch.edgeStyle=edgeStyle.value;patch.pileHeight=Number(pileHeight.value)}else{patch.name=name.value.trim()||item.name;patch.height=Number(fields.height.value)||item.height;patch.properties={...(item.properties||{}),color:color.value,finish:surfaceFinish.value,cost:Math.max(0,Number(costInput.value)||0)}}try{interiorModel=updateInteriorItem(interiorModel,rugs?"rugs":"objects",selected,patch);draw();load();commitEdit()}catch(e){setStatus(e.message)}}
 function rotateSelected(delta){const item=find(selected);if(!item){setStatus("حدد عنصراً أولاً.");return}const rugs=interiorModel.data.rugs.some(x=>x.id===selected),rotation=((Number(item.rotation)||0)+delta+360)%360;try{interiorModel=updateInteriorItem(interiorModel,rugs?"rugs":"objects",selected,{rotation});draw();load();commitEdit();setStatus("تم تدوير العنصر "+rotation+"°")}catch(error){setStatus("تعذر التدوير لأن أبعاد العنصر ستتجاوز حدود الغرفة.")}}
 function duplicateSelected(){const item=find(selected);if(!item){setStatus("حدد عنصراً أولاً.");return}const rugs=interiorModel.data.rugs.some(x=>x.id===selected),collection=rugs?interiorModel.data.rugs:interiorModel.data.objects;let suffix=1,id;do{id=item.id+"-copy-"+suffix++;}while(collection.some(entry=>entry.id===id));const copy={...item,id,name:(item.name||"عنصر")+" - نسخة",x:item.x+.2,y:item.y+.2};try{interiorModel=rugs?addInteriorRug(interiorModel,copy):addInteriorObject(interiorModel,copy);selected=id;draw();load();commitEdit();setStatus("تم إنشاء نسخة قابلة للتحرير.")}catch(error){setStatus("تعذر النسخ: "+error.message)}}
 function removeSelected(){if(!selected){setStatus("حدد عنصراً أولاً.");return}const rugs=interiorModel.data.rugs.some(x=>x.id===selected);interiorModel.data[rugs?"rugs":"objects"]=interiorModel.data[rugs?"rugs":"objects"].filter(x=>x.id!==selected);interiorModel.revision++;selected=null;draw();commitEdit()}
 svg.addEventListener("pointerdown",ev=>{const g=ev.target.closest("[data-interior-id]");if(!g){selected=null;draw();return}selected=g.dataset.interiorId;load();if(mode.value==="select"){const p=point(ev),item=find(selected);drag={id:selected,start:p,origin:{x:item.x,y:item.y}};svg.setPointerCapture(ev.pointerId)}draw()});
 svg.addEventListener("pointermove",ev=>{if(!drag)return;const p=point(ev),item=find(drag.id);if(!item)return;const angle=(item.rotation||0)*Math.PI/180,c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle)),halfX=(c*item.width+s*item.depth)/2,halfY=(s*item.width+c*item.depth)/2;item.x=Math.max(halfX-item.width/2,Math.min(interiorModel.data.room.width-halfX-item.width/2,drag.origin.x+p.x-drag.start.x));item.y=Math.max(halfY-item.depth/2,Math.min(interiorModel.data.room.length-halfY-item.depth/2,drag.origin.y+p.y-drag.start.y));draw()});
 svg.addEventListener("pointerup",()=>{if(drag){drag=null;interiorModel.revision++;commitEdit();load()}});
 svg.addEventListener("keydown",event=>{if(!selected)return;const key=event.key.toLowerCase();if(key==="delete"||key==="backspace"){event.preventDefault();removeSelected();return}if((event.ctrlKey||event.metaKey)&&key==="d"){event.preventDefault();const item=find(selected);if(!item)return;const rugs=interiorModel.data.rugs.some(x=>x.id===selected),suffix=(rugs?interiorModel.data.rugs:interiorModel.data.objects).length+1,copy={...item,id:item.id+"-copy-"+suffix,name:(item.name||"عنصر")+" - نسخة",x:item.x+.2,y:item.y+.2};try{interiorModel=rugs?addInteriorRug(interiorModel,copy):addInteriorObject(interiorModel,copy);selected=copy.id;draw();load();commitEdit()}catch(error){setStatus("تعذر نسخ العنصر: "+error.message)}return}if(["arrowup","arrowdown","arrowleft","arrowright"].includes(key)){event.preventDefault();const item=find(selected),step=event.shiftKey?.25:.05,patch={x:item.x+(key==="arrowleft"?-step:key==="arrowright"?step:0),y:item.y+(key==="arrowup"?-step:key==="arrowdown"?step:0)};try{interiorModel=updateInteriorItem(interiorModel,interiorModel.data.rugs.some(x=>x.id===selected)?"rugs":"objects",selected,patch);draw();load();commitEdit()}catch(error){setStatus("لا يمكن تحريك العنصر خارج حدود الغرفة.")}}});
 updateHistoryButtons();refreshLightPicker();loadLight();draw();
}

function showCad(){
 const s=saved("cad"),items=Array.isArray(s.items)?s.items:[];header("استوديو الرسم الهندسي CAD","ارسم مخططات ثنائية الأبعاد على مساحة قياسها 1200 × 760 وحدة. اختر أداة ثم اسحب على اللوحة. هذا محرر SVG ثنائي الأبعاد وليس بديلاً عن أنظمة BIM أو CAD الاحترافية.");
 const bar=node("div",{class:"integrated-editor-controls"}),tool=node("select",{id:"cadTool","aria-label":"أداة الرسم"});[["select","تحديد وتحريك"],["line","خط"],["rect","مستطيل"],["circle","دائرة"],["text","نص"]].forEach(([v,t])=>tool.append(node("option",{value:v},t)));tool.value=s.tool||"select";
 const color=node("input",{id:"cadColor",type:"color",value:s.color||"#687747"}),width=node("input",{id:"cadWidth",type:"number",min:"1",max:"20",value:s.width||"2","aria-label":"سماكة الخط"});width.style.width="76px";
 bar.append(tool,color,width,btn("تطبيق التغيير",applyStyle),btn("نسخ المحدد",duplicateSelected),btn("حذف المحدد",removeSelected),btn("مسح الرسم",clearDrawing),btn("تصدير SVG",exportSvg),btn("تصدير PNG",exportPng));stage.append(bar);
 const wrap=node("div",{class:"integrated-cad-wrap"}),svg=node("svg",{id:"cadCanvas",viewBox:"0 0 1200 760",role:"img","aria-label":"لوحة الرسم الهندسي"});svg.style.width="100%";svg.style.minHeight="420px";svg.style.background="#fff";svg.style.touchAction="none";
 svg.innerHTML='<defs><pattern id="cadGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e8e8e2" stroke-width="1"/></pattern></defs><rect width="1200" height="760" fill="url(#cadGrid)" data-cad-grid="1"/>';
 items.forEach(markup=>{const t=document.createElementNS("http://www.w3.org/2000/svg","g");const parser=new DOMParser().parseFromString(markup,"image/svg+xml").documentElement;if(parser&&parser.nodeName!=="parsererror"){const el=document.importNode(parser,true);el.dataset.cadItem="1";svg.append(el)}});wrap.append(svg);stage.append(wrap);
 const statusLine=node("p",{class:"integrated-data-summary"},"حدد أداة ثم ارسم بالسحب. استخدم وضع التحديد لتحريك العناصر.");stage.append(statusLine);
 let drawing=null,drawingStart=null,selected=null,drag=null;
 function point(ev){const p=svg.createSVGPoint();p.x=ev.clientX;p.y=ev.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function attrs(el){el.setAttribute("fill",el.tagName==="text"?color.value:"none");el.setAttribute("stroke",el.tagName==="text"?"none":color.value);el.setAttribute("stroke-width",width.value);el.setAttribute("vector-effect","non-scaling-stroke");el.dataset.cadItem="1"}
 function choose(el){if(selected)selected.removeAttribute("stroke-dasharray");selected=el;if(selected)selected.setAttribute("stroke-dasharray","7 5");statusLine.textContent=selected?"تم تحديد عنصر. يمكنك تحريكه أو حذفه.":"لم يتم تحديد عنصر."}
 function createShape(p){let el;if(tool.value==="line"){el=document.createElementNS("http://www.w3.org/2000/svg","line");el.setAttribute("x1",p.x);el.setAttribute("y1",p.y);el.setAttribute("x2",p.x);el.setAttribute("y2",p.y)}else if(tool.value==="rect"){el=document.createElementNS("http://www.w3.org/2000/svg","rect");el.setAttribute("x",p.x);el.setAttribute("y",p.y);el.setAttribute("width",0);el.setAttribute("height",0)}else if(tool.value==="circle"){el=document.createElementNS("http://www.w3.org/2000/svg","circle");el.setAttribute("cx",p.x);el.setAttribute("cy",p.y);el.setAttribute("r",0)}else if(tool.value==="text"){const label=prompt("اكتب التسمية الهندسية:","عنصر جديد");if(!label)return null;el=document.createElementNS("http://www.w3.org/2000/svg","text");el.setAttribute("x",p.x);el.setAttribute("y",p.y);el.setAttribute("font-size","22");el.textContent=label}else return null;attrs(el);svg.append(el);return el}
 svg.addEventListener("pointerdown",ev=>{const p=point(ev),hit=ev.target.closest("[data-cad-item]");if(tool.value==="select"){choose(hit);if(hit){drag={el:hit,start:p,original:geometry(hit)};svg.setPointerCapture(ev.pointerId)}return}if(tool.value==="text"){const el=createShape(p);if(el)save();return}drawing=createShape(p);if(drawing){drawingStart=p;svg.setPointerCapture(ev.pointerId);statusLine.textContent="اسحب لتحديد أبعاد العنصر."}});
 svg.addEventListener("pointermove",ev=>{const p=point(ev);if(drawing){if(drawing.tagName==="line"){drawing.setAttribute("x2",p.x);drawing.setAttribute("y2",p.y)}else if(drawing.tagName==="rect"){drawing.setAttribute("x",Math.min(p.x,drawingStart.x));drawing.setAttribute("y",Math.min(p.y,drawingStart.y));drawing.setAttribute("width",Math.abs(p.x-drawingStart.x));drawing.setAttribute("height",Math.abs(p.y-drawingStart.y))}else if(drawing.tagName==="circle")drawing.setAttribute("r",Math.hypot(p.x-Number(drawing.getAttribute("cx")),p.y-Number(drawing.getAttribute("cy"))))}else if(drag){const dx=p.x-drag.start.x,dy=p.y-drag.start.y;move(drag.el,drag.original,dx,dy)}});
 svg.addEventListener("pointerup",()=>{if(drawing){drawing=null;drawingStart=null;save()}if(drag){drag=null;save()}});
 function geometry(el){return Object.fromEntries(["x","y","x1","y1","x2","y2","cx","cy"].map(k=>[k,el.getAttribute(k)]))}
 function move(el,o,dx,dy){for(const k of ["x","x1","x2","cx"])if(o[k]!==null)el.setAttribute(k,Number(o[k])+dx);for(const k of ["y","y1","y2","cy"])if(o[k]!==null)el.setAttribute(k,Number(o[k])+dy)}
 function applyStyle(){if(!selected){statusLine.textContent="حدد عنصراً أولاً لتغيير خصائصه.";return}selected.setAttribute("stroke",selected.tagName==="text"?"none":color.value);selected.setAttribute("stroke-width",width.value);if(selected.tagName==="text")selected.setAttribute("fill",color.value);save();statusLine.textContent="تم تطبيق اللون والسماكة على العنصر المحدد."}
 function duplicateSelected(){if(!selected){statusLine.textContent="حدد عنصراً أولاً لنسخه.";return}const clone=selected.cloneNode(true);clone.removeAttribute("stroke-dasharray");const o=geometry(clone);move(clone,o,24,24);svg.append(clone);choose(clone);save();statusLine.textContent="تم نسخ العنصر المحدد."}
 function removeSelected(){if(selected){selected.remove();selected=null;save();statusLine.textContent="تم حذف العنصر المحدد."}}
 function clearDrawing(){if(!confirm("هل تريد مسح جميع عناصر الرسم؟"))return;svg.querySelectorAll("[data-cad-item]").forEach(el=>el.remove());selected=null;save()}
 function exportSvg(){const clone=svg.cloneNode(true);clone.setAttribute("xmlns","http://www.w3.org/2000/svg");clone.querySelectorAll("[stroke-dasharray]").forEach(el=>el.removeAttribute("stroke-dasharray"));download("lova-cad-drawing.svg",new XMLSerializer().serializeToString(clone),"image/svg+xml;charset=utf-8")}
 function exportPng(){const clone=svg.cloneNode(true);clone.setAttribute("xmlns","http://www.w3.org/2000/svg");const source=new XMLSerializer().serializeToString(clone),url=URL.createObjectURL(new Blob([source],{type:"image/svg+xml"})),img=new Image();img.onload=()=>{const canvas=document.createElement("canvas");canvas.width=2400;canvas.height=1520;const ctx=canvas.getContext("2d");ctx.fillStyle="#fff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);canvas.toBlob(blob=>{if(blob){const a=node("a",{href:URL.createObjectURL(blob),download:"lova-cad-drawing.png"});document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}URL.revokeObjectURL(url)},"image/png")};img.onerror=()=>{URL.revokeObjectURL(url);statusLine.textContent="تعذر إنشاء صورة PNG."};img.src=url}
}
function showCalculator(){
 const s=saved("calculator");header("الحاسبة الهندسية والقياسية","حساب مساحة المستطيل ومحيطه وحجم متوازي المستطيلات وتحويل الأبعاد إلى الوحدات المترية.");
 const box=node("div",{class:"integrated-calculator-grid"});[["calcL","الطول",s.l||"5"],["calcW","العرض",s.w||"4"],["calcH","الارتفاع",s.h||"3"]].forEach(([id,label,value])=>{const wrap=node("label",{},label),input=node("input",{id,type:"number",min:"0",step:"any"});input.value=value;input.addEventListener("input",calculate);wrap.append(input);box.append(wrap)});
 const unit=node("select",{id:"calcUnit"});[["m","متر"],["cm","سم"],["mm","مم"]].forEach(([v,t])=>unit.append(node("option",{value:v},t)));unit.value=s.unit||"m";unit.addEventListener("change",calculate);const uw=node("label",{},"وحدة الإدخال ");uw.append(unit);box.append(uw);stage.append(box);const result=node("div",{class:"integrated-calculator-results",id:"calcResults"});stage.append(result);calculate();
 function calculate(){const f=unit.value==="m"?1:unit.value==="cm"?.01:.001,l=(Number($("calcL").value)||0)*f,w=(Number($("calcW").value)||0)*f,h=(Number($("calcH").value)||0)*f;result.replaceChildren();[["المساحة",(l*w).toFixed(4)+" م²"],["المحيط",(2*(l+w)).toFixed(4)+" م"],["الحجم",(l*w*h).toFixed(4)+" م³"],["الطول بالمليمتر",(l*1000).toFixed(2)+" مم"]].forEach(([k,v])=>{const item=node("div",{class:"integrated-calculator-result"});item.append(node("span",{},k),node("strong",{},v));result.append(item)});save()}
}
function showReferences(){
 const s=saved("references"),items=Array.isArray(s.items)?s.items:[],MAX=12,MAX_BYTES=4*1024*1024;
 header("مكتبة المراجع والملفات البصرية","ارفع صور الإلهام والمراجع إلى المشروع، أضف ملاحظات لكل صورة، ونزّلها عند الحاجة. التخزين محلي داخل المشروع.");
 const toolbar=node("div",{class:"integrated-editor-controls"}),upload=node("input",{type:"file",accept:"image/png,image/jpeg,image/webp,image/gif",multiple:"multiple","aria-label":"رفع صور مرجعية"}),hint=node("span",{},"حتى 12 صورة، بحد أقصى 4 ميغابايت للصورة.");
 const aiPrompt=node("input",{type:"text",maxlength:"1200",placeholder:"اكتب وصف الصورة لتوليد مسودة مجانية"});
 const aiButton=btn("توليد صورة بالذكاء الاصطناعي",generateAIImage),aiStatus=node("span",{class:"integrated-data-summary","aria-live":"polite"},"AI Horde مجاني عبر متطوعين؛ المفتاح المجهول مشترك وأولوية الانتظار منخفضة.");
 toolbar.append(upload,hint,aiPrompt,aiButton);stage.append(toolbar,aiStatus);
 async function generateAIImage(){
  const prompt=aiPrompt.value.trim();if(!prompt){aiStatus.textContent="اكتب وصف الصورة أولاً.";aiPrompt.focus();return}
  if(items.length>=MAX){aiStatus.textContent="وصلت إلى الحد الأقصى للمراجع ("+MAX+"). احذف مرجعاً أولاً.";return}
  aiButton.disabled=true;aiStatus.textContent="جارٍ إرسال الطلب إلى شبكة AI Horde المجانية…";
  try{
   const headers={"Content-Type":"application/json","apikey":"0000000000","Client-Agent":"LOVA:1.0:contact"};
   const submitted=await fetch("https://aihorde.net/api/v2/generate/async",{method:"POST",headers,body:JSON.stringify({prompt,params:{width:512,height:512,steps:25,n:1,cfg_scale:7,denoising_strength:0.7},models:["stable_diffusion"],r2:true,nsfw:false,censor_nsfw:true})});
   if(!submitted.ok)throw new Error("تعذر إرسال الطلب إلى AI Horde ("+submitted.status+").");
   const job=await submitted.json();if(!job.id)throw new Error("لم يرجع مزود الصور رقم مهمة صالحاً.");
   let result=null;
   for(let attempt=0;attempt<120;attempt++){
    await new Promise(resolve=>setTimeout(resolve,3000));
    const check=await fetch("https://aihorde.net/api/v2/generate/check/"+encodeURIComponent(job.id),{headers});
    if(!check.ok)throw new Error("تعذر متابعة طلب الصورة ("+check.status+").");
    const state=await check.json();aiStatus.textContent="الصورة في قائمة الانتظار؛ المتبقي تقريباً: "+(state.wait_time||0)+" ثانية.";
    if(state.faulted)throw new Error("تعذر تنفيذ الطلب لدى العمال المتطوعين؛ جرّب وصفاً آخر لاحقاً.");
    if(state.done){const response=await fetch("https://aihorde.net/api/v2/generate/status/"+encodeURIComponent(job.id),{headers});if(!response.ok)throw new Error("تعذر استلام نتيجة التوليد.");result=await response.json();break}
   }
   const imageUrl=result?.generations?.[0]?.img;if(!imageUrl)throw new Error("انتهت مهلة الانتظار أو لم تتوفر صورة.");
   const imageResponse=await fetch(imageUrl);if(!imageResponse.ok)throw new Error("تعذر تنزيل الصورة الناتجة.");
   const blob=await imageResponse.blob();if(blob.size>MAX_BYTES)throw new Error("الصورة الناتجة أكبر من 4 ميغابايت.");
   const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob)});
   items.push({name:prompt.slice(0,70),notes:"صورة مولدة عبر AI Horde — "+new Date().toLocaleString(),data});render();aiStatus.textContent="اكتمل التوليد وحُفظت الصورة داخل مراجع هذا المشروع.";
  }catch(error){aiStatus.textContent="لم يكتمل التوليد: "+(error.message||"خطأ غير معروف")+" الخدمة تعتمد على توفر متطوعين وقد تتأخر أو تتوقف."}
  finally{aiButton.disabled=false}
 }
 const grid=node("div",{class:"integrated-reference-grid"}),statusLine=node("p",{class:"integrated-data-summary"});stage.append(statusLine,grid);
 function render(){grid.replaceChildren();items.forEach((item,index)=>{const card=node("article",{class:"integrated-reference-card","data-reference-card":"1"}),img=node("img",{src:item.data,alt:item.name||"مرجع بصري"}),name=node("input",{type:"text","data-reference-name":"1",value:item.name||"",placeholder:"اسم المرجع"}),notes=node("textarea",{rows:"3","data-reference-notes":"1",placeholder:"ملاحظاتك على المرجع"});card.append(img,name,notes,btn("تنزيل الصورة",()=>{const a=node("a",{href:item.data,download:(item.name||"lova-reference-"+(index+1)).replace(/[^\\w\\u0600-\\u06FF-]+/g,"-")+".png"});document.body.append(a);a.click();a.remove()}),btn("حذف المرجع",()=>{items.splice(index,1);render();save()}));name.addEventListener("input",()=>{item.name=name.value;save()});notes.value=item.notes||"";notes.addEventListener("input",()=>{item.notes=notes.value;save()});grid.append(card)});statusLine.textContent=items.length+" / "+MAX+" مراجع محفوظة محلياً";save()}
 upload.addEventListener("change",async()=>{const files=Array.from(upload.files||[]);for(const file of files){if(items.length>=MAX){statusLine.textContent="وصلت إلى الحد الأقصى وهو "+MAX+" مرجعاً.";break}if(!file.type.startsWith("image/")||file.size>MAX_BYTES){statusLine.textContent="تم تخطي "+file.name+"؛ الصيغة غير مدعومة أو الحجم أكبر من 4 ميغابايت.";continue}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(file)});items.push({name:file.name.replace(/\\.[^.]+$/,""),notes:"",data})}catch(e){statusLine.textContent="تعذر قراءة الملف: "+file.name}}render();upload.value=""});
 render();
}
function showTasks(){
 const s=saved("tasks"),items=Array.isArray(s.tasks)?s.tasks:[{title:"تحديد هدف المشروع",priority:"عالية",done:false},{title:"جمع المتطلبات",priority:"متوسطة",done:false},{title:"مراجعة النتيجة",priority:"منخفضة",done:false}];
 header("لوحة إدارة المهام والمراحل","حوّل فكرة المشروع إلى خطوات واضحة. تُحفظ المهام داخل المشروع على هذا الجهاز.");
 const controls=node("div",{class:"integrated-editor-controls"}),title=node("input",{id:"taskNewTitle",type:"text",placeholder:"اكتب مهمة جديدة"});
 const priority=node("select",{id:"taskNewPriority"});[["عالية","أولوية عالية"],["متوسطة","أولوية متوسطة"],["منخفضة","أولوية منخفضة"]].forEach(([v,t])=>priority.append(node("option",{value:v},t)));
 const list=node("div",{class:"integrated-task-list"}),summary=node("p",{class:"integrated-data-summary"});controls.append(title,priority,btn("إضافة مهمة",addTask));stage.append(controls,summary,list);
 function update(){const rows=Array.from(list.querySelectorAll("[data-task-row]"));const done=rows.filter(r=>r.querySelector("[data-task-done]").checked).length;summary.textContent="المهام المنجزة: "+done+" من "+rows.length+" • المتبقي: "+(rows.length-done);save()}
 function addTask(){const value=title.value.trim();if(!value){title.focus();return}makeRow({title:value,priority:priority.value,done:false});title.value="";update();title.focus()}
 function makeRow(item){const row=node("div",{class:"integrated-task-row","data-task-row":"1"}),check=node("input",{type:"checkbox","data-task-done":"1"});check.checked=!!item.done;const name=node("input",{type:"text","data-task-title":"1",value:item.title,placeholder:"اسم المهمة"});const level=node("select",{"data-task-priority":"1"});[["عالية","عالية"],["متوسطة","متوسطة"],["منخفضة","منخفضة"]].forEach(([v,t])=>level.append(node("option",{value:v},t)));level.value=item.priority||"متوسطة";const label=node("label",{},"مكتملة");label.prepend(check);row.append(label,name,level,btn("حذف",()=>{row.remove();update()}));check.addEventListener("change",()=>{name.style.textDecoration=check.checked?"line-through":"none";update()});name.addEventListener("input",save);level.addEventListener("change",save);name.style.textDecoration=check.checked?"line-through":"none";list.append(row)}
 items.forEach(makeRow);title.addEventListener("keydown",e=>{if(e.key==="Enter")addTask()});update();
}
function showDocument(){
 const s=saved("document"),initial=s.text||"# عنوان المستند\\n\\nاكتب تقريرك أو ملاحظات مشروعك هنا.\\n\\n## قسم جديد\\n- النقطة الأولى\\n- النقطة الثانية";
 header("استوديو المستندات والتقارير","اكتب مستنداً بصيغة Markdown وشاهد المعاينة مباشرة. يتم حفظ النص داخل المشروع محلياً.");
 const bar=node("div",{class:"integrated-editor-controls"});
 const source=node("textarea",{id:"documentSource",rows:"18","aria-label":"محتوى المستند"});source.value=initial;
 const preview=node("article",{class:"integrated-document-preview","aria-live":"polite"});
 bar.append(btn("تصدير Markdown",()=>download("lova-document.md",source.value,"text/markdown;charset=utf-8")),btn("تصدير HTML",()=>download("lova-document.html",documentHtml(source.value),"text/html;charset=utf-8")));
 const layout=node("div",{class:"integrated-document-layout"}),edit=node("label",{class:"integrated-document-edit"},"محتوى المستند");edit.append(source);const view=node("div",{class:"integrated-document-view"});view.append(node("strong",{},"المعاينة"),preview);layout.append(edit,view);stage.append(bar,layout);
 function esc(v){return v.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}
 function markdown(v){const lines=esc(v).split(/\\r?\\n/),out=[];let list=false;for(const line of lines){const t=line.trim();if(/^[-*] /.test(t)){if(!list){out.push("<ul>");list=true}out.push("<li>"+t.slice(2).replace(/\\*\\*(.+?)\\*\\*/g,"<strong>$1</strong>")+"</li>");continue}if(list){out.push("</ul>");list=false}if(!t){continue}const m=t.match(/^(#{1,3})\\s+(.+)$/);if(m){const level=m[1].length;out.push("<h"+level+">"+m[2]+"</h"+level+">")}else{out.push("<p>"+t.replace(/\\*\\*(.+?)\\*\\*/g,"<strong>$1</strong>")+"</p>")}}if(list)out.push("</ul>");return out.join("\\n")}
 function documentHtml(v){return "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>مستند LOVA</title><style>body{font-family:Arial,sans-serif;max-width:900px;margin:40px auto;padding:0 20px;line-height:1.8;color:#30352b}h1,h2,h3{color:#687747}li{margin:6px 0}</style><body>"+markdown(v)+"</body></html>"}
 function update(){preview.innerHTML=markdown(source.value);save()}
 source.addEventListener("input",update);update();
}
function showPalette(){
 const s=saved("palette"),defaults=[{name:"زيتوني",hex:"#687747"},{name:"برتقالي",hex:"#E98235"},{name:"بيج",hex:"#F3EBDD"},{name:"فحمي",hex:"#30352B"},{name:"أبيض",hex:"#FFFFFF"}],colors=Array.isArray(s.colors)&&s.colors.length?s.colors:defaults;
 header("استوديو الهوية والألوان","أنشئ لوحة ألوان قابلة للتعديل، سمّ كل لون، افحص نسبة التباين التقريبية، ثم صدّر المتغيرات لاستخدامها في مشروعك.");
 const toolbar=node("div",{class:"integrated-editor-controls"}),list=node("div",{class:"integrated-palette-list"}),summary=node("p",{class:"integrated-data-summary"},"نسبة التباين محسوبة وفق صيغة WCAG للنص العادي.");
 toolbar.append(btn("إضافة لون",()=>{colors.push({name:"لون جديد",hex:"#687747"});draw()}),btn("تصدير CSS",()=>{const css=":root{\\n"+colors.map((x,i)=>"  --lova-color-"+(i+1)+": "+x.hex+"; /* "+x.name.replace(/[\\n*]/g," ")+" */").join("\\n")+"\\n}\\n";download("lova-palette.css",css,"text/css")}),btn("تصدير JSON",()=>download("lova-palette.json",JSON.stringify(colors,null,2),"application/json")));stage.append(toolbar,list,summary);
 function luminance(hex){const v=hex.replace("#","");if(!/^[0-9a-f]{6}$/i.test(v))return 0;const rgb=[0,2,4].map(i=>parseInt(v.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]}
 function contrast(a,b){const x=luminance(a),y=luminance(b);return ((Math.max(x,y)+.05)/(Math.min(x,y)+.05)).toFixed(2)}
 function draw(){list.replaceChildren();colors.forEach((item,index)=>{const row=node("div",{class:"integrated-palette-row","data-palette-row":"1"}),swatch=node("span",{class:"integrated-palette-swatch"}),color=node("input",{type:"color","data-color-value":"1",value:item.hex}),name=node("input",{type:"text","data-color-name":"1",value:item.name,placeholder:"اسم اللون"}),details=node("span",{class:"integrated-palette-contrast"},"أبيض "+contrast(item.hex,"#FFFFFF")+":1 • أسود "+contrast(item.hex,"#000000")+":1");swatch.style.backgroundColor=item.hex;color.addEventListener("input",()=>{item.hex=color.value;swatch.style.backgroundColor=item.hex;details.textContent="أبيض "+contrast(item.hex,"#FFFFFF")+":1 • أسود "+contrast(item.hex,"#000000")+":1";save()});name.addEventListener("input",()=>{item.name=name.value;save()});row.append(swatch,color,name,details,btn("حذف",()=>{colors.splice(index,1);draw();save()}));list.append(row)});save()}
 draw();
}
function renderEditor(editor){activeEditorId=editor.id;const token=++renderToken;stage.replaceChildren();stage.hidden=false;if(editor.kind==="drafting")showDrafting();else if(editor.kind==="architecture")showArchitecture();else if(editor.kind==="bim")showBimStudio();else if(editor.kind==="quantities")showQuantitiesStudio();else if(editor.kind==="render")showRenderStudio();else if(editor.kind==="sheets")showSheetsStudio();else if(editor.kind==="environment")showEnvironmentStudio();else if(editor.kind==="model3d")showModel3DStudio();else if(editor.kind==="modelmaking")showModelMakingStudio();else if(editor.kind==="site")showSiteLandscapeStudio();else if(editor.kind==="civil")showCivilStudio();else if(editor.kind==="mechanical")showMechanicalStudio();else if(editor.kind==="electrical")showElectricalStudio();else if(editor.kind==="agriculture")showAgricultureStudio();else if(editor.kind==="photo")showPhotoStudio();else if(editor.kind==="brand")showBrandStudio();else if(editor.kind==="graphic")showGraphicStudio();else if(editor.kind==="interior")showInterior();else if(editor.kind==="code")showCode();else if(editor.kind==="mermaid")showMermaid();else if(editor.kind==="python")showPython();else if(editor.kind==="blocks")showBlocks(token);else if(editor.kind==="cad")showCad();else if(editor.kind==="vector")showVector();else if(editor.kind==="data")showData();else if(editor.kind==="calculator")showCalculator();else if(editor.kind==="palette")showPalette();else if(editor.kind==="document")showDocument();else if(editor.kind==="tasks")showTasks();else if(editor.kind==="references")showReferences();if(editor.kind!=="blocks")save()}
function leaveProgram(){
 document.body.classList.remove('lova-program-focused','lova-native-editor');document.body.removeAttribute('data-lova-editor');
 document.querySelectorAll('.lova-program-toolbar').forEach(el=>el.remove());
 document.querySelector('.workspace-mode[data-mode="specialty"]')?.click();
 stage.hidden=true;grid.hidden=false;activeEditorId='';
}
const recognizedSoftwareBySpecialty={
 "architecture":["AutoCAD","3ds Max","SketchUp","Revit","Rhino + Grasshopper","Archicad","Twinmotion","Enscape","D5"],
 "interior-design":["3ds Max + V-Ray","AutoCAD","SketchUp","Revit","Blender","Enscape","Twinmotion","Chief Architect"],
 "civil-structural":["AutoCAD","ETABS","SAP2000","Civil 3D","Revit","Tekla Structures","InfraWorks","Robot Structural Analysis"],
 "landscape":["AutoCAD","SketchUp","3ds Max","ArcGIS","Lumion","Twinmotion","Land F/X","Vectorworks Landmark"],
 "graphic-design":["Adobe Photoshop","Adobe Illustrator","Adobe InDesign","CorelDRAW","Affinity Designer","Figma","Canva Pro"],
 "brand-identity":["Adobe Illustrator","Adobe Photoshop","CorelDRAW","Affinity Designer","Figma","Adobe Illustrator (أحدث)"],
 "software-development":["VS Code","Visual Studio","IntelliJ","Android Studio","Git","Cursor","Windsurf","Flutter","Docker","GitHub Copilot"],
 "agriculture":["AutoCAD","ArcGIS","QGIS","Excel","SPSS","QGIS (أحدث)","CropWatch","DSSAT","Google Earth Engine"],
 "health-sciences":["Complete Anatomy","SPSS","Excel","MATLAB","Visible Body","3D Organon","Anki","Research tools حديثة"],
 "natural-sciences":["ChemDraw","MATLAB","OriginLab","SPSS","Excel","Avogadro","Python (SciPy)","Jupyter","Gaussian","ORCA"],
 "mechanical-engineering":["SolidWorks","AutoCAD","ANSYS","MATLAB","Fusion 360","Onshape","FreeCAD","Siemens NX"],
 "electrical-electronics":["MATLAB / Simulink","Multisim","Proteus","AutoCAD Electrical","KiCad","LTspice","Fusion Electronics","LabVIEW"],
 "industrial-engineering":["AutoCAD","SolidWorks","Excel","MATLAB","Fusion 360","Arena Simulation","Minitab","FlexSim"],
 "environment-energy":["AutoCAD","MATLAB","ArcGIS","QGIS","Excel","EPANET","HOMER","RETScreen","OpenLCA"],
 "product-design":["SolidWorks","AutoCAD","3ds Max","KeyShot","Fusion 360","Rhino","Blender","Onshape"],
 "fashion-design":["Adobe Illustrator","Photoshop","CLO 3D","Marvelous Designer","Browzwear","CLO 3D (أحدث)"],
 "photography":["Adobe Photoshop","Lightroom","Capture One","Darktable","Affinity Photo"],
 "arts-drawing":["Adobe Photoshop","Illustrator","CorelDRAW","Procreate","Clip Studio Paint","Krita","Affinity Designer","Blender"],
 "film-production":["Adobe Premiere Pro","After Effects","Photoshop","DaVinci Resolve","Final Cut Pro","Blender","Unreal Engine"],
 "education":["PowerPoint","Canva","Moodle","Excel","Articulate Storyline","H5P","Notion","Figma"],
 "game-development":["Unity","Unreal Engine","Blender","Photoshop","Godot","Unreal Engine 5","Cascadeur","Unity (أحدث)"],
 "business-marketing":["Excel","PowerPoint","SPSS","Canva","Power BI","Google Analytics","Notion","Meta Business Suite"],
 "transport-automotive":["AutoCAD","SolidWorks","MATLAB","Fusion 360","ANSYS","CarSim","Siemens NX"],
 "geography-urban-planning":["ArcGIS","QGIS","AutoCAD","Civil 3D","ArcGIS Pro","CityEngine","InfraWorks","Google Earth Engine"]
};
function ensureProgramSwitcherStyles(){
 if(document.getElementById("lova-program-switcher-styles"))return;
 const style=node("style",{id:"lova-program-switcher-styles"});
 style.textContent=`.lova-program-toolbar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:10px 12px;margin:0 0 12px;background:#f6f4ec;border:1px solid #e5e0d5;border-radius:10px;position:relative;z-index:5}.lova-program-toolbar>strong{font-size:12px;color:#4d5b36}.lova-program-back,.lova-program-switch-select,.lova-known-software summary{border:1px solid #dcd7ca;border-radius:7px;background:#fff;padding:8px 10px;font:inherit;font-size:11px}.lova-program-switch-select{max-width:min(330px,70vw);color:#4d5b36}.lova-program-autosave{font-size:10px;color:#77796d;margin-inline-start:auto}.lova-known-software{position:relative}.lova-known-software summary{cursor:pointer;list-style:none}.lova-known-software summary::-webkit-details-marker{display:none}.lova-known-software[open] .lova-known-software-list{display:block}.lova-known-software-list{display:none;position:absolute;top:calc(100% + 5px);inset-inline-start:0;width:min(330px,80vw);max-height:260px;overflow:auto;padding:12px;background:#fff;border:1px solid #e5e0d5;border-radius:9px;box-shadow:0 10px 28px #25251520;z-index:20}.lova-known-software-list p{margin:0 0 8px;color:#77796d;font-size:10px;line-height:1.7}.lova-known-software-list ul{margin:0;padding-inline-start:20px;columns:2;line-height:1.9;font-size:11px}.lova-program-toolbar button:focus-visible,.lova-program-toolbar select:focus-visible{outline:2px solid #e98235;outline-offset:2px}@media(max-width:700px){.lova-program-toolbar{gap:6px;padding:8px}.lova-program-toolbar>strong{order:3;width:100%}.lova-program-back,.lova-program-switch-select,.lova-known-software summary{padding:8px;font-size:10px}.lova-program-autosave{order:4;width:100%;margin:0}.lova-known-software-list{inset-inline-start:auto;inset-inline-end:0}}`;
 document.head.append(style);
}
function enterProgramChrome(editor,target){
 ensureProgramSwitcherStyles();
 const bar=node("div",{class:"lova-program-toolbar"});
 const back=btn("← كل البرامج",leaveProgram);back.classList.add("lova-program-back");
 const title=node("strong",{},editor.name);
 const available=specialtyEditors().filter(item=>item.id!==editor.id);
 const switchLabel=node("label",{class:"lova-program-switch-label"});
 const switchSelect=node("select",{class:"lova-program-switch-select","aria-label":"تبديل البرنامج داخل التخصص"});
 switchSelect.append(node("option",{value:""},"تبديل البرنامج…"));
 specialtyEditors().forEach(item=>switchSelect.append(node("option",{value:item.id},item.name)));
 switchSelect.value=editor.id;
 switchSelect.addEventListener("change",()=>{if(switchSelect.value&&switchSelect.value!==activeEditorId)showSelected(switchSelect.value)});
 switchLabel.append(switchSelect);
 if(selectedSlug==="architecture"){
  const architectureSwitch=node("select",{class:"lova-program-switch-select","aria-label":"التبديل بين برامج الهندسة المعمارية"});
  architectureSwitch.append(node("option",{value:""},"برامج العمارة…"));
  architectureProgramRoutes.forEach(route=>architectureSwitch.append(node("option",{value:route.name},route.name)));
  const currentRoute=architectureProgramRoutes.find(route=>route.editor===editor.id);
  if(currentRoute)architectureSwitch.value=currentRoute.name;
  architectureSwitch.title="اختيار سير عمل معماري داخل LOVA؛ لا يشغّل البرنامج التجاري الأصلي.";
  architectureSwitch.addEventListener("change",()=>{
   const route=architectureProgramRoutes.find(item=>item.name===architectureSwitch.value);
   if(route&&route.editor!==activeEditorId)showSelected(route.editor);
  });
  bar.append(architectureSwitch);
 }
 const names=recognizedSoftwareBySpecialty[selectedSlug]||[];
 const known=node("details",{class:"lova-known-software"});
 const summary=node("summary",{},"أسماء برامج معروفة");
 const list=node("div",{class:"lova-known-software-list"});
 list.append(node("p",{},"أسماء البرامج الأصلية كما تُكتب رسمياً. هذه قائمة مرجعية وليست دليلاً على دمجها أو تشغيلها داخل LOVA."));
 const ul=node("ul");names.forEach(name=>ul.append(node("li",{},name)));
 list.append(ul);known.append(summary,list);
 const autosave=node("span",{class:"lova-program-autosave"},"حفظ تلقائي داخل المشروع");
 bar.append(back,title,switchLabel,known,autosave);
 target.prepend(bar);
}
function compactEditorTools(){
 if(["architecture","drafting","cad","plan","decor3d","decor","interior"].includes(document.body.dataset.lovaEditor))return;
 const bars=Array.from(stage.querySelectorAll('.integrated-editor-controls'));if(!bars.length)return;
 const details=node('details',{class:'lova-editor-tools'});details.append(node('summary',{},'أدوات التعديل والتصدير'));bars[0].before(details);bars.forEach(bar=>details.append(bar));
}
function showSelected(editorId){
 const editor=editors.find(e=>e.id===editorId);if(!editor){leaveProgram();return}
 try{
  activeEditorId=editor.id;grid.hidden=true;document.body.classList.add('lova-program-focused');document.body.dataset.lovaEditor=editor.id;
  document.querySelectorAll('.lova-program-toolbar').forEach(el=>el.remove());
  if(editor.kind){document.body.classList.add('lova-native-editor');document.querySelector('.workspace-mode[data-mode="specialty"]')?.click();renderEditor(editor);stage.hidden=false;enterProgramChrome(editor,stage);compactEditorTools()}
  else{document.body.classList.remove('lova-native-editor');document.querySelector('.workspace-mode[data-mode="'+editor.mode+'"]')?.click();const main=document.querySelector('.work-main');if(main)enterProgramChrome(editor,main)}
  setStatus("تم فتح "+editor.name+" داخل مساحة العمل.");
 }catch(error){
  console.error("LOVA editor launch failed:",editor.id,error);
  document.body.classList.remove("lova-program-focused","lova-native-editor");document.body.removeAttribute("data-lova-editor");
  stage.hidden=true;grid.hidden=false;activeEditorId="";
  setStatus("تعذر فتح "+editor.name+": "+(error?.message||"خطأ غير معروف"));
 }
}
function populate(){if(activeEditorId&&!editors.some(e=>e.id===activeEditorId))activeEditorId="";}
function card(editor){const c=node("article",{class:"specialty-tool-card specialty-tool-card-embedded"});c.append(node("h3",{},editor.name),node("p",{},editor.description));const meta=node("div",{class:"specialty-tool-meta"});meta.append(node("span",{},"أداة أصلية من LOVA"));c.append(meta,btn("فتح مساحة العمل",()=>showSelected(editor.id)));return c}
const architectureProgramRoutes=[
 {name:"AutoCAD",editor:"drafting",workflow:"رسم CAD ثنائي الأبعاد وطبقات وأبعاد"},
 {name:"3ds Max",editor:"model3d",workflow:"نمذجة المجسمات المعمارية"},
 {name:"SketchUp",editor:"architecture",workflow:"بناء وتحرير عناصر النموذج المعماري"},
 {name:"Revit",editor:"bim",workflow:"العناصر والعلاقات وجداول BIM"},
 {name:"Rhino + Grasshopper",editor:"model3d",workflow:"تحرير المجسمات؛ النمذجة البارامترية الكاملة غير متاحة بعد"},
 {name:"Archicad",editor:"bim",workflow:"تنظيم عناصر BIM وجداولها"},
 {name:"Twinmotion",editor:"render",workflow:"إعداد عرض وإظهار معماري"},
 {name:"Enscape",editor:"render",workflow:"إعداد عرض وإظهار معماري"},
 {name:"D5",editor:"render",workflow:"إعداد عرض وإظهار معماري"}
];
function architectureProgramCard(editor){
 const c=card(editor);c.classList.add("specialty-main-program-card");
 const suite=node("div",{class:"specialty-subprograms"});
 suite.append(node("strong",{},"اختر برنامج العمل المعماري"));
 suite.append(node("p",{},"اختر الاسم الذي اعتدت استخدامه؛ ستفتح مساحة LOVA الداخلية الأقرب إلى سير عمله. هذه ليست نسخاً أصلية من البرامج التجارية ولا تشغّل ملفاتها التنفيذية."));
 const label=node("label",{class:"lova-architecture-program-picker"});
 label.style.cssText="display:grid;gap:7px;max-width:460px;margin:12px 0;color:#4d5b36;font-size:12px;font-weight:700";
 label.append(node("span",{},"البرنامج المطلوب"));
 const picker=node("select",{"aria-label":"اختيار برنامج العمل للهندسة المعمارية"});
 picker.style.cssText="width:100%;min-height:42px;padding:8px 10px;border:1px solid #d8d5c9;border-radius:8px;background:#fff;color:#303329;font:inherit";
 picker.append(node("option",{value:""},"اختر برنامجاً…"));
 architectureProgramRoutes.forEach(route=>picker.append(node("option",{value:route.name},route.name)));
 const note=node("p",{class:"lova-architecture-program-note","aria-live":"polite"},"ستظهر هنا مساحة LOVA المرتبطة بالبرنامج المختار.");
 note.style.cssText="max-width:620px;color:#77796d;font-size:11px;line-height:1.8";
 picker.addEventListener("change",()=>{
  const route=architectureProgramRoutes.find(item=>item.name===picker.value);
  if(!route)return;
  const target=editors.find(item=>item.id===route.editor);
  note.textContent=route.name+" ← "+(target?.name||"مساحة غير متاحة")+" · "+route.workflow+". هذه محاكاة لسير العمل داخل LOVA وليست البرنامج الأصلي.";
  if(target)showSelected(target.id);
 });
 label.append(picker);suite.append(label,note);
 const ids=["drafting","cad","plan","bim","quantities","render","model3d","modelmaking","sheets","environment","site","decor3d","decor"];
 ids.forEach(id=>{const child=editors.find(item=>item.id===id);if(!child)return;const action=btn(child.name,()=>showSelected(child.id));action.classList.add("specialty-subprogram-action");suite.append(action)});
 c.append(suite);return c;
}
function render(){
 const term=(search.value||"").trim().toLowerCase();
 grid.replaceChildren();
 const matches=e=>!term||[e.name,e.description,...e.tools].some(v=>v.toLowerCase().includes(term));
 let total=0;
 const groups=specialtyView==="all"?specialties:[specialties.find(s=>s.slug===selectedSlug)].filter(Boolean);
 groups.forEach(s=>{
  let list=editors.filter(e=>e.specialties.includes(s.slug)&&matches(e));
  if(s.slug==="architecture"){
   const main=editors.find(e=>e.id==="architecture");
   list=main&&matches(main)?[main]:[];
  }
  if(!list.length)return;
  total+=list.length;
  const group=node("section",{class:"specialty-tool-group","data-specialty-group":s.slug});
  group.append(node("h3",{class:"specialty-tool-group-title"},s.name_ar+" — "+s.name_en));
  const cards=node("div",{class:"specialty-tool-group-grid"});
  list.forEach(e=>cards.append(e.id==="architecture"?architectureProgramCard(e):card(e)));
  group.append(cards);grid.append(group);
 });
 count.textContent=specialtyView==="all"?total+" برنامج رئيسي ظاهر":"برنامج رئيسي واحد — وأدواته الداخلية";
 setStatus(specialtyView==="all"?"عرض البرامج الرئيسية حسب التخصص. افتح البرنامج الرئيسي للوصول إلى أدواته.":"هذا هو البرنامج الرئيسي للتخصص. أدوات الرسم وCAD و3D موجودة داخله كأدوات فرعية.");
 if(!total)grid.append(node("p",{class:"specialty-tools-empty"},"لا توجد أدوات مسجلة تطابق البحث في هذا العرض."));
}
async function init(){if(!select||!grid)return;try{const previewRoute=new URLSearchParams(location.search).get("preview")==="drafting";if(previewRoute){specialties=fallbackSpecialties;}else{const {listSpecializations}=await import("./catalog-service.mjs");specialties=await listSpecializations();}select.replaceChildren();specialties.forEach(s=>select.append(node("option",{value:s.slug},s.name_ar+" — "+s.name_en)));const p=currentProject||window.LOVA_CURRENT_PROJECT;const slug=projectSpecialtySlug(p);const match=specialties.find(s=>s.slug===slug);selectedSlug=match?.slug||(specialties.some(s=>s.slug==="architecture")?"architecture":specialties[0]?.slug)||"";select.value=selectedSlug;select.addEventListener("change",()=>{selectedSlug=select.value;populate();render()});viewOne?.addEventListener("click",()=>{specialtyView="one";viewOne.classList.add("active");viewOne.setAttribute("aria-pressed","true");viewAll?.classList.remove("active");viewAll?.setAttribute("aria-pressed","false");select.disabled=false;render()});viewAll?.addEventListener("click",()=>{specialtyView="all";viewAll.classList.add("active");viewAll.setAttribute("aria-pressed","true");viewOne?.classList.remove("active");viewOne?.setAttribute("aria-pressed","false");select.disabled=true;render()});search.addEventListener("input",render);populate();render();if(p?.previewOnly)showSelected("drafting");else if(slug==="architecture"){document.querySelector('.workspace-mode[data-mode="specialty"]')?.click();showSelected("architecture")}}catch(e){count.textContent="تعذر تحميل التخصصات";setStatus("تعذر تحميل التخصصات: "+(e.message||"خطأ"))}}
window.addEventListener("lova:project-ready",()=>{currentProject=window.LOVA_CURRENT_PROJECT;const slug=projectSpecialtySlug(currentProject);const m=specialties.find(s=>s.slug===slug);if(m&&select){selectedSlug=m.slug;select.value=m.slug;populate();render()}if(currentProject?.previewOnly&&activeEditorId!=="drafting")showSelected("drafting")});
document.querySelectorAll(".workspace-specialty-tabs [data-specialty-filter]").forEach(button=>button.addEventListener("click",()=>{const slug=button.dataset.specialtyFilter;document.querySelectorAll(".workspace-specialty-tabs [data-specialty-filter]").forEach(item=>{const active=item===button;item.classList.toggle("active",active);item.setAttribute("aria-pressed",String(active))});if(slug==="all"){viewAll?.click();return}if(!specialties.some(item=>item.slug===slug)){setStatus("التخصص غير متاح في القائمة الحالية.");return}select.value=slug;select.dispatchEvent(new Event("change",{bubbles:true}));viewOne?.click()}));
document.querySelectorAll("[data-open-editor]").forEach(button=>button.addEventListener("click",()=>showSelected(button.dataset.openEditor)));
init();
