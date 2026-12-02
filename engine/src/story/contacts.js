import * as THREE from 'three';
import { RIG, fingertipWorld } from './actors.js';

/**
 * Volumetric contact model between actor limbs and solid geometry.
 *
 * Limbs are capsules along the rig bones. Solids are the oriented boxes of individual prop meshes
 * (mesh-local bounding box transformed by the mesh's world matrix), plus static location supports.
 * A limb may touch a prop only when the story says so: the hand on that side is reaching one of the
 * prop's sockets, or the prop is attached to the actor (held, on the lap). Any other overlap deeper
 * than the tolerance is a contact error.
 */
export const LIMB_TOLERANCE=.03;

const LIMBS=[
 {name:'thighL',side:'L',radius:.085,ends:a=>[a.legs.L.thigh,ZERO,a.legs.L.knee,ZERO]},
 {name:'thighR',side:'R',radius:.085,ends:a=>[a.legs.R.thigh,ZERO,a.legs.R.knee,ZERO]},
 // The shin stops above the ankle; soles are checked separately against supports.
 {name:'shinL',side:'L',radius:.065,ends:a=>[a.legs.L.knee,ZERO,a.legs.L.knee,ANKLE]},
 {name:'shinR',side:'R',radius:.065,ends:a=>[a.legs.R.knee,ZERO,a.legs.R.knee,ANKLE]},
 {name:'upperArmL',side:'L',arm:true,radius:.055,ends:a=>[a.arms.L.shoulder,ZERO,a.arms.L.elbow,ZERO]},
 {name:'upperArmR',side:'R',arm:true,radius:.055,ends:a=>[a.arms.R.shoulder,ZERO,a.arms.R.elbow,ZERO]},
 {name:'forearmL',side:'L',arm:true,radius:.045,ends:a=>[a.arms.L.elbow,ZERO,a.arms.L.hand,ZERO]},
 {name:'forearmR',side:'R',arm:true,radius:.045,ends:a=>[a.arms.R.elbow,ZERO,a.arms.R.hand,ZERO]},
 {name:'torso',radius:.1,ends:a=>[a.hips,ZERO,a.neck,ZERO]},
 {name:'neck',radius:.05,ends:a=>[a.neck,ZERO,a.head,ZERO]},
 // The skull: a short capsule from chin to crown.
 {name:'head',radius:.1,ends:a=>[a.head,CHIN,a.head,CROWN]},
];
const ZERO=new THREE.Vector3();
const ANKLE=new THREE.Vector3(0,-RIG.shin+.1,0);
const CHIN=new THREE.Vector3(0,-.02,.01),CROWN=new THREE.Vector3(0,.07,0);

/** World-space capsule segments of an actor's limbs. */
export function limbCapsules(actor){
 actor.root.updateMatrixWorld(true);
 return LIMBS.map(l=>{const [na,la,nb,lb]=l.ends(actor);return {...l,a:na.localToWorld(la.clone()),b:nb.localToWorld(lb.clone())};});
}

const segmentRay=new THREE.Ray(),closest=new THREE.Vector3(),direction=new THREE.Vector3();
/** Capsule contact using the closest points of two finite bone segments. */
function capsuleDepth(first,second){
 direction.subVectors(first.b,first.a);
 const length=direction.length();
 if(length===0)return capsuleSphereDepth(second.a,second.b,second.radius,{center:first.a,radius:first.radius});
 segmentRay.set(first.a,direction.divideScalar(length));
 let distance=segmentRay.distanceSqToSegment(second.a,second.b,closest);
 if(closest.distanceToSquared(first.a)>length*length){
  return capsuleSphereDepth(second.a,second.b,second.radius,{center:first.b,radius:first.radius});
 }
 return first.radius+second.radius-Math.sqrt(Math.max(0,distance));
}

