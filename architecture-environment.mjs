const finite=Number.isFinite;
const rad=value=>value*Math.PI/180;
const deg=value=>value*180/Math.PI;
const normalize=value=>(value%360+360)%360;

/**
 * Approximate solar position using the NOAA fractional-year equations.
 * Input time is an ISO-8601 timestamp with an explicit offset or a Date.
 * Angles are degrees clockwise from true north; height and shadow are metres.
 */
export function calculateSolarPosition({latitude,longitude,dateTime,objectHeight=3}={}){
 if(!finite(latitude)||latitude< -90||latitude>90)throw new RangeError("Latitude must be between -90 and 90 degrees.");
 if(!finite(longitude)||longitude< -180||longitude>180)throw new RangeError("Longitude must be between -180 and 180 degrees.");
 if(!finite(objectHeight)||objectHeight<0)throw new RangeError("Object height must be a finite non-negative number.");
 const date=dateTime instanceof Date?new Date(dateTime):new Date(dateTime);
 if(!Number.isFinite(date.getTime()))throw new TypeError("A valid ISO date/time is required.");
 const dayStart=Date.UTC(date.getUTCFullYear(),0,0);
 const day=Math.floor((Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())-dayStart)/86400000);
 const hour=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600;
 const gamma=2*Math.PI/365*(day-1+(hour-12)/24);
 const equationOfTime=229.18*(0.000075+0.001868*Math.cos(gamma)-0.032077*Math.sin(gamma)-0.014615*Math.cos(2*gamma)-0.040849*Math.sin(2*gamma));
 const declination=0.006918-0.399912*Math.cos(gamma)+0.070257*Math.sin(gamma)-0.006758*Math.cos(2*gamma)+0.000907*Math.sin(2*gamma)-0.002697*Math.cos(3*gamma)+0.00148*Math.sin(3*gamma);
 const utcMinutes=date.getUTCHours()*60+date.getUTCMinutes()+date.getUTCSeconds()/60;
 const trueSolarMinutes=((utcMinutes+equationOfTime+4*longitude)%1440+1440)%1440;
 const hourAngle=rad(trueSolarMinutes/4-180),lat=rad(latitude);
 const cosZenith=Math.sin(lat)*Math.sin(declination)+Math.cos(lat)*Math.cos(declination)*Math.cos(hourAngle);
 const altitude=90-deg(Math.acos(Math.max(-1,Math.min(1,cosZenith))));
 const azimuth=normalize(deg(Math.atan2(Math.sin(hourAngle),Math.cos(hourAngle)*Math.sin(lat)-Math.tan(declination)*Math.cos(lat)))+180);
 const aboveHorizon=altitude>0;
 const shadowLength=aboveHorizon&&altitude<89.9?objectHeight/Math.tan(rad(altitude)):aboveHorizon?0:null;
 return {latitude,longitude,dateTime:date.toISOString(),dayOfYear:day,solarAltitudeDegrees:altitude,solarAzimuthDegrees:azimuth,aboveHorizon,shadowAzimuthDegrees:normalize(azimuth+180),shadowLengthMetres:shadowLength,equationOfTimeMinutes:equationOfTime,declinationDegrees:deg(declination),method:"NOAA fractional-year approximation",limitations:["نتيجة فلكية تقريبية وليست محاكاة مناخية أو تحليل تظليل ثلاثي الأبعاد.","لا تشمل التضاريس أو المباني المجاورة أو الانكسار الجوي أو التوقيت الصيفي تلقائياً."]};
}
