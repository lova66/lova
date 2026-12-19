import {buildLocalProjectDraft,formatLocalProjectDraft} from "./embedded-assistant.mjs";

const prompt=document.getElementById("lovaAssistantPrompt");
const run=document.getElementById("lovaAssistantRun");
const output=document.getElementById("lovaAssistantOutput");
const status=document.getElementById("lovaAssistantStatus");

function addCommand(text){
  const value=text.toLowerCase();
  if(/مستطيل|شكل|غرفة|جدار|منطقة/.test(value))return {type:"شكل",label:"شكل"};
  if(/دائرة|نقطة|مقاومة/.test(value))return {type:"دائرة",label:"دائرة"};
  if(/خط|محور|مسار|سلك|سهم/.test(value))return {type:"خط",label:"خط"};
  if(/نص|عنوان|تسمية|كتابة/.test(value))return {type:"نص",label:"نص"};
  return null;
}

run?.addEventListener("click",()=>{
  const text=prompt?.value.trim()||"";
  if(text.length<3){status.textContent="اكتب وصفاً أو أمراً واضحاً أولاً.";prompt?.focus();return;}
  const command=addCommand(text);
  if(command){
    window.dispatchEvent(new CustomEvent("lova:assistant:add-item",{detail:{type:command.type}}));
    output.textContent="نفّذ المساعد أمرك بإضافة عنصر "+command.label+" إلى لوحة المشروع. يمكنك تحديده وتعديل خصائصه من لوحة الخصائص.";
    status.textContent="تم تنفيذ أمر محلي داخل مساحة العمل.";
    return;
  }
  const specialtySlug=document.getElementById("specialty")?.value||"";
  const specialtyName=document.getElementById("specialty")?.selectedOptions?.[0]?.textContent||"";
  try{
    const draft=buildLocalProjectDraft({idea:text,specialtySlug,specialtyName});
    output.textContent=formatLocalProjectDraft(draft);
    status.textContent="تم إعداد خطة أولية محلياً. راجعها قبل اعتماد أي قرار.";
  }catch(error){
    output.textContent="";
    status.textContent=error.message||"لم يتمكن المساعد من معالجة الطلب.";
  }
});
