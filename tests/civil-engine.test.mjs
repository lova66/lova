import test from "node:test";
import assert from "node:assert/strict";
import {calculateSimplySupportedBeam,calculateConcreteVolume,calculateRebarMass,calculateFootingBearingPressure,calculateColumnAxialStress,calculateEarthworkAverageEndArea,calculateSurveyCoordinate,calculateRoadCircularCurve} from "../civil-engine.mjs";
test("simply supported beam returns reactions, shear, moment and elastic deflection",()=>{
 const r=calculateSimplySupportedBeam({spanM:6,udlKNPerM:5,pointLoadKN:10,elasticModulusGPa:25,inertiaCm4:50000});
 assert.equal(r.reactionKN,20);assert.equal(r.maximumShearKN,20);assert.equal(r.maximumMomentKNm,37.5);assert.ok(Math.abs(r.midspanDeflectionMm-10.35)<1e-9);assert.ok(r.maximumDeflectionMm>=Math.abs(r.midspanDeflectionMm));
});
test("beam analysis returns sampled shear and moment diagrams with the central point-load jump",()=>{
 const result=calculateSimplySupportedBeam({spanM:6,udlKNPerM:5,pointLoadKN:10});
 const middle=result.stations.filter(point=>Math.abs(point.xM-3)<1e-9);
 assert.equal(middle.length,2);assert.equal(middle[0].side,"before-point-load");assert.equal(middle[1].side,"at");
 assert.equal(middle[0].shearKN-middle[1].shearKN,10);assert.equal(middle[0].momentKNm,middle[1].momentKNm);
 assert.equal(result.stations[0].shearKN,result.reactionKN);assert.equal(result.stations.at(-1).shearKN,-result.reactionKN);
 assert.ok(Math.abs(Math.max(...result.stations.map(point=>point.momentKNm))-result.maximumMomentKNm)<1e-9);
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

test("earthwork average end area calculator returns segment and total volume",()=>{
 const r=calculateEarthworkAverageEndArea({areaStartM2:12,areaEndM2:18,lengthM:20,segments:3});
 assert.equal(r.volumePerSegmentM3,300);assert.equal(r.totalVolumeM3,900);
 assert.throws(()=>calculateEarthworkAverageEndArea({areaStartM2:-1,areaEndM2:2,lengthM:5}),/Start cross-sectional area/);
});
test("survey coordinate calculator converts bearing and distance to east/north coordinates",()=>{
 const north=calculateSurveyCoordinate({startEastingM:100,startNorthingM:200,distanceM:10,azimuthDeg:0});
 assert.ok(Math.abs(north.endEastingM-100)<1e-10);assert.equal(north.endNorthingM,210);
 const east=calculateSurveyCoordinate({startEastingM:100,startNorthingM:200,distanceM:10,azimuthDeg:90});
 assert.ok(Math.abs(east.endEastingM-110)<1e-10);assert.ok(Math.abs(east.endNorthingM-200)<1e-10);
 assert.throws(()=>calculateSurveyCoordinate({startEastingM:0,startNorthingM:0,distanceM:5,azimuthDeg:361}),/Azimuth/);
});

test("road circular curve geometry returns tangent, arc, external and long chord lengths",()=>{
 const r=calculateRoadCircularCurve({radiusM:100,deflectionAngleDeg:60});
 assert.ok(Math.abs(r.tangentLengthM-100*Math.tan(Math.PI/6))<1e-10);
 assert.ok(Math.abs(r.curveLengthM-100*Math.PI/3)<1e-10);
 assert.ok(Math.abs(r.externalDistanceM-(100/Math.cos(Math.PI/6)-100))<1e-10);
 assert.ok(Math.abs(r.longChordM-100)<1e-10);
 assert.throws(()=>calculateRoadCircularCurve({radiusM:100,deflectionAngleDeg:0}),/Deflection angle/);
 assert.throws(()=>calculateRoadCircularCurve({radiusM:100,deflectionAngleDeg:180}),/Deflection angle/);
});


test("beam analysis supports off-centre and multiple point loads with asymmetric reactions",()=>{
 const single=calculateSimplySupportedBeam({spanM:6,pointLoadKN:10,pointLoadPositionM:2,udlKNPerM:0});
 assert.ok(Math.abs(single.leftReactionKN-10*4/6)<1e-10);
 assert.ok(Math.abs(single.rightReactionKN-10*2/6)<1e-10);
 assert.ok(Math.abs(single.maximumMomentKNm-10*2*4/6)<1e-9);
 assert.ok(single.maximumDeflectionMm>0);
 const multiple=calculateSimplySupportedBeam({spanM:8,udlKNPerM:2,pointLoads:[{positionM:2,loadKN:6},{positionM:6,loadKN:10}]});
 assert.ok(Math.abs(multiple.leftReactionKN+multiple.rightReactionKN-(2*8+16))<1e-10);
 assert.equal(multiple.pointLoads.length,2);
 assert.ok(multiple.stations.some(point=>point.side==="before-point-load"&&point.xM===2));
 assert.ok(multiple.maximumMomentKNm>0);
 assert.throws(()=>calculateSimplySupportedBeam({spanM:6,pointLoadKN:5,pointLoadPositionM:7}),/position/i);
 assert.throws(()=>calculateSimplySupportedBeam({spanM:6,pointLoads:[{positionM:2,loadKN:-1}]}),/Point load/);
});
