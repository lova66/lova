import test from "node:test";
import assert from "node:assert/strict";
import {createPhotoProject,createPhotoHistory} from "../photo-engine.mjs";

test("photo history restores settings through undo and redo",()=>{
 const initial=createPhotoProject({id:"history-photo"});
 const history=createPhotoHistory(initial);
 const edited={...initial,settings:{...initial.settings,exposure:1}};
 history.push(edited);
 assert.equal(history.current.settings.exposure,1);
 assert.equal(history.canUndo,true);
 assert.equal(history.undo().settings.exposure,0);
 assert.equal(history.canRedo,true);
 assert.equal(history.redo().settings.exposure,1);
});
test("photo history branches cleanly after undo and clones snapshots",()=>{
 const initial=createPhotoProject();
 const history=createPhotoHistory(initial,3);
 const first={...initial,settings:{...initial.settings,brightness:1.2}};
 history.push(first);
 history.push({...first,settings:{...first.settings,contrast:1.4}});
 history.undo();
 const branch={...history.current,settings:{...history.current.settings,saturation:1.5}};
 history.push(branch);
 assert.equal(history.canRedo,false);
 assert.equal(history.current.settings.saturation,1.5);
 first.settings.brightness=1.8;
 assert.equal(history.undo().settings.brightness,1.2);
});
test("photo history enforces a minimum limit and bounds retained entries",()=>{
 assert.throws(()=>createPhotoHistory(createPhotoProject(),1),/at least 2/);
 const history=createPhotoHistory(createPhotoProject(),2);
 history.push({id:"p",settings:{exposure:1}});
 history.push({id:"p",settings:{exposure:2}});
 history.undo();
 assert.equal(history.undo().settings.exposure,1);
 assert.equal(history.canUndo,false);
});
