import test from "node:test";
import assert from "node:assert/strict";
import {calculateTaktTime,calculateLineBalance,calculateOee,calculateEconomicOrderQuantity,calculateReorderPoint,calculateProductionCapacity,calculateBreakEven} from "../industrial-engine.mjs";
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

test("production capacity calculates theoretical output and utilization",()=>{const r=calculateProductionCapacity({availableTimeMinutes:420,cycleTimeMinutes:2,plannedUnits:180});assert.equal(r.theoreticalCapacityUnits,210);assert.equal(r.wholeUnitCapacity,210);assert.equal(r.utilizationPercent,180/210*100)});
test("production capacity rejects invalid cycle time and planned output",()=>{assert.throws(()=>calculateProductionCapacity({availableTimeMinutes:420,cycleTimeMinutes:0}),/Cycle time/);assert.throws(()=>calculateProductionCapacity({availableTimeMinutes:420,cycleTimeMinutes:2,plannedUnits:-1}),/Planned units/)});
test("break-even calculates contribution margin, units, revenue and planned profit",()=>{const r=calculateBreakEven({fixedCosts:10000,variableCostPerUnit:30,sellingPricePerUnit:50,plannedUnits:700});assert.equal(r.contributionMarginPerUnit,20);assert.equal(r.breakEvenUnits,500);assert.equal(r.breakEvenWholeUnits,500);assert.equal(r.breakEvenRevenue,25000);assert.equal(r.plannedOperatingProfit,4000);assert.equal(r.marginOfSafetyUnits,200)});
test("break-even rejects selling price at or below variable cost",()=>{assert.throws(()=>calculateBreakEven({fixedCosts:100,variableCostPerUnit:20,sellingPricePerUnit:20}),/must exceed/);assert.throws(()=>calculateBreakEven({fixedCosts:-1,variableCostPerUnit:2,sellingPricePerUnit:3}),/Fixed costs/)});

test("industrial workbench exposes production capacity and break-even calculators",async()=>{
 const {readFile}=await import("node:fs/promises");
 const source=await readFile(new URL("../specialty-tools.js",import.meta.url),"utf8");
 const start=source.indexOf("function showIndustrialStudio()");
 const end=source.indexOf("\\nfunction showMechanicalStudio()",start);
 const studio=source.slice(start,end);
 assert.match(studio,/\["capacity","الطاقة الإنتاجية والاستغلال"\]/);
 assert.match(studio,/\["breakEven","تحليل نقطة التعادل"\]/);
 assert.match(studio,/calculateProductionCapacity\(values\)/);
 assert.match(studio,/calculateBreakEven\(values\)/);
});
