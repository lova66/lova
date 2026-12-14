import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {spawn} from "node:child_process";
import net from "node:net";
import http from "node:http";
import {once} from "node:events";
import {fileURLToPath} from "node:url";
import path from "node:path";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
async function freePort(){
  const s=net.createServer();s.listen(0,"127.0.0.1");await once(s,"listening");
  const port=s.address().port;await new Promise(resolve=>s.close(resolve));return port;
}
async function wait(url,child){
  for(let i=0;i<60;i++){
    if(child.exitCode!==null)throw new Error("Service exited before becoming ready");
    try{const r=await fetch(url);if(r.ok)return}catch{}
    await new Promise(resolve=>setTimeout(resolve,100));
  }
  throw new Error("Service did not become ready: "+url);
}
test("catalog exposes only declared app execution states",async t=>{
  const apps=JSON.parse(await readFile(path.join(root,"apps.json"),"utf8"));
  assert.equal(apps.length,18);
  assert.ok(apps.every(app=>app.launch_mode&&app.runtime_status));
  assert.equal(apps.find(x=>x.id==="mermaid").runtime_status,"ready");
  assert.equal(apps.find(x=>x.id==="pyodide").runtime_status,"ready");
  assert.equal(apps.find(x=>x.id==="blockly").state,"already_in_lova");
  assert.ok(apps.filter(x=>x.execution==="desktop").every(x=>x.state==="not_provisioned"));
  const port=await freePort();
  const child=spawn(process.execPath,[path.join(root,"catalog.mjs")],{env:{...process.env,PORT:String(port)},stdio:"ignore"});
  t.after(()=>child.kill("SIGTERM"));
  await wait("http://127.0.0.1:"+port+"/health/ready",child);
  const response=await fetch("http://127.0.0.1:"+port+"/v1/apps");
  const body=await response.json();
  assert.equal(response.status,200);assert.equal(body.items.length,18);
});
test("runtime reports desktop compute unavailable until explicitly configured",async t=>{
  const port=await freePort();
  const child=spawn(process.execPath,[path.join(root,"runtime.mjs")],{env:{...process.env,PORT:String(port),DESKTOP_POOL_ENABLED:"false"},stdio:"ignore"});
  t.after(()=>child.kill("SIGTERM"));
  await wait("http://127.0.0.1:"+port+"/health/live",child);
  const response=await fetch("http://127.0.0.1:"+port+"/health/ready");
  const body=await response.json();
  assert.equal(response.status,503);assert.equal(body.state,"awaiting_compute_host");
});
test("gateway proxies catalog and exposes dependency readiness",async t=>{
  const catalogPort=await freePort(),runtimePort=await freePort(),gatewayPort=await freePort();
  const catalog=spawn(process.execPath,[path.join(root,"catalog.mjs")],{env:{...process.env,PORT:String(catalogPort)},stdio:"ignore"});
  const runtime=spawn(process.execPath,[path.join(root,"runtime.mjs")],{env:{...process.env,PORT:String(runtimePort),DESKTOP_POOL_ENABLED:"false"},stdio:"ignore"});
  const gateway=spawn(process.execPath,[path.join(root,"gateway.mjs")],{env:{...process.env,PORT:String(gatewayPort),CATALOG_URL:"http://127.0.0.1:"+catalogPort,RUNTIME_URL:"http://127.0.0.1:"+runtimePort},stdio:"ignore"});
  t.after(()=>{gateway.kill("SIGTERM");runtime.kill("SIGTERM");catalog.kill("SIGTERM")});
  await Promise.all([wait("http://127.0.0.1:"+catalogPort+"/health/ready",catalog),wait("http://127.0.0.1:"+runtimePort+"/health/live",runtime)]);
  await wait("http://127.0.0.1:"+gatewayPort+"/health/live",gateway);
  const apps=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/apps");
  assert.equal(apps.status,200);assert.equal((await apps.json()).items.length,18);
  const providers=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/providers");
  assert.equal(providers.status,200);assert.equal((await providers.json()).available_count,0);
  const system=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/system");
  const state=await system.json();assert.equal(state.services.gateway,"online");assert.equal(state.compute.desktop_pool_configured,false);
});
test("gateway validates Supabase bearer sessions and never fakes a desktop launch",async t=>{
  const authPort=await freePort(),gatewayPort=await freePort();
  const auth=http.createServer((req,res)=>{
    assert.equal(req.url,"/auth/v1/user");
    assert.equal(req.headers.apikey,"public-test-key");
    assert.equal(req.headers.authorization,"Bearer valid-test-token");
    res.writeHead(200,{"content-type":"application/json"});
    res.end(JSON.stringify({id:"00000000-0000-4000-8000-000000000001",email:"test@example.invalid"}));
  });
  auth.listen(authPort,"127.0.0.1");await once(auth,"listening");
  const gateway=spawn(process.execPath,[path.join(root,"gateway.mjs")],{env:{...process.env,PORT:String(gatewayPort),SUPABASE_URL:"http://127.0.0.1:"+authPort,SUPABASE_ANON_KEY:"public-test-key",DESKTOP_POOL_ENABLED:"false"},stdio:"ignore"});
  t.after(()=>{gateway.kill("SIGTERM");auth.close()});
  await wait("http://127.0.0.1:"+gatewayPort+"/health/live",gateway);
  const unauth=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/auth/me");
  assert.equal(unauth.status,401);
  const me=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/auth/me",{headers:{authorization:"Bearer valid-test-token"}});
  assert.equal(me.status,200);assert.equal((await me.json()).user.id,"00000000-0000-4000-8000-000000000001");
  const launch=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/sessions",{method:"POST",headers:{authorization:"Bearer valid-test-token"}});
  const result=await launch.json();
  assert.equal(launch.status,503);assert.equal(result.error,"desktop_pool_unavailable");assert.equal(result.user_id,"00000000-0000-4000-8000-000000000001");
});

