import test from "node:test";
import assert from "node:assert/strict";
import {calculateSimplySupportedBeam,calculateConcreteVolume,calculateRebarMass,calculateFootingBearingPressure,calculateColumnAxialStress} from "../civil-engine.mjs";
test("simply supported beam returns reactions, shear, moment and elastic deflection",()=>{
 const r=calculateSimplySupportedBeam({spanM:6,udlKNPerM:5,pointLoadKN:10,elasticModulusGPa:25,inertiaCm4:50000});
 assert.equal(r.reactionKN,20);assert.equal(r.maximumShearKN,20);assert.equal(r.maximumMomentKNm,37.5);assert.ok(r.midspanDeflectionMm>0);
});
test("concrete quantity calculator multiplies prism volume by count",()=>{
 const r=calculateConcreteVolume({lengthM:5,widthM:4,heightM:.15,quantity:3});assert.equal(r.unitVolumeM3,3);assert.equal(r.totalVolumeM3,9);
});
test("rebar mass calculator uses the d-squared over 162 approximation",()=>{
 const r=calculateRebarMass({diameterMm:16,lengthM:12,quantity:10});assert.ok(Math.abs(r.massPerMeterKg-256/162)<1e-12);assert.ok(Math.abs(r.totalMassKg-(256/162)*120)<1e-9);
});
test("footing average pressure compares with the user-provided allowable pressure",()=>{
 const r=calculateFootingBearingPressure({axialLoadKN:500,lengthM:2,widthM:2,allowablePressureKPa:150});assert.equal(r.actualPressureKPa,125);assert.equal(r.withinAllowable,true);assert.ok(Math.abs(r.utilizationRatio-5/6)<1e-12);
});
test("column axial stress uses load divided by gross rectangular section area",()=>{
 const r=calculateColumnAxialStress({axialLoadKN:500,widthMm:300,depthMm:300});assert.equal(r.areaMm2,90000);assert.ok(Math.abs(r.axialStressMPa-500000/90000)<1e-12);
});
test("engineering calculators reject non-finite and non-positive dimensions",()=>{
 assert.throws(()=>calculateSimplySupportedBeam({spanM:0}),/Span/);assert.throws(()=>calculateConcreteVolume({lengthM:1,widthM:1,heightM:-1}),/Height/);assert.throws(()=>calculateRebarMass({diameterMm:16,lengthM:0}),/Length/);assert.throws(()=>calculateFootingBearingPressure({axialLoadKN:5,lengthM:1,widthM:1,allowablePressureKPa:0}),/Allowable pressure/);assert.throws(()=>calculateColumnAxialStress({axialLoadKN:5,widthMm:0,depthMm:1}),/Column width/);
});
