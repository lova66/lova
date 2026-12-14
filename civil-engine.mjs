const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){
 if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");
}
export function calculateSimplySupportedBeam({spanM,udlKNPerM=0,pointLoadKN=0,pointLoadPositionM,pointLoads=[],elasticModulusGPa=25,inertiaCm4=50000}={}){
 positive(spanM,"Span");positive(udlKNPerM,"Uniform load",{zero:true});positive(pointLoadKN,"Point load",{zero:true});positive(elasticModulusGPa,"Elastic modulus");positive(inertiaCm4,"Second moment of area");
 const L=spanM,w=udlKNPerM,P=pointLoadKN,E=elasticModulusGPa*1e9,I=inertiaCm4*1e-8;
 const loads=Array.isArray(pointLoads)?pointLoads.map((load,index)=>{
  if(!load||!finite(load.positionM)||!finite(load.loadKN)||load.loadKN<0||load.positionM<0||load.positionM>L)throw new RangeError("Point load "+index+" must have a non-negative load and a position within the beam span.");
  return {positionM:load.positionM,loadKN:load.loadKN};
 }):(()=>{throw new TypeError("Point loads must be an array.")})();
 if(P>0)loads.push({positionM:pointLoadPositionM===undefined?L/2:pointLoadPositionM,loadKN:P});
 if(pointLoadPositionM!==undefined&&(!finite(pointLoadPositionM)||pointLoadPositionM<0||pointLoadPositionM>L))throw new RangeError("Point load position must be within the beam span.");
 const totalPointLoad=loads.reduce((sum,load)=>sum+load.loadKN,0);
 const leftReactionKN=(w*L/2+loads.reduce((sum,load)=>sum+load.loadKN*(L-load.positionM)/L,0));
 const rightReactionKN=w*L+totalPointLoad-leftReactionKN;
 const momentAt=x=>leftReactionKN*x-w*x*x/2-loads.reduce((sum,load)=>sum+load.loadKN*Math.max(0,x-load.positionM),0);
 const deflectionAt=x=>{
  const reactionN=leftReactionKN*1000,uniformLoadNPerM=w*1000;
  const integral=reactionN*x*x*x/6-uniformLoadNPerM*x*x*x*x/24-loads.reduce((sum,load)=>sum+load.loadKN*1000*Math.pow(Math.max(0,x-load.positionM),3)/6,0);
  const endIntegral=reactionN*L*L*L/6-uniformLoadNPerM*L*L*L*L/24-loads.reduce((sum,load)=>sum+load.loadKN*1000*Math.pow(L-load.positionM,3)/6,0);
  return (endIntegral/L*x-integral)/(E*I)*1000;
 };
 const sampleXs=new Set(Array.from({length:101},(_,i)=>L*i/100));
 for(const load of loads)sampleXs.add(load.positionM);
 const sorted=[...sampleXs].sort((a,b)=>a-b),stations=[];
 for(const x of sorted){
  const before=leftReactionKN-w*x-loads.reduce((sum,load)=>sum+(x>load.positionM?load.loadKN:0),0);
  const at=leftReactionKN-w*x-loads.reduce((sum,load)=>sum+(x>=load.positionM?load.loadKN:0),0);
  const moment=momentAt(x);
  if(loads.some(load=>Math.abs(load.positionM-x)<1e-10))stations.push({xM:x,shearKN:before,momentKNm:moment,side:"before-point-load"});
  stations.push({xM:x,shearKN:at,momentKNm:moment,side:loads.some(load=>Math.abs(load.positionM-x)<1e-10)?"at":"right"});
 }
 const maximumShearKN=Math.max(Math.abs(leftReactionKN),Math.abs(rightReactionKN),...stations.map(point=>Math.abs(point.shearKN)));
 const maximumMomentKNm=Math.max(...stations.map(point=>Math.abs(point.momentKNm)));
 const deflections=sorted.map(x=>({xM:x,deflectionMm:deflectionAt(x)}));
 const maximumDeflectionMm=Math.max(...deflections.map(point=>Math.abs(point.deflectionMm)));
 return {reactionKN:leftReactionKN,leftReactionKN,rightReactionKN,maximumShearKN,maximumMomentKNm,midspanDeflectionMm:deflectionAt(L/2),maximumDeflectionMm,deflections,stations,pointLoads:loads};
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

export function calculateEarthworkAverageEndArea({areaStartM2,areaEndM2,lengthM,segments=1}={}){
 positive(areaStartM2,"Start cross-sectional area",{zero:true});positive(areaEndM2,"End cross-sectional area",{zero:true});positive(lengthM,"Section length");positive(segments,"Segment count");
 const volumePerSegmentM3=(areaStartM2+areaEndM2)*lengthM/2;
 return {volumePerSegmentM3,totalVolumeM3:volumePerSegmentM3*segments,segments};
}
export function calculateSurveyCoordinate({startEastingM,startNorthingM,distanceM,azimuthDeg}={}){
 for(const [value,name] of [[startEastingM,"Start easting"],[startNorthingM,"Start northing"],[distanceM,"Distance"],[azimuthDeg,"Azimuth"]])if(!finite(value))throw new RangeError(name+" must be finite.");
 if(distanceM<0)throw new RangeError("Distance must be non-negative.");
 if(azimuthDeg<0||azimuthDeg>360)throw new RangeError("Azimuth must be between 0 and 360 degrees.");
 const radians=azimuthDeg*Math.PI/180,deltaEastingM=distanceM*Math.sin(radians),deltaNorthingM=distanceM*Math.cos(radians);
 return {deltaEastingM,deltaNorthingM,endEastingM:startEastingM+deltaEastingM,endNorthingM:startNorthingM+deltaNorthingM};
}
export function calculateRoadCircularCurve({radiusM,deflectionAngleDeg}={}){
 positive(radiusM,"Curve radius");
 if(!finite(deflectionAngleDeg)||deflectionAngleDeg<=0||deflectionAngleDeg>=180)throw new RangeError("Deflection angle must be greater than 0 and less than 180 degrees.");
 const half=deflectionAngleDeg*Math.PI/360,radians=deflectionAngleDeg*Math.PI/180,tangentLengthM=radiusM*Math.tan(half),curveLengthM=radiusM*radians,externalDistanceM=radiusM*(1/Math.cos(half)-1),longChordM=2*radiusM*Math.sin(half);
 return {radiusM,deflectionAngleDeg,tangentLengthM,curveLengthM,externalDistanceM,longChordM};
}
export function calculateColumnAxialStress({axialLoadKN,widthMm,depthMm}={}){
 positive(axialLoadKN,"Axial load",{zero:true});positive(widthMm,"Column width");positive(depthMm,"Column depth");
 const areaMm2=widthMm*depthMm,axialStressMPa=axialLoadKN*1000/areaMm2;return {areaMm2,axialStressMPa};
}
