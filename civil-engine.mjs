const finite=Number.isFinite;
function positive(value,name,{zero=false}={}){
 if(!finite(value)||(zero?value<0:value<=0))throw new RangeError(name+" must be "+(zero?"non-negative":"positive")+" and finite.");
}
export function calculateSimplySupportedBeam({spanM,udlKNPerM=0,pointLoadKN=0,elasticModulusGPa=25,inertiaCm4=50000}={}){
 positive(spanM,"Span");positive(udlKNPerM,"Uniform load",{zero:true});positive(pointLoadKN,"Point load",{zero:true});positive(elasticModulusGPa,"Elastic modulus");positive(inertiaCm4,"Second moment of area");
 const L=spanM,w=udlKNPerM*1000,P=pointLoadKN*1000,E=elasticModulusGPa*1e9,I=inertiaCm4*1e-8;
 const reactionKN=(udlKNPerM*L+pointLoadKN)/2,maximumShearKN=reactionKN,maximumMomentKNm=udlKNPerM*L*L/8+pointLoadKN*L/4;
 const midspanDeflectionMm=((5*w*Math.pow(L,4)/384)+(P*Math.pow(L,3)/48))/(E*I)*1000;
 const stations=[];
 for(let i=0;i<=20;i++){
  const x=L*i/20,uniformShear=reactionKN-udlKNPerM*x,uniformMoment=reactionKN*x-udlKNPerM*x*x/2;
  if(Math.abs(x-L/2)<1e-10&&P>0)stations.push({xM:x,shearKN:uniformShear,momentKNm:uniformMoment,side:"before-point-load"});
  stations.push({xM:x,shearKN:uniformShear-(x>=L/2?pointLoadKN:0),momentKNm:uniformMoment-pointLoadKN*Math.max(0,x-L/2),side:x<L/2?"left":x>L/2?"right":"at"});
 }
 return {reactionKN,maximumShearKN,maximumMomentKNm,midspanDeflectionMm,stations};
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
