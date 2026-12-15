const finite=Number.isFinite;
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value));
export function createPhotoProject({id="photo-project"}={}){return{id,fileName:"",imageDataUrl:"",settings:{aspect:"free",rotation:0,flipX:false,flipY:false,exposure:0,brightness:1,contrast:1,saturation:1,temperature:0,tint:0,shadows:0,midtones:0,highlights:0,sharpen:0,vignette:0},revision:0,updatedAt:new Date().toISOString()}}
export function validatePhotoSettings(settings={}){const errors=[];const ranges={exposure:[-4,4],brightness:[.25,2],contrast:[.25,2],saturation:[0,2],temperature:[-100,100],tint:[-100,100],shadows:[-100,100],midtones:[-100,100],highlights:[-100,100],sharpen:[0,100],vignette:[0,100]};for(const [key,[min,max]] of Object.entries(ranges)){if(!finite(settings[key])||settings[key]<min||settings[key]>max)errors.push(key+" must be between "+min+" and "+max+".")}if(![0,90,180,270].includes(settings.rotation||0))errors.push("Rotation must be 0, 90, 180, or 270 degrees.");if(!["free","1:1","4:5","3:2","16:9"].includes(settings.aspect||"free"))errors.push("Unsupported crop aspect ratio.");return{valid:errors.length===0,errors}}
export function calculatePhotoCropRect(width,height,aspect="free"){if(!finite(width)||!finite(height)||width<=0||height<=0)throw new RangeError("Image dimensions must be positive.");if(aspect==="free")return{x:0,y:0,width,height};const [rw,rh]=aspect.split(":").map(Number);if(!finite(rw)||!finite(rh)||rw<=0||rh<=0)throw new RangeError("Crop ratio is invalid.");const ratio=rw/rh,current=width/height;if(current>ratio){const cropWidth=height*ratio;return{x:(width-cropWidth)/2,y:0,width:cropWidth,height}}const cropHeight=width/ratio;return{x:0,y:(height-cropHeight)/2,width,height:cropHeight}}
export function applyPhotoAdjustments(imageData,settings={}){if(!imageData?.data||!Number.isInteger(imageData.width)||!Number.isInteger(imageData.height)||imageData.data.length!==imageData.width*imageData.height*4)throw new TypeError("A valid RGBA image buffer is required.");const check=validatePhotoSettings({...createPhotoProject().settings,...settings});if(!check.valid)throw new RangeError(check.errors.join(" "));const data=new Uint8ClampedArray(imageData.data),exposure=Math.pow(2,settings.exposure||0),brightness=settings.brightness??1,contrast=settings.contrast??1,saturation=settings.saturation??1,temp=(settings.temperature||0)*.35,tint=(settings.tint||0)*.25;const width=imageData.width,height=imageData.height,sharpen=(settings.sharpen||0)/100*1.5,vignette=(settings.vignette||0)/100;for(let y=0;y<height;y++){for(let x=0;x<width;x++){const i=(y*width+x)*4,r=data[i]*exposure*brightness,g=data[i+1]*exposure*brightness,b=data[i+2]*exposure*brightness,lum=.2126*r+.7152*g+.0722*b;const rr=(lum+(r-lum)*saturation-128)*contrast+128+temp,gg=(lum+(g-lum)*saturation-128)*contrast+128+tint,bb=(lum+(b-lum)*saturation-128)*contrast+128-temp,nx=(x-(width-1)/2)/Math.max(1,width/2),ny=(y-(height-1)/2)/Math.max(1,height/2),edge=Math.min(1,(nx*nx+ny*ny)/2),factor=1-vignette*.65*edge;data[i]=clamp(rr*factor,0,255);data[i+1]=clamp(gg*factor,0,255);data[i+2]=clamp(bb*factor,0,255)}}\n const tonePoints=[0,64+(settings.shadows||0)*.55,128+(settings.midtones||0)*.55,192+(settings.highlights||0)*.55,255],toneLut=new Uint8ClampedArray(256);for(let value=0;value<256;value++){const segment=Math.min(3,Math.floor(value/64)),x0=segment*64,x1=segment===3?255:(segment+1)*64,y0=tonePoints[segment],y1=tonePoints[segment+1];toneLut[value]=x1===x0?y1:y0+(y1-y0)*(value-x0)/(x1-x0)}\n if((settings.shadows||settings.midtones||settings.highlights)){for(let i=0;i<data.length;i+=4)if(data[i+3]){data[i]=toneLut[data[i]];data[i+1]=toneLut[data[i+1]];data[i+2]=toneLut[data[i+2]]}}\n if(sharpen>0&&width>1&&height>1){const source=new Uint8ClampedArray(data);for(let y=0;y<height;y++){for(let x=0;x<width;x++){const i=(y*width+x)*4,up=(Math.max(0,y-1)*width+x)*4,down=(Math.min(height-1,y+1)*width+x)*4,left=(y*width+Math.max(0,x-1))*4,right=(y*width+Math.min(width-1,x+1))*4;for(let channel=0;channel<3;channel++){const center=source[i+channel],blur=(center*4+source[up+channel]+source[down+channel]+source[left+channel]+source[right+channel])/8;data[i+channel]=clamp(center+(center-blur)*sharpen,0,255)}}}}return{data,width,height}}


