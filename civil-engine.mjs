const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){
 if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");
}
export function calculateSimplySupportedBeam({spanM,udlKNPerM=0,pointLoadKN=0,elasticModulusGPa=25,inertiaCm4=50000}={}){
 positive(spanM,"Span");positive(udlKNPerM,"Uniform load",{zero:true});positive(pointLoadKN,"Point load",{zero:true});positive(elasticModulusGPa,"Elastic modulus");positive(inertiaCm4,"Second moment of area");
 const L=spanM,w=udlKNPerM*1000,P=pointLoadKN*1000,E=elasticModulusGPa*1e9,I=inertiaCm4*1e-8;
 const reactionKN=(udlKNPerM*L+pointLoadKN)/2,maximumShearKN=reactionKN,maximumMomentKNm=udlKNPerM*L*L/8+pointLoadKN*L/4;
 const midspanDeflectionMm=((5*w*Math.pow(L,4)/384)+(P*Math.pow(L,3)/48))/(E*I)*1000;
 return {reactionKN,maximumShearKN,maximumMomentKNm,midspanDeflectionMm};
}
export function calculateConcreteVolume({lengthM,widthM,heightM,quantity=1}={}){
 for(const [value,name] of [[lengthM,"Length"],[widthM,"Width"],[heightM,"Height"],[quantity,"Quantity"]])positive(value,name);
 const unitVolumeM3=lengthM*widthM*heightM;return {unitVolumeM3,totalVolumeM3:unitVolumeM3*quantity,quantity};
}
export function calculateRebarMass({diameterMm,lengthM,quantity=1}={}){
 positive(diameterMm,"Diameter");positive(lengthM,"Length");positive(quantity,"Quantity");
 const massPerMeterKg=diameterMm*diameterMm/162,totalLengthM=lengthM*quantity;return {massPerMeterKg,totalLengthM,totalMassKg:massPerMeterKg*totalLengthM};
}
export function calculateFootingBearingPressure({axialLoadKN,lengthM,widthM,allowablePressureKPa}={}){
 positive(axialLoadKN,"Axial load",{zero:true});positive(lengthM,"Footing length");positive(widthM,"Footing width");positive(allowablePressureKPa,"Allowable pressure");
 const areaM2=lengthM*widthM,actualPressureKPa=axialLoadKN/areaM2,utilizationRatio=actualPressureKPa/allowablePressureKPa;
 return {areaM2,actualPressureKPa,allowablePressureKPa,utilizationRatio,withinAllowable:utilizationRatio<=1};
}
export function calculateColumnAxialStress({axialLoadKN,widthMm,depthMm}={}){
 positive(axialLoadKN,"Axial load",{zero:true});positive(widthMm,"Column width");positive(depthMm,"Column depth");
 const areaMm2=widthMm*depthMm,axialStressMPa=axialLoadKN*1000/areaMm2;return {areaMm2,axialStressMPa};
}
