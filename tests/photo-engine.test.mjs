import test from "node:test";
import assert from "node:assert/strict";
import {createPhotoProject,validatePhotoSettings,calculatePhotoCropRect,applyPhotoAdjustments,calculatePhotoHistogram} from "../photo-engine.mjs";
test("creates a valid local photo project with neutral adjustments",()=>{const project=createPhotoProject({id:"photo-a"});assert.equal(project.id,"photo-a");assert.equal(validatePhotoSettings(project.settings).valid,true);});
test("center crop calculates exact supported aspect ratios",()=>{const square=calculatePhotoCropRect(1600,900,"1:1");assert.equal(square.width,900);assert.equal(square.x,350);const portrait=calculatePhotoCropRect(1200,1800,"4:5");assert.equal(portrait.height,1500);assert.equal(portrait.y,150);});
test("pixel adjustment applies exposure and preserves alpha",()=>{const input={width:1,height:1,data:new Uint8ClampedArray([50,80,100,128])};const result=applyPhotoAdjustments(input,{exposure:1,brightness:1,contrast:1,saturation:1,temperature:0,tint:0,rotation:0,aspect:"free"});assert.deepEqual(Array.from(result.data),[100,160,200,128]);assert.notEqual(result.data,input.data);});
test("temperature and tint change color channels independently",()=>{const input={width:1,height:1,data:new Uint8ClampedArray([100,100,100,255])};const result=applyPhotoAdjustments(input,{temperature:50,tint:40});assert.ok(result.data[0]>result.data[2]);assert.ok(result.data[1]>100);});
test("rejects invalid settings, ratios and image dimensions",()=>{assert.equal(validatePhotoSettings({exposure:9}).valid,false);assert.throws(()=>calculatePhotoCropRect(0,100,"1:1"),/dimensions/);assert.throws(()=>calculatePhotoCropRect(100,100,"2:0"),/ratio/);});

test("sharpening enhances a local bright detail and leaves source unchanged",()=>{const data=new Uint8ClampedArray(36);for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=100;data[i+3]=255;}const center=16;data[center]=data[center+1]=data[center+2]=150;const original=new Uint8ClampedArray(data);const result=applyPhotoAdjustments({width:3,height:3,data},{sharpen:100});assert.ok(result.data[center]>150);assert.deepEqual(data,original);});
test("vignette darkens image corners while retaining center brightness",()=>{const data=new Uint8ClampedArray(36);for(let i=0;i<data.length;i+=4){data[i]=data[i+1]=data[i+2]=100;data[i+3]=255;}const result=applyPhotoAdjustments({width:3,height:3,data},{vignette:100});assert.equal(result.data[16],100);assert.ok(result.data[0]<result.data[16]);});
test("photo detail effects are range validated",()=>{assert.equal(validatePhotoSettings({...createPhotoProject().settings,sharpen:100,vignette:100}).valid,true);assert.equal(validatePhotoSettings({...createPhotoProject().settings,sharpen:101}).valid,false);assert.equal(validatePhotoSettings({...createPhotoProject().settings,vignette:-1}).valid,false);});

test("photo histogram counts RGB and luminance bins and ignores transparent pixels",async()=>{
 const {calculatePhotoHistogram}=await import("../photo-engine.mjs");
 const histogram=calculatePhotoHistogram({width:2,height:1,data:new Uint8ClampedArray([255,0,0,255,0,255,0,0])});
 assert.equal(histogram.samples,1);assert.equal(histogram.red[255],1);assert.equal(histogram.green[0],1);assert.equal(histogram.blue[0],1);assert.equal(histogram.luminance[54],1);
});
test("photo histogram validates image buffers and bin counts",async()=>{
 const {calculatePhotoHistogram}=await import("../photo-engine.mjs");
 assert.throws(()=>calculatePhotoHistogram({width:0,height:1,data:new Uint8ClampedArray()}),/valid RGBA/);
 assert.throws(()=>calculatePhotoHistogram({width:1,height:1,data:new Uint8ClampedArray(4)},1),/bins/);
});

test("photo histogram reports clipped shadows and highlights while ignoring transparent pixels",()=>{
 const histogram=calculatePhotoHistogram({width:4,height:1,data:new Uint8ClampedArray([0,0,0,255,255,255,255,255,128,128,128,255,255,0,0,0])});
 assert.equal(histogram.samples,3);
 assert.equal(histogram.clippedShadows,1);
 assert.equal(histogram.clippedHighlights,1);
 assert.ok(Math.abs(histogram.shadowClipPercent-100/3)<1e-10);
 assert.ok(Math.abs(histogram.highlightClipPercent-100/3)<1e-10);
});
