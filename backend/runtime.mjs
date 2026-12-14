import {server,send,listen} from "./common.mjs";
import {inspectComputeProviders} from "./providers.mjs";
const app=server(async(req,res)=>{
  if(req.method==="GET"&&req.url==="/health/live") return send(res,200,{ok:true,service:"lova-session-control"});
  if(req.method==="GET"&&req.url==="/health/ready") {
    const providers=await inspectComputeProviders();
    const enabled=process.env.DESKTOP_POOL_ENABLED==="true"&&providers.some(p=>p.available);
    return send(res,enabled?200:503,{ok:enabled,service:"lova-session-control",state:enabled?"compute_worker_available":"awaiting_compute_host",providers,message:enabled?"At least one configured compute worker passed its readiness check.":"No configured compute worker is currently healthy; no remote sessions can be launched."});
  }
  if(req.method==="GET"&&req.url==="/v1/providers") {
    const providers=await inspectComputeProviders();
    return send(res,200,{providers,available_count:providers.filter(p=>p.available).length,checked_at:new Date().toISOString()});
  }
  if(req.method==="GET"&&req.url==="/v1/capabilities") {
    const providers=await inspectComputeProviders();
    const enabled=process.env.DESKTOP_POOL_ENABLED==="true"&&providers.some(p=>p.available);
    return send(res,200,{desktop_sessions:{available:enabled,state:enabled?"worker_ready":"not_configured"},compute_providers:providers,launch_modes:["web_embed","external_browser",...(enabled?["remote_desktop"]:[])]});
  }
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-session-control",8082);
