import {renderPathTracedImage} from "./photoreal-path-tracer.mjs";
self.addEventListener("message",event=>{
 const id=event.data?.id;
 try{
  const options={...event.data.options};if(options.environmentMap?.pixels instanceof ArrayBuffer)options.environmentMap={...options.environmentMap,pixels:new Uint8ClampedArray(options.environmentMap.pixels)};
  const result=renderPathTracedImage(options);
  self.postMessage({id,ok:true,width:result.width,height:result.height,pixels:result.pixels.buffer,triangleCount:result.triangleCount,samples:result.samples,bounces:result.bounces,renderer:result.renderer},[result.pixels.buffer]);
 }catch(error){self.postMessage({id,ok:false,error:error?.message||String(error)})}
});
