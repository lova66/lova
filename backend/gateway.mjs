import {server,send,check,listen} from "./common.mjs";
const catalog=process.env.CATALOG_URL||"http://catalog:8081";
const runtime=process.env.RUNTIME_URL||"http://runtime:8082";
const supabaseUrl=(process.env.SUPABASE_URL||"").replace(/\/$/,"");
const supabaseAnonKey=process.env.SUPABASE_ANON_KEY||"";
async function proxy(res,url) {
  try {
    const response=await fetch(url,{headers:{accept:"application/json"},signal:AbortSignal.timeout(2500)});
    const body=await response.text();
    res.writeHead(response.status,{"content-type":response.headers.get("content-type")||"application/json","cache-control":"no-store"});
    res.end(body);
  } catch { send(res,503,{error:"upstream_unavailable",message:"A required LOVA service is not reachable."}); }
}
async function authenticate(req) {
  const header=req.headers.authorization||"";
  if(!header.startsWith("Bearer ")||!supabaseUrl||!supabaseAnonKey) return null;
  const token=header.slice(7).trim();
  if(!token||token.length>8192) return null;
  try {
    const response=await fetch(supabaseUrl+"/auth/v1/user",{
      headers:{apikey:supabaseAnonKey,authorization:"Bearer "+token,accept:"application/json"},
      signal:AbortSignal.timeout(4000)
    });
    if(!response.ok) return null;
    const user=await response.json();
    if(typeof user.id!=="string"||!user.id) return null;
    return {id:user.id,email:typeof user.email==="string"?user.email:null};
  } catch { return null; }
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
  if(req.method==="GET"&&req.url==="/api/v1/providers") return proxy(res,runtime+"/v1/providers");
  if(req.url==="/api/v1/auth/me"&&req.method==="GET") {
    if(!supabaseUrl||!supabaseAnonKey) return send(res,503,{error:"auth_not_configured",message:"Server-side Supabase Auth verification is not configured."});
    const user=await authenticate(req);
    if(!user) return send(res,401,{error:"unauthorized",message:"A valid LOVA sign-in session is required."});
    return send(res,200,{user});
  }
  if(req.url==="/api/v1/sessions"&&req.method==="POST") {
    if(!supabaseUrl||!supabaseAnonKey) return send(res,503,{error:"auth_not_configured",message:"Server-side Supabase Auth verification is not configured."});
    const user=await authenticate(req);
    if(!user) return send(res,401,{error:"unauthorized",message:"A valid LOVA sign-in session is required."});
    const enabled=process.env.DESKTOP_POOL_ENABLED==="true"&&Boolean(process.env.DESKTOP_POOL_ENDPOINT);
    return send(res,503,{error:enabled?"session_provider_adapter_not_implemented":"desktop_pool_unavailable",message:enabled?"The compute endpoint is configured, but the isolated session provider adapter has not been implemented. No session was created.":"No desktop compute pool is provisioned. No session was created.",user_id:user.id});
  }
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-api-gateway",8080);
