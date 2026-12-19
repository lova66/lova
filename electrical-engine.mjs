const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");}
export function calculateOhmsLaw({voltageV,resistanceOhm}={}){positive(voltageV,"Voltage",{zero:true});positive(resistanceOhm,"Resistance");const currentA=voltageV/resistanceOhm;return{voltageV,resistanceOhm,currentA,powerW:voltageV*currentA}}
export function calculateResistorNetwork({resistorsOhm,connection="series"}={}){if(!Array.isArray(resistorsOhm)||resistorsOhm.length<1||!resistorsOhm.every(v=>finite(v)&&v>0))throw new RangeError("Enter one or more positive finite resistor values.");if(!["series","parallel"].includes(connection))throw new TypeError("Unsupported resistor connection.");const equivalentOhm=connection==="series"?resistorsOhm.reduce((a,b)=>a+b,0):1/resistorsOhm.reduce((sum,value)=>sum+1/value,0);return{connection,resistorCount:resistorsOhm.length,equivalentOhm}}
export function calculateLedResistor({supplyVoltageV,forwardVoltageV,currentMA}={}){positive(supplyVoltageV,"Supply voltage");positive(forwardVoltageV,"LED forward voltage",{zero:true});positive(currentMA,"LED current");if(forwardVoltageV>=supplyVoltageV)throw new RangeError("Supply voltage must exceed LED forward voltage.");const currentA=currentMA/1000,requiredOhm=(supplyVoltageV-forwardVoltageV)/currentA;const e12=[10,12,15,18,22,27,33,39,47,56,68,82];let recommendedOhm=Infinity;for(let decade=0.1;decade<=1e9;decade*=10)for(const base of e12){const value=base*decade;if(value>=requiredOhm&&value<recommendedOhm)recommendedOhm=value}return{requiredOhm,recommendedOhm,resistorPowerW:currentA*currentA*recommendedOhm,currentA}}
export function calculateRcTimeConstant({resistanceKOhm,capacitanceMicroF}={}){positive(resistanceKOhm,"Resistance");positive(capacitanceMicroF,"Capacitance");const tauMs=resistanceKOhm*capacitanceMicroF;return{tauMs,threeTauMs:3*tauMs,fiveTauMs:5*tauMs}}
export function calculateSinglePhaseAcPower({voltageRmsV,currentRmsA,powerFactor}={}){positive(voltageRmsV,"RMS voltage");positive(currentRmsA,"RMS current",{zero:true});if(!finite(powerFactor)||powerFactor<0||powerFactor>1)throw new RangeError("Power factor must be between 0 and 1.");const apparentVA=voltageRmsV*currentRmsA,realW=apparentVA*powerFactor,reactiveVAR=Math.sqrt(Math.max(0,apparentVA*apparentVA-realW*realW));return{apparentVA,realW,reactiveVAR,powerFactor}}

/**
 * Balanced three-phase AC power from line-to-line RMS voltage and line RMS current.
 * Assumes a balanced sinusoidal system and a user-supplied displacement power factor.
 */
export function calculateThreePhasePower({lineVoltageV,lineCurrentA,powerFactor}={}){
 positive(lineVoltageV,"Line voltage");
 positive(lineCurrentA,"Line current",{zero:true});
 if(!finite(powerFactor)||powerFactor<0||powerFactor>1)throw new RangeError("Power factor must be between 0 and 1.");
 const apparentVA=Math.sqrt(3)*lineVoltageV*lineCurrentA;
 const realW=apparentVA*powerFactor;
 const reactiveVAR=Math.sqrt(Math.max(0,apparentVA*apparentVA-realW*realW));
 return {phaseCount:3,lineVoltageV,lineCurrentA,powerFactor,apparentVA,realW,reactiveVAR};
}
