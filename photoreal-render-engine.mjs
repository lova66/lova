// Lightweight physically based surface shading for LOVA's real-time architectural preview.
// This is a PBR material/lighting model, not a path tracer or a substitute for GPU global illumination.
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,v));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const scale=(a,s)=>a.map(x=>x*s);
const mul=(a,b)=>a.map((x,i)=>x*b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const fresnel=(cos,f0)=>f0.map(v=>v+(1-v)*Math.pow(1-clamp(cos),5));
const aces=x=>clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));
export function calculatePbrFaceNormal(vertices){
 if(!Array.isArray(vertices)||vertices.length<3)return [0,0,1];
 const a=vertices[0],b=vertices[1],c=vertices[2],u=[b.x-a.x,b.y-a.y,b.z-a.z],v=[c.x-a.x,c.y-a.y,c.z-a.z];
 return norm([u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]);
}
export function shadePbrColor(hex,normal,lightDirection,viewDirection,ambient=.35,exposure=0,roughness=.72,metalness=0){
 if(!/^#[0-9a-f]{6}$/i.test(hex))throw new TypeError("PBR base color must be a six-digit hex color");
 const base=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255);
 let N=norm(normal),L=norm(lightDirection),V=norm(viewDirection);
 if(dot(N,V)<0)N=scale(N,-1);
 const H=norm(add(L,V)),NoL=Math.max(0,dot(N,L)),NoV=Math.max(.001,dot(N,V)),NoH=Math.max(0,dot(N,H)),VoH=Math.max(0,dot(V,H));
 const r=clamp(Number(roughness),.04,1),m=clamp(Number(metalness)),a=r*r,a2=a*a;
 const denom=Math.max(.0001,Math.PI*Math.pow(NoH*NoH*(a2-1)+1,2));
 const D=a2/denom;
 const k=Math.pow(r+1,2)/8;
 const Gv=NoV/(NoV*(1-k)+k),Gl=NoL/(NoL*(1-k)+k),G=Gv*Gl;
 const f0=base.map(c=>.04*(1-m)+c*m),F=fresnel(VoH,f0);
 const spec=F.map(c=>D*G*c/Math.max(.0001,4*NoV*Math.max(.001,NoL)));
 const kd=F.map(c=>(1-c)*(1-m));
 const diffuse=mul(kd,base).map(c=>c/Math.PI);
 const direct=add(scale(add(diffuse,spec),NoL*2.4),scale(base,clamp(ambient)*(.22+.18*Math.max(0,N[2]))));
 const mapped=direct.map(c=>aces(c*Math.pow(2,Number(exposure)||0))).map(c=>Math.round(Math.pow(c,1/2.2)*255).toString(16).padStart(2,"0"));
 return "#"+mapped.join("");
}
