import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../specialty-tools.js",import.meta.url),"utf8");
const start=source.indexOf("function showGraphicStudio()");
const end=source.indexOf("\nfunction showVector()",start);
const studio=source.slice(start,end);
test("Graphic Design Studio provides bounded undo and redo snapshots",()=>{
 assert.match(studio,/const graphicHistory=\[\]/);
 assert.match(studio,/graphicHistory\.length>60/);
 assert.match(studio,/function undoGraphic\(\)/);
 assert.match(studio,/function redoGraphic\(\)/);
 assert.match(studio,/function restoreGraphicHistory\(index\)/);
 assert.match(studio,/const undo=btn\("تراجع",undoGraphic\),redo=btn\("إعادة",redoGraphic\)/);
});
test("Graphic Design Studio supports Ctrl+Z, Ctrl+Y and Shift+Ctrl+Z",()=>{
 assert.match(studio,/key==="z"\)\{event\.preventDefault\(\);event\.shiftKey\?redoGraphic\(\):undoGraphic\(\)/);
 assert.match(studio,/key==="y"\)\{event\.preventDefault\(\);redoGraphic\(\)/);
});
test("Graphic Design Studio records creation, styling, movement and ordering changes",()=>{
 assert.match(studio,/function commit\(\)\{save\(\)/);
 assert.match(studio,/function addShape\(kind,start,end\)/);
 assert.match(studio,/function applyStyle\(\)/);
 assert.match(studio,/function bringFront\(\)/);
 assert.match(studio,/function sendBack\(\)/);
 assert.match(studio,/graphicHistory\.push\(historySnapshot\(\)\)/);
});

test("Graphic Design Studio exposes horizontal, vertical and edge alignment",()=>{
 assert.match(studio,/function alignHorizontal\(\)/);
 assert.match(studio,/function alignVertical\(\)/);
 assert.match(studio,/function alignLeftEdge\(\)/);
 assert.match(studio,/function alignTopEdge\(\)/);
 assert.match(studio,/alignH=btn\("توسيط أفقي",alignHorizontal\)/);
 assert.match(studio,/alignV=btn\("توسيط عمودي",alignVertical\)/);
 assert.match(studio,/alignLeft=btn\("محاذاة لليسار",alignLeftEdge\)/);
 assert.match(studio,/alignTop=btn\("محاذاة للأعلى",alignTopEdge\)/);
});
test("Graphic alignment actions commit changes to undo history",()=>{
 for(const name of ["alignHorizontal","alignVertical","alignLeftEdge","alignTopEdge"]){
  const start=studio.indexOf("function "+name+"()");
  assert.notEqual(start,-1);
  const end=studio.indexOf("\n function ",start+10);
  const body=studio.slice(start,end<0?undefined:end);
  assert.match(body,/commit\(\)/,name+" must be undoable");
 }
});

test("Graphic Design Studio supports additive multi-selection and group dragging",()=>{
 assert.match(studio,/const selectedItems=new Set\(\)/);
 assert.match(studio,/function choose\(group,additive=false\)/);
 assert.match(studio,/choose\(hit,event\.shiftKey\|\|event\.ctrlKey\|\|event\.metaKey\)/);
 assert.match(studio,/drag\.positions\.forEach/);
});
test("Graphic Design Studio distributes three or more selected objects evenly",()=>{
 assert.match(studio,/function distributeItems\(axis\)/);
 assert.match(studio,/distributeH=btn\("توزيع أفقي"/);
 assert.match(studio,/distributeV=btn\("توزيع عمودي"/);
 assert.match(studio,/selectedItems\.size<3/);
 assert.match(studio,/moveGraphicItem\(entry\.item/);
 assert.match(studio,/commit\(\);status\.textContent=axis==="x"/);
});

test("Graphic multi-selection applies styles and layer ordering to every selected item",()=>{
 assert.match(studio,/for\(const item of selectedItems\)for\(const el of item\.children\)/);
 assert.match(studio,/Array\.from\(selectedItems\)\.forEach\(item=>svg\.append\(item\)\)/);
 assert.match(studio,/const ordered=Array\.from\(svg\.querySelectorAll\('\[data-item="1"\]'\)\)/);
});
