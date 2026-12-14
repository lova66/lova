import http from "node:http";
export function send(res,status,body,headers={}) {
  const data=JSON.stringify(body);
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store",...headers});
  res.end(data);
}
export function server(handler) {
  return http.createServer(async(req,res)=>{
    try { await handler(req,res); }
    catch(error) {
      if(!res.headersSent) send(res,500,{error:"internal_error",message:"The service could not complete this request."});
      else res.destroy();
      process.stderr.write((error?.stack||String(error))+"\n");
    }
  });
}
export async function check(url,timeout=1800) {
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),timeout);
  try {
    const response=await fetch(url,{signal:controller.signal,headers:{accept:"application/json"}});
    return {ok:response.ok,status:response.status};
  } catch { return {ok:false,status:0}; }
  finally { clearTimeout(timer); }
}
export function listen(app,name,defaultPort) {
  const port=Number(process.env.PORT||defaultPort);
  app.listen(port,"0.0.0.0",()=>process.stdout.write(name+" listening on "+port+"\n"));
}
