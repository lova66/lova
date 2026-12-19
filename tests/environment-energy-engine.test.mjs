import test from "node:test";
import assert from "node:assert/strict";
import {calculatePvYield,calculateEnergyEmissions,calculateEnergySavings,calculateSimplePayback,calculateEnergyIntensity} from "../environment-energy-engine.mjs";

test("PV yield applies capacity, specific yield and performance ratio",()=>{
 const r=calculatePvYield({peakPowerKw:5,specificYieldKwhPerKwpYear:1600,performanceRatio:.8,days:365});
 assert.equal(r.annualEnergyKwh,6400);
 assert.equal(r.periodEnergyKwh,6400);
});
test("PV yield rejects impossible performance ratio",()=>assert.throws(()=>calculatePvYield({peakPowerKw:1,specificYieldKwhPerKwpYear:1000,performanceRatio:1.2}),/<= 1/));
test("emissions retain explicit user-supplied factors",()=>{
 const r=calculateEnergyEmissions({electricityKwh:1000,fuelKwh:500,electricityFactorKgPerKwh:.4,fuelFactorKgPerKwh:.2});
 assert.equal(r.totalKgCo2e,500);
});
test("energy savings and percentage are calculated from baseline",()=>{
 const r=calculateEnergySavings({baselineKwh:1000,proposedKwh:750,tariffPerKwh:.2});
 assert.deepEqual([r.savedKwh,r.savingsPercent,r.costSavings],[250,25,50]);
});
test("simple payback uses net annual savings",()=>{
 assert.equal(calculateSimplePayback({capitalCost:10000,annualSavings:3000,annualMaintenanceCost:500}).simplePaybackYears,4);
});
test("energy intensity uses floor area",()=>assert.equal(calculateEnergyIntensity({annualEnergyKwh:12000,floorAreaM2:100}).energyIntensityKwhPerM2,120));
test("invalid inputs are rejected",()=>{
 assert.throws(()=>calculateEnergySavings({baselineKwh:10,proposedKwh:11,tariffPerKwh:1}),/<= baselineKwh/);
 assert.throws(()=>calculateSimplePayback({capitalCost:1,annualSavings:0}),/net savings/);
});
test("specialty UI imports and exposes the EcoEnergy editor",async()=>{
 const fs=await import("node:fs/promises");
 const source=await fs.readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/environment-energy-engine\.mjs/);
 assert.match(source,/id:"ecoenergy"/);
 assert.match(source,/showEnvironmentEnergyStudio/);
});