/** Crossed limbs, people intersecting each other, and a camera entering a body. */
export function bodyIssues(world,t,camera){
 const issues=[],people=[];
 for(const [id,actor] of Object.entries(world.actors)){
  if(!actor.root.visible)continue;
  const bones=limbCapsules(actor);
  const report=(first,second,against)=>{
   const depth=capsuleDepth(first,second);
   if(depth>LIMB_TOLERANCE)issues.push({t,entity:id,kind:'body intersection',against,amount:depth});
  };
  for(const a of bones){
   if(a.arm&&a.side==='R')for(const b of bones)if(b.arm&&b.side==='L')report(a,b,a.name+'/'+b.name);
   if(camera){
    const depth=capsuleSphereDepth(a.a,a.b,a.radius,{center:camera.p,radius:.04});
    if(depth>0)issues.push({t,entity:id,kind:'body inside camera',against:a.name,amount:depth});
   }
  }
  for(const other of people){
   if(actor.root.position.distanceTo(other.position)>2.4)continue;
   for(const a of bones)for(const b of other.bones)report(a,b,a.name+'/'+other.id+'.'+b.name);
  }
  people.push({id,bones,position:actor.root.position});
 }
 return issues;
}

/** Oriented solid boxes of a prop's visible meshes, ignoring outline shells and flat decals. */
export function propSolids(prop){
 const out=[];prop.root.updateMatrixWorld(true);
 prop.root.traverse(n=>{
  if(!n.isMesh||n.userData.outline||n.userData.decal||!visibleChain(n))return;
  if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
  const box=n.geometry.boundingBox;if(box.isEmpty())return;
  const inverse=n.matrixWorld.clone().invert();
  for(const part of n.userData.contactBoxes??[box])out.push({box:part,bounds:part.clone().applyMatrix4(n.matrixWorld),mesh:n,hollow:n.userData.hollow??0,matrix:n.matrixWorld,inverse});
 });
 return out;
}

const _p=new THREE.Vector3(),_l=new THREE.Vector3(),_q=new THREE.Vector3(),_cb=new THREE.Box3();
/** Deepest overlap of a capsule with an oriented box; negative values are clearance. */
export function capsuleBoxDepth(a,b,radius,solid){
 const len=a.distanceTo(b),n=Math.max(2,Math.ceil(len/.02)+1);let deepest=-Infinity;
 const {box,matrix,inverse}=solid;
 for(let i=0;i<n;i++){
  _p.lerpVectors(a,b,i/(n-1));
  _l.copy(_p).applyMatrix4(inverse);
  let depth;
  if(box.containsPoint(_l)){
   // Inside: distance to the nearest face, measured in world units.
   let best=Infinity;
   for(const axis of ['x','y','z'])for(const face of [box.min[axis],box.max[axis]]){
    _q.copy(_l);_q[axis]=face;best=Math.min(best,_q.applyMatrix4(matrix).distanceTo(_p));
   }
   depth=radius+best;
  }else{
   _q.copy(_l).clamp(box.min,box.max).applyMatrix4(matrix);
   depth=radius-_q.distanceTo(_p);
  }
  if(depth>deepest)deepest=depth;
 }
 return deepest;
}

/**
 * Oriented boxes of the location's fixed geometry that is not a support (walls, railings, posts),
 * computed once per world. Supports are left to the sole and knee checks.
 */
