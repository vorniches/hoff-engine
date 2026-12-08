import * as THREE from 'three';
import { OBB } from 'three/addons/math/OBB.js';
import { limbCapsules, capsuleBoxDepth, propSolids } from './contacts.js';

const EPS=1e-5,CONTACT=.015,SPACING=.025,MAX_SAMPLES=20000;
const visible=root=>{for(let n=root;n;n=n.parent)if(!n.visible)return false;return true;};
const entities=world=>[...Object.entries(world.actors),...Object.entries(world.props)];
const camera=new THREE.PerspectiveCamera(45,9/16,.05,900),frustum=new THREE.Frustum();
function seen(root,view){
 if(!visible(root))return false;
 camera.position.copy(view.p);camera.fov=view.fov;camera.updateProjectionMatrix();camera.lookAt(view.l);camera.updateMatrixWorld();
 frustum.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 return frustum.intersectsBox(new THREE.Box3().setFromObject(root));
}
function solid(mesh){
 mesh.updateWorldMatrix(true,false);mesh.geometry.computeBoundingBox();
 const box=mesh.geometry.boundingBox,matrix=mesh.matrixWorld;
 return {box,matrix,inverse:matrix.clone().invert(),bounds:box.clone().applyMatrix4(matrix)};
}
function obb(s,shrink=0){
 const result=new OBB().fromBox3(s.box);
 if(shrink)result.halfSize.addScalar(-shrink).max(new THREE.Vector3(.0001,.0001,.0001));
 return result.applyMatrix4(s.matrix);
}

/** Sweep structural barriers against every visible body. */
export function physicalFrameIssues(timeline,t){
 const {world}=timeline,out=[];world.surfaces.refresh();
 for(const [id,prop] of Object.entries(world.props)){
  if(!visible(prop.root))continue;
  if(prop.floorAnchor){
   const p=new THREE.Vector3(...prop.floorAnchor).applyMatrix4(prop.root.matrixWorld);
   const support=world.surfaces.heightAt(p.x,p.z,p.y+.1,id);
   if(!support.support||Math.abs(p.y-support.y)>.02)out.push({t,entity:id,kind:'unsupported door',against:'floor',amount:Math.abs(p.y-support.y)});
  }
  for(const barrier of prop.barriers??[]){
   if(!visible(barrier.mesh))continue;
   const s=solid(barrier.mesh),area=s.bounds.clone().expandByScalar(.35),leaf=obb(s);
   for(const [aid,actor] of Object.entries(world.actors)){
    if(!visible(actor.root)||!area.intersectsBox(new THREE.Box3().setFromObject(actor.root)))continue;
    for(const c of limbCapsules(actor)){
     const depth=capsuleBoxDepth(c.a,c.b,c.radius,s);
     if(depth>CONTACT)out.push({t,entity:aid,kind:'body through barrier',against:id+'/'+c.name,amount:depth});
    }
   }
   for(const [pid,item] of Object.entries(world.props)){
    if(pid===id||!visible(item.root)||!area.intersectsBox(new THREE.Box3().setFromObject(item.root)))continue;
    // Use individual solids so a hollow object keeps its actual opening.
    for(const part of propSolids(item))if(s.bounds.intersectsBox(part.bounds)&&leaf.intersectsOBB(obb(part,.003))){
     out.push({t,entity:pid,kind:'prop through barrier',against:id,amount:0});break;
    }
   }
  }
 }
 return out;
}

/** Exact key boundaries catch position and attachment jumps, including jumps out of the picture. */
export function transitionIssues(timeline){
 const out=[];
 for(const [id,keys] of Object.entries(timeline.tracks)){
 let previous=0;
 for(const time of new Set(keys.map(k=>k.t))){
  if(time<=0||time>timeline.duration)continue;
  const entity=timeline.world.actors[id]??timeline.world.props[id];if(!entity)continue;
  const epsilon=Math.min(EPS,(time-previous)*1e-4);previous=time;
  const before=timeline.evaluate(time-epsilon),from=entity.root.position.clone(),was=visible(entity.root),inBefore=seen(entity.root,before);
  const after=timeline.evaluate(time),to=entity.root.position.clone(),on=visible(entity.root),inAfter=seen(entity.root,after);
  if(before.shot!==after.shot||(!inBefore&&!inAfter))continue;
  const distance=from.distanceTo(to);
  if(was&&on&&distance>.03)out.push({t:time,entity:id,kind:'visible position jump',against:'continuous shot',amount:distance});
  if(was&&!on)out.push({t:time,entity:id,kind:'visible visibility jump',against:'disappears',amount:0});
 }
 }
 return out;
}

