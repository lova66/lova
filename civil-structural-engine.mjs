const finite=Number.isFinite;
const positive=(value,name)=>{if(!finite(value)||value<=0)throw new RangeError(name+" must be positive and finite.");};
function solveLinearSystem(matrix,vector){
 const n=vector.length,a=matrix.map((row,i)=>[...row,vector[i]]),scale=Math.max(1,...matrix.flat().map(Math.abs));
 for(let col=0;col<n;col++){
  let pivot=col;for(let row=col+1;row<n;row++)if(Math.abs(a[row][col])>Math.abs(a[pivot][col]))pivot=row;
  if(Math.abs(a[pivot][col])<=scale*1e-12)throw new Error("The truss stiffness matrix is singular: check supports, member connectivity and structural stability.");
  [a[col],a[pivot]]=[a[pivot],a[col]];
  const divisor=a[col][col];for(let j=col;j<=n;j++)a[col][j]/=divisor;
  for(let row=0;row<n;row++)if(row!==col){const factor=a[row][col];if(factor)for(let j=col;j<=n;j++)a[row][j]-=factor*a[col][j];}
 }
 return a.map(row=>row[n]);
}
/** Linear-elastic 2D pin-jointed truss analysis using the direct stiffness method. */
export function solvePlanarTruss(model){
 if(!model||!Array.isArray(model.nodes)||!Array.isArray(model.members)||model.nodes.length<2||model.members.length<1)throw new TypeError("A truss requires at least two nodes and one member.");
 const nodes=model.nodes, members=model.members, ids=new Set(), memberIds=new Set(), index=new Map();
 nodes.forEach((node,i)=>{
  if(!node||typeof node.id!=="string"||!node.id||ids.has(node.id))throw new TypeError("Node IDs must be unique non-empty strings.");
  ids.add(node.id);index.set(node.id,i);
  if(!finite(node.x)||!finite(node.y))throw new TypeError("Node coordinates must be finite.");
  for(const key of ["supportX","supportY"])if(node[key]!==undefined&&typeof node[key]!=="boolean")throw new TypeError(key+" must be boolean.");
  for(const key of ["fxKN","fyKN"])if(node[key]!==undefined&&!finite(node[key]))throw new TypeError(key+" must be finite.");
 });
 const dofCount=nodes.length*2,K=Array.from({length:dofCount},()=>Array(dofCount).fill(0)),F=Array(dofCount).fill(0);
 nodes.forEach((node,i)=>{F[2*i]=(node.fxKN||0)*1000;F[2*i+1]=(node.fyKN||0)*1000});
 const memberGeometry=[];
 for(const member of members){
  if(!member||typeof member.id!=="string"||!member.id||memberIds.has(member.id))throw new TypeError("Member IDs must be unique non-empty strings.");
  memberIds.add(member.id);
  const ia=index.get(member.startNodeId),ib=index.get(member.endNodeId);
  if(ia===undefined||ib===undefined||ia===ib)throw new RangeError("Each member must connect two different existing nodes.");
  const a=nodes[ia],b=nodes[ib],dx=b.x-a.x,dy=b.y-a.y,L=Math.hypot(dx,dy);
  positive(L,"Member length");const area=member.areaMm2??1000,E=(member.elasticModulusGPa??200)*1e9;
  positive(area,"Member area");positive(E,"Elastic modulus");
  const c=dx/L,s=dy/L,k=E*area*1e-6/L,indices=[2*ia,2*ia+1,2*ib,2*ib+1],v=[-c,-s,c,s];
  for(let r=0;r<4;r++)for(let q=0;q<4;q++)K[indices[r]][indices[q]]+=k*v[r]*v[q];
  memberGeometry.push({id:member.id,startNodeId:a.id,endNodeId:b.id,lengthM:L,areaMm2:area,elasticModulusGPa:E/1e9,c,s,indices,v,k});
 }
 const fixed=[];nodes.forEach((node,i)=>{if(node.supportX)fixed.push(2*i);if(node.supportY)fixed.push(2*i+1)});
 if(fixed.length===0)throw new Error("At least one support restraint is required.");
 const fixedSet=new Set(fixed),free=Array.from({length:dofCount},(_,i)=>i).filter(i=>!fixedSet.has(i));
 if(free.length===0)throw new Error("The model has no free degrees of freedom.");
 const displacement=Array(dofCount).fill(0),reducedK=free.map(i=>free.map(j=>K[i][j])),reducedF=free.map(i=>F[i]);
 const solved=solveLinearSystem(reducedK,reducedF);free.forEach((dof,i)=>displacement[dof]=solved[i]);
 const residual=K.map((row,i)=>row.reduce((sum,value,j)=>sum+value*displacement[j],0)-F[i]);
 const memberForces=memberGeometry.map(m=>{const extension=m.v.reduce((sum,value,i)=>sum+value*displacement[m.indices[i]],0),forceN=m.k*extension;return{id:m.id,startNodeId:m.startNodeId,endNodeId:m.endNodeId,lengthM:m.lengthM,axialForceKN:forceN/1000,stressMPa:forceN/m.areaMm2,extensionMm:extension*1000,state:forceN>1e-6?"tension":forceN< -1e-6?"compression":"zero"}});
 const nodalDisplacements=nodes.map((node,i)=>({nodeId:node.id,dxMm:displacement[2*i]*1000,dyMm:displacement[2*i+1]*1000,magnitudeMm:Math.hypot(displacement[2*i],displacement[2*i+1])*1000}));
 const reactions=nodes.map((node,i)=>({nodeId:node.id,rxKN:node.supportX?residual[2*i]/1000:0,ryKN:node.supportY?residual[2*i+1]/1000:0})).filter(r=>r.rxKN!==0||r.ryKN!==0);
 return{method:"2D linear-elastic pin-jointed truss direct stiffness method",units:{force:"kN",displacement:"mm",stress:"MPa"},memberForces,nodalDisplacements,reactions,maxDisplacementMm:Math.max(...nodalDisplacements.map(x=>x.magnitudeMm)),equilibriumResidualKN:{x:(F.filter((_,i)=>i%2===0).reduce((a,b)=>a+b,0)+residual.filter((_,i)=>i%2===0).reduce((a,b)=>a+b,0))/1000,y:(F.filter((_,i)=>i%2===1).reduce((a,b)=>a+b,0)+residual.filter((_,i)=>i%2===1).reduce((a,b)=>a+b,0))/1000},limitations:"Educational linear-elastic 2D truss model only: pin joints, axial member action, small displacements, no buckling, connections, self-weight, code checks, load combinations or design resistance. Not for construction approval."};
}