export function staticSolids(world){
 if(world._staticSolids)return world._staticSolids;
 const out=[];world.scene.updateMatrixWorld(true);
 const actorRoots=new Set(Object.values(world.actors).map(a=>a.root)),propRoots=new Set(Object.values(world.props).map(p=>p.root));
 const walk=node=>{
  if(actorRoots.has(node)||propRoots.has(node))return;
  if(node.isMesh&&!node.userData.outline&&!node.userData.decal&&!node.userData.surface){
   if(!node.geometry.boundingBox)node.geometry.computeBoundingBox();
   const box=node.geometry.boundingBox;
   // Sky domes, ground planes and other scenery larger than a building are not obstacles.
   const sphere=box.isEmpty()?null:box.getBoundingSphere(new THREE.Sphere()).applyMatrix4(node.matrixWorld);
   // Round shapes (tree crowns: spheres or icosahedra) are tested as spheres, not as their bounding box.
   const round=ROUND.has(node.geometry.type)?sphere:null;
   if(sphere&&sphere.radius<20&&node.material?.side!==THREE.BackSide){out.push({round,box,bounds:box.clone().applyMatrix4(node.matrixWorld),matrix:node.matrixWorld.clone(),inverse:node.matrixWorld.clone().invert(),sphere,name:node.name||`location@${sphere.center.x.toFixed(1)},${sphere.center.z.toFixed(1)}`});}
  }
  for(const c of node.children)walk(c);
 };
 walk(world.scene);
 return world._staticSolids=out;
}
const ROUND=new Set(['SphereGeometry','IcosahedronGeometry']);
const near=(solid,center,reach)=>solid.sphere.center.distanceTo(center)<solid.sphere.radius+reach;

/** Deepest overlap of a capsule with a sphere; negative values are clearance. */
export function capsuleSphereDepth(a,b,radius,sphere){
 const ab=_q.subVectors(b,a),len2=ab.lengthSq(),u=len2?Math.min(1,Math.max(0,_l.subVectors(sphere.center,a).dot(ab)/len2)):0;
 return radius+sphere.radius-_p.copy(a).addScaledVector(ab,u).distanceTo(sphere.center);
}

/** Props an actor is allowed to touch at time t, per limb side: reached sockets and attached items. */
export function allowedContacts(timeline,id,t){
 const all=new Set(),sides={L:new Set(),R:new Set()};
 const seg=timeline.segment(id,t);
 if(seg&&t>=seg.a.t){
  for(const reach of [seg.a.reach,...(t<seg.a.reachT+seg.a.reachBlend?[seg.a.prevReach]:[])])for(const side of ['L','R']){
   const ref=reach?.[side];if(typeof ref==='string')sides[side].add(ref.split('.')[0]);
  }
 }
 // A hand taking an item may brush whatever that item rests on (a megaphone lying on a table).
 for(const side of ['L','R'])for(const pid of [...sides[side]]){
  const prop=timeline.world.props[pid];if(!prop)continue;const p=prop.root.getWorldPosition(new THREE.Vector3());
  const under=timeline.surfaces.heightAt(p.x,p.z,p.y+.05,pid).support;if(under?.owner)sides[side].add(under.owner);
 }
 // Held items, and whatever rides in or on a held or reached item, count as that item.
 const host=pid=>{const tr=timeline.transformAt(pid,t);return tr?.attach?tr.attach.to.split('.')[0]:null;};
 // An item just handed over still touches the hand that let go of it while that arm moves away.
 const heldAt=(pid,time)=>{const tr=timeline.transformAt(pid,time);return tr?.attach?.to?.split('.')[0];};
 for(const pid of Object.keys(timeline.world.props))if(heldAt(pid,t)!==id&&(heldAt(pid,t-.25)===id||heldAt(pid,t-.5)===id))all.add(pid);
 for(const pid of Object.keys(timeline.world.props)){
  for(let h=host(pid),guard=0;h&&guard<8;h=host(h),guard++){
   if(h===id){all.add(pid);break;}
   for(const side of ['L','R'])if(sides[side].has(h))sides[side].add(pid);
  }
 }
 return {all,sides};
}

/**
 * Limb overlaps for one actor in the world state last evaluated for time t.
 * Returns issues in the shape used by checkStory.
 */
