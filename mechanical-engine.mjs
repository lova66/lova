const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");}
export function calculateGearDrive({inputRpm,inputTorqueNm,driverTeeth,drivenTeeth,efficiencyPercent=100}={}){
 positive(inputRpm,"Input speed");positive(inputTorqueNm,"Input torque",{zero:true});positive(driverTeeth,"Driver teeth");positive(drivenTeeth,"Driven teeth");
 if(!Number.isInteger(driverTeeth)||!Number.isInteger(drivenTeeth))throw new RangeError("Gear tooth counts must be integers.");
 if(!finite(efficiencyPercent)||efficiencyPercent<=0||efficiencyPercent>100)throw new RangeError("Efficiency must be greater than 0 and at most 100 percent.");
 const ratio=drivenTeeth/driverTeeth,efficiency=efficiencyPercent/100;
 return {ratio,outputRpm:inputRpm/ratio,outputTorqueNm:inputTorqueNm*ratio*efficiency,efficiencyPercent};
}
export function calculateShaftTorsion({torqueNm,diameterMm,lengthM,shearModulusGPa=80}={}){
 positive(torqueNm,"Shaft torque",{zero:true});positive(diameterMm,"Shaft diameter");positive(lengthM,"Shaft length",{zero:true});positive(shearModulusGPa,"Shear modulus");
 const d=diameterMm/1000,L=lengthM,G=shearModulusGPa*1e9,J=Math.PI*Math.pow(d,4)/32,tauPa=torqueNm*(d/2)/J,twistRad=torqueNm*L/(G*J);
 return {polarMomentM4:J,maximumShearStressMPa:tauPa/1e6,twistRadians:twistRad,twistDegrees:twistRad*180/Math.PI};
}
export function calculateHelicalSpring({loadN,wireDiameterMm,meanCoilDiameterMm,activeCoils,shearModulusGPa=79}={}){
 positive(loadN,"Spring load",{zero:true});positive(wireDiameterMm,"Wire diameter");positive(meanCoilDiameterMm,"Mean coil diameter");positive(activeCoils,"Active coils");positive(shearModulusGPa,"Shear modulus");
 if(!Number.isInteger(activeCoils))throw new RangeError("Active coil count must be an integer.");
 const C=meanCoilDiameterMm/wireDiameterMm;if(C<=1)throw new RangeError("Spring index must be greater than 1.");
 const G=shearModulusGPa*1000,w=wireDiameterMm,D=meanCoilDiameterMm,kNPerMm=G*Math.pow(w,4)/(8*Math.pow(D,3)*activeCoils),deflectionMm=loadN/kNPerMm,wahl=(4*C-1)/(4*C-4)+.615/C,shearStressMPa=wahl*8*loadN*D/(Math.PI*Math.pow(w,3));
 return {springRateNPerMm:kNPerMm,deflectionMm,springIndex:C,wahlFactor:wahl,maximumShearStressMPa:shearStressMPa};
}
export function calculateMotorPower({torqueNm,rpm}={}){
 positive(torqueNm,"Motor torque",{zero:true});positive(rpm,"Motor speed",{zero:true});
 const powerW=2*Math.PI*rpm*torqueNm/60;return {powerW,powerKW:powerW/1000};
}
