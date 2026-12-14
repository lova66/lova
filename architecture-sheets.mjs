import {selectArchitectureSectionElements} from "./architecture-engine.mjs";
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&apos;"}[c]));
const rect=(x,y,w,h,stroke,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width=".025"/>';
function view(model,kind,levelId,x,y,w,h,scale,sectionHeight=1.2){
 const all=model.data.elements.filter(e=>e.levelId===levelId),els=kind==="section"?selectArchitectureSectionElements(model,levelId,sectionHeight):all,walls=els.filter(e=>e.type==="wall"),rooms=all.filter(e=>e.type==="room"),openings=els.filter(e=>["door","window"].includes(e.type)),columns=els.filter(e=>e.type==="column");
 let minX=0,maxX=10,minY=0,maxY=3;
 if((kind==="plan"||kind==="section")&&els.length){minX=Math.min(...els.map(e=>e.x));maxX=Math.max(...els.map(e=>e.x+e.width));minY=Math.min(...els.map(e=>e.y));maxY=Math.max(...els.map(e=>e.y+e.height));}
 if(kind==="front"){const a=walls.filter(e=>e.width>=e.height);if(a.length){minX=Math.min(...a.map(e=>e.x));maxX=Math.max(...a.map(e=>e.x+e.width));}maxY=Math.max(3,...walls.map(e=>e.properties?.zHeight||3));}
 if(kind==="side"){const a=walls.filter(e=>e.width<e.height);if(a.length){minX=Math.min(...a.map(e=>e.y));maxX=Math.max(...a.map(e=>e.y+e.height));}maxY=Math.max(3,...walls.map(e=>e.properties?.zHeight||3));}
 
 const f=1000/scale;if((maxX-minX)*f>w-12||(maxY-minY)*f>h-12)throw new RangeError(kind+" view exceeds its viewport at 1:"+scale);
 const cx=(minX+maxX)/2,cy=(minY+maxY)/2;let body="";
 if(kind==="plan"||kind==="section"){
  for(const r of rooms)body+=rect(r.x,r.y,r.width,r.height,"#9da58f","#f3eedf");
  for(const a of walls)body+=rect(a.x,a.y,a.width,a.height,"#26352b",kind==="section"?"#465b32":"#687747");
  for(const c of columns)body+=rect(c.x,c.y,c.width,c.height,"#26352b","#d66f25");
  for(const o of openings){const host=walls.find(w=>w.id===o.wallId);if(!host)continue;const horizontal=host.width>=host.height;body+=rect(horizontal?o.x:host.x+host.width/2,horizontal?host.y+host.height/2:o.y,horizontal?o.width:.04,horizontal?.04:o.height,o.type==="door"?"#d66f25":"#4386a1","none");}
  for(const r of rooms)body+='<text x="'+(r.x+r.width/2)+'" y="'+(r.y+r.height/2)+'" font-size=".18" text-anchor="middle">'+esc(r.label||"غرفة")+"</text>";
 }else{
  const horizontal=kind==="front",ws=walls.filter(e=>(e.width>=e.height)===horizontal);
  for(const wall of ws){const start=horizontal?wall.x:wall.y,len=horizontal?wall.width:wall.height;body+=rect(start,0,len,wall.properties?.zHeight||3,"#26352b","#dfe3d8");}
  for(const o of openings){const host=ws.find(w=>w.id===o.wallId);if(!host)continue;body+=rect(horizontal?o.x:o.y,o.type==="window"?(o.properties?.sillHeight||.9):0,horizontal?o.width:o.height,o.properties?.zHeight||(o.type==="door"?2.1:1.2),o.type==="door"?"#d66f25":"#4386a1","#fff");}
 }
 const title=kind==="plan"?"المسقط الأفقي":kind==="front"?"الواجهة الأمامية":kind==="side"?"الواجهة الجانبية":"المسقط الأفقي عند مستوى القطع · "+sectionHeight+" م";
 const northAngle=Number(model.data.site?.northAngle)||0;const annotations=(kind==="plan"||kind==="section")?'<g stroke="#34432d" fill="#34432d" transform="rotate('+northAngle+' '+(x+w-13)+' '+(y+13)+')"><path d="M '+(x+w-13)+' '+(y+17)+' l 0 -9 m -3 4 l 3 -4 l 3 4" stroke-width=".7" fill="none"/><text x="'+(x+w-13)+'" y="'+(y+6)+'" text-anchor="middle" font-size="3.2">N</text></g><g stroke="#34432d" fill="#34432d"><path d="M '+(x+6)+' '+(y+h-8)+' h '+(1000/scale)+'" stroke-width=".8"/><path d="M '+(x+6)+' '+(y+h-10)+' v 4 m '+(1000/scale)+' -4 v 4" stroke-width=".5"/><text x="'+(x+6+500/scale)+'" y="'+(y+h-11)+'" text-anchor="middle" font-size="2.8">1 m</text></g>':"";return '<g transform="translate('+(x+w/2)+' '+(y+h/2)+') scale('+f+' '+(-f)+') translate('+(-cx)+' '+(-cy)+')">'+body+'</g><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none" stroke="#aab09f" stroke-width=".25"/><text x="'+(x+3)+'" y="'+(y+6)+'" font-size="3.2">'+title+" · 1:"+scale+"</text>"+annotations;
}
export function createArchitectureSheetSvg(model,{format="A3",orientation="landscape",margin=12,scale=100,levelId,sectionHeight=1.2,title="لوحة معمارية",projectName=model?.title||"مشروع LOVA",drawingNumber="A-001",designer="",issueDate=new Date().toISOString().slice(0,10)}={}){
 if(!model||model.specialty!=="architecture"||!model.data||!Array.isArray(model.data.elements)||!Array.isArray(model.data.levels))throw new TypeError("A valid architecture model is required.");
 if(!Number.isFinite(sectionHeight)||sectionHeight<0)throw new RangeError("Section cut height must be zero or greater.");
 if(!["A0","A1","A2","A3"].includes(format)||!["landscape","portrait"].includes(orientation)||![8,10,12,15,20].includes(margin)||![20,50,100,200].includes(scale))throw new RangeError("Choose A0–A3, portrait/landscape, a supported margin and drawing scale.");
 const level=model.data.levels.find(l=>l.id===levelId)||model.data.levels[0];if(!level)throw new Error("An architecture level is required.");
 const sizes={A0:{w:1189,h:841},A1:{w:841,h:594},A2:{w:594,h:420},A3:{w:420,h:297}},base=sizes[format],size=orientation==="landscape"?base:{w:base.h,h:base.w},m=margin,header=20,footer=34,gap=8,usable=size.h-m*2-header-footer-gap,pw=(size.w-m*2-gap)/2,ph=(usable-gap)/2,x1=m,x2=m+pw+gap,y1=m+header,y2=y1+ph+gap;
 const views=view(model,"plan",level.id,x1,y1,pw,ph,scale)+view(model,"front",level.id,x2,y1,pw,ph,scale)+view(model,"side",level.id,x1,y2,pw,ph,scale)+view(model,"section",level.id,x2,y2,pw,ph,scale,sectionHeight),by=size.h-m-footer;
 const block='<rect x="'+m+'" y="'+by+'" width="'+(size.w-2*m)+'" height="'+footer+'" fill="#f3eedf" stroke="#687747"/><path d="M '+(size.w-125)+' '+by+' v '+footer+' M '+(size.w-65)+' '+by+' v '+footer+'" stroke="#aab09f" stroke-width=".25"/><text x="'+(m+5)+'" y="'+(by+8)+'" font-size="4.2">'+esc(projectName)+'</text><text x="'+(m+5)+'" y="'+(by+17)+'" font-size="3.2">'+esc(title)+" · "+esc(level.name)+" · "+level.elevation+' م</text><text x="'+(m+5)+'" y="'+(by+27)+'" font-size="2.8">المصمم: '+esc(designer||"غير محدد")+' · التاريخ: '+esc(issueDate)+'</text><text x="'+(size.w-120)+'" y="'+(by+9)+'" font-size="3.3">LOVA Architecture Studio</text><text x="'+(size.w-120)+'" y="'+(by+18)+'" font-size="3">مقياس 1:'+scale+" · "+format+" · "+(orientation==="landscape"?"أفقي":"عمودي")+'</text><text x="'+(size.w-120)+'" y="'+(by+28)+'" font-size="3">رقم الرسم: '+esc(drawingNumber)+'</text>';
 return '<svg xmlns="http://www.w3.org/2000/svg" width="'+size.w+'mm" height="'+size.h+'mm" viewBox="0 0 '+size.w+" "+size.h+'"><rect width="100%" height="100%" fill="#fff"/><rect x="'+m+'" y="'+m+'" width="'+(size.w-2*m)+'" height="'+(size.h-2*m)+'" fill="none" stroke="#687747" stroke-width=".45"/><text x="'+m+'" y="'+(m+7)+'" font-size="5">'+esc(title)+'</text><text x="'+(size.w-m)+'" y="'+(m+7)+'" text-anchor="end" font-size="3.4">إخراج متجهي أولي · راجع القياسات قبل الاعتماد</text>'+views+block+"</svg>";
}
