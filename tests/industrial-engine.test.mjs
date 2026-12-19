import test from "node:test";
import assert from "node:assert/strict";
import {calculateTaktTime,calculateLineBalance,calculateOee,calculateEconomicOrderQuantity,calculateReorderPoint} from "../industrial-engine.mjs";
test("takt time divides available production time by customer demand",()=>{const r=calculateTaktTime({availableTimeMinutes:420,customerDemand:210});assert.equal(r.taktTimeMinutes,2)});
test("line balance reports efficiency, delay and minimum stations",()=>{const r=calculateLineBalance({taskTimesMinutes:[2,3,4],stationCount:5,cycleTimeMinutes:2});assert.equal(r.totalTaskTimeMinutes,9);assert.equal(r.efficiencyPercent,90);assert.equal(r.balanceDelayPercent,10);assert.equal(r.theoreticalMinimumStations,5)});
test("line balance rejects overloaded station capacity",()=>{assert.throws(()=>calculateLineBalance({taskTimesMinutes:[4,4],stationCount:2,cycleTimeMinutes:3}),/exceeds/);assert.throws(()=>calculateLineBalance({taskTimesMinutes:[2,-1],stationCount:2,cycleTimeMinutes:3}),/task times/)});
test("OEE multiplies availability, performance and quality rates",()=>{const r=calculateOee({availabilityPercent:90,performancePercent:80,qualityPercent:95});assert.equal(r.oeePercent,68.4)});
test("EOQ returns optimal order size and annual cycle metrics",()=>{const r=calculateEconomicOrderQuantity({annualDemandUnits:10000,orderingCostPerOrder:50,holdingCostPerUnitYear:2});assert.equal(r.economicOrderQuantity,Math.sqrt(500000));assert.ok(r.ordersPerYear>0);assert.equal(r.averageCycleStock,r.economicOrderQuantity/2)});
test("reorder point adds lead-time demand and safety stock",()=>{const r=calculateReorderPoint({averageDailyDemand:40,leadTimeDays:5,safetyStockUnits:30});assert.equal(r.reorderPointUnits,230)});
test("industrial calculators reject invalid inputs",()=>{assert.throws(()=>calculateTaktTime({availableTimeMinutes:0,customerDemand:2}),/Available time/);assert.throws(()=>calculateOee({availabilityPercent:101,performancePercent:90,qualityPercent:90}),/Availability/);assert.throws(()=>calculateEconomicOrderQuantity({annualDemandUnits:10,orderingCostPerOrder:0,holdingCostPerUnitYear:2}),/Ordering cost/);assert.throws(()=>calculateReorderPoint({averageDailyDemand:1,leadTimeDays:0}),/Lead time/)});

test("industrial specialty is connected to its native LOVA workbench",async()=>{
 const {readFile}=await import("node:fs/promises");
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 assert.match(source,/id:"industrial"[\s\S]*?kind:"industrial"[\s\S]*?specialties:\["industrial-engineering"\]/);
 assert.match(source,/function showIndustrialStudio\(/);
 assert.match(source,/editor\.kind==="industrial"\)showIndustrialStudio\(\)/);
});