test("runtime reports provider inventory and only marks a responding worker healthy",async t=>{
  const workerPort=await freePort(),runtimePort=await freePort();
  const worker=http.createServer((req,res)=>{
    assert.equal(req.url,"/health/ready");
    res.writeHead(200,{"content-type":"application/json"});
    res.end(JSON.stringify({ok:true,capabilities:["remote_desktop"]}));
  });
  worker.listen(workerPort,"127.0.0.1");await once(worker,"listening");
  const runtime=spawn(process.execPath,[path.join(root,"runtime.mjs")],{env:{...process.env,PORT:String(runtimePort),DESKTOP_POOL_ENABLED:"true",ORACLE_WORKER_URL:"http://127.0.0.1:"+workerPort,GOOGLE_WORKER_URL:""},stdio:"ignore"});
  t.after(()=>{runtime.kill("SIGTERM");worker.close()});
  await wait("http://127.0.0.1:"+runtimePort+"/health/live",runtime);
  const response=await fetch("http://127.0.0.1:"+runtimePort+"/v1/providers");
  const body=await response.json();
  assert.equal(response.status,200);
  assert.equal(body.available_count,1);
  assert.equal(body.providers.find(x=>x.provider==="oracle").state,"healthy");
  assert.deepEqual(body.providers.find(x=>x.provider==="oracle").capabilities,["remote_desktop"]);
  assert.equal(body.providers.find(x=>x.provider==="google_cloud_run").state,"not_configured");
  const capabilities=await (await fetch("http://127.0.0.1:"+runtimePort+"/v1/capabilities")).json();
  assert.equal(capabilities.desktop_sessions.available,false);
  assert.equal(capabilities.session_launch_enabled,false);
  assert.equal(capabilities.desktop_sessions.state,"worker_reachable_adapter_missing");
});

test("runtime rejects HTTP 200 workers that do not declare readiness",async t=>{
  const workerPort=await freePort(),runtimePort=await freePort();
  const worker=http.createServer((req,res)=>{
    res.writeHead(200,{"content-type":"application/json"});
    res.end(JSON.stringify({ok:false,state:"starting"}));
  });
  worker.listen(workerPort,"127.0.0.1");await once(worker,"listening");
  const runtime=spawn(process.execPath,[path.join(root,"runtime.mjs")],{env:{...process.env,PORT:String(runtimePort),DESKTOP_POOL_ENABLED:"true",ORACLE_WORKER_URL:"",GOOGLE_WORKER_URL:"http://127.0.0.1:"+workerPort},stdio:"ignore"});
  t.after(()=>{runtime.kill("SIGTERM");worker.close()});
  await wait("http://127.0.0.1:"+runtimePort+"/health/live",runtime);
  const body=await (await fetch("http://127.0.0.1:"+runtimePort+"/v1/providers")).json();
  assert.equal(body.available_count,0);
  assert.equal(body.providers.find(x=>x.provider==="google_cloud_run").state,"not_ready");
});