export function limbIssues(timeline,id,t,{tolerance=LIMB_TOLERANCE}={}){
 const {actors,props}=timeline.world,actor=actors[id];if(!actor||!visibleChain(actor.root))return [];
 timeline.surfaces.refresh();
 const capsules=limbCapsules(actor),allowed=allowedContacts(timeline,id,t),out=[];
 const here=actor.root.getWorldPosition(new THREE.Vector3());
 for(const [pid,prop] of Object.entries(props)){
  if(prop.skipCheck||!visibleChain(prop.root))continue;
  // A prop resting on this actor (on the lap, carried against the body) may touch the hands, but must
  // sit on the legs and torso, not inside them.
  const rest=timeline.transformAt(pid,t)?.attach?.to;
  const onBody=typeof rest==='string'&&rest.startsWith(`${id}.`)&&!/\.hand/.test(rest);
  if(allowed.all.has(pid)&&!onBody)continue;
  // Skip props out of arm's and leg's reach (their size measured once, at build).
  prop._radius??=new THREE.Box3().setFromObject(prop.root).getBoundingSphere(new THREE.Sphere()).radius;
  if(prop.root.getWorldPosition(_p).distanceTo(here)>prop._radius+1.6)continue;
  // Solids are re-measured once per evaluated frame, not once per actor.
  if(prop._solidsFrame!==timeline.frame){prop._solids=propSolids(prop);prop._solidsFrame=timeline.frame;}
  const solids=prop._solids;if(!solids.length)continue;
  for(const c of capsules){
   if(c.arm&&(allowed.sides[c.side].has(pid)||onBody))continue;
   let depth=-Infinity;for(const s of solids)depth=Math.max(depth,capsuleBoxDepth(c.a,c.b,c.radius,s));
   if(depth>tolerance)out.push({t,entity:id,kind:'limb inside prop',against:`${c.name}/${pid}`,amount:depth});
  }
 }
 out.push(...armSupportIssues(timeline,id,t,capsules,tolerance));
 // Fixed location geometry (railings, walls): nothing may pass through it.
 const center=actor.root.getWorldPosition(new THREE.Vector3());
 for(const solid of staticSolids(timeline.world)){
  if(!near(solid,center,1.2))continue;
  for(const c of capsules){
   const depth=solid.round?capsuleSphereDepth(c.a,c.b,c.radius,solid.round):capsuleBoxDepth(c.a,c.b,c.radius,solid);
   if(depth>tolerance)out.push({t,entity:id,kind:'limb inside location',against:`${c.name}/${solid.name}`,amount:depth});
  }
 }
 return out;
}

/**
 * Arms passing through support tops (desks, tables, counters). A hand may rest on a top or pick something
 * up from it, so reaching for an item on the desk allows touching the desk, never sinking into it. The top
 * is the support's box; a capsule deeper than the tolerance below its upper face, while above its lower
 * face, is inside the slab.
 */
export function armSupportIssues(timeline,id,t,capsules,tolerance=LIMB_TOLERANCE){
 const out=[],here=timeline.world.actors[id].root.getWorldPosition(new THREE.Vector3());
 // An item the hands take or hold is gripped, not leaned on; what it rests on still counts.
 const gripped=new Set(),seg=timeline.segment(id,t);
 if(seg&&t>=seg.a.t)for(const reach of [seg.a.reach,...(t<seg.a.reachT+seg.a.reachBlend?[seg.a.prevReach]:[])])for(const side of ['L','R']){const ref=reach?.[side];if(typeof ref==='string')gripped.add(ref.split('.')[0]);}
 for(const pid of Object.keys(timeline.world.props))if(timeline.transformAt(pid,t)?.attach)gripped.add(pid);
 for(const s of timeline.surfaces.all()){
  const b=s.box;if(b.isEmpty()||!s.owner&&b.max.y<.2||s.owner&&gripped.has(s.owner))continue; // the floor is the feet's business
  if(here.x<b.min.x-1.2||here.x>b.max.x+1.2||here.z<b.min.z-1.2||here.z>b.max.z+1.2)continue;
  const solid=SLAB(b);
  for(const c of capsules){
   if(!c.arm)continue;
   const depth=capsuleBoxDepth(c.a,c.b,c.radius,solid);
   if(depth>tolerance)out.push({t,entity:id,kind:'limb inside prop',against:`${c.name}/${s.name}`,amount:depth});
  }
 }
 return out;
}
const IDENTITY=new THREE.Matrix4();
const SLAB=box=>({box,matrix:IDENTITY,inverse:IDENTITY});

