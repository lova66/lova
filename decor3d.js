import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js";
import { TransformControls } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/TransformControls.js";
import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import { GLTFExporter } from "https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/exporters/GLTFExporter.js";

(()=>{
 const el=document.getElementById("decor3dViewport");if(!el)return;
 let scene,camera,renderer,orbit,transform,content,selected=null,initialized=false,visible=false,project=null,raf=0;
 const loader=new GLTFLoader(),exporter=new GLTFExporter(),items=new Map();
 const assetStore=new Map();
 const libraryAssets=[
  {id:"chair-velvet",name:"كرسي مخملي خشبي",kind:"chair",size:"4.1 MB",license:"CC0 1.0",credit:"Wayfair, LLC / Eric Chadwick (2020)",url:"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SheenChair/glTF-Binary/SheenChair.glb"},
  {id:"sofa-leather",name:"أريكة جلد وخشب",kind:"sofa",size:"10.1 MB",license:"CC BY 4.0 + CC0 1.0",credit:"Eric Chadwick (2024); الأصل Fran Calvente (2021)",url:"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/SheenWoodLeatherSofa/glTF-Binary/SheenWoodLeatherSofa.glb"},
  {id:"plant-potted",name:"نبتة داخلية بأصيص",kind:"plant",size:"5.8 MB",license:"CC BY 4.0 + CC0 1.0",credit:"Eric Chadwick (2024); الأصل Rico Cilliers (2021)",url:"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/DiffuseTransmissionPlant/glTF-Binary/DiffuseTransmissionPlant.glb"},
  {id:"lamp-glass",name:"مصباح طاولة زجاجي",kind:"lamp",size:"4.1 MB",license:"CC BY 4.0",credit:"Eric Chadwick / Wayfair, LLC (2022)",url:"https://raw.githubusercontent.com/KhronosGroup/glTF-Sample-Assets/main/Models/IridescenceLamp/glTF-Binary/IridescenceLamp.glb"}
 ];
 const uid=()=>"m-"+Date.now()+"-"+Math.random().toString(36).slice(2,8);
 const material=(color,roughness=.78)=>new THREE.MeshStandardMaterial({color,roughness});
 function mesh(geometry,color,group,x=0,y=0,z=0){const m=new THREE.Mesh(geometry,material(color));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;group.add(m);return m}
 function box(group,color,x,y,z,w,h,d,r=.02){const g=new THREE.BoxGeometry(w,h,d);const m=mesh(g,color,group,x,y,z);if(r){const bevel=new THREE.EdgesGeometry(g);const edge=new THREE.LineSegments(bevel,new THREE.LineBasicMaterial({color:0x77786e,transparent:true,opacity:.22}));edge.position.copy(m.position);group.add(edge)}return m}
 function build(kind){
  const g=new THREE.Group(),wood="#9a7652",fabric="#a6a18c",metal="#777d78";
  if(kind==="sofa"){box(g,fabric,0,.42,0,2,.48,.86);box(g,fabric,0,.82,-.34,2,.48,.18);box(g,fabric,-.92,.58,0,.16,.55,.86);box(g,fabric,.92,.58,0,.16,.55,.86);for(const x of [-.65,.65])box(g,wood,x,.13,.28,.09,.26,.09)}
  else if(kind==="bed"){box(g,wood,0,.22,0,2.1,.35,2.6);box(g,"#e8e4d8",0,.48,0,2,.18,2.48);box(g,"#f8f6ef",-.52,.62,-.82,.78,.22,.52);box(g,"#f8f6ef",.52,.62,-.82,.78,.22,.52);box(g,wood,0,.5,-1.34,2.18,.85,.12)}
  else if(kind==="table"){box(g,wood,0,.78,0,1.65,.14,1.05);for(const x of [-.68,.68])for(const z of [-.4,.4])box(g,metal,x,.38,z,.09,.72,.09)}
  else if(kind==="chair"){box(g,wood,0,.5,0,.72,.14,.72);box(g,wood,0,.98,-.3,.72,.82,.12);for(const x of [-.28,.28])for(const z of [-.28,.28])box(g,metal,x,.24,z,.07,.48,.07)}
  else if(kind==="cabinet"){box(g,wood,0,.9,0,1.15,1.8,.55);box(g,"#c6b99f",-.28,.92,.29,.48,1.55,.025);box(g,"#c6b99f",.28,.92,.29,.48,1.55,.025);for(const x of [-.08,.08])mesh(new THREE.SphereGeometry(.035,12,8),metal,g,x,.9,.34)}
  else if(kind==="rug"){box(g,"#b5a48b",0,.025,0,2.7,.05,2);const edge=new THREE.Mesh(new THREE.BoxGeometry(2.5,.012,1.8),new THREE.MeshStandardMaterial({color:"#d9cdb9",wireframe:true}));edge.position.y=.058;g.add(edge)}
  else if(kind==="plant"){mesh(new THREE.CylinderGeometry(.22,.28,.42,24), "#b8754e",g,0,.21,0);const leaves=mesh(new THREE.SphereGeometry(.55,20,16),"#668052",g,0,.88,0);leaves.scale.set(.9,1.15,.9);for(let i=0;i<5;i++){const leaf=mesh(new THREE.SphereGeometry(.28,12,10),"#78935e",g,Math.cos(i*1.25)*.36,1.15+Math.sin(i*1.25)*.2,Math.sin(i*1.25)*.36);leaf.scale.set(.65,1.3,.65)}}
  else if(kind==="lamp"){box(g,metal,0,.9,0,.07,1.65,.07);mesh(new THREE.CylinderGeometry(.12,.16,.08,16),metal,g,0,.08,0);mesh(new THREE.ConeGeometry(.38,.42,24,1,true), "#e8d9ad",g,0,1.65,0);mesh(new THREE.SphereGeometry(.11,12,8),"#fff0c4",g,0,1.45,0)}
  else {box(g,wood,0,.5,0,1,1,1)}
  g.userData.lovaId=uid();g.userData.kind=kind;g.name=kind;return g;
 }
 function init(){
  if(initialized)return;initialized=true;
  scene=new THREE.Scene();scene.background=new THREE.Color(0xe9ebe5);
  camera=new THREE.PerspectiveCamera(42,1,.1,300);camera.position.set(8,7,9);
  renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;el.appendChild(renderer.domElement);
  orbit=new OrbitControls(camera,renderer.domElement);orbit.target.set(0,.5,0);orbit.enableDamping=true;orbit.maxPolarAngle=Math.PI*.48;
  transform=new TransformControls(camera,renderer.domElement);transform.setMode("translate");scene.add(transform.getHelper());transform.addEventListener("dragging-changed",e=>orbit.enabled=!e.value);transform.addEventListener("objectChange",emit);
  const hemi=new THREE.HemisphereLight(0xffffff,0x8b8b78,2);scene.add(hemi);
  const sun=new THREE.DirectionalLight(0xffffff,2.2);sun.position.set(5,9,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
  content=new THREE.Group();scene.add(content);
  const floor=mesh(new THREE.PlaneGeometry(14,14),"#d8d5ca",content,0,0,0);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;floor.name="floor";
  const grid=new THREE.GridHelper(14,28,0x89917b,0xc3c6b9);grid.position.y=.008;content.add(grid);
  const wallMat=material("#f0eee5");const wall1=new THREE.Mesh(new THREE.BoxGeometry(14,3,.12),wallMat);wall1.position.set(0,1.5,-7);wall1.receiveShadow=true;content.add(wall1);
  const wall2=new THREE.Mesh(new THREE.BoxGeometry(.12,3,14),wallMat);wall2.position.set(-7,1.5,0);wall2.receiveShadow=true;content.add(wall2);
  const resize=new ResizeObserver(()=>resizeView());resize.observe(el);resizeView();
  animate();
  bindControls();
 }
 function resizeView(){if(!renderer||!el.clientWidth)return;const w=el.clientWidth,h=el.clientHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
 function animate(){raf=requestAnimationFrame(animate);if(!renderer)return;orbit?.update();renderer.render(scene,camera)}
 function add(kind,data={}){const g=build(kind);g.userData.lovaId=data.id||g.userData.lovaId;g.userData.baseColor=data.color||null;g.position.set(data.x??0,data.y??0,data.z??0);if(data.position){g.position.fromArray(data.position)}g.rotation.y=data.rotation??0;if(data.rotationArray)g.rotation.fromArray(data.rotationArray);if(data.scale)g.scale.fromArray(data.scale);if(data.color)g.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.set(data.color)});if(data.textureData)applyTexture(g,data.textureData,false);content.add(g);items.set(g.userData.lovaId,g);return g}
 function select(g){selected=g||null;if(selected)transform.attach(selected);else transform.detach();let color=selected?.userData.baseColor;if(!color&&selected)selected.traverse(o=>{if(o.isMesh&&o.material?.color&&!color)color="#"+o.material.color.getHexString()});if(color)document.getElementById("decor3dColor").value=color;emit()}
 function addNew(kind){const g=add(kind);g.position.set((Math.random()-.5)*2,0,(Math.random()-.5)*2);select(g);emit()}
 function removeSelected(){if(!selected)return;transform.detach();content.remove(selected);items.delete(selected.userData.lovaId);selected=null;emit()}
 function duplicateSelected(){if(!selected)return;const data=one(selected);data.id=uid();data.x+=.6;data.z+=.6;if(data.assetKey&&assetStore.has(data.assetKey)){loadAsset(assetStore.get(data.assetKey),data);return}select(add(data.kind,data));emit()}
 function one(g){let color="#a5a58d";g.traverse(o=>{if(o.isMesh&&o.material?.color){color="#"+o.material.color.getHexString();return}});return{id:g.userData.lovaId,kind:g.userData.kind,x:g.position.x,y:g.position.y,z:g.position.z,rotation:g.rotation.y,scale:g.scale.toArray(),color,textureData:g.userData.textureData||null,assetKey:g.userData.assetKey||null,assetName:g.userData.assetName||null,assetCredit:g.userData.assetCredit||null,assetLicense:g.userData.assetLicense||null}}
 function serialize(){return{version:2,assets:Object.fromEntries(assetStore.entries()),items:[...items.values()].map(one)}}
 function emit(){if(!project)return;project.decor3d=serialize();window.dispatchEvent(new CustomEvent("lova:3d-change",{detail:project.decor3d}))}
 function applyTexture(g,data,save=true){const tex=new THREE.TextureLoader().load(data,()=>{tex.colorSpace=THREE.SRGBColorSpace;tex.needsUpdate=true});g.traverse(o=>{if(o.isMesh){o.material=o.material.clone();o.material.map=tex;o.material.needsUpdate=true}});g.userData.textureData=data;if(save)emit()}
 function loadAsset(data,meta={}){const raw=atob(data.split(",")[1]),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);loader.parse(bytes.buffer,"",gltf=>{const g=new THREE.Group(),model=gltf.scene;g.add(model);const bounds=new THREE.Box3().setFromObject(model),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());const largest=Math.max(size.x,size.y,size.z)||1;model.position.x-=center.x;model.position.z-=center.z;model.position.y-=bounds.min.y;g.scale.setScalar(2.2/largest);g.userData.lovaId=meta.id||uid();g.userData.kind="imported";g.userData.assetKey=meta.assetKey||uid();g.userData.assetName=meta.assetName||"نموذج مستورد";g.userData.assetCredit=meta.assetCredit||"ملف المستخدم";g.userData.assetLicense=meta.assetLicense||"ترخيص يحدده صاحب الملف";assetStore.set(g.userData.assetKey,data);g.userData.textureData=meta.textureData||null;g.position.set(meta.x??0,meta.y??0,meta.z??0);g.rotation.y=meta.rotation??0;if(meta.scale)g.scale.fromArray(meta.scale);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});content.add(g);items.set(g.userData.lovaId,g);if(meta.textureData)applyTexture(g,meta.textureData,false);select(g);emit()},err=>alert("تعذر قراءة ملف GLB: "+err.message))}
 function bufferToDataUrl(buffer){const bytes=new Uint8Array(buffer);let binary="";for(let i=0;i<bytes.length;i+=0x8000)binary+=String.fromCharCode(...bytes.subarray(i,Math.min(i+0x8000,bytes.length)));return"data:model/gltf-binary;base64,"+btoa(binary)}
 async function addLibraryAsset(id,button){const asset=libraryAssets.find(a=>a.id===id);if(!asset)return;const status=document.getElementById("decor3dLibraryStatus");button.disabled=true;button.textContent="جارٍ التنزيل…";status.textContent="جارٍ تحميل "+asset.name+" من مستودع Khronos الرسمي…";try{const response=await fetch(asset.url);if(!response.ok)throw new Error("HTTP "+response.status);const buffer=await response.arrayBuffer();if(!buffer.byteLength||buffer.byteLength>20*1024*1024)throw new Error("حجم الملف غير مقبول");const data=bufferToDataUrl(buffer);loadAsset(data,{assetKey:asset.id,assetName:asset.name,assetCredit:asset.credit,assetLicense:asset.license});status.textContent="أُضيف "+asset.name+" إلى المشهد. الترخيص: "+asset.license+" — "+asset.credit+"."}catch(error){status.textContent="تعذر تحميل النموذج: "+error.message+"؛ يمكنك استخدام استيراد GLB من جهازك.";alert("لم يتم تحميل النموذج. تحقق من اتصال الإنترنت ثم أعد المحاولة.")}finally{button.disabled=false;button.textContent="إضافة إلى المشهد"}}
 function loadProject(p){project=p;if(!initialized)init();for(const g of [...items.values()])content.remove(g);items.clear();assetStore.clear();transform.detach();selected=null;for(const [key,value] of Object.entries(p?.decor3d?.assets||{}))assetStore.set(key,value);const list=p?.decor3d?.items||[];for(const item of list){const data=item.assetData||(item.assetKey?assetStore.get(item.assetKey):null);if(data){loadAsset(data,item);continue}add(item.kind||"table",item)}emit()}
 function bindControls(){
  document.querySelectorAll("[data-3d-add]").forEach(b=>b.addEventListener("click",()=>addNew(b.dataset["3dAdd"])));
  document.querySelectorAll("[data-3d-library-add]").forEach(b=>b.addEventListener("click",()=>addLibraryAsset(b.dataset["3dLibraryAdd"],b)));
  const librarySearch=document.getElementById("decor3dLibrarySearch");librarySearch?.addEventListener("input",()=>{const q=librarySearch.value.trim().toLocaleLowerCase();document.querySelectorAll(".decor3d-asset-card").forEach(card=>{card.hidden=!card.textContent.toLocaleLowerCase().includes(q)})});
  document.querySelectorAll("[data-3d-transform]").forEach(b=>b.addEventListener("click",()=>{if(!selected)return;transform.setMode(b.dataset["3dTransform"])}));
  renderer.domElement.addEventListener("pointerdown",e=>{if(transform.axis)return;const rect=renderer.domElement.getBoundingClientRect(),mouse=new THREE.Vector2((e.clientX-rect.left)/rect.width*2-1,-((e.clientY-rect.top)/rect.height)*2+1),ray=new THREE.Raycaster();ray.setFromCamera(mouse,camera);const meshes=[];for(const g of items.values())g.traverse(o=>{if(o.isMesh)meshes.push(o)});const hit=ray.intersectObjects(meshes,false)[0];let g=hit?.object;while(g&&!g.userData.lovaId)g=g.parent;select(g||null)});
  document.getElementById("decor3dDelete").addEventListener("click",removeSelected);document.getElementById("decor3dDuplicate").addEventListener("click",duplicateSelected);
  document.getElementById("decor3dApplyColor").addEventListener("click",()=>{if(!selected)return;const c=document.getElementById("decor3dColor").value;selected.traverse(o=>{if(o.isMesh&&o.material?.color)o.material.color.set(c)});selected.userData.baseColor=c;emit()});
  document.getElementById("decor3dImport").addEventListener("change",e=>{const f=e.target.files?.[0];if(!f)return;if(!f.name.toLowerCase().endsWith(".glb")){alert("يدعم الاستيراد حالياً ملفات GLB الثنائية فقط");e.target.value="";return}if(f.size>20*1024*1024){alert("الحد الأقصى لحجم النموذج 20 ميغابايت");e.target.value="";return}const reader=new FileReader();reader.onload=()=>loadAsset(reader.result,{assetName:f.name,assetCredit:"ملف رفعه المستخدم",assetLicense:"مسؤولية الترخيص على صاحب الملف"});reader.readAsDataURL(f);e.target.value=""});
  document.getElementById("decor3dTexture").addEventListener("change",e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>8*1024*1024){alert("حجم صورة الخامة يجب ألا يتجاوز 8 ميغابايت");e.target.value="";return}const reader=new FileReader();reader.onload=()=>{if(selected)applyTexture(selected,reader.result);else alert("حدد مجسماً أولاً")};reader.readAsDataURL(f);e.target.value=""});
  document.getElementById("decor3dExport").addEventListener("click",()=>exporter.parse(content,result=>{const blob=new Blob([result],{type:"model/gltf-binary"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download="lova-interior-scene.glb";a.click();URL.revokeObjectURL(url)},err=>alert("تعذر تصدير المشهد: "+err.message),{binary:true}));
  document.getElementById("decor3dResetView").addEventListener("click",()=>{camera.position.set(8,7,9);orbit.target.set(0,.5,0);orbit.update()});
 }
 function setVisible(v){visible=v;if(v&&initialized)resizeView()}
 window.addEventListener("lova:project-ready",()=>{if(window.LOVA_CURRENT_PROJECT)loadProject(window.LOVA_CURRENT_PROJECT)});
 window.LOVADecor3D={serialize,loadProject,setVisible};
 if(window.LOVA_CURRENT_PROJECT)loadProject(window.LOVA_CURRENT_PROJECT);
})();
