import test from "node:test";
import assert from "node:assert/strict";
import {calculatePlantPopulation,calculateIrrigationVolume,calculateFertilizerRequirement,calculateSeedRate,calculateCropWaterRequirement,calculateIrrigationSchedule} from "../agriculture-engine.mjs";
test("plant population uses row and within-row spacing per hectare",()=>{const r=calculatePlantPopulation({rowSpacingM:.5,plantSpacingM:.25,areaHa:2});assert.equal(r.plantsPerHa,80000);assert.equal(r.totalPlants,160000)});
test("irrigation volume converts millimetres over hectares and adjusts application efficiency",()=>{const r=calculateIrrigationVolume({areaHa:2,depthMm:25,efficiencyPercent:80});assert.equal(r.netVolumeM3,500);assert.equal(r.grossVolumeM3,625)});
test("fertilizer calculator converts nutrient target to commercial product mass",()=>{const r=calculateFertilizerRequirement({areaHa:3,targetNkgPerHa:120,fertilizerNPercent:46});assert.equal(r.nutrientRequiredKg,360);assert.ok(Math.abs(r.fertilizerRequiredKg-360/.46)<1e-9)});
test("seed rate adjusts for germination and purity percentages",()=>{const r=calculateSeedRate({areaHa:2,recommendedSeedRateKgHa:100,germinationPercent:90,purityPercent:98});assert.ok(Math.abs(r.adjustedRateKgHa-100/.882)<1e-9);assert.ok(Math.abs(r.totalSeedKg-200/.882)<1e-9)});
test("agriculture calculators reject invalid physical inputs",()=>{assert.throws(()=>calculatePlantPopulation({rowSpacingM:0,plantSpacingM:1}),/Row spacing/);assert.throws(()=>calculateIrrigationVolume({areaHa:1,depthMm:10,efficiencyPercent:0}),/efficiency/);assert.throws(()=>calculateFertilizerRequirement({areaHa:1,targetNkgPerHa:50,fertilizerNPercent:0}),/percentage/);assert.throws(()=>calculateSeedRate({areaHa:1,recommendedSeedRateKgHa:20,germinationPercent:101,purityPercent:90}),/Germination/);});

test("crop water requirement combines ET0, crop coefficient, effective rainfall and application efficiency",()=>{
 const r=calculateCropWaterRequirement({areaHa:2,referenceEt0MmPerDay:5,cropCoefficient:1.2,effectiveRainfallMmPerDay:2,efficiencyPercent:80,seasonDays:10});
 assert.equal(r.cropWaterUseMmPerDay,6);
 assert.equal(r.netIrrigationMmPerDay,4);
 assert.equal(r.grossIrrigationMmPerDay,5);
 assert.equal(r.grossVolumeM3PerDay,100);
 assert.equal(r.seasonalGrossVolumeM3,1000);
});
test("crop water calculator caps effective rainfall at crop use and reports excess",()=>{
 const r=calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:4,cropCoefficient:1,effectiveRainfallMmPerDay:6,efficiencyPercent:80});
 assert.equal(r.netIrrigationMmPerDay,0);
 assert.equal(r.excessRainfallMmPerDay,2);
 assert.equal(r.grossVolumeM3PerDay,0);
});
test("crop water calculator rejects invalid ET, coefficient, rainfall, efficiency and season",()=>{
 assert.throws(()=>calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:0,cropCoefficient:1}),/Reference evapotranspiration/);
 assert.throws(()=>calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:4,cropCoefficient:0}),/Crop coefficient/);
 assert.throws(()=>calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:4,cropCoefficient:1,effectiveRainfallMmPerDay:-1}),/Effective rainfall/);
 assert.throws(()=>calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:4,cropCoefficient:1,efficiencyPercent:0}),/efficiency/);
 assert.throws(()=>calculateCropWaterRequirement({areaHa:1,referenceEt0MmPerDay:4,cropCoefficient:1,seasonDays:1.5}),/Season days/);
});

test("irrigation schedule converts required gross water volume into pump runtime and operating days",()=>{
 const r=calculateIrrigationSchedule({grossVolumeM3:1000,flowRateM3PerHour:25,availableHoursPerDay:8});
 assert.equal(r.requiredRuntimeHours,40);
 assert.equal(r.operatingDays,5);
 assert.equal(r.lastDayRuntimeHours,8);
 assert.equal(r.dailyCapacityM3,200);
});
test("irrigation schedule handles a partial final day and rejects invalid capacity",()=>{
 const r=calculateIrrigationSchedule({grossVolumeM3:1001,flowRateM3PerHour:25,availableHoursPerDay:8});
 assert.equal(r.operatingDays,6);
 assert.ok(Math.abs(r.lastDayRuntimeHours-0.04)<1e-9);
 assert.throws(()=>calculateIrrigationSchedule({grossVolumeM3:100,flowRateM3PerHour:0,availableHoursPerDay:8}),/flow rate/i);
 assert.throws(()=>calculateIrrigationSchedule({grossVolumeM3:100,flowRateM3PerHour:10,availableHoursPerDay:25}),/24/);
});
