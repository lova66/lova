import {server,send,check,listen} from "./common.mjs";
const catalog=process.env.CATALOG_URL||"http://catalog:8081";
const runtime=process.env.RUNTIME_URL||"http://runtime:8082";
async function proxy(res,url) {
  try {
    const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(2500)});
    const body=await response.text();
    res.writeHead(response.status,{"content-type":response.headers.get("content-type")||"application/json","cache-control":"no-store"});
    res.end(body);
  } catch { send(res,503,{error:"upstream_unavailable",message:"A required LOVA service is not reachable."}); }
}
const app=server(async(req,res)=>{
  if(req.method==="GET"&&req.url==="/health/live") return send(res,200,{ok:true,service:"lova-api-gateway"});
  if(req.method==="GET"&&req.url==="/health/ready") {
    const [c,r]=await Promise.all([check(catalog+"/health/ready"),check(runtime+"/health/live")]);
    return send(res,c.ok&&r.ok?200:503,{ok:c.ok&&r.ok,service:"lova-api-gateway",dependencies:{catalog:c,runtime:r}});
  }
  if(req.method==="GET"&&req.url==="/api/v1/system") {
    const [c,r]=await Promise.all([check(catalog+"/health/ready"),check(runtime+"/health/ready")]);
    return send(res,200,{name:"LOVA",architecture:"modular-control-plane",services:{gateway:"online",catalog:c.ok?"online":"unavailable",session_control:r.ok?"ready":"not_ready"},compute:{desktop_pool_configured:r.ok},note:"GitHub Pages is the static frontend; this API must run on a separately provisioned server."});
  }
  if(req.method==="GET"&&req.url==="/api/v1/apps") return proxy(res,catalog+"/v1/apps");
  if(req.method==="GET"&&req.url==="/api/v1/runtime") return proxy(res,runtime+"/v1/capabilities");
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-api-gateway",8080);
