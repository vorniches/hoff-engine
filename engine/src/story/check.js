import { physicalFrameIssues } from './safety.js';
import * as THREE from 'three';
import { soleWorld, POSES } from './actors.js';
import { bodyIssues, limbIssues, reachMisses, propLocationIssues, propPropIssues } from './contacts.js';

const SEATED=new Set(Object.entries(POSES).filter(([,p])=>p.seated).map(([k])=>k));
const TOL=.03;

/**
 * Play the whole story at a fixed step and report contact problems:
 *  - penetration: a prop's box sinks into a support (step, sidewalk, table) by more than TOL
 *  - floating: a resting prop hovers above the support under it
 *  - sinking feet / legs: soles or knees below the support under them
 *  - hovering feet: a standing actor with both soles above the ground
 *  - limb inside prop: a limb capsule enters a prop it is not reaching for or holding
 *  - hand misses socket: a reached socket is out of the arm's reach
 *  - prop inside prop: one prop's surface passes through another prop's mesh (hollow meshes, such as
 *    an open package, only count their walls)
 *  - pops in view: an actor or prop appears or disappears on screen without a camera cut
 * Consecutive samples with the same problem merge into one time range.
 */
export function checkStory(timeline,{step=1/15,from=0,to=timeline.duration}={}){
 if(!(Number.isFinite(step)&&step>0))throw new RangeError('Check step must be positive and finite');
 const inspect=createFrameCheck(timeline),raw=[];
 for(let i=0;from+i*step<=to+1e-6;i++){
  const t=from+i*step;raw.push(...inspect(t,timeline.evaluate(t)));
 }
 return merge(raw,step);
}

