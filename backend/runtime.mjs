import {server,send,listen} from "./common.mjs";
import {inspectComputeProviders} from "./providers.mjs";
const app=server(async(req,res)=>{
  if(req.method==="GET"&&req.url==="/health/live") return send(res,200,{ok:true,service:"lova-session-control"});
  if(req.method==="GET"&&req.url==="/health/ready") {
    const providers=await inspectComputeProviders();
    const workers=providers.filter(p=>p.available).length;
    return send(res,503,{ok:false,service:"lova-session-control",state:workers?"worker_reachable_adapter_missing":"awaiting_compute_host",healthy_worker_count:workers,session_launch_enabled:false,providers,message:workers?"A compute worker responds, but the isolated session lifecycle adapter is not implemented. No sessions can be launched.":"No configured compute worker is currently healthy; no remote sessions can be launched."});
  }
  if(req.method==="GET"&&req.url==="/v1/providers") {
    const providers=await inspectComputeProviders();
    return send(res,200,{providers,available_count:providers.filter(p=>p.available).length,checked_at:new Date().toISOString()});
  }
  if(req.method==="GET"&&req.url==="/v1/capabilities") {
    const providers=await inspectComputeProviders();
    return send(res,200,{desktop_sessions:{available:false,state:providers.some(p=>p.available)?"worker_reachable_adapter_missing":"not_configured"},compute_providers:providers,session_launch_enabled:false,launch_modes:["web_embed","external_browser"]});
  }
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-session-control",8082);
