import test from "node:test";
import assert from "node:assert/strict";
import {createArchitectureSheetSvg} from "../architecture-sheets.mjs";
import {createArchitectureModel} from "../architecture-engine.mjs";
const model=createArchitectureModel({id:"sheet-test",title:"Villa"});
model.data.elements.push(
{id:"w1",type:"wall",levelId:"level-1",x:0,y:0,width:8,height:.2,properties:{zHeight:3}},
{id:"w2",type:"wall",levelId:"level-1",x:0,y:0,width:.2,height:6,properties:{zHeight:3}},
{id:"d1",type:"door",wallId:"w1",levelId:"level-1",x:1,y:.02,width:1,height:.1,properties:{zHeight:2.1}},
{id:"r1",type:"room",levelId:"level-1",x:.2,y:.2,width:7.6,height:5.6,label:"Living",properties:{}}
);
test("creates a vector A3 architecture sheet with plan, elevations and title block",()=>{const svg=createArchitectureSheetSvg(model,{format:"A3",scale:100});assert.match(svg,/width="420mm"/);assert.match(svg,/المسقط الأفقي/);assert.match(svg,/الواجهة الأمامية/);assert.match(svg,/الواجهة الجانبية/);assert.match(svg,/المقطع المعماري/);assert.match(svg,/>N</);assert.match(svg,/1 m/);assert.match(svg,/Villa/);});
test("supports A2 sheets and selected levels",()=>{const svg=createArchitectureSheetSvg(model,{format:"A2",scale:50,levelId:"level-1"});assert.match(svg,/width="594mm"/);assert.match(svg,/A2 · 1:50/);});
test("rejects unsupported formats, scales and drawings that do not fit",()=>{assert.throws(()=>createArchitectureSheetSvg(model,{format:"A1"}),/A3\/A2/);assert.throws(()=>createArchitectureSheetSvg(model,{scale:75}),/A3\/A2/);const huge=structuredClone(model);huge.data.elements[0].width=100;assert.throws(()=>createArchitectureSheetSvg(huge,{scale:20}),/exceeds its viewport/);});
test("north arrow follows the project's site north angle",()=>{const rotated=structuredClone(model);rotated.data.site.northAngle=30;const svg=createArchitectureSheetSvg(rotated,{format:"A3",scale:100});assert.match(svg,/rotate\(30 /);});
