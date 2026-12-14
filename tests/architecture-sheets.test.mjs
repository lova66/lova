import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureSheetSvg} from "../architecture-sheets.mjs";
import {createArchitectureModel,selectArchitectureSectionElements} from "../architecture-engine.mjs";
const model=createArchitectureModel({id:"sheet-test",title:"Villa"});
model.data.elements.push(
{id:"w1",type:"wall",levelId:"level-1",x:0,y:0,width:8,height:.2,properties:{zHeight:3}},
{id:"w2",type:"wall",levelId:"level-1",x:0,y:0,width:.2,height:6,properties:{zHeight:3}},
{id:"d1",type:"door",wallId:"w1",levelId:"level-1",x:1,y:.02,width:1,height:.1,properties:{zHeight:2.1}},
{id:"r1",type:"room",levelId:"level-1",x:.2,y:.2,width:7.6,height:5.6,label:"Living",properties:{}}
);
test("creates a vector A3 architecture sheet with plan, elevations and title block",()=>{const svg=createArchitectureSheetSvg(model,{format:"A3",scale:100});assert.match(svg,/width="420mm"/);assert.match(svg,/المسقط الأفقي/);assert.match(svg,/الواجهة الأمامية/);assert.match(svg,/الواجهة الجانبية/);assert.match(svg,/المسقط الأفقي عند مستوى القطع/);assert.match(svg,/>N</);assert.match(svg,/1 m/);assert.match(svg,/Villa/);});
test("supports A2 sheets and selected levels",()=>{const svg=createArchitectureSheetSvg(model,{format:"A2",scale:50,levelId:"level-1"});assert.match(svg,/width="594mm"/);assert.match(svg,/مقياس 1:50 · A2/);});
test("rejects unsupported formats, scales and drawings that do not fit",()=>{assert.throws(()=>createArchitectureSheetSvg(model,{format:"A4"}),/A0–A3/);assert.throws(()=>createArchitectureSheetSvg(model,{scale:75}),/A0–A3/);const huge=structuredClone(model);huge.data.elements[0].width=100;assert.throws(()=>createArchitectureSheetSvg(huge,{scale:20}),/exceeds its viewport/);});
test("north arrow follows the project's site north angle",()=>{const rotated=structuredClone(model);rotated.data.site.northAngle=30;const svg=createArchitectureSheetSvg(rotated,{format:"A3",scale:100});assert.match(svg,/rotate\(30 /);});

test("supports portrait orientation, adjustable margins and drawing metadata",()=>{const svg=createArchitectureSheetSvg(model,{format:"A3",orientation:"portrait",margin:20,scale:100,title:"مخطط الدور الأرضي",drawingNumber:"A-102",designer:"Architect",issueDate:"2026-12-14"});assert.match(svg,/width="297mm" height="420mm"/);assert.match(svg,/x="20" y="20" width="257" height="380"/);assert.match(svg,/A-102/);assert.match(svg,/Architect/);assert.match(svg,/2026-12-14/);assert.match(svg,/عمودي/);});
test("escapes user-controlled title-block text",()=>{const svg=createArchitectureSheetSvg(model,{title:"<script>alert(1)</script>",designer:"A&B"});assert.doesNotMatch(svg,/<script>/);assert.match(svg,/&lt;script&gt;/);assert.match(svg,/A&amp;B/);});
test("rejects invalid orientation and margins",()=>{assert.throws(()=>createArchitectureSheetSvg(model,{orientation:"diagonal"}),/portrait\/landscape/);assert.throws(()=>createArchitectureSheetSvg(model,{margin:7}),/supported margin/);});

test("renders the horizontal cut-level plan from elements intersecting the selected height",()=>{const cut=structuredClone(model);cut.data.elements.push({id:"high-wall",type:"wall",levelId:"level-1",x:9,y:0,width:1,height:.2,properties:{zHeight:1}},{id:"cut-column",type:"column",levelId:"level-1",x:2,y:2,width:.4,height:.4,properties:{zHeight:3}});const svg=createArchitectureSheetSvg(cut,{format:"A3",scale:100,sectionHeight:1.2});assert.match(svg,/المسقط الأفقي عند مستوى القطع · 1.2 م/);assert.match(svg,/#d66f25/);assert.equal(selectArchitectureSectionElements(cut,"level-1",1.2).some(item=>item.id==="high-wall"),false);});

test("supports standard A0 and A1 sheet dimensions",()=>{const a0=createArchitectureSheetSvg(model,{format:"A0",scale:100});assert.match(a0,/width="1189mm" height="841mm"/);const a1=createArchitectureSheetSvg(model,{format:"A1",orientation:"portrait",scale:100});assert.match(a1,/width="594mm" height="841mm"/);});