/** Props passing through fixed location geometry, in the last evaluated state. */
export function propLocationIssues(timeline,t,{tolerance=LIMB_TOLERANCE}={}){
 const out=[],v=new THREE.Vector3(),l=new THREE.Vector3();
 const statics=staticSolids(timeline.world);
 for(const [pid,prop] of Object.entries(timeline.world.props)){
  if(prop.skipCheck||!visibleChain(prop.root))continue;
  const center=prop.root.getWorldPosition(new THREE.Vector3());
  let worst=0,hit=null;
  prop.root.traverse(n=>{
   if(!n.isMesh||n.userData.outline||!visibleChain(n))return;
   const pos=n.geometry.attributes.position;
   for(const solid of statics){
    if(!near(solid,center,3))continue;
    for(let i=0;i<pos.count;i++){
     if(solid.round){const d=solid.round.radius-v.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld).distanceTo(solid.round.center);if(d>worst){worst=d;hit=solid.name;}continue;}
     l.copy(v.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld)).applyMatrix4(solid.inverse);
     if(!solid.box.containsPoint(l))continue;
     const b=solid.box,depth=Math.min(l.x-b.min.x,b.max.x-l.x,l.y-b.min.y,b.max.y-l.y,l.z-b.min.z,b.max.z-l.z);
     if(depth>worst){worst=depth;hit=solid.name;}
    }
   }
  });
  if(worst>tolerance)out.push({t,entity:pid,kind:'prop inside location',against:hit,amount:worst});
 }
 return out;
}

/**
 * Props passing through each other, in the last evaluated state. Every mesh is an oriented box; two boxes
 * of different props that overlap on every separating axis by more than the tolerance (or by most of the
 * thinner one's thickness, so a strip of tape pierced through is caught) are an issue. A mesh flagged
 * `userData.hollow = wall` (an open package) is a container: it counts as its four walls and bottom, so
 * what sits inside is fine and what pokes through a wall is not.
 */
