const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");}
function percent(value,name){if(!finite(value)||value<0||value>100)throw new RangeError(name+" must be between 0 and 100 percent.");}
export function calculateTaktTime({availableTimeMinutes,customerDemand}={}){positive(availableTimeMinutes,"Available time");positive(customerDemand,"Customer demand");return{availableTimeMinutes,customerDemand,taktTimeMinutes:availableTimeMinutes/customerDemand,unit:"minutes per unit"}}
export function calculateLineBalance({taskTimesMinutes,stationCount,cycleTimeMinutes}={}){if(!Array.isArray(taskTimesMinutes)||taskTimesMinutes.length<1||!taskTimesMinutes.every(v=>finite(v)&&v>0))throw new RangeError("Enter one or more positive task times.");positive(stationCount,"Station count");if(!Number.isInteger(stationCount))throw new RangeError("Station count must be an integer.");positive(cycleTimeMinutes,"Cycle time");const totalTaskTimeMinutes=taskTimesMinutes.reduce((a,b)=>a+b,0),availableStationTimeMinutes=stationCount*cycleTimeMinutes,efficiencyPercent=100*totalTaskTimeMinutes/availableStationTimeMinutes;if(efficiencyPercent>100+1e-9)throw new RangeError("Total task time exceeds available station time.");return{taskCount:taskTimesMinutes.length,stationCount,totalTaskTimeMinutes,availableStationTimeMinutes,efficiencyPercent:Math.min(100,efficiencyPercent),balanceDelayPercent:Math.max(0,100-efficiencyPercent),theoreticalMinimumStations:Math.ceil(totalTaskTimeMinutes/cycleTimeMinutes)}}
export function calculateOee({availabilityPercent,performancePercent,qualityPercent}={}){for(const [v,n] of [[availabilityPercent,"Availability"],[performancePercent,"Performance"],[qualityPercent,"Quality"]])percent(v,n);return{availabilityPercent,performancePercent,qualityPercent,oeePercent:availabilityPercent*performancePercent*qualityPercent/10000}}
export function calculateEconomicOrderQuantity({annualDemandUnits,orderingCostPerOrder,holdingCostPerUnitYear}={}){positive(annualDemandUnits,"Annual demand");positive(orderingCostPerOrder,"Ordering cost");positive(holdingCostPerUnitYear,"Holding cost");const quantity=Math.sqrt(2*annualDemandUnits*orderingCostPerOrder/holdingCostPerUnitYear);return{economicOrderQuantity:quantity,ordersPerYear:annualDemandUnits/quantity,averageCycleStock:quantity/2,annualOrderingAndHoldingCost:Math.sqrt(2*annualDemandUnits*orderingCostPerOrder*holdingCostPerUnitYear)}}
export function calculateReorderPoint({averageDailyDemand,leadTimeDays,safetyStockUnits=0}={}){positive(averageDailyDemand,"Average daily demand",{zero:true});positive(leadTimeDays,"Lead time");positive(safetyStockUnits,"Safety stock",{zero:true});return{leadTimeDemand:averageDailyDemand*leadTimeDays,safetyStockUnits,reorderPointUnits:averageDailyDemand*leadTimeDays+safetyStockUnits}}

export function calculateProductionCapacity({availableTimeMinutes,cycleTimeMinutes,plannedUnits}={}){
 positive(availableTimeMinutes,"Available production time");
 positive(cycleTimeMinutes,"Cycle time");
 if(plannedUnits!==undefined)positive(plannedUnits,"Planned units",{zero:true});
 const theoreticalCapacityUnits=availableTimeMinutes/cycleTimeMinutes;
 const utilizationPercent=plannedUnits===undefined?null:plannedUnits/theoreticalCapacityUnits*100;
 return{availableTimeMinutes,cycleTimeMinutes,theoreticalCapacityUnits,wholeUnitCapacity:Math.floor(theoreticalCapacityUnits),plannedUnits:plannedUnits??null,utilizationPercent};
}
export function calculateBreakEven({fixedCosts,variableCostPerUnit,sellingPricePerUnit,plannedUnits}={}){
 positive(fixedCosts,"Fixed costs",{zero:true});
 positive(variableCostPerUnit,"Variable cost per unit",{zero:true});
 positive(sellingPricePerUnit,"Selling price per unit");
 if(sellingPricePerUnit<=variableCostPerUnit)throw new RangeError("Selling price must exceed variable cost per unit.");
 if(plannedUnits!==undefined)positive(plannedUnits,"Planned units",{zero:true});
 const contributionMarginPerUnit=sellingPricePerUnit-variableCostPerUnit;
 const breakEvenUnits=fixedCosts===0?0:fixedCosts/contributionMarginPerUnit;
 const breakEvenWholeUnits=Math.ceil(breakEvenUnits);
 const breakEvenRevenue=breakEvenUnits*sellingPricePerUnit;
 const plannedOperatingProfit=plannedUnits===undefined?null:plannedUnits*contributionMarginPerUnit-fixedCosts;
 const marginOfSafetyUnits=plannedUnits===undefined?null:plannedUnits-breakEvenUnits;
 return{fixedCosts,variableCostPerUnit,sellingPricePerUnit,contributionMarginPerUnit,breakEvenUnits,breakEvenWholeUnits,breakEvenRevenue,plannedUnits:plannedUnits??null,plannedOperatingProfit,marginOfSafetyUnits};
}
