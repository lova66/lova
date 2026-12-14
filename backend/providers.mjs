const configuredTimeout=Number(process.env.PROVIDER_HEALTH_TIMEOUT_MS||1800);
const timeoutMs=Number.isFinite(configuredTimeout)?Math.min(10000,Math.max(250,configuredTimeout)):1800;
const providers=[
  ["oracle","ORACLE_WORKER_URL"],
  ["google_cloud_run","GOOGLE_WORKER_URL"]
];
function validEndpoint(raw){
  if(!raw) return null;
  try{
    const url=new URL(raw);
    const loopback=url.hostname==="127.0.0.1"||url.hostname==="localhost";
    if(url.protocol!=="https:"&&!(url.protocol==="http:"&&loopback)) return null;
    if(url.username||url.password||url.search||url.hash) return null;
    return url;
  }catch{return null;}
}
async function inspect(name,envName){
  const raw=process.env[envName]||"";
  if(!raw) return {provider:name,state:"not_configured",available:false};
  const base=validEndpoint(raw);
  if(!base) return {provider:name,state:"invalid_endpoint",available:false};
  const health=new URL("/health/ready",base);
  try{
    const response=await fetch(health,{headers:{accept:"application/json"},signal:AbortSignal.timeout(timeoutMs),redirect:"error"});
    if(!response.ok) return {provider:name,state:"unhealthy",available:false,http_status:response.status};
    let details;
    try{details=await response.json();}catch{return {provider:name,state:"invalid_health_response",available:false};}
    if(details?.ok!==true) return {provider:name,state:"not_ready",available:false};
    return {provider:name,state:"healthy",available:true,capabilities:Array.isArray(details.capabilities)?details.capabilities:[]};
  }catch{
    return {provider:name,state:"unreachable",available:false};
  }
}
export async function inspectComputeProviders(){
  return Promise.all(providers.map(([name,env])=>inspect(name,env)));
}
