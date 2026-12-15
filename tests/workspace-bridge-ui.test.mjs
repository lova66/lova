import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

test("all five remaining interior workbenches are hosted inside the common LOVA workspace",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 for(const id of ["interiorRevit","blender","enscape","twinmotion","chiefArchitect"])assert.match(source,new RegExp('id:"'+id+'"'));
 assert.match(source,/function showSelected\(editorId\)/);
 assert.match(source,/enterProgramChrome\(editor,stage\)/);
 assert.match(source,/document\.body\.classList\.add\('lova-program-focused'\)/);
});

test("shared workspace hub exposes complete project package import and export",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/createLovaWorkspacePackage/);
 assert.match(source,/mergeLovaWorkspacePackage/);
 assert.match(source,/recordLovaWorkspaceActivity/);
 assert.match(source,/تصدير حزمة المشروع كاملة/);
 assert.match(source,/استيراد ودمج حزمة مشروع/);
 assert.match(source,/50\*1024\*1024/);
 assert.match(source,/window\.LOVAStorage\.saveProject\(next\)/);
});

test("every new program persists under its own editor id and records shared project activity",async()=>{
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 for(const id of ["interiorRevit","blender","enscape","twinmotion","chiefArchitect"])assert.ok(source.includes('"'+id+'"'));
 assert.match(source,/currentProject\.specialtyWorkspace\[editorId\]=snapshot/);
 assert.match(source,/recordLovaWorkspaceActivity\(currentProject,editorId\)/);
 assert.match(source,/currentProject\.specialtyWorkspaceActive=editorId/);
});

test("shared workspace package import does not overwrite the current project identity",async()=>{
 const source=await readFile(new URL("../workspace-bridge.mjs",import.meta.url),"utf8");
 assert.match(source,/const next = \{ \.\.\.targetProject, specialtyWorkspace: merged/);
 assert.match(source,/projectId: payload\.project\.id/);
 assert.match(source,/function mergeLovaWorkspacePackage/);
});
