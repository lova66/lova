const finite=(value,name)=>{const n=Number(value);if(!Number.isFinite(n))throw new TypeError(name+" must be a finite number");return n};
const nonNegative=(value,name)=>{const n=finite(value,name);if(n<0)throw new RangeError(name+" must be >= 0");return n};
const positive=(value,name)=>{const n=finite(value,name);if(n<=0)throw new RangeError(name+" must be > 0");return n};
const round=(n)=>Number(n.toFixed(6));

export function calculatePvYield({peakPowerKw,specificYieldKwhPerKwpYear,performanceRatio=0.8,days=365}){
 const p=positive(peakPowerKw,"peakPowerKw"),yieldFactor=positive(specificYieldKwhPerKwpYear,"specificYieldKwhPerKwpYear"),pr=finite(performanceRatio,"performanceRatio"),d=positive(days,"days");
 if(pr>1)throw new RangeError("performanceRatio must be <= 1");
 if(d>366)throw new RangeError("days must be <= 366");
 const annual=p*yieldFactor*pr,period=annual*d/365;
 return {annualEnergyKwh:round(annual),periodEnergyKwh:round(period),averageDailyEnergyKwh:round(annual/365),assumptions:{performanceRatio:pr,days:d,yearBasisDays:365}};
}
export function calculateEnergyEmissions({electricityKwh=0,fuelKwh=0,electricityFactorKgPerKwh,fuelFactorKgPerKwh}){
 const e=nonNegative(electricityKwh,"electricityKwh"),f=nonNegative(fuelKwh,"fuelKwh"),ef=nonNegative(electricityFactorKgPerKwh,"electricityFactorKgPerKwh"),ff=nonNegative(fuelFactorKgPerKwh,"fuelFactorKgPerKwh");
 const electricity=e*ef,fuel=f*ff,total=electricity+fuel;
 return {electricityKgCo2e:round(electricity),fuelKgCo2e:round(fuel),totalKgCo2e:round(total),totalTonnesCo2e:round(total/1000),factors:{electricityFactorKgPerKwh:ef,fuelFactorKgPerKwh:ff}};
}
export function calculateEnergySavings({baselineKwh,proposedKwh,tariffPerKwh}){
 const baseline=nonNegative(baselineKwh,"baselineKwh"),proposed=nonNegative(proposedKwh,"proposedKwh"),tariff=nonNegative(tariffPerKwh,"tariffPerKwh");
 if(proposed>baseline)throw new RangeError("proposedKwh must be <= baselineKwh for savings");
 const saved=baseline-proposed;
 return {savedKwh:round(saved),savingsPercent:baseline===0?0:round(saved/baseline*100),costSavings:round(saved*tariff)};
}
export function calculateSimplePayback({capitalCost,annualSavings,annualMaintenanceCost=0}){
 const cap=nonNegative(capitalCost,"capitalCost"),savings=nonNegative(annualSavings,"annualSavings"),maintenance=nonNegative(annualMaintenanceCost,"annualMaintenanceCost"),net=savings-maintenance;
 if(net<=0)throw new RangeError("annual net savings must be > 0");
 return {annualNetSavings:round(net),simplePaybackYears:round(cap/net),assumptions:"Simple undiscounted payback; excludes financing, degradation, taxes and replacement costs."};
}
export function calculateEnergyIntensity({annualEnergyKwh,floorAreaM2}){
 const energy=nonNegative(annualEnergyKwh,"annualEnergyKwh"),area=positive(floorAreaM2,"floorAreaM2");
 return {energyIntensityKwhPerM2:round(energy/area),annualEnergyKwh:round(energy),floorAreaM2:round(area)};
}
