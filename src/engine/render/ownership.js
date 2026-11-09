/** Every location is scoped to one generation. Inspection always returns detached data. */
export class Ownership {
 constructor(generationId) {this.generationId=generationId;this.byOwner=new Map();this.byLocation=new Map();}
 add(ownerId,part) {
  const record={...part,ownerId,generationId:this.generationId};
  if(!this.byOwner.has(ownerId))this.byOwner.set(ownerId,[]);
  this.byOwner.get(ownerId).push(record);
  if(part.meshId!==undefined)this.byLocation.set(`${part.meshId}:${part.instanceIndex??'standalone'}`,record);
 }
 inspect(id) {return structuredClone(this.byOwner.get(id)??[]);}
 resolve(location) {if(location.generationId!==this.generationId)return null;return this.byLocation.get(`${location.meshId}:${location.instanceIndex??'standalone'}`)?.ownerId??null;}
}
/** Generation-local deduplication. Continue cleanup after an individual disposal fails. */
export class Resources {
 constructor(){this.items=new Set();this.disposed=false;this.errors=[];}
 own(resource){this.items.add(resource);return resource;}
 capture(root){root.traverse(node=>{
  if(node.geometry)this.own(node.geometry);
  for(const mat of [].concat(node.material??[])){this.own(mat);for(const v of Object.values(mat))if(v?.isTexture)this.own(v);}
  if(node.isInstancedMesh || node.isLight)this.own(node);

 });}
 dispose(){if(this.disposed)return this.errors;this.disposed=true;for(const resource of this.items){try{resource.dispose?.();}catch(error){this.errors.push({code:'CLEANUP_FAILED',path:'',message:error.message});}}return this.errors;}
}
