import {spawn} from "node:child_process";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";

const backendDir=dirname(fileURLToPath(import.meta.url));
const definitions=[
  {name:"catalog",file:"catalog.mjs",port:"8081"},
  {name:"runtime",file:"runtime.mjs",port:"8082"},
  {name:"gateway",file:"gateway.mjs",port:process.env.PORT||"8080",extra:{CATALOG_URL:"http://127.0.0.1:8081",RUNTIME_URL:"http://127.0.0.1:8082"}}
];
const children=[];
let stopping=false;
function stopAll(signal="SIGTERM"){
  if(stopping)return;
  stopping=true;
  for(const child of children)if(child.exitCode===null&&!child.killed)child.kill(signal);
}
for(const service of definitions){
  const child=spawn(process.execPath,[resolve(backendDir,service.file)],{
    cwd:backendDir,
    env:{...process.env,...service.extra,PORT:service.port},
    stdio:"inherit"
  });
  children.push(child);
  child.on("error",error=>{
    process.stderr.write(service.name+" failed to start: "+error.message+"\n");
    process.exitCode=1;
    stopAll();
  });
  child.on("exit",(code,signal)=>{
    if(!stopping){
      process.stderr.write(service.name+" exited unexpectedly ("+(signal||code)+"); stopping LOVA services.\n");
      process.exitCode=code||1;
      stopAll();
    }
  });
}
process.on("SIGTERM",()=>stopAll("SIGTERM"));
process.on("SIGINT",()=>stopAll("SIGINT"));
