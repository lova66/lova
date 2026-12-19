const finite=Number.isFinite;
function positive(value,name){if(!finite(value)||value<=0)throw new RangeError(name+" must be positive and finite.")}
export function calculatePlantPopulation({rowSpacingM,plantSpacingM,areaHa=1}={}){positive(rowSpacingM,"Row spacing");positive(plantSpacingM,"Plant spacing");positive(areaHa,"Area");const plantsPerHa=10000/(rowSpacingM*plantSpacingM);return{plantsPerHa,totalPlants:plantsPerHa*areaHa,areaHa}}
export function calculateIrrigationVolume({areaHa,depthMm,efficiencyPercent=100}={}){positive(areaHa,"Area");positive(depthMm,"Irrigation depth");if(!finite(efficiencyPercent)||efficiencyPercent<=0||efficiencyPercent>100)throw new RangeError("Irrigation efficiency must be greater than 0 and at most 100 percent.");const netVolumeM3=areaHa*depthMm*10;return{netVolumeM3,grossVolumeM3:netVolumeM3/(efficiencyPercent/100),efficiencyPercent}}
export function calculateFertilizerRequirement({areaHa,targetNkgPerHa,fertilizerNPercent}={}){positive(areaHa,"Area");positive(targetNkgPerHa,"Target nitrogen rate");if(!finite(fertilizerNPercent)||fertilizerNPercent<=0||fertilizerNPercent>100)throw new RangeError("Fertilizer nitrogen percentage must be greater than 0 and at most 100.");const nutrientRequiredKg=areaHa*targetNkgPerHa;return{nutrientRequiredKg,fertilizerRequiredKg:nutrientRequiredKg/(fertilizerNPercent/100)}}
export function calculateSeedRate({areaHa,recommendedSeedRateKgHa,germinationPercent,purityPercent}={}){positive(areaHa,"Area");positive(recommendedSeedRateKgHa,"Recommended seed rate");for(const [value,name] of [[germinationPercent,"Germination percentage"],[purityPercent,"Purity percentage"]])if(!finite(value)||value<=0||value>100)throw new RangeError(name+" must be greater than 0 and at most 100.");const adjustedRateKgHa=recommendedSeedRateKgHa/((germinationPercent/100)*(purityPercent/100));return{adjustedRateKgHa,totalSeedKg:adjustedRateKgHa*areaHa}}

/**
 * Daily and seasonal crop-water balance using reference ET, crop coefficient,
 * effective rainfall and application efficiency. ET0 and rainfall are supplied
 * by the user; this function does not fetch weather or infer local conditions.
 */
export function calculateCropWaterRequirement({areaHa,referenceEt0MmPerDay,cropCoefficient,effectiveRainfallMmPerDay=0,efficiencyPercent=85,seasonDays=1}={}){
 positive(areaHa,"Area");
 positive(referenceEt0MmPerDay,"Reference evapotranspiration");
 if(!finite(cropCoefficient)||cropCoefficient<=0||cropCoefficient>3)throw new RangeError("Crop coefficient must be greater than 0 and at most 3.");
 if(!finite(effectiveRainfallMmPerDay)||effectiveRainfallMmPerDay<0)throw new RangeError("Effective rainfall must be non-negative and finite.");
 if(!finite(efficiencyPercent)||efficiencyPercent<=0||efficiencyPercent>100)throw new RangeError("Irrigation efficiency must be greater than 0 and at most 100 percent.");
 if(!Number.isInteger(seasonDays)||seasonDays<1||seasonDays>366)throw new RangeError("Season days must be an integer from 1 to 366.");
 const cropWaterUseMmPerDay=referenceEt0MmPerDay*cropCoefficient;
 const effectiveRainfallUsedMmPerDay=Math.min(effectiveRainfallMmPerDay,cropWaterUseMmPerDay);
 const excessRainfallMmPerDay=Math.max(0,effectiveRainfallMmPerDay-cropWaterUseMmPerDay);
 const netIrrigationMmPerDay=Math.max(0,cropWaterUseMmPerDay-effectiveRainfallUsedMmPerDay);
 const grossIrrigationMmPerDay=netIrrigationMmPerDay/(efficiencyPercent/100);
 const netVolumeM3PerDay=areaHa*netIrrigationMmPerDay*10;
 const grossVolumeM3PerDay=areaHa*grossIrrigationMmPerDay*10;
 return {
  areaHa,referenceEt0MmPerDay,cropCoefficient,effectiveRainfallMmPerDay,
  cropWaterUseMmPerDay,effectiveRainfallUsedMmPerDay,excessRainfallMmPerDay,
  netIrrigationMmPerDay,grossIrrigationMmPerDay,efficiencyPercent,seasonDays,
  netVolumeM3PerDay,grossVolumeM3PerDay,
  seasonalNetVolumeM3:netVolumeM3PerDay*seasonDays,
  seasonalGrossVolumeM3:grossVolumeM3PerDay*seasonDays
 };
}


/**
 * Converts a gross irrigation water volume into pump operating time and a
 * practical number of operating days. Flow and available hours are supplied
 * by the user; this does not model pressure losses, pump curves or field zones.
 */
export function calculateIrrigationSchedule({grossVolumeM3,flowRateM3PerHour,availableHoursPerDay=24}={}){
 positive(grossVolumeM3,"Gross irrigation volume");
 positive(flowRateM3PerHour,"Pump flow rate");
 if(!finite(availableHoursPerDay)||availableHoursPerDay<=0||availableHoursPerDay>24)throw new RangeError("Available hours per day must be greater than 0 and at most 24.");
 const requiredRuntimeHours=grossVolumeM3/flowRateM3PerHour;
 const operatingDays=Math.ceil(requiredRuntimeHours/availableHoursPerDay);
 const lastDayRuntimeHours=requiredRuntimeHours-(operatingDays-1)*availableHoursPerDay;
 return {
  grossVolumeM3,flowRateM3PerHour,availableHoursPerDay,
  requiredRuntimeHours,operatingDays,lastDayRuntimeHours,
  dailyCapacityM3:flowRateM3PerHour*availableHoursPerDay
 };
}
