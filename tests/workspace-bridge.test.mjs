import test from "node:test";
import assert from "node:assert/strict";
import { createLovaWorkspacePackage, validateLovaWorkspacePackage, mergeLovaWorkspacePackage, recordLovaWorkspaceActivity, getLovaWorkspaceSummary } from "../workspace-bridge.mjs";

test("workspace activity records the active editor in the shared project hub",()=>{
 const project={id:"p-1",name:"Interior"};
 recordLovaWorkspaceActivity(project,"interiorRevit","2026-12-15T10:00:00.000Z");
 assert.equal(project.specialtyWorkspace._hub.activeEditorId,"interiorRevit");
 assert.equal(project.specialtyWorkspace._hub.programs.interiorRevit.lastSavedAt,"2026-12-15T10:00:00.000Z");
});

test("workspace package exports editor snapshots but not internal hub metadata",()=>{
 const project={id:"p-1",name:"Interior",specialtyWorkspace:{interiorRevit:{model:{elements:[1]}},blender:{scene:{objects:[2]}},_hub:{activeEditorId:"blender"}}};
 const pack=createLovaWorkspacePackage(project,{activeEditorId:"blender",exportedAt:"2026-12-15T10:00:00.000Z"});
 assert.equal(pack.format,"lova-project-workspace");
 assert.deepEqual(Object.keys(pack.project.specialtyWorkspace).sort(),["blender","interiorRevit"]);
 assert.equal(validateLovaWorkspacePackage(pack).project.activeEditorId,"blender");
});

test("workspace package import merges editor snapshots without deleting unrelated work",()=>{
 const target={id:"local",name:"My local project",specialtyWorkspace:{cad:{layers:[1]},blender:{old:true}}};
 const pack=createLovaWorkspacePackage({id:"source",name:"Source",specialtyWorkspace:{interiorRevit:{model:{levels:[1]}},blender:{scene:{objects:[1]}}}});
 const merged=mergeLovaWorkspacePackage(target,pack,{updatedAt:"2026-12-15T11:00:00.000Z"});
 assert.deepEqual(Object.keys(merged.specialtyWorkspace).sort(),["_hub","blender","cad","interiorRevit"]);
 assert.deepEqual(merged.specialtyWorkspace.blender,{scene:{objects:[1]}});
 assert.deepEqual(merged.specialtyWorkspace.cad,{layers:[1]});
 assert.equal(merged.id,"local");
 assert.equal(merged.specialtyWorkspace._hub.importedFrom.projectId,"source");
});

test("workspace package replace mode and invalid package guards work",()=>{
 const target={id:"p",specialtyWorkspace:{cad:{}}};
 const pack=createLovaWorkspacePackage({id:"src",specialtyWorkspace:{blender:{}}});
 const replaced=mergeLovaWorkspacePackage(target,pack,{replace:true});
 assert.deepEqual(Object.keys(replaced.specialtyWorkspace).sort(),["_hub","blender"]);
 assert.throws(()=>validateLovaWorkspacePackage({format:"wrong",version:1,project:{specialtyWorkspace:{}}}),/غير مدعوم/);
 assert.throws(()=>validateLovaWorkspacePackage({format:"lova-project-workspace",version:1,project:{specialtyWorkspace:{"bad id":{}}}}),/غير صالح/);
 assert.throws(()=>validateLovaWorkspacePackage("not json"),/JSON صالح/);
});

test("workspace summary lists programs and current editor",()=>{
 const summary=getLovaWorkspaceSummary({id:"p",name:"P",specialtyWorkspace:{_hub:{activeEditorId:"blender"},blender:{},interiorRevit:{}}});
 assert.equal(summary.editorCount,2);
 assert.equal(summary.activeEditorId,"blender");
});
