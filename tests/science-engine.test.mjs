import test from "node:test";
import assert from "node:assert/strict";
import {convertScienceUnit,calculateMolarity,calculateDilution,calculateIdealGas,fitLinearModel} from "../science-engine.mjs";
test("unit conversion handles metric and pressure units",()=>{
 assert.equal(convertScienceUnit({value:250,category:"length",from:"cm",to:"m"}).convertedValue,2.5);
 assert.equal(convertScienceUnit({value:1,category:"pressure",from:"atm",to:"Pa"}).convertedValue,101325);
});
test("temperature conversion uses absolute zero correctly",()=>{
 assert.equal(convertScienceUnit({value:0,category:"temperature",from:"C",to:"K"}).convertedValue,273.15);
 assert.throws(()=>convertScienceUnit({value:-274,category:"temperature",from:"C",to:"K"}),/absolute zero/);
});
test("molarity and dilution calculations preserve SI litre units",()=>{
 assert.equal(calculateMolarity({moles:0.5,volumeLiters:2}).molarityMolPerLiter,0.25);
 const r=calculateDilution({stockMolarity:2,targetMolarity:0.5,finalVolumeLiters:1});
 assert.equal(r.stockVolumeLiters,0.25);assert.equal(r.solventVolumeLiters,0.75);
});
test("ideal gas law calculates amount in moles",()=>{
 const r=calculateIdealGas({pressurePa:101325,volumeM3:0.024465,temperatureK:298.15});
 assert.ok(Math.abs(r.amountMol-1) < 0.002);
});
test("linear regression recovers a known line",()=>{
 const r=fitLinearModel({xValues:[1,2,3,4],yValues:[3,5,7,9]});
 assert.equal(r.slope,2);assert.equal(r.intercept,1);assert.equal(r.rSquared,1);
});
test("science engine rejects invalid or incompatible inputs",()=>{
 assert.throws(()=>convertScienceUnit({value:1,category:"mass",from:"kg",to:"L"}),/Unsupported/);
 assert.throws(()=>calculateMolarity({moles:1,volumeLiters:0}),/volume/);
 assert.throws(()=>calculateDilution({stockMolarity:1,targetMolarity:2,finalVolumeLiters:1}),/cannot exceed/);
 assert.throws(()=>calculateIdealGas({pressurePa:1,volumeM3:1,temperatureK:0}),/temperature/);
 assert.throws(()=>fitLinearModel({xValues:[2,2],yValues:[1,3]}),/variation/);
});
test("science lab is connected to the natural sciences specialty",async()=>{
 const {readFile}=await import("node:fs/promises");
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/id:"science"[\s\S]*?kind:"science"[\s\S]*?specialties:\["natural-sciences"\]/);
 assert.match(source,/function showScienceStudio\(/);
 assert.match(source,/editor\.kind==="science"\)showScienceStudio\(\)/);
});