/** Inspect an already posed frame. Retain the previous frame only for continuity checks. */
export function createFrameCheck(timeline){
 const {actors,props,surfaces}=timeline.world;
 let previousTime=null;

 const box=new THREE.Box3(),tmp=new THREE.Box3();
 const shown=new Map(),lastBox=new Map();let lastShot=null,lastCam=null;
 return (t,cam)=>{
  const raw=[...bodyIssues(timeline.world,t,cam),...physicalFrameIssues(timeline,t)];
  const prior=previousTime??t;previousTime=t;
  surfaces.refresh();
  // Visibility changes are only allowed on a cut, or out of frame.
  for(const [id,entity] of [...Object.entries(props),...Object.entries(actors)]){
   const on=visible(entity.root);
   if(on)solidBox(entity.root,tmp.makeEmpty());
   const was=shown.get(id);
   // Coming out of, or vanishing into, a host prop (a package dropping out of a truck, a kit inside a box) is not a pop.
   const inHost=time=>{const to=timeline.transformAt(id,time)?.attach?.to?.split('.')[0];return !!(to&&props[to]);};
   if(was!==undefined&&was!==on&&lastShot===cam.shot&&!inHost(t)&&!inHost(prior)){
    const seen=on?inFrame(cam,tmp):inFrame(lastCam,lastBox.get(id));
    if(seen)raw.push({t,entity:id,kind:'pops in view',against:on?'appears':'disappears',amount:0});
   }
   shown.set(id,on);if(on)lastBox.set(id,tmp.clone());
  }
  lastShot=cam.shot;lastCam={p:cam.p.clone(),l:cam.l.clone(),fov:cam.fov};
  for(const [id,prop] of Object.entries(props)){
   if(!visible(prop.root))continue;
   solidBox(prop.root,box);if(box.isEmpty())continue;
   const flags=timeline.flags[id]??{};
   for(const s of surfaces.all()){
    if(s.owner===id||s.box.isEmpty())continue;
    if(s.owner&&(flags.attached||flags.airborne||timeline.flags[s.owner]?.attached||timeline.flags[s.owner]?.airborne))continue; // held, carried or flying props may touch each other
    const ox=Math.min(box.max.x,s.box.max.x)-Math.max(box.min.x,s.box.min.x),oz=Math.min(box.max.z,s.box.max.z)-Math.max(box.min.z,s.box.min.z);
    if(ox<.02||oz<.02)continue;
    const depth=Math.min(s.box.max.y-box.min.y,box.max.y-s.box.min.y);
    if(depth>TOL){
     // On a kerb, the lowest tyre can be on the street while the opposite axle
     // is over the sidewalk. Test the actual geometry in the overlap.
     const penetration=prop.vehicle?vehiclePenetration(prop,s.box):depth;
     if(penetration>TOL)raw.push({t,entity:id,kind:'penetration',against:s.name,amount:penetration});
    }
   }
   if(!flags.attached&&!flags.airborne){
    const c=box.getCenter(new THREE.Vector3()),g=surfaces.heightAt(c.x,c.z,box.min.y+.05,id).y,gap=box.min.y-g;
    if(prop.wheels){
     for(const [index,wheel] of prop.wheels.entries()){
      const clearance=wheelGap(wheel,surfaces,id,prop.root.position.y+.16);
      if(clearance>TOL)raw.push({t,entity:id,kind:'floating',against:'wheel '+index,amount:clearance});
     }
    }else if(gap>TOL)raw.push({t,entity:id,kind:'floating',against:'support',amount:gap});
   }
  }
  raw.push(...propLocationIssues(timeline,t),...propPropIssues(timeline,t));
  for(const [id,actor] of Object.entries(actors)){
   if(!visible(actor.root))continue;
   const tr=timeline.transformAt(id,t),seated=SEATED.has(tr?.pose);
   let hover=0;
   for(const side of ['L','R']){
    const sole=soleWorld(actor,side),g=surfaces.heightAt(sole.x,sole.z,sole.y+.3).y;
    if(sole.y<g-TOL)raw.push({t,entity:id,kind:'foot below surface',against:side,amount:g-sole.y});
    if(sole.y-g>.06)hover++;
    const knee=actor.legs[side].knee.getWorldPosition(new THREE.Vector3()),gk=surfaces.heightAt(knee.x,knee.z,knee.y+.1).y;
    if(knee.y<gk+.02)raw.push({t,entity:id,kind:'leg intersects support',against:side,amount:gk+.02-knee.y});
   }
   if(hover===2&&!seated)raw.push({t,entity:id,kind:'hovering',against:'ground',amount:0});
   raw.push(...limbIssues(timeline,id,t),...reachMisses(timeline,id,t));
  }
  return raw;
 };
}
const vertex=new THREE.Vector3();
function wheelGap(wheel,surfaces,id,ceiling){
 let gap=Infinity;const p=wheel.geometry.attributes.position;
 for(let i=0;i<p.count;i++){
  vertex.fromBufferAttribute(p,i).applyMatrix4(wheel.matrixWorld);
  if(vertex.y>ceiling)continue;
  gap=Math.min(gap,vertex.y-surfaces.heightAt(vertex.x,vertex.z,ceiling,id).y);
 }
 if(!Number.isFinite(gap)){
  const center=wheel.getWorldPosition(new THREE.Vector3());
  return center.y-wheel.geometry.parameters.radiusTop-surfaces.heightAt(center.x,center.z,center.y,id).y;
 }
 return gap;
}
function vehiclePenetration(prop,support){
 let depth=0;
 prop.root.traverse(n=>{
  if(!n.isMesh||!visible(n)||n.userData.outline)return;
  const p=n.geometry.attributes.position;
  for(let i=0;i<p.count;i++){
   vertex.fromBufferAttribute(p,i).applyMatrix4(n.matrixWorld);
   if(support.containsPoint(vertex))depth=Math.max(depth,support.max.y-vertex.y);
  }
 });
 return depth;
}
/** World box of visible meshes, ignoring the drawn outline shells. */
function solidBox(root,target){
 target.makeEmpty();const b=new THREE.Box3();
 const v=new THREE.Vector3();
 root.traverse(n=>{if(!n.isMesh||n.userData.outline||!visible(n))return;const pos=n.geometry.attributes.position;b.makeEmpty();for(let i=0;i<pos.count;i++)b.expandByPoint(v.fromBufferAttribute(pos,i).applyMatrix4(n.matrixWorld));target.union(b);});
 return target;
}
const frameCamera=new THREE.PerspectiveCamera(40,9/16,.05,900),frustum=new THREE.Frustum(),viewProj=new THREE.Matrix4();
/** Whether a world box is inside the 9:16 frame of a shot camera. */
function inFrame(cam,box){
 if(!cam||!box||box.isEmpty())return false;
 frameCamera.position.copy(cam.p);frameCamera.fov=cam.fov;frameCamera.updateProjectionMatrix();frameCamera.lookAt(cam.l);frameCamera.updateMatrixWorld();
 viewProj.multiplyMatrices(frameCamera.projectionMatrix,frameCamera.matrixWorldInverse);frustum.setFromProjectionMatrix(viewProj);
 return frustum.intersectsBox(box);
}
function visible(node){for(let n=node;n;n=n.parent)if(!n.visible)return false;return true;}
function merge(raw,step){
 const open=new Map(),done=[];
 for(const r of raw){
  const key=`${r.entity}|${r.kind}|${r.against}`,cur=open.get(key);
  if(cur&&r.t-cur.t1<=step*1.5){cur.t1=r.t;cur.amount=Math.max(cur.amount,r.amount);}
  else{if(cur)done.push(cur);open.set(key,{entity:r.entity,kind:r.kind,against:r.against,t0:r.t,t1:r.t,amount:r.amount});}
 }
 done.push(...open.values());
 return done.sort((a,b)=>a.t0-b.t0).map(i=>({...i,t0:+i.t0.toFixed(2),t1:+i.t1.toFixed(2),amount:+i.amount.toFixed(3)}));
}
