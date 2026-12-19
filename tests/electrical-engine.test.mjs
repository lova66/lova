import test from "node:test";
import assert from "node:assert/strict";
import {calculateOhmsLaw,calculateResistorNetwork,calculateLedResistor,calculateRcTimeConstant,calculateSinglePhaseAcPower} from "../electrical-engine.mjs";
test("Ohm's law returns current and DC power",()=>{const r=calculateOhmsLaw({voltageV:12,resistanceOhm:1000});assert.equal(r.currentA,.012);assert.ok(Math.abs(r.powerW-.144)<1e-12)});
test("series and parallel resistor networks calculate equivalent resistance",()=>{assert.equal(calculateResistorNetwork({resistorsOhm:[100,200,300],connection:"series"}).equivalentOhm,600);assert.ok(Math.abs(calculateResistorNetwork({resistorsOhm:[100,100],connection:"parallel"}).equivalentOhm-50)<1e-12)});
test("LED resistor calculator selects an E12 value at or above required resistance",()=>{const r=calculateLedResistor({supplyVoltageV:12,forwardVoltageV:2,currentMA:20});assert.equal(r.requiredOhm,500);assert.ok(r.recommendedOhm>=r.requiredOhm);assert.ok(r.resistorPowerW>0)});
test("RC time constant returns 3 tau and 5 tau intervals",()=>{const r=calculateRcTimeConstant({resistanceKOhm:10,capacitanceMicroF:100});assert.equal(r.tauMs,1000);assert.equal(r.threeTauMs,3000);assert.equal(r.fiveTauMs,5000)});
test("single phase AC calculator separates real, apparent and reactive power",()=>{const r=calculateSinglePhaseAcPower({voltageRmsV:230,currentRmsA:5,powerFactor:.8});assert.equal(r.apparentVA,1150);assert.equal(r.realW,920);assert.equal(r.reactiveVAR,690)});
test("electrical calculators reject invalid electrical inputs",()=>{assert.throws(()=>calculateOhmsLaw({voltageV:12,resistanceOhm:0}),/Resistance/);assert.throws(()=>calculateResistorNetwork({resistorsOhm:[10,-2]}),/positive/);assert.throws(()=>calculateLedResistor({supplyVoltageV:2,forwardVoltageV:3,currentMA:20}),/Supply voltage/);assert.throws(()=>calculateRcTimeConstant({resistanceKOhm:1,capacitanceMicroF:0}),/Capacitance/);assert.throws(()=>calculateSinglePhaseAcPower({voltageRmsV:230,currentRmsA:1,powerFactor:1.2}),/Power factor/)});

test("balanced three-phase power separates apparent, real and reactive power",async()=>{
 const {calculateThreePhasePower}=await import("../electrical-engine.mjs");
 const result=calculateThreePhasePower({lineVoltageV:400,lineCurrentA:10,powerFactor:.8});
 assert.ok(Math.abs(result.apparentVA-Math.sqrt(3)*4000)<1e-9);
 assert.ok(Math.abs(result.realW-Math.sqrt(3)*4000*.8)<1e-9);
 assert.ok(Math.abs(result.reactiveVAR-Math.sqrt(3)*4000*.6)<1e-9);
 assert.equal(result.phaseCount,3);
});
test("three-phase power rejects invalid line voltage, current and power factor",async()=>{
 const {calculateThreePhasePower}=await import("../electrical-engine.mjs");
 assert.throws(()=>calculateThreePhasePower({lineVoltageV:0,lineCurrentA:10,powerFactor:.8}),/Line voltage/);
 assert.throws(()=>calculateThreePhasePower({lineVoltageV:400,lineCurrentA:-1,powerFactor:.8}),/Line current/);
 assert.throws(()=>calculateThreePhasePower({lineVoltageV:400,lineCurrentA:10,powerFactor:1.2}),/Power factor/);
});
test("electrical workbench exposes the balanced three-phase calculator",async()=>{
 const {readFile}=await import("node:fs/promises");
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 const start=source.indexOf("function showElectricalStudio()");
 const end=source.indexOf("\nfunction showMechanicalStudio()",start);
 const studio=source.slice(start,end);
 assert.match(studio,/\["threePhase","القدرة ثلاثية الطور المتزنة"\]/);
 assert.match(studio,/calculateThreePhasePower\(values\)/);
 assert.match(studio,/lineVoltageV/);
});
