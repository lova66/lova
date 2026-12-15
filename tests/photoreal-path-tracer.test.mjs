import test from "node:test";
import assert from "node:assert/strict";
import {renderPathTracedImage} from "../photoreal-path-tracer.mjs";
const triangles=[
 {a:{x:-2,y:-2,z:0},b:{x:2,y:-2,z:0},c:{x:2,y:2,z:0},material:{color:"#c8b99e",roughness:.8,metalness:0}},
 {a:{x:-2,y:-2,z:0},b:{x:2,y:2,z:0},c:{x:-2,y:2,z:0},material:{color:"#c8b99e",roughness:.8,metalness:0}},
 {a:{x:-2,y:1,z:0},b:{x:2,y:1,z:0},c:{x:0,y:1,z:3},material:{color:"#a8794d",roughness:.35,metalness:.1}}
];
test("CPU path tracer produces a valid RGBA image from world-space triangles",()=>{
 const image=renderPathTracedImage({triangles,width:48,height:32,samples:1,bounces:2});
 assert.equal(image.width,48);assert.equal(image.height,32);assert.equal(image.pixels.length,48*32*4);
 assert.equal(image.renderer,"LOVA CPU path tracer");assert.ok(image.triangleCount>=3);
 assert.ok(image.pixels.some((v,i)=>i%4!==3&&v>0));
});
test("CPU path tracer is deterministic for the same seed and scene",()=>{
 const a=renderPathTracedImage({triangles,width:40,height:28,samples:1,bounces:2,seed:12});
 const b=renderPathTracedImage({triangles,width:40,height:28,samples:1,bounces:2,seed:12});
 assert.deepEqual(a.pixels,b.pixels);
});
test("CPU path tracer changes output with exposure and environment",()=>{
 const base={triangles,width:40,height:28,samples:1,bounces:2,seed:21};
 const normal=renderPathTracedImage(base),bright=renderPathTracedImage({...base,exposure:1.5}),night=renderPathTracedImage({...base,environment:"night"});
 assert.notDeepEqual(normal.pixels,bright.pixels);assert.notDeepEqual(normal.pixels,night.pixels);
});
test("CPU path tracer rejects empty and oversized geometry and clamps render quality",()=>{
 assert.throws(()=>renderPathTracedImage({triangles:[]}),/at least one triangle/);
 assert.throws(()=>renderPathTracedImage({triangles:Array(12001).fill(triangles[0])}),/12000 triangle/);
 const low=renderPathTracedImage({triangles,width:8,height:8,samples:0,bounces:0});
 assert.equal(low.width,32);assert.equal(low.height,32);assert.equal(low.samples,1);assert.equal(low.bounces,1);
});

test("Procedural material patterns alter the path-traced image",()=>{const base={triangles:triangles.map(t=>({...t,material:{...t.material,pattern:"none"}})),width:40,height:28,samples:1,bounces:2,seed:9};const wood=renderPathTracedImage({...base,triangles:base.triangles.map(t=>({...t,material:{...t.material,pattern:"wood"}}))});const plain=renderPathTracedImage(base);assert.notDeepEqual(wood.pixels,plain.pixels)});

test("Equirectangular environment maps affect illumination and reflections",()=>{const map={width:4,height:2,pixels:new Uint8ClampedArray(Array.from({length:32},(_,i)=>i%4===3?255:i<16?245:20))};const args={triangles,width:40,height:28,samples:1,bounces:2,seed:4};const plain=renderPathTracedImage(args),mapped=renderPathTracedImage({...args,environmentMap:map});assert.notDeepEqual(plain.pixels,mapped.pixels)});

test("Dielectric transmission and index of refraction affect traced rays",()=>{const glass=triangles.map((triangle,index)=>({...triangle,material:{...triangle.material,transmission:index===2?1:0,ior:1.52}}));const opaque=renderPathTracedImage({triangles,width:48,height:32,samples:2,bounces:4,seed:77});const refractive=renderPathTracedImage({triangles:glass,width:48,height:32,samples:2,bounces:4,seed:77});assert.notDeepEqual(opaque.pixels,refractive.pixels)});

test("Edge-preserving denoising returns a complete image and can be disabled",()=>{const args={triangles,width:40,height:28,samples:1,bounces:2,seed:42};const filtered=renderPathTracedImage(args),raw=renderPathTracedImage({...args,denoise:false});assert.equal(filtered.pixels.length,raw.pixels.length);assert.equal(filtered.denoised,true);assert.equal(raw.denoised,false);assert.notDeepEqual(filtered.pixels,raw.pixels)});

test("UV-mapped albedo images modulate triangle material color with wrapped bilinear sampling",()=>{const mapped=triangles.map(t=>({...t,uvA:[0,0],uvB:[1,0],uvC:[1,1],material:{...t.material,albedoMap:{width:2,height:2,pixels:new Uint8ClampedArray([255,0,0,255,255,0,0,255,255,0,0,255,255,0,0,255])}}}));const plain=renderPathTracedImage({triangles,width:48,height:32,samples:2,bounces:2,seed:14});const textured=renderPathTracedImage({triangles:mapped,width:48,height:32,samples:2,bounces:2,seed:14});assert.notDeepEqual(textured.pixels,plain.pixels);});
test("UV image maps with invalid dimensions or incomplete pixels safely fall back to base material",()=>{const invalid=triangles.map(t=>({...t,uvA:[0,0],uvB:[1,0],uvC:[1,1],material:{...t.material,albedoMap:{width:4,height:4,pixels:[255,0]}}}));const a=renderPathTracedImage({triangles,width:40,height:28,samples:1,bounces:2,seed:19});const b=renderPathTracedImage({triangles:invalid,width:40,height:28,samples:1,bounces:2,seed:19});assert.deepEqual(a.pixels,b.pixels);});

test("normal maps perturb the hit normal and change rendered shading",()=>{const mapped=triangles.map(t=>({...t,uvA:[0,0],uvB:[1,0],uvC:[1,1],material:{...t.material,normalMap:{width:2,height:2,pixels:new Uint8ClampedArray([255,128,220,255,255,128,220,255,255,128,220,255,255,128,220,255])}}}));const plain=renderPathTracedImage({triangles,width:48,height:32,samples:2,bounces:2,seed:28});const result=renderPathTracedImage({triangles:mapped,width:48,height:32,samples:2,bounces:2,seed:28});assert.notDeepEqual(result.pixels,plain.pixels);});
test("ambient occlusion maps attenuate indirect ambient contribution",()=>{const mapped=triangles.map(t=>({...t,uvA:[0,0],uvB:[1,0],uvC:[1,1],material:{...t.material,aoMap:{width:2,height:2,pixels:new Uint8ClampedArray([32,32,32,255,32,32,32,255,32,32,32,255,32,32,32,255])}}}));const plain=renderPathTracedImage({triangles,width:48,height:32,samples:2,bounces:2,seed:32,ambient:.8});const result=renderPathTracedImage({triangles:mapped,width:48,height:32,samples:2,bounces:2,seed:32,ambient:.8});assert.notDeepEqual(result.pixels,plain.pixels);});
