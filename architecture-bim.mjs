const clone=value=>structuredClone(value);
const TYPES=new Set(["connected_to","supported_by","contained_in","references"]);
function ensureDocument(doc){
 if(!doc||doc.specialty!=="architecture"||!doc.data||doc.data.domainSchema!=="lova.architecture-model"||!Array.isArray(doc.data.elements))throw new TypeError("A valid LOVA architecture model is required.");
}
function elements(doc){return new Map(doc.data.elements.map(item=>[item.id,item]));}
function normalizedType(type){if(!TYPES.has(type))throw new TypeError("Unsupported BIM relationship type.");return type;}
function normalizeRelationship(doc,input){
 const map=elements(doc),{id,sourceId,targetId}=input||{};
 const type=normalizedType(input?.type);
 if(typeof id!=="string"||!id.trim())throw new TypeError("A relationship id is required.");
 if(!sourceId||!targetId||sourceId===targetId)throw new TypeError("Choose two different BIM elements.");
 const source=map.get(sourceId),target=map.get(targetId);
 if(!source||!target)throw new Error("Both BIM relationship endpoints must exist in the project.");
 if(type==="contained_in"&&target.type!=="room")throw new TypeError("The target of a contained-in relationship must be a room.");
 if(type==="supported_by"&&!["column","wall","beam","foundation","slab"].includes(target.type))throw new TypeError("The support target must be a structural element.");
 if(type==="supported_by"&&source.levelId!==target.levelId&&source.type!=="column")throw new Error("Cross-level support is only accepted for columns.");
 const properties=input.properties??{};
 if(!properties||typeof properties!=="object"||Array.isArray(properties))throw new TypeError("Relationship properties must be an object.");
 return {id:id.trim(),sourceId,targetId,type,properties:clone(properties)};
}
export function addArchitectureBimRelationship(doc,input){
 ensureDocument(doc);
 const next=clone(doc);if(!Array.isArray(next.data.relationships))next.data.relationships=[];
 const relationship=normalizeRelationship(next,input);
 if(next.data.relationships.some(item=>item.id===relationship.id))throw new Error("Duplicate BIM relationship id.");
 if(next.data.relationships.some(item=>item.sourceId===relationship.sourceId&&item.targetId===relationship.targetId&&item.type===relationship.type))throw new Error("This BIM relationship already exists.");
 next.data.relationships.push(relationship);next.revision=(next.revision||0)+1;next.updatedAt=new Date().toISOString();return next;
}
export function removeArchitectureBimRelationship(doc,id){
 ensureDocument(doc);
 const next=clone(doc);if(!Array.isArray(next.data.relationships))next.data.relationships=[];
 const before=next.data.relationships.length;next.data.relationships=next.data.relationships.filter(item=>item.id!==id);
 if(next.data.relationships.length===before)throw new Error("BIM relationship not found.");
 next.revision=(next.revision||0)+1;next.updatedAt=new Date().toISOString();return next;
}
export function validateArchitectureBimRelationships(doc){
 ensureDocument(doc);
 const relationships=Array.isArray(doc.data.relationships)?doc.data.relationships:[],map=elements(doc),errors=[],seen=new Set(),ids=new Set();
 for(const item of relationships){
  if(!item||typeof item.id!=="string"||!item.id.trim()){errors.push("A BIM relationship has no valid id.");continue}
  if(ids.has(item.id))errors.push("Duplicate BIM relationship id: "+item.id);ids.add(item.id);
  if(!map.has(item.sourceId)||!map.has(item.targetId))errors.push("BIM relationship has a missing endpoint: "+item.id);
  if(item.sourceId===item.targetId)errors.push("BIM relationship cannot connect an element to itself: "+item.id);
  if(!TYPES.has(item.type))errors.push("Unsupported BIM relationship type: "+item.id);
  const key=[item.sourceId,item.targetId,item.type].join("|");if(seen.has(key))errors.push("Duplicate BIM relationship: "+item.id);seen.add(key);
  if(item.type==="contained_in"&&map.get(item.targetId)?.type!=="room")errors.push("Contained-in relationship target is not a room: "+item.id);
  if(item.type==="supported_by"&&!["column","wall","beam","foundation","slab"].includes(map.get(item.targetId)?.type))errors.push("Support relationship target is not structural: "+item.id);
 }
 return {valid:errors.length===0,errors,relationshipCount:relationships.length};
}
export function calculateArchitectureBimGraph(doc){
 ensureDocument(doc);
 const map=elements(doc),relationships=Array.isArray(doc.data.relationships)?doc.data.relationships:[];
 return {nodes:doc.data.elements.map(item=>({id:item.id,type:item.type,label:item.label||item.type,levelId:item.levelId})),edges:relationships.filter(item=>map.has(item.sourceId)&&map.has(item.targetId)).map(item=>({...item}))};
}
