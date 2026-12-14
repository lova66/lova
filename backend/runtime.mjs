import {server,send,listen} from "./common.mjs";
const app=server((req,res)=>{
  if(req.method==="GET"&&req.url==="/health/live") return send(res,200,{ok:true,service:"lova-session-control"});
  if(req.method==="GET"&&req.url==="/health/ready") {
    const enabled=process.env.DESKTOP_POOL_ENABLED==="true"&&Boolean(process.env.DESKTOP_POOL_ENDPOINT);
    return send(res,enabled?200:503,{ok:enabled,service:"lova-session-control",state:enabled?"pool_configured":"awaiting_compute_host",message:enabled?"A desktop pool endpoint is configured.":"No desktop compute pool is configured; no remote sessions can be launched yet."});
  }
  if(req.method==="GET"&&req.url==="/v1/capabilities") {
    const enabled=process.env.DESKTOP_POOL_ENABLED==="true"&&Boolean(process.env.DESKTOP_POOL_ENDPOINT);
    return send(res,200,{desktop_sessions:{available:enabled,state:enabled?"configured":"not_configured"},launch_modes:["web_embed","external_browser",...(enabled?["remote_desktop"]:[])]});
  }
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-session-control",8082);
