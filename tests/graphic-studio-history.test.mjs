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