export function propPropIssues(timeline,t,{tolerance=.02}={}){
 const out=[],entries=Object.entries(timeline.world.props).filter(([,p])=>!p.skipCheck&&visibleChain(p.root));
 const obbs=new Map(),spheres=new Map();
 for(const [id,p] of entries){
  p.root.updateMatrixWorld(true);
  const list=[];for(const s of propSolids(p))list.push(...(s.hollow?hollowSlabs(s.box,s.hollow):[s.box]).map(b=>obb(b,s.matrix)));
  obbs.set(id,list);spheres.set(id,new THREE.Box3().setFromObject(p.root).getBoundingSphere(new THREE.Sphere()));
 }
 for(let i=0;i<entries.length;i++)for(let j=i+1;j<entries.length;j++){
  const [a]=entries[i],[b]=entries[j],sa=spheres.get(a),sb=spheres.get(b);
  if(sa.center.distanceTo(sb.center)>sa.radius+sb.radius)continue;
  let worst=0;
  for(const A of obbs.get(a))for(const B of obbs.get(b)){const d=obbPenetration(A,B,tolerance);if(d>worst)worst=d;}
  if(worst>0)out.push({t,entity:a,kind:'prop inside prop',against:b,amount:worst});
 }
 return out;
}
function hollowSlabs(box,wall){
 const {min,max}=box,V=(x,y,z)=>new THREE.Vector3(x,y,z),B=(a,b)=>new THREE.Box3(a,b);
 return [
  B(V(min.x,min.y,min.z),V(max.x,min.y+wall,max.z)),
  B(V(min.x,min.y,min.z),V(min.x+wall,max.y,max.z)),B(V(max.x-wall,min.y,min.z),V(max.x,max.y,max.z)),
  B(V(min.x,min.y,min.z),V(max.x,max.y,min.z+wall)),B(V(min.x,min.y,max.z-wall),V(max.x,max.y,max.z)),
 ];
}
function obb(box,matrix){
 const c=box.getCenter(new THREE.Vector3()).applyMatrix4(matrix),u=[],e=[],half=box.getSize(new THREE.Vector3()).multiplyScalar(.5);
 const cols=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];matrix.extractBasis(...cols);
 ['x','y','z'].forEach((k,i)=>{const len=cols[i].length();u.push(cols[i].clone().divideScalar(len||1));e.push(half[k]*len);});
 return {c,u,e};
}
const _axis=new THREE.Vector3(),_d=new THREE.Vector3();
/** Smallest overlap of two oriented boxes over the 15 separating axes, or 0 when they only touch. */
function obbPenetration(A,B,tolerance){
 _d.subVectors(B.c,A.c);let least=Infinity;
 const test=axis=>{
  const len=axis.length();if(len<1e-6)return true;axis.divideScalar(len);
  const ra=A.e[0]*Math.abs(A.u[0].dot(axis))+A.e[1]*Math.abs(A.u[1].dot(axis))+A.e[2]*Math.abs(A.u[2].dot(axis));
  const rb=B.e[0]*Math.abs(B.u[0].dot(axis))+B.e[1]*Math.abs(B.u[1].dot(axis))+B.e[2]*Math.abs(B.u[2].dot(axis));
  const overlap=ra+rb-Math.abs(_d.dot(axis));
  // Deep enough to count: past the tolerance, or through most of the thinner box on this axis.
  // Flat parts (screens, labels) have no thickness of their own; a few millimetres is contact, not overlap.
  if(overlap<=Math.max(.005,Math.min(tolerance,1.6*Math.min(ra,rb))))return false;
  least=Math.min(least,overlap);return true;
 };
 for(let i=0;i<3;i++)if(!test(_axis.copy(A.u[i])))return 0;
 for(let i=0;i<3;i++)if(!test(_axis.copy(B.u[i])))return 0;
 for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(!test(_axis.crossVectors(A.u[i],B.u[j])))return 0;
 return least;
}

/** Hands that cannot reach the socket they are told to hold, in the last evaluated state. */
export function reachMisses(timeline,id,t,{tolerance=.02}={}){
 const actor=timeline.world.actors[id],seg=timeline.segment(id,t),out=[];
 if(!actor||!seg||t<seg.a.t)return out;
 const k=seg.a;if(!k.reach||t<k.reachT+k.reachBlend)return out;
 for(const side of ['L','R']){
  const ref=k.reach[side];if(!ref)continue;
  // A hand resting on the actor's own body (a knee) is a best-effort rest, not a grip.
  if(typeof ref==='string'&&ref.split('.')[0]===id)continue;
  // A hand told to reach for the item it holds keeps its pose; the item follows the hand.
  const tr=typeof ref==='string'?timeline.transformAt(ref.split('.')[0],t):null;
  if(tr?.attach&&tr.attach.to.split('.')[0]===id&&/^hand/.test(tr.attach.socket??''))continue;
  const [pid,socket]=typeof ref==='string'?ref.split('.'):[];
  const contact=timeline.world.props[pid]?.fingertipSockets?.includes(socket)
   ?fingertipWorld(actor,side):actor.arms[side].hand.getWorldPosition(new THREE.Vector3());
  const miss=timeline.socketWorld(ref).distanceTo(contact);
  if(miss>tolerance)out.push({t,entity:id,kind:'hand misses socket',against:`${side}/${ref}`,amount:miss});
 }
 return out;
}

function visibleChain(node){for(let n=node;n;n=n.parent)if(!n.visible)return false;return true;}
