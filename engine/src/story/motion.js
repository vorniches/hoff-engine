import * as THREE from 'three';
import { armPenetration, CLEARANCE_TOLERANCE } from './arm-clearance.js';

// Bound authored gestures in the actor's shoulder frame. The rig uses metres.
const RATE=30, HAND_SPEED=1.8, ANGULAR_SPEED=10;
const SIDES=['L','R'];
const joints=arm=>[arm.shoulder,arm.elbow,arm.wrist];
const q=new THREE.Quaternion(),offset=new THREE.Vector3();

function handOffset(arm,rotations){
 const [shoulder,elbow,wrist]=rotations;
 return offset.copy(arm.elbow.position).applyQuaternion(shoulder)
  .add(arm.wrist.position.clone().applyQuaternion(q.copy(shoulder).multiply(elbow)))
  .add(arm.hand.position.clone().applyQuaternion(q.multiply(wrist))).clone();
}

function sampleArm(arm,previous,dt){
 const goal=joints(arm).map(node=>node.quaternion.clone());
 if(!previous)return goal;
 const from=handOffset(arm,previous),limit=HAND_SPEED*dt;
 const tip=handOffset(arm,goal);
 const elbowFrom=arm.elbow.position.clone().applyQuaternion(previous[0]);
 const elbowTo=arm.elbow.position.clone().applyQuaternion(goal[0]);
 // An elbow swivel or forearm twist can exchange equivalent IK frames without
 // translating the grip. Preserve a reached point when both joints can get there.
 if(tip.distanceTo(from)<=limit&&elbowFrom.distanceTo(elbowTo)<=limit)return goal;
 let u=1;
 for(let i=0;i<goal.length;i++){
  const angle=previous[i].angleTo(goal[i]);
  if(angle>0)u=Math.min(u,ANGULAR_SPEED*dt/angle);
 }
 const interpolate=f=>previous.map((rot,i)=>rot.clone().slerp(goal[i],f));
 let pose=interpolate(u);
 // Shoulder, elbow and wrist rotations combine nonlinearly along the chain.
 for(let i=0;i<4;i++){
  const distance=handOffset(arm,pose).distanceTo(from);
  if(distance<=limit+1e-6)break;
  u*=limit/distance;pose=interpolate(u);
 }
 return pose;
}

function safeStep(arm,previous,goal,dt,{solids,limbs}){
 if(!previous)return goal;
 const nodes=joints(arm);
 const set=pose=>nodes.forEach((node,i)=>node.quaternion.copy(pose[i]));
 const clear=()=>armPenetration(arm,solids,limbs)<=CLEARANCE_TOLERANCE;
 const sample=sampleArm(arm,previous,dt);
 set(sample);
 if(clear())return sample;
 set(previous);
 if(!clear()){
  // A moving obstacle or the torso has displaced the previous pose.
  set(goal);return goal;
 }
 // Stop at the last clear point along this step. Both ends are checked in
 // the current body's frame so a moving table is treated as moving geometry.
 let lo=0,hi=1,best=previous;
 for(let i=0;i<8;i++){
  const u=(lo+hi)/2,pose=previous.map((rot,j)=>rot.clone().slerp(sample[j],u));
  set(pose);
  if(clear()){lo=u;best=pose;}else hi=u;
 }
 set(best);return best;
}

/** Fixed story-time samples make a scrub, a render and normal playback use the same motion. */
export class ShotMotion{
 constructor(timeline){this.timeline=timeline;this.cache=new Map();}
 frame(t){
  const tl=this.timeline,shot=tl.shots.findLastIndex(s=>s.t<=t),index=Math.max(0,shot);
  const start=tl.shots[index].t,end=tl.shots[index+1]?.t??tl.duration;
  let frames=this.cache.get(index);
  if(!frames){frames=[];this.cache.set(index,frames);}
  const phase=Math.max(0,(Math.min(t,end)-start)*RATE);
  const lo=Math.floor(phase+1e-9),hi=Math.max(lo,Math.ceil(phase-1e-9));
  while(frames.length<=hi){
   const i=frames.length,time=Math.max(start,Math.min(start+i/RATE,end-1e-8)),last=frames.at(-1);
   const desired=tl.evaluatePose(time,null,true),actors={};
   for(const [id,actor] of Object.entries(tl.world.actors)){
    if(!actor.root.visible)continue;
    const prev=last?.actors[id],seg=tl.segment(id,time);
    const cut=seg?.a.cut&&last&&seg.a.t>last.time;
    const arms={torso:actor.torso.quaternion.clone(),hips:actor.hips.position.y};
    if(prev&&!cut){
     const dt=time-last.time;
     arms.torso.copy(prev.torso).rotateTowards(actor.torso.quaternion,1.8*dt);
     arms.hips=prev.hips+THREE.MathUtils.clamp(arms.hips-prev.hips,-dt,dt);
    }
    arms.adjustHips=Boolean(seg?.a.reach||seg?.a.prevReach)&&Math.abs(actor.hips.position.y-arms.hips)>1e-8;
    actor.torso.quaternion.copy(arms.torso);
    if(arms.adjustHips)actor.hips.position.y=arms.hips;
    for(const side of SIDES){
     const nodes=joints(actor.arms[side]);
     const pose=sampleArm(actor.arms[side],cut?null:prev?.[side],last?time-last.time:0);
     nodes.forEach((node,j)=>node.quaternion.copy(pose[j]));
    }
    actor.root.updateMatrixWorld(true);
    tl.clearFinalArms(id,actor,time,tl.handOwners);
    for(const side of SIDES){
     const arm=actor.arms[side],goal=joints(arm).map(node=>node.quaternion.clone());
     arms[side]=safeStep(arm,cut?null:prev?.[side],goal,last?time-last.time:0,
      tl.armObstacles(id,actor,side,tl.handOwners,seg?.a.reach?.[side]));
    }
    actors[id]=arms;
   }
   const authored=tl.cameraAt(time,false);
   const correction=desired.p.clone().sub(authored.p);
   if(last){
    const shift=correction.clone().sub(last.correction);
    correction.copy(last.correction).add(shift.clampLength(0,1.2*(time-last.time)));
   }
   frames.push({time,actors,correction});
  }
  const a=frames[lo],b=frames[hi],u=THREE.MathUtils.clamp(phase-lo,0,1);
  return {correction:a.correction.clone().lerp(b.correction,u),apply(id,actor){
   const first=a.actors[id],next=b.actors[id];if(!first||!next)return;
   actor.torso.quaternion.slerpQuaternions(first.torso,next.torso,u);
   if(first.adjustHips||next.adjustHips)actor.hips.position.y=THREE.MathUtils.lerp(first.hips,next.hips,u);
   for(const side of SIDES)joints(actor.arms[side]).forEach((joint,i)=>joint.quaternion.slerpQuaternions(first[side][i],next[side][i],u));
   actor.root.updateMatrixWorld(true);
  }};
 }
}
