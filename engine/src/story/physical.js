import { Box3, DoubleSide, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';

const wallMaterial=new MeshBasicMaterial({side:DoubleSide});
const roles=new Set(['barrier','carryable','container','door','fixed','light','support']);
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const point=p=>new Vector3(...p);
const bounded=box=>box?.isBox3&&finitePoint(box.min.toArray())&&finitePoint(box.max.toArray())&&
 ['x','y','z'].every(axis=>box.max[axis]>box.min[axis]);
function usablePart(part,root) {
 if(!part?.node?.isObject3D)return false;
 let ancestor=part.node;
 while(ancestor&&ancestor!==root)ancestor=ancestor.parent;
 if(!ancestor)return false;
 if(part.radius!==undefined)return Number.isFinite(part.radius)&&part.radius>0&&
  (!part.particles||(part.particles.itemSize===3&&part.particles.count>0));
 const geometry=part.geometry??part.node.geometry;
 if(!geometry?.attributes.position?.count)return false;
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 return finitePoint(geometry.boundingBox.min.toArray())&&finitePoint(geometry.boundingBox.max.toArray());
}

export function defineKind(name,build,definition) {
 if(typeof build!=='function'||!definition?.roles?.length||definition.roles.some(r=>!roles.has(r)))throw new TypeError(name+' needs physical roles');
 if(typeof definition.solid!=='function')throw new TypeError(name+' needs a solid definition');
 for(const [role,key] of [['carryable','grips'],['container','interior'],['door','passage']]){
  if(definition.roles.includes(role)&&typeof definition[key]!=='function')throw new TypeError(name+' needs '+key);
 }
 definition=Object.freeze({...definition,roles:Object.freeze([...definition.roles])});
 const make=options=>{
  const instance=build(options);
  const solid=definition.solid(instance,options??{});
  if(!solid.length)throw new Error(name+' has an empty physical shape');
  if(!solid.every(part=>usablePart(part,instance.root??instance.scene)))throw new Error(name+' has an invalid solid');
  const physical={roles:definition.roles,solid};
  if(definition.grips) {
   physical.grips=definition.grips(instance,options??{});
   if(!Object.keys(physical.grips).length)throw new Error(name+' has no grip');
   for(const [grip,g] of Object.entries(physical.grips)){
    if(!finitePoint(g.thumb)||!finitePoint(g.finger)||!finitePoint(g.forward)||
     point(g.thumb).distanceToSquared(point(g.finger))<=1e-12||point(g.forward).lengthSq()<=1e-12)throw new Error(name+' has an invalid grip '+grip);
   }
  }
  if(definition.interior){
   physical.interior=definition.interior(instance,options??{});
   const {box,opening,normal}=physical.interior??{};
   if(!bounded(box)||!finitePoint(opening)||!finitePoint(normal)||point(normal).lengthSq()<.99)throw new Error(name+' needs a bounded interior and opening');
  }
  if(definition.passage){
   physical.passage=definition.passage(instance,options??{});
   if(!physical.passage?.leaf?.isObject3D||!bounded(physical.passage.portal)||(!finitePoint(physical.passage.axis)||point(physical.passage.axis).lengthSq()<1e-8))throw new Error(name+' needs a leaf, motion axis and portal');
  }
  instance.physical=physical;
  return instance;
 };
 Object.defineProperty(make,'definition',{value:definition});
 return make;
}

// Keep component transforms live: a rotating door leaf, a telescoping panel
// and an instanced chair share their exact geometry with the physical world.
export function meshShape(instance) {
 const parts=[],root=instance.root??instance.scene;
 root.traverse(node=>{
  if(node.userData.outline||node.userData.decal||node.userData.scenery||!node.isMesh)return;
  const geometry=node.geometry;
  if(!geometry?.attributes.position?.count)return;
  if(node.isInstancedMesh) {
   for(let index=0;index<node.count;index++)parts.push({node,geometry,index});
  } else parts.push({node,geometry});
 });
 return parts;
}

export function partMatrix(part) {
 const {node,index}=part;
 node.updateWorldMatrix(true,false);
 if(index===undefined)return node.matrixWorld;
 const local=new Matrix4();node.getMatrixAt(index,local);
 return local.premultiply(node.matrixWorld);
}

export function interior(min,max,normal,gate=null) {
 const box=new Box3(point(min),point(max)),opening=box.getCenter(new Vector3());
 for(let i=0;i<3;i++)if(normal[i])opening.setComponent(i,normal[i]>0?max[i]:min[i]);
 return {box,opening:opening.toArray(),normal,gate};
}

// Two opposed surface contacts at an authored cross-section. The cut is
// specified in fractions of the local solid, so sized variants retain it.
export function surfaceGrips(instance,sections) {
 const root=instance.root;
 root.updateWorldMatrix(true,true);
 const inv=root.matrixWorld.clone().invert();
 const pieces=meshShape(instance).map(part=>{
  const proxy=new Mesh(part.geometry,wallMaterial);
  proxy.matrixAutoUpdate=false;
  proxy.matrixWorld.multiplyMatrices(inv,partMatrix(part));
  return proxy;
 });
 const box=new Box3();
 for(const mesh of pieces){
  if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
  box.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));
 }
 const size=box.getSize(new Vector3()),span=size.length()+.01;
 const ray=new Raycaster(),result={};
 for(const [name,{at,local,axis,forward}] of Object.entries(sections)) {
  const center=local?point(local):point(at).multiply(size).add(box.min),direction=point(axis);
  const ends=[];
  for(const sign of [-1,1]){
   ray.set(center.clone().addScaledVector(direction,span*sign),direction.clone().multiplyScalar(-sign));
   ray.far=2*span;
   const hit=ray.intersectObjects(pieces,false)[0];
   if(!hit)throw new Error(root.name+' cannot resolve opposing surfaces for '+name);
   ends.push(hit.point.toArray());
  }
  result[name]={thumb:ends[0],finger:ends[1],forward};
 }
 return result;
}
