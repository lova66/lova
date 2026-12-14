import test from "node:test";
import assert from "node:assert/strict";
import {createPhotoProject,createPhotoHistory,applyPhotoAdjustments,validatePhotoSettings} from "../photo-engine.mjs";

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

test("photo sharpening increases local edge contrast without mutating source pixels",()=>{
 const pixels=new Uint8ClampedArray(3*3*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=100;pixels[i+1]=100;pixels[i+2]=100;pixels[i+3]=255}const center=(1*3+1)*4;pixels[center]=150;pixels[center+1]=150;pixels[center+2]=150;const before=new Uint8ClampedArray(pixels);const result=applyPhotoAdjustments({data:pixels,width:3,height:3},{sharpen:100});assert.ok(result.data[center]>150);assert.deepEqual(pixels,before);assert.equal(result.data[center+3],255);
});
test("photo vignette darkens corners more than the image center",()=>{
 const pixels=new Uint8ClampedArray(3*3*4);for(let i=0;i<pixels.length;i+=4){pixels[i]=pixels[i+1]=pixels[i+2]=100;pixels[i+3]=255}const result=applyPhotoAdjustments({data:pixels,width:3,height:3},{vignette:100});const center=(1*3+1)*4,corner=0;assert.equal(result.data[center],100);assert.ok(result.data[corner]<result.data[center]);
});
test("photo sharpening and vignette settings are range-validated",()=>{
 assert.equal(validatePhotoSettings({...createPhotoProject().settings,sharpen:100,vignette:100}).valid,true);assert.equal(validatePhotoSettings({...createPhotoProject().settings,sharpen:101}).valid,false);assert.equal(validatePhotoSettings({...createPhotoProject().settings,vignette:-1}).valid,false);
});
