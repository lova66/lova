import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {spawn} from "node:child_process";
import net from "node:net";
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
  assert.equal(apps.length,16);
  assert.equal(apps.find(x=>x.id==="blockly").state,"already_in_lova");
  assert.ok(apps.filter(x=>x.execution==="desktop").every(x=>x.state==="not_provisioned"));
  const port=await freePort();
  const child=spawn(process.execPath,[path.join(root,"catalog.mjs")],{env:{...process.env,PORT:String(port)},stdio:"ignore"});
  t.after(()=>child.kill("SIGTERM"));
  await wait("http://127.0.0.1:"+port+"/health/ready",child);
  const response=await fetch("http://127.0.0.1:"+port+"/v1/apps");
  const body=await response.json();
  assert.equal(response.status,200);assert.equal(body.items.length,16);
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
  assert.equal(apps.status,200);assert.equal((await apps.json()).items.length,16);
  const system=await fetch("http://127.0.0.1:"+gatewayPort+"/api/v1/system");
  const state=await system.json();assert.equal(state.services.gateway,"online");assert.equal(state.compute.desktop_pool_configured,false);
});