/** Bounded immutable history for non-destructive photo-edit settings. */
export function createPhotoHistory(initialProject, limit=50){
 if(!Number.isInteger(limit)||limit<2)throw new RangeError("Photo history limit must be an integer of at least 2.");
 const clone=value=>structuredClone(value);
 let entries=[clone(initialProject)],index=0;
 return {
  get canUndo(){return index>0},
  get canRedo(){return index<entries.length-1},
  get current(){return clone(entries[index])},
  push(project){
   entries=entries.slice(0,index+1);
   entries.push(clone(project));
   if(entries.length>limit)entries.shift();
   index=entries.length-1;
   return clone(entries[index]);
  },
  undo(){if(index>0)index--;return clone(entries[index])},
  redo(){if(index<entries.length-1)index++;return clone(entries[index])}
 };
}

/** Calculate RGB and luminance histograms from an RGBA image buffer. */
export function calculatePhotoHistogram(imageData, bins=256){
 if(!imageData?.data||!Number.isInteger(imageData.width)||!Number.isInteger(imageData.height)||imageData.width<=0||imageData.height<=0||imageData.data.length!==imageData.width*imageData.height*4)throw new TypeError("A valid RGBA image buffer is required.");
 if(!Number.isInteger(bins)||bins<2||bins>256)throw new RangeError("Histogram bins must be an integer from 2 to 256.");
 const red=new Uint32Array(bins),green=new Uint32Array(bins),blue=new Uint32Array(bins),luminance=new Uint32Array(bins);let clippedShadows=0,clippedHighlights=0;
 for(let i=0;i<imageData.data.length;i+=4){if(imageData.data[i+3]===0)continue;const r=imageData.data[i],g=imageData.data[i+1],b=imageData.data[i+2],lum=.2126*r+.7152*g+.0722*b,bin=value=>Math.min(bins-1,Math.floor(value/256*bins));red[bin(r)]++;green[bin(g)]++;blue[bin(b)]++;luminance[bin(lum)]++;if(lum<=2)clippedShadows++;if(lum>=253)clippedHighlights++}
 const samples=red.reduce((sum,value)=>sum+value,0);
 return{bins,red:Array.from(red),green:Array.from(green),blue:Array.from(blue),luminance:Array.from(luminance),samples,clippedShadows,clippedHighlights,shadowClipPercent:samples?clippedShadows/samples*100:0,highlightClipPercent:samples?clippedHighlights/samples*100:0};
}


/**
 * Apply percentile-based per-channel auto levels without mutating the source.
 * Transparent pixels are ignored while estimating channel endpoints.
 */
export function applyPhotoAutoLevels(imageData,{blackPoint=0.005,whitePoint=0.995}={}){
 if(!imageData?.data||!Number.isInteger(imageData.width)||!Number.isInteger(imageData.height)||imageData.width<=0||imageData.height<=0||imageData.data.length!==imageData.width*imageData.height*4)throw new TypeError("A valid RGBA image buffer is required.");
 if(!finite(blackPoint)||!finite(whitePoint)||blackPoint<0||blackPoint>=whitePoint||whitePoint>1||blackPoint>0.1||whitePoint<0.9)throw new RangeError("Auto-level percentile bounds are invalid.");
 const histograms=[new Uint32Array(256),new Uint32Array(256),new Uint32Array(256)];let samples=0;
 for(let i=0;i<imageData.data.length;i+=4){if(imageData.data[i+3]===0)continue;samples++;for(let c=0;c<3;c++)histograms[c][imageData.data[i+c]]++}
 const endpoints=histograms.map(histogram=>{
  if(!samples)return[0,255];
  const find=percentile=>{const target=Math.floor((samples-1)*percentile);let cumulative=0;for(let value=0;value<256;value++){cumulative+=histogram[value];if(cumulative>target)return value}return 255};
  return[find(blackPoint),find(whitePoint)];
 });
 const data=new Uint8ClampedArray(imageData.data);
 for(let c=0;c<3;c++){const[low,high]=endpoints[c];if(high-low<8)continue;const scale=255/(high-low);for(let i=c;i<data.length;i+=4)if(data[i+3]!==0)data[i+c]=clamp((data[i+c]-low)*scale,0,255)}
 return{data,width:imageData.width,height:imageData.height,endpoints};
}
