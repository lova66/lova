import {readFile} from "node:fs/promises";
import {server,send,listen} from "./common.mjs";
const manifest=JSON.parse(await readFile(new URL("./apps.json",import.meta.url),"utf8"));
const app=server((req,res)=>{
  if(req.method==="GET"&&req.url==="/health/live") return send(res,200,{ok:true,service:"lova-app-catalog"});
  if(req.method==="GET"&&req.url==="/health/ready") return send(res,200,{ok:true,service:"lova-app-catalog",apps:manifest.length});
  if(req.method==="GET"&&req.url==="/v1/apps") return send(res,200,{items:manifest,generated_at:new Date().toISOString()});
  return send(res,404,{error:"not_found"});
});
listen(app,"lova-app-catalog",8081);