/** Bounded temporal sweep. Displacement and angular bounds refine every interval near a barrier. */
export function assertStorySafety(timeline,{step=1/30,maxSamples=MAX_SAMPLES}={}){
 if(!Number.isFinite(timeline.duration)||timeline.duration<0||!Number.isFinite(step)||step<=0||!Number.isInteger(maxSamples)||maxSamples<1)
  throw new RangeError('Physical validation requires finite time and a positive sample budget');
 let keys=0;for(const track of Object.values(timeline.tracks))for(const k of track){
  if(++keys>maxSamples)throw new RangeError('Physical validation key budget exceeded');
  if(!Number.isFinite(k.t)||(k.dur!==undefined&&(!Number.isFinite(k.dur)||k.dur<0)))throw new RangeError('Physical validation requires finite key times and durations');
 }
 const fail=i=>{throw new Error(`Physical story rejected: ${i.entity}: ${i.kind} (${i.against}) at ${i.t.toFixed(5)}s`);};
 const jumps=transitionIssues(timeline);if(jumps.length)fail(jumps[0]);
 const barrierProps=Object.entries(timeline.world.props).filter(([,p])=>p.barriers?.length||p.floorAnchor);
 if(!barrierProps.length){timeline.safety={samples:0,transitions:true};return timeline.safety;}
 const times=new Set([0,timeline.duration]);
 for(let t=0;t<timeline.duration;t+=step){times.add(t);if(times.size>maxSamples)throw new RangeError('Physical validation sample budget exceeded');}
 for(const keys of Object.values(timeline.tracks))for(const k of keys)for(const t of [k.t,k.t+(k.dur??0)])if(t>=0&&t<=timeline.duration)times.add(t);
 const samples=[...times].sort((a,b)=>a-b),all=entities(timeline.world);let count=0;
 const capture=t=>{
  timeline.evaluate(t);const issue=physicalFrameIssues(timeline,t)[0];if(issue)fail(issue);
  if(++count>maxSamples)throw new RangeError('Physical validation sample budget exceeded');
  return new Map(all.map(([id,e])=>[id,{p:e.root.position.clone(),q:e.root.quaternion.clone(),on:visible(e.root)}]));
 };
 let prev=capture(samples[0]);
 for(let i=1;i<samples.length;i++){
  const a=samples[i-1],b=samples[i],next=capture(b);let travel=0;
  for(const [id,p] of prev){const q=next.get(id);if(!p.on&&!q.on)continue;
   // A cut is checked on each side as a discontinuity, not swept through other locations.
   const key=timeline.segment(id,b)?.a;if(key?.cut&&Math.abs(key.t-b)<EPS)continue;
   const seg=timeline.segment(id,(a+b)/2),arc=seg?.b?.arc??seg?.a?.travel?.arc??0;
   travel=Math.max(travel,p.p.distanceTo(q.p)+p.q.angleTo(q.q)*2+Math.abs(arc)*2);
  }
  // Door state can rotate its leaf without rotating its root.
  for(const [id,p] of barrierProps){const ds=timeline.stateAt(id,a),de=timeline.stateAt(id,b);
   travel=Math.max(travel,Math.abs((de.open??de.cargoOpen??0)-(ds.open??ds.cargoOpen??0))*6);
  }
  const n=Math.max(1,Math.ceil(travel/SPACING));
  if(n>maxSamples-count)throw new RangeError('Physical validation sweep budget exceeded');
  for(let j=1;j<n;j++)capture(a+(b-a)*j/n);
  prev=next;
 }
 timeline.evaluate(0);timeline.safety={samples:count,transitions:true,barriers:true};return timeline.safety;
}
