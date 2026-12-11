import * as THREE from 'three';
import { ease as EASE } from './kit.js';
import { propSolids, staticSolids } from './contacts.js';
import { ShotMotion } from './motion.js';
import { clearArm } from './arm-clearance.js';
import { createMouthGesture, MOUTH_GESTURE_DURATION } from './mouth-gesture.js';
import { WALK_PHASE_PER_METRE, applyPose, actorSocket, actorSocketFrame, fingertipWorld, gripFingers, soleWorld, solveLeg, solveArm, fitReach, hangHair, lookAt, POSES, RIG, typingMotion, typingSeed } from './actors.js';

const STRIDE=WALK_PHASE_PER_METRE; // walk-cycle radians per meter
const lerp=(a,b,t)=>a+(b-a)*t;
const lerpAngle=(a,b,t)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;};
const v3=a=>new THREE.Vector3(...a);
const SEATED=new Set(Object.entries(POSES).filter(([,p])=>p.seated).map(([k])=>k));
// How high a hand rises over the straight path when it reaches out from the pose or lets go back to it.
const REACH_ARC=.1;

/**
 * Keyframe fields (all optional except t):
 *  p        position: [x,y,z] explicit, [x,z] with height from supports, or '@anchor'
 *  seat     anchor name of a seat; the root is placed so the hips rest on the seat surface
 *  ry       heading in radians (auto-faces the walk direction when omitted)
 *  pose     named pose; blends in over `blend` seconds
 *  reach    {R?, L?} hand targets as 'entity.socket' strings, or null to release
 *  look     'entity', 'entity.socket', [x,y,z] or null
 *  attach   {to, socket?, by?, rotation?, orient?}; release: true detaches. With `orient` an item attached
 *           to an actor turns with the bone of that socket (hand, head for earR/earL/mouth, torso for
 *           restR/restL) and `rotation` is in the bone's frame; otherwise it only follows the actor's heading.
 *  travel   seconds: when this key changes the attachment (attach or release), the item moves there
 *           from where it was over that time instead of jumping (`arc` metres of lift on the way)
 *  set      prop state channels; numbers tween over `dur`, strings switch
 *  arc      vertical arc height for a thrown/falling segment; airborne: true marks it in flight
 *  spin     the heading turns along the segment into this key (a carried or thrown prop), not after it
 *  ease, cut, face, visible
 */
function compileTrack(keys){
 // Independent channels authored at one timestamp form one state boundary.
 // Keeping duplicate times makes the preceding segment aim at a stale position.
 const ks=[],out=[];
 for(const k of [...keys].sort((a,b)=>a.t-b.t)){
  const last=ks.at(-1);
  if(last&&last.t===k.t){
   Object.assign(last,k.set?{...k,set:{...last.set,...k.set}}:k);
   if(k.attach)delete last.release;if(k.release)delete last.attach;
  }else ks.push({...k});
 }
 let pushing=null,seat=null,p=null,ry=0,pose='stand',prevPose='stand',dist=0,attach=null,travel=null,visible=true,reach=null,prevReach=null,reachT=-1e9,reachBlend=.35,look=null,lookT=-1e9,prevLook=null;
 for(let i=0;i<ks.length;i++){
  const k=ks[i],prev=out[i-1];
  if(k.push!==undefined)pushing=k.push;
  if(k.attach!==undefined||k.release)travel=k.travel?{t:k.t,dur:k.travel,arc:k.travelArc??.04}:null;
  if(k.attach!==undefined)attach=k.attach;
  if(k.release)attach=null;
  let turnFrom=ry;
  if(k.p||k.seat){const np=k.p??k.seat;const moved=p&&Array.isArray(np)&&Array.isArray(p)?Math.hypot(np[0]-p[0],np.at(-1)-p.at(-1)):0;
   if(k.ry===undefined&&p&&moved>.05&&k.face!==false&&Array.isArray(np)){ry=Math.atan2(np[0]-p[0],np.at(-1)-p.at(-1));turnFrom=ry;}
   dist+=moved||0;p=np;seat=k.seat??null;}
  if(k.ry!==undefined)ry=k.ry;
  if(k.spin)turnFrom=ry; // it turned on the way here, so there is nothing left to turn
  // Repeating the current pose is not a new pose: it must not restart the blend from the previous one.
  const changed=Boolean(k.pose&&k.pose!==pose);
  if(changed){prevPose=pose;pose=k.pose;}
  if(k.visible!==undefined)visible=k.visible;
  if(k.reach!==undefined){prevReach=reach;reach=k.reach;reachT=k.t;reachBlend=k.reachBlend??.35;}
  if(k.look!==undefined){prevLook=look;look=k.look;lookT=k.t;}
  out.push({...k,push:pushing,seat,start:{ry:turnFrom},p,ry,pose,prevPose:changed?prevPose:prev?.prevPose??'stand',poseT:changed?k.t:prev?.poseT??-1e9,poseBlend:changed?(k.blend??.3):prev?.poseBlend??.3,dist,attach,travel,visible,release:Boolean(k.release),reach,prevReach,reachT,reachBlend,look,prevLook,lookT});
 }
 return out;
}

/** Story runtime: evaluates every entity, camera and overlay as a pure function of time. */
export class Timeline {
 constructor(story,world){
  this.story=story;this.world=world;this.duration=story.duration;this.surfaces=world.surfaces;
  // Where each hand is in its pose, before arm IK, at the time being evaluated (actor id + side).
  this.restHands=new Map();
  this.tracks=Object.fromEntries(Object.entries(story.tracks).map(([id,keys])=>[id,compileTrack(keys)]));
  this.mouthGestures=Object.keys(world.actors).flatMap(actor=>(this.tracks[actor]??[])
   .filter(key=>key.mouthGesture).map(key=>({actor,item:key.mouthGesture,start:key.t,end:key.t+MOUTH_GESTURE_DURATION})));
  this.shots=[...story.camera].sort((a,b)=>a.t-b.t);
  this.workstations=Object.values(world.location.anchors??{}).filter(anchor=>anchor.work);
  // Prepare the counting hand while the other hand takes the bundle. Keep
  // the authored pickup time as the end of the approach.
  for(const id of Object.keys(world.actors)){
   const keys=this.tracks[id]??[];
   for(let i=1;i<keys.length;i++){
    const k=keys[i],prev=keys[i-1];
    if(k.reachT!==k.t||!prev.visible||prev.seat!==k.seat||!prev.reach||k.t-prev.t>.3)continue;
    for(const side of ['L','R']){
     const ref=k.reach?.[side],other=side==='L'?'R':'L';
     if(typeof ref!=='string'||prev.reach[side]||typeof prev.reach[other]!=='string')continue;
     const source=ref.split('.')[0];
     if(!world.props[source]?.dispensesSheets||prev.reach[other].split('.')[0]!==source)continue;
     const start=prev.t;
     const blend=k.reachBlend+k.t-start;
     const held=prev.reach;
     prev.reach={...held,[side]:ref};prev.prevReach=held;
     prev.reachT=k.reachT=start;prev.reachBlend=k.reachBlend=blend;k.prevReach=held;
    }
   }
  }
  this.resolveActorPositions();
  this.sheetTransfers=[];
  this.countingStations=[];
  for(const [id,actor] of Object.entries(world.actors)){
   for(const k of this.tracks[id]??[]){
    if(k.reachT!==k.t)continue;
    for(const side of ['L','R']){
     const source=k.prevReach?.[side],target=k.reach?.[side];
     if(typeof source!=='string'||typeof target!=='string'||!world.props[source.split('.')[0]]?.dispensesSheets)continue;
     const pid=target.split('.')[0],pile=world.props[pid];
     if(!pile?.carrySheets)continue;
     const change=this.tracks[pid]?.find(key=>key.t>=k.t&&typeof key.set?.count==='number');
     if(!change)continue;
     const first=Math.round(this.stateAt(pid,k.t).count??0);
     if(change.set.count<=first)continue;
     const end=change.t+(change.dur??.5);
     this.sheetTransfers.push({start:k.t,end,first,count:change.set.count,pile,pid,hand:actor.arms[side].hand});
     const sourceId=source.split('.')[0];
     let station=this.countingStations.find(s=>s.actor===id&&s.source===sourceId&&s.pile===pid&&k.t-s.end<1);
     if(!station){
      station={actor:id,source:sourceId,pile:pid,side,start:k.t,end};
      this.countingStations.push(station);
     }
     station.end=end;
    }
   }
  }
 }
 /** Actor heights depend only on static supports, so they resolve once. */
 resolveActorPositions(){
  // Props are not placed yet; actor heights use static supports only.
  const dynamic=this.surfaces.dynamic;this.surfaces.dynamic=[];try{this.resolveActorPositionsStatic();}finally{this.surfaces.dynamic=dynamic;}
 }
 resolveActorPositionsStatic(){
  for(const id of Object.keys(this.world.actors)){
   const ks=this.tracks[id];if(!ks)continue;let lastY=.5;
   for(const k of ks){
    if(k.seat){k.rp=this.seatRoot(k.seat,k.pose);}
    else if(k.p){k.rp=this.resolvePoint(k.p,lastY+.4);}
    else k.rp=null;
    if(k.rp)lastY=k.rp[1];
   }
   let carry=null;for(const k of ks){if(k.rp)carry=k.rp;else k.rp=carry;}
   for(let i=1;i<ks.length;i++){
    const a=ks[i-1],b=ks[i];
    if(!b.planted||b.cut||!a.rp||!b.rp||b.t<=a.t)continue;
    const distance=Math.hypot(b.rp[0]-a.rp[0],b.rp[2]-a.rp[2]);
    if(distance>.05)b.stepCount=Math.max(2,Math.ceil(distance/.42));
   }
  }
 }
 anchor(name){const a=this.world.location.anchors?.[name];if(!a)throw new Error(`Unknown anchor "${name}"`);return a;}
 /** Root position that seats the hips on an anchor's support surface. */
 seatRoot(name,pose){
  const a=this.anchor(name),top=a.support?this.supportTop(a.support):this.surfaces.heightAt(a.p[0],a.p[1]).y;
  const hipsY=(POSES[pose]??POSES.sit).hipsY;
  return [a.p[0],top+RIG.seatDrop-hipsY,a.p[1]];
 }
 supportTop(name){const s=this.surfaces.static.find(x=>x.name===name);if(!s)throw new Error(`Unknown support "${name}"`);return s.box.max.y;}
 /** Resolve '@anchor', [x,z] or [x,y,z] to a world point using supports for missing heights. */
 resolvePoint(p,maxY=Infinity,exclude=null){
  if(typeof p==='string'){const a=this.anchor(p.replace(/^@/,''));return [a.p[0],this.surfaces.heightAt(a.p[0],a.p[1],maxY,exclude).y,a.p[1]];}
  if(p.length===2){this.surfaces.refresh();return [p[0],this.surfaces.heightAt(p[0],p[1],maxY,exclude).y,p[1]];}
  return p;
 }
 segment(id,t){
  const ks=this.tracks[id];if(!ks?.length)return null;
  let i=0,end=ks.length;
  while(i+1<end){
   const mid=Math.floor((i+end)/2);
   if(ks[mid].t<=t)i=mid;else end=mid;
  }
  return {ks,i,a:ks[i],b:ks[i+1]??null};
 }
 /** Position, heading, pose and walk phase for an entity at time t. */
 transformAt(id,t){
  const seg=this.segment(id,t);if(!seg)return null;
  const {a,b}=seg,isActor=Boolean(this.world.actors[id]);
  // Free props rest on supports, ignoring themselves and props that are themselves attached to something.
  const exclude=s=>s.owner===id||(s.owner&&this.segment(s.owner,t)?.a.attach);
  const rest=this.world.props[id]?.restOffset??0;
  const point=k=>{if(k.rp)return k.rp;if(!k.p)return null;const r=this.resolvePoint(k.p,k.maxY??(Array.isArray(k.p)&&k.p.length===3?k.p[1]+.01:3),exclude);return Array.isArray(k.p)&&k.p.length===3?r:[r[0],r[1]+rest,r[2]];};
  if(t<a.t){const p=point(a);return {p:p&&v3(p),ry:a.ry,pose:a.pose,prevPose:a.pose,blend:1,phase:0,attach:a.attach,visible:a.visible,airborne:false,k:a};}
  let p=a.pfrom?this.socketAt(a.pfrom,a.t):point(a),ry=a.ry,phase=a.dist*STRIDE,airborne=false;
  p=p&&v3(p);
  if(b&&b.p&&b.t>a.t&&!b.cut){
   const u=Math.min(1,(t-a.t)/(b.t-a.t)),e=(EASE[b.ease??'linear']??EASE.linear)(u);
   const to=point(b);
   if(p&&to){p.lerp(v3(to),e);if(b.arc){p.y+=b.arc*4*e*(1-e);}airborne=Boolean(b.arc||b.airborne)&&u<1;}
   phase=lerp(a.dist,b.dist,e)*STRIDE;
  }
  if(p&&this.world.props[id]?.vehicle&&a.p?.length===2&&!airborne)
   p.y=this.surfaces.heightAt(p.x,p.z,p.y+.15,exclude).y+rest;
  const moving=b&&!b.cut&&b.p&&a.p&&Array.isArray(a.p)&&Array.isArray(b.p)&&Math.hypot(b.p[0]-a.p[0],b.p.at(-1)-a.p.at(-1))>.05&&b.face!==false&&b.t>a.t;
  if(moving)ry=lerpAngle(a.ry,b.ry,Math.min(1,(t-a.t)/Math.min(.35,b.t-a.t)));
  else if(a.cut)ry=a.ry; // a cut changes heading instantly
  else ry=lerpAngle(a.start.ry,a.ry,Math.min(1,(t-a.t)/.35));
  if(b?.spin&&b.t>a.t&&t<b.t)ry=lerpAngle(a.ry,b.ry,(EASE[b.ease??'linear']??EASE.linear)((t-a.t)/(b.t-a.t)));
  const blendDur=a.poseBlend??.3,blend=blendDur<.01?1:Math.min(1,(t-a.poseT)/blendDur);
  return {p,ry,pose:a.pose,prevPose:a.prevPose,blend,phase,attach:a.attach,visible:a.visible,airborne,k:a,isActor,step:b?.stepCount&&moving?{a,b}:null};
 }
 /** Numeric state channels tween from the previous value; strings switch instantly. */
 stateAt(id,t){
  const ks=this.tracks[id];if(!ks)return {};
  const channels={};
  const value=(c,time)=>typeof c.to!=='number'?c.to:lerp(c.from,c.to,EASE.inOut(c.dur===0?1:THREE.MathUtils.clamp((time-c.t)/c.dur,0,1)));
  for(const k of ks){if(k.t>t)break;if(!k.set)continue;
   for(const [key,to] of Object.entries(k.set)){
    const prior=channels[key],from=prior?value(prior,k.t):to;
    channels[key]={to,from:typeof from==='number'?from:to,t:k.t,dur:k.dur??.5};
   }
  }
  return Object.fromEntries(Object.entries(channels).map(([key,c])=>[key,value(c,t)]));
 }

 /** Apply the full world state for time t. Returns the camera for that time. */
 evaluate(t){
  for(const gesture of this.mouthGestures){
   if(t>=gesture.start&&t<gesture.end&&!gesture.draw)this.prepareMouthGesture(gesture);
  }
  const motion=this.motion?.frame(t);
  return this.evaluatePose(t,motion);
 }
 enableMotion(){this.motion=new ShotMotion(this);}
 /** Live navigation provides the root position and travelled distance; the story runtime poses the actor. */
 evaluateWalkFrame(id,{p,ry,pose,prevPose,blend,distance,time}){
  return this.evaluatePose(time,null,false,{id,p,ry,pose,prevPose,blend,phase:distance*STRIDE,visible:true});
 }
 prepareMouthGesture(gesture){
  const {actor:actorId,item,start}=gesture;
  const actor=this.world.actors[actorId],prop=this.world.props[item];
  const attachment=this.segment(item,start)?.a.attach;
  if(!prop||attachment?.to!==actorId||!/^hand[LR]$/.test(attachment.socket??''))
   throw new Error(`"${actorId}" must hold "${item}" in a hand to raise it to their mouth`);
  this.evaluatePose(start,null,true);
  const side=attachment.socket.slice(-1),hand=actor.arms[side].hand;
  hand.updateWorldMatrix(true,false);prop.root.updateWorldMatrix(true,false);
  gesture.socket=attachment.socket;
  gesture.offset=hand.matrixWorld.clone().invert().multiply(prop.root.matrixWorld);
  gesture.draw=createMouthGesture(actor,prop,side,gesture.offset);
 }
 evaluatePose(t,motion,sampling=false,walking=null){
  const {actors,props}=this.world;this.time=t;this.flags={};this.frame=(this.world.frame=(this.world.frame??0)+1);
  // 0. A location may animate parts of itself (lamps, signs) as a function of story time.
  this.world.location?.update?.(t);
  // 1. Actors: forward pose, then feet onto whatever support is under them.
  for(const [id,actor] of Object.entries(actors)){
   const tr=walking?.id===id?walking:this.transformAt(id,t);if(!tr)continue;
   actor.root.visible=tr.visible;if(tr.p)actor.root.position.copy(tr.p);actor.root.rotation.y=tr.ry;
   applyPose(actor,{from:tr.prevPose,to:tr.pose,blend:tr.blend,phase:tr.phase,time:t});
   if(tr.step)this.plantSteps(actor,tr,t);
   else this.groundFeet(actor,tr);
  }
  // 2. Props not held in hands (free, on laps, on vehicles, on other props).
  const handHeld=[],bodyHeld=[],children=new Map(),placed=new Set(),visiting=new Set();
  const place=id=>{
   if(placed.has(id))return;
   if(visiting.has(id))throw new Error(`Cyclic prop attachment at ${id}`);
   visiting.add(id);
   const prop=props[id];
   const parent=this.segment(id,t)?.a.attach?.to?.split('.')[0];
   if(parent&&props[parent]){
    place(parent);
    if(!children.has(parent))children.set(parent,[]);
    children.get(parent).push(id);
   }
   visiting.delete(id);placed.add(id);
   const tr=this.transformAt(id,t);
   if(tr?.attach&&actors[tr.attach.to]&&/^hand/.test(tr.attach.socket??'')){handHeld.push([id,prop,tr]);return;}
   // Held against the body with its bone's orientation (a handset at the ear): placed now for the hands
   // to find, and again once the body has bent to reach.
   if(tr?.attach&&actors[tr.attach.to]&&tr.attach.orient)bodyHeld.push([id,prop,tr]);
   this.placeProp(id,prop,tr,t);
  };
  // Rolling props consume the current placement of vehicle floors and ramps.
  for(const id of Object.keys(props))if(props[id].vehicle)place(id);
  Object.keys(props).forEach(place);
  const placeTree=([id,prop,tr])=>{
   this.placeProp(id,prop,tr,t);
   for(const child of children.get(id)??[])placeTree([child,props[child],this.transformAt(child,t)]);
  };
  // A pusher follows the rolling prop's solved placement and the support beneath their own feet.
  for(const [id,actor] of Object.entries(actors)){
   const tr=this.transformAt(id,t),binding=tr?.k.push;if(!binding||!actor.root.visible)continue;
   const cart=props[binding.item];if(!cart)throw new Error(`Unknown pushed prop ${binding.item}`);
   const cartTr=this.transformAt(binding.item,t),yaw=cartTr.ry;
   actor.root.position.copy(cart.root.position).add(new THREE.Vector3(binding.back,0,0).applyAxisAngle(new THREE.Vector3(0,1,0),yaw));
   this.surfaces.refresh();actor.root.position.y=this.surfaces.heightAt(actor.root.position.x,actor.root.position.z,cart.root.position.y+1,binding.item).y;
   applyPose(actor,{from:tr.prevPose,to:tr.pose,blend:tr.blend,phase:cartTr.phase,time:t});
   this.groundFeet(actor,tr);actor.root.updateMatrixWorld(true);
  }
  // 3–4. Arms reach for sockets, then props held in hands follow the solved arms. A hand reaching
  // for an item in someone else's hand (a handover) waits until that item has been placed; a hand
  // reaching for the item it holds itself just keeps its pose, the item follows it.
  const holderOf=Object.fromEntries(handHeld.map(([pid,,tr])=>[pid,tr.attach.to.split('.')[0]]));
  this.handOwners=holderOf;
  const entity=ref=>typeof ref==='string'?ref.split('.')[0]:null;
  const waits=id=>{const seg=this.segment(id,t);if(!seg||t<seg.a.t)return false;const k=seg.a;
   return ['L','R'].some(side=>{for(const ref of [k.reach?.[side],k.prevReach?.[side]]){const h=holderOf[entity(ref)];if(h&&h!==id)return true;}return false;});};
  const ids=Object.keys(actors),later=new Set(ids.filter(waits));
  for(const id of ids)if(!later.has(id))this.solveUpperBody(id,actors[id],t,holderOf);
  for(const entry of handHeld)if(!later.has(holderOf[entry[0]]))placeTree(entry);
  for(const id of ids)if(later.has(id))this.solveUpperBody(id,actors[id],t,holderOf);
  for(const entry of handHeld)if(later.has(holderOf[entry[0]]))placeTree(entry);
  if(bodyHeld.length){
   for(const entry of bodyHeld)placeTree(entry);
   const ids=new Set(bodyHeld.map(([pid])=>pid));
   for(const [id,actor] of Object.entries(actors))this.solveArms(id,actor,t,holderOf,ref=>ids.has(entity(ref)));
   // An item in a hand that holds another item against the body follows the corrected hand.
   for(const entry of handHeld)placeTree(entry);
  }
  if(motion){
   for(const [id,actor] of Object.entries(actors))if(actor.root.visible){
    motion.apply(id,actor);
    // Hip smoothing and moving supports must agree with the final leg pose.
    this.surfaces.refresh();this.groundFeet(actor,this.transformAt(id,t));
   }
   for(const entry of bodyHeld)placeTree(entry);
   for(const [id,actor] of Object.entries(actors))if(actor.root.visible)
    this.clearFinalArms(id,actor,t,holderOf);
   for(const entry of handHeld)placeTree(entry);
  }
  if(motion){
   // For a carry against the torso the body socket plans the arm pose. Once the
   // hand has closed, the physical grip determines the final item transform.
   for(const [pid,prop,tr] of bodyHeld){
    if(!/^(?:rest|read|photo)[LR]$/.test(tr.attach.socket))continue;
    const id=tr.attach.to,actor=actors[id],side=tr.attach.socket.slice(-1),k=this.segment(id,t)?.a;
    const ref=k?.reach?.[side];
    if(!actor?.root.visible||typeof ref!=='string'||ref.split('.')[0]!==pid)continue;
    const grip=actor.arms[side].hand.getWorldPosition(new THREE.Vector3());
    prop.root.position.add(grip.sub(this.socketWorld(ref)));
    prop.root.updateMatrixWorld(true);
    const free=side==='L'?'R':'L',second=k.reach?.[free];
    if(typeof second==='string'&&second.split('.')[0]===pid&&t>=k.reachT+k.reachBlend){
     this.reachSocket(actor,free,second,1);
     const {solids,limbs}=this.armObstacles(id,actor,free,holderOf,second);
     clearArm(actor,free,solids,limbs);
    }
    for(const child of children.get(pid)??[])placeTree([child,props[child],this.transformAt(child,t)]);
   }
  }
  // A removable part in transit follows the solved finger pad. Its free track
  // supplies the reach goal and orientation; the hand supplies its position.
  if(motion){
   for(const [id,actor] of Object.entries(actors)){
    if(!actor.root.visible)continue;
    const k=this.segment(id,t)?.a;
    for(const side of ['L','R']){
     const ref=k?.reach?.[side];
     if(typeof ref!=='string')continue;
     const [pid,socket]=ref.split('.'),part=props[pid],tr=this.segment(pid,t)?.a;
     if(!part?.topPinch||part.topPinch!==socket||tr.attach||!tr.travel)continue;
     const {t:start,dur}=tr.travel;
     if(t<start||t>=start+dur)continue;
     const u=(t-start)/dur;
     const contact=THREE.MathUtils.smoothstep(u,0,.12)*(1-THREE.MathUtils.smoothstep(u,.85,1));
     part.root.position.addScaledVector(fingertipWorld(actor,side).sub(this.socketWorld(ref)),contact);
     part.root.updateMatrixWorld(true);
    }
   }
  }
  for(const transfer of this.sheetTransfers){
   if(t<transfer.start||t>=transfer.end)continue;
   const count=Math.round(this.stateAt(transfer.pid,t).count??transfer.first);
   transfer.pile.carrySheets(Math.max(count,transfer.first),transfer.count,transfer.hand);
  }
  if(!sampling)for(const gesture of this.mouthGestures){
   if(!gesture.draw||t<gesture.start||t>=gesture.end)continue;
   const tr=this.transformAt(gesture.item,t);
   if(tr?.attach?.to!==gesture.actor||tr.attach.socket!==gesture.socket)
    throw new Error(`"${gesture.item}" must stay in the same hand during raiseToMouth`);
   gesture.draw(t-gesture.start);
   const prop=props[gesture.item];
   placeTree([gesture.item,prop,{...tr,attach:{...tr.attach,handFrame:gesture.offset}}]);
  }
  if(!sampling)this.story.effects?.(t,this.world,this);
  const camera=this.cameraAt(t,!motion);
  if(motion)camera.p.add(motion.correction);
  return camera;
 }
 /** Interpolation and body-relative attachments can put a previously clear arm inside a solid. */
 clearFinalArms(id,actor,t,holderOf){
  const k=this.segment(id,t)?.a;
  for(const side of ['L','R']){
   const ref=k?.reach?.[side];
   const before=k?.prevReach?.[side];
   const sheets=target=>{
    if(typeof target!=='string')return false;
    const prop=this.world.props[target.split('.')[0]];
    return prop?.dispensesSheets||Boolean(prop?.carrySheets);
   };
   if(ref!==before&&sheets(ref)&&sheets(before)&&t<k.reachT+k.reachBlend){
    const u=THREE.MathUtils.clamp((t-k.reachT)/k.reachBlend,0,1);
    // Keep a finger on the note throughout the stroke between the two stacks.
    this.reachSocket(actor,side,ref,1,.012*Math.sin(Math.PI*u)**2,{from:before,u:u*u*(3-2*u)});
   }else if(ref&&t>=k.reachT+k.reachBlend){
    const owner=typeof ref==='string'?holderOf[ref.split('.')[0]]:null;
    if(owner!==id)this.reachSocket(actor,side,ref,1,POSES[k.pose]?.cycle==='type'?typingMotion(t,side,typingSeed(id)).lift:0);
   }
   const {solids,limbs}=this.armObstacles(id,actor,side,holderOf,ref);
   clearArm(actor,side,solids,limbs);
  }
 }
 armObstacles(id,actor,side,holders,ref){
  const shoulder=actor.arms[side].shoulder.getWorldPosition(new THREE.Vector3());
  const solids=this.armSlabs(id,actor,holders,[ref]).filter(s=>(s.bounds??s).distanceToPoint(shoulder)<.8);
  const limbs=[];
  const add=(a,b,radius)=>limbs.push({line:new THREE.Line3(a.getWorldPosition(new THREE.Vector3()),b.getWorldPosition(new THREE.Vector3())),radius});
  const arm=actor.arms[side==='R'?'L':'R'];
  const current=this.segment(id,this.time)?.a;
  const priority=current?.reach?.L?'L':'R';
  if(side!==priority){add(arm.shoulder,arm.elbow,.055);add(arm.elbow,arm.hand,.045);}
  for(const other of Object.values(this.world.actors)){
   if(other===actor||!other.root.visible||other.root.position.distanceTo(actor.root.position)>1.65)continue;
   add(other.hips,other.neck,.1);add(other.neck,other.head,.1);
   for(const a of Object.values(other.arms)){add(a.shoulder,a.elbow,.055);add(a.elbow,a.hand,.045);}
   for(const leg of Object.values(other.legs))add(leg.thigh,leg.knee,.085);
  }
  return {solids,limbs};
 }
 /** Whole-body reach, arm IK and look-at for one actor. */
 solveUpperBody(id,actor,t,holderOf={}){
  const seg=this.segment(id,t);if(!seg||t<seg.a.t)return;const k=seg.a;
  const w=k.reachBlend<.01?1:Math.min(1,(t-k.reachT)/k.reachBlend);
  // References this actor cannot reach for: its own sockets (they move with the body) and items in its own hand.
  const own=ref=>{if(typeof ref!=='string')return false;const e=ref.split('.')[0];return e===id||holderOf[e]===id;};
  const held=ref=>typeof ref==='string'&&holderOf[ref.split('.')[0]]===id;
  // The body follows its hands: a standing one sinks and bends, a seated one bends.
  const targets=[];let tw=0;
  for(const side of ['L','R']){
   const now=k.reach?.[side],before=k.prevReach?.[side],ref=now??(w<1?before:null);if(!ref||own(ref))continue;
   const point=this.socketWorld(ref);
   if(now&&before&&w<1&&!own(before))point.lerp(this.socketWorld(before),1-EASE.inOut(w));
   targets.push(this.wristGoal(actor,side,ref,point));tw=Math.max(tw,now?(before?1:w):1-w);
  }
  if(targets.length){
   // Turn the trunk into a cross-body grip so the upper arm clears the chest.
   let turn=0;
   for(const {side,point} of targets){
    const lateral=actor.root.worldToLocal(point.clone()).x;
    if((side==='R'&&lateral<0)||(side==='L'&&lateral>0))turn+=Math.atan2(lateral,.32);
   }
   actor.torso.rotation.y=THREE.MathUtils.clamp(turn,-.7,.7)*tw;
  }
  fitReach(actor,targets,tw,{seated:SEATED.has(k.pose)});
  if(k.pose==='kneel'||(k.prevPose==='kneel'&&t<k.poseT+k.poseBlend)){
   const feet=['L','R'].map(side=>soleWorld(actor,side));
   let lift=0;
   for(const leg of Object.values(actor.legs)){
    const knee=leg.knee.getWorldPosition(new THREE.Vector3());
    lift=Math.max(lift,this.surfaces.heightAt(knee.x,knee.z,knee.y+.3).y+.045-knee.y);
   }
   if(lift>0){
    actor.hips.position.y+=lift;
    for(const [i,side] of ['L','R'].entries())solveLeg(actor,side,feet[i],1);
   }
  }
  this.solveArms(id,actor,t,holderOf);
  const lw=Math.min(1,(t-k.lookT)/.4);
  if(k.look){const target=this.lookTarget(k.look);if(target)lookAt(actor,target,k.prevLook?1:lw);}
  else if(k.prevLook&&lw<1){const target=this.lookTarget(k.prevLook);if(target)lookAt(actor,target,1-lw);}
  if(actor.root.visible&&!k.reach)this.workAtStation(actor,t);
  if(actor.root.visible&&k.reach)this.extractContents(actor,k,t);
  hangHair(actor); // after the final body and head pose
 }
 /** The hand bracing an open container leaves the other hand free to draw out its contents. */
 extractContents(actor,key,t){
  for(const side of ['L','R']){
   const other=side==='L'?'R':'L',ref=key.reach[other];
   if(key.reach[side]||typeof ref!=='string')continue;
   const host=ref.split('.')[0],container=this.world.props[host];
   if(!container?.outlet)continue;
   const move=this.tracks[host]?.find(k=>k.set?.pull>0&&t>=k.t-.35&&t<=k.t+(k.dur??.5)+.25);
   if(!move)continue;
   const weight=THREE.MathUtils.smoothstep(t,move.t-.35,move.t)*(1-THREE.MathUtils.smoothstep(t,move.t+move.dur,move.t+move.dur+.25));
   for(const [id,item] of Object.entries(this.world.props)){
    const attach=this.segment(id,t)?.a.attach;
    if(attach?.to!==host||attach.socket!==container.outlet||!item.pullGrip)continue;
    const target=id+'.'+item.pullGrip;
    fitReach(actor,[{side,point:this.socketWorld(target)}],weight,{seated:SEATED.has(key.pose)});
    this.reachSocket(actor,side,target,weight,0,{turn:weight,grip:weight});
   }
  }
 }
 /** A workstation supplies a task for its occupant while their authored hands are free. */
 workAtStation(actor,t){
  const pos=actor.root.position;
  const station=this.workstations.find(s=>Math.hypot(s.p[0]-pos.x,s.p[1]-pos.z)<.12);
  if(!station)return;
  const {kind,socket}=station.work;
  let target=null,weight=0;
  if(kind==='inspect'){
   // Follow the workpiece as the belt brings it past the operator.
   for(const [id,prop] of Object.entries(this.world.props)){
    if(!prop.root.visible||!prop.sockets?.[socket])continue;
    const dx=prop.root.position.x-pos.x,dz=prop.root.position.z-pos.z;
    if(Math.abs(dz)>.78)continue;
    const w=1-THREE.MathUtils.smoothstep(Math.abs(dx),.20,.72);
    if(w>weight){weight=w;target=id;}
   }
  }else if(kind==='serve'){
   // The customer names the item by reaching for it. The clerk takes the opposite grip.
   for(const [id,customer] of Object.entries(this.world.actors)){
    if(customer===actor||!customer.root.visible||customer.root.position.distanceTo(pos)>1.65)continue;
    const k=this.segment(id,t)?.a;
    for(const ref of Object.values(k?.reach??{})){
     if(typeof ref!=='string')continue;
     const pid=ref.split('.')[0],prop=this.world.props[pid];
     if(!prop?.root.visible||!prop.sockets?.[socket])continue;
     const transfer=this.segment(pid,t)?.a;
     const elapsed=t-(transfer?.travel?.t??transfer?.t??t);
     const release=transfer?.attach?1-THREE.MathUtils.smoothstep(elapsed,0,.32):1;
     const w=release*THREE.MathUtils.smoothstep(t-k.reachT,0,.32);
     if(w>weight){weight=w;target=pid;}
    }
   }
  }
  if(!target||weight<=0)return;
  const ref=target+'.'+socket,goal=this.socketWorld(ref);
  fitReach(actor,[{side:'R',point:goal}],weight,{seated:kind==='inspect'});
  this.reachSocket(actor,'R',ref,weight,0,{turn:weight,grip:weight});
  for(const side of ['L','R'])clearArm(actor,side,this.armSlabs(actor.root.name,actor,{},side==='R'?[ref]:[]));
  lookAt(actor,goal,weight);
 }
 /** Arm IK toward this actor's reach targets (only those `only` accepts, when given). */
 solveArms(id,actor,t,holderOf={},only=null){
  const seg=this.segment(id,t);if(!seg||t<seg.a.t)return;const k=seg.a;
  const w=k.reachBlend<.01?1:Math.min(1,(t-k.reachT)/k.reachBlend);
  const held=ref=>typeof ref==='string'&&holderOf[ref.split('.')[0]]===id;
  for(const side of ['L','R']){
   const now=k.reach?.[side],before=k.prevReach?.[side];
   const a=now&&!held(now)?now:null,b=before&&!held(before)?before:null;
   if(only&&!(a&&only(a))&&!(b&&w<1&&only(b)))continue;
   // Typing hands rise before each strike and come down on it.
   const lift=POSES[k.pose]?.cycle==='type'?typingMotion(t,side,typingSeed(id)).lift:0;
   // From one socket to another the target slides between them. Coming in from the pose (or letting go
   // back to it) the hand travels from where the pose has it to the socket on an arc, so it clears what
   // stands in between; the arm takes over from the pose early, the palm turns over the whole move.
   const key=id+side,slabs=this.armSlabs(id,actor,holderOf,[now,...(w<1?[before]:[])]);
   // The pose's arm is first taken out of any desk it sinks into, so a reach starts from where the hand rests.
   if(!only){clearArm(actor,side,slabs);this.restHands.set(key,actor.arms[side].hand.getWorldPosition(new THREE.Vector3()));}
   const rest=this.restHands.get(key);
   if(a&&b&&w<1&&a!==b)this.reachSocket(actor,side,a,1,lift+REACH_ARC*Math.sin(Math.PI*w)**2,{from:b,u:EASE.inOut(w),turn:w});
   else if(a&&!b&&w<1&&rest)this.reachSocket(actor,side,a,EASE.inOut(Math.min(1,w*2)),lift+REACH_ARC*Math.sin(Math.PI*w),{from:rest,u:EASE.inOut(w),turn:w,grip:w});
   else if(a)this.reachSocket(actor,side,a,1,lift);
   else if(b&&w<1&&rest)this.reachSocket(actor,side,b,EASE.inOut(Math.min(1,(1-w)*2)),lift+REACH_ARC*Math.sin(Math.PI*w),{from:rest,u:EASE.inOut(1-w),turn:1-w,grip:1-w});
   if(actor.root.visible&&side==='R'){
    const left=actor.arms.L;
    const limb=(from,to,radius)=>({line:new THREE.Line3(from.getWorldPosition(new THREE.Vector3()),to.getWorldPosition(new THREE.Vector3())),radius});
    const limbs=[limb(left.shoulder,left.elbow,.05),limb(left.elbow,left.hand,.04)];
    clearArm(actor,side,slabs,limbs);
   }else if(a||b)clearArm(actor,side,slabs);
  }
 }
 /**
  * Tops of the supports near an actor that its arms must not pass through: desks, tables, counters. The
  * floor is left to the feet, and a support riding on an item someone holds moves with that hand.
  */
 armSlabs(id,actor,holderOf={},reached=[]){
  if(this._slabFrame!==this.frame){this.surfaces.refresh();this._slabFrame=this.frame;}
  // What the hands hold or take is gripped, not leaned on: its top is not a slab for this actor.
  const gripped=new Set(reached.filter(r=>typeof r==='string').map(r=>r.split('.')[0]));
  const here=actor.root.getWorldPosition(new THREE.Vector3()),out=[];
  for(const s of this.surfaces.all()){
   const b=s.box;if(b.isEmpty()||(!s.owner&&b.max.y<.2)||(s.owner&&(this.flags[s.owner]?.attached||holderOf[s.owner]||gripped.has(s.owner))))continue;
   if(here.x<b.min.x-1.2||here.x>b.max.x+1.2||here.z<b.min.z-1.2||here.z>b.max.z+1.2)continue;
   out.push(b);
  }
  // Static fixtures and the solids of nearby free props also constrain the arms.
  // Cache a local selection for the current placement of each actor.
  this.fixtureCache??=new Map();
  let nearby=this.fixtureCache.get(id);
  if(!nearby||nearby.center.distanceToSquared(here)>.25){
   nearby={center:here.clone(),solids:(this.world.scene?staticSolids(this.world):[]).filter(s=>s.sphere.center.distanceTo(here)<s.sphere.radius+2.4)};
   this.fixtureCache.set(id,nearby);
  }
  for(const s of nearby.solids)out.push(s);
  for(const [pid,prop] of Object.entries(this.world.props)){
   if(!prop.root.visible||prop.root.position.distanceTo(here)>(prop.vehicle?4.8:1.55))continue;
   if(gripped.has(pid)||holderOf[pid]||this.flags[pid]?.attached)continue;
   if(prop._solidsFrame!==this.frame){prop._solids=propSolids(prop);prop._solidsFrame=this.frame;}
   for(const solid of prop._solids)out.push(solid);
  }
  return out;
 }
 placeProp(id,prop,tr,t){
  const st=this.stateAt(id,t);
  // State values that name sockets ('phone.port') resolve to world points, e.g. cable ends.
  // Ports also give the direction a plug goes in and its size ({dir, size} in world space).
  for(const key of ['from','to'])if(typeof st[key]==='string'){const port=this.portWorld(st[key]);if(port)st[`${key}Port`]={dir:port.dir,size:port.size};st[key]=this.socketWorld(st[key]).toArray();}
  // Cables and other draped props rest on whatever support lies under them.
  // Supports are re-measured on first use, so a prop that moved this evaluation counts where it is now.
  let measured=false;
  st.ground=(x,z,below)=>{if(!measured){this.surfaces.refresh();measured=true;}return this.surfaces.heightAt(x,z,below,id).y;};
  // State at an earlier story time, for effects that must look the same after a seek (sparks behind a moving signal).
  st.before=dt=>this.stateAt(id,t-dt);
  if(tr){
   // An item held by an actor who is out of the picture leaves with them.
   const hostId=tr.attach?.to.split('.')[0];
   const holder=this.world.actors[hostId]??this.world.props[hostId];
   prop.root.visible=tr.visible&&(!holder||holder.root.visible);
   this.placeAt(prop,tr,id,t);
   // Travelling from the previous placement: blend from there to here, with a little lift on the way.
   const tv=tr.k?.travel;
   if(tv&&t<tv.t+tv.dur){
    const to={p:prop.root.position.clone(),q:prop.root.quaternion.clone()};
    const before=this.transformAt(id,tv.t-1e-4);
    if(before){
     this.placeAt(prop,before,id,t);
     const u=EASE.inOut(Math.max(0,(t-tv.t)/tv.dur));
     prop.root.position.lerp(to.p,u);prop.root.position.y+=tv.arc*4*u*(1-u);
     prop.root.quaternion.slerp(to.q,u);
    }
   }
   // Count from a held bundle next to its receiving stack, within one wrist stroke.
   if(prop.dispensesSheets&&holder){
    const station=this.countingStations.find(s=>s.source===id&&s.actor===hostId&&t>=s.start-.5&&t<=s.end+.5);
    const pile=station&&this.transformAt(station.pile,t);
    if(pile?.visible&&pile.p){
     const beside=new THREE.Vector3(station.side==='R'?-.145:.145,.115,-.065);
     beside.applyQuaternion(holder.root.quaternion).add(this.countingPoint(station.pile,pile));
     const weight=THREE.MathUtils.smoothstep(t,station.start-.5,station.start)*(1-THREE.MathUtils.smoothstep(t,station.end,station.end+.5));
     prop.root.position.lerp(beside,weight);
    }
   }
   if(tr.attach?.socket?.startsWith('rest')&&holder&&prop.root.visible){
    const p=prop.root.position;
    const support=this.surfaces.heightAt(p.x,p.z,p.y+.25,id);
    if(support.support)p.y=Math.max(p.y,support.y+(prop.dispensesSheets?.105:.045));
   }
   st.distance=tr.phase/STRIDE;
   st.followRoad=prop.vehicle&&tr.k?.p?.length===2&&!tr.airborne;
   this.flags[id]={airborne:tr.airborne||Boolean(tr.k?.travel&&t<tr.k.travel.t+tr.k.travel.dur),attached:Boolean(tr.attach)};
  }
  prop.update?.(st,t);
  if(prop.rolling&&!tr.attach)this.groundRollingProp(prop,id,tr);
  prop.root.updateMatrixWorld(true);
 }
 /** Fit a rigid rolling prop to the support beneath its front and rear contact pairs. */
 groundRollingProp(prop,id,tr){
  this.surfaces.refresh();
  const contacts=prop.rolling.contacts,yaw=tr.ry,c=Math.cos(yaw),s=Math.sin(yaw),root=prop.root;
  const samples=contacts.map(([x,y,z])=>({x,y,z,h:this.surfaces.heightAt(root.position.x+c*x+s*z,root.position.z-s*x+c*z,root.position.y+1,id).y}));
  const xmin=Math.min(...samples.map(p=>p.x)),xmax=Math.max(...samples.map(p=>p.x));
  const mean=x=>{const ps=samples.filter(p=>p.x===x);return ps.reduce((v,p)=>v+p.h,0)/ps.length;};
  root.rotation.z=Math.atan2(mean(xmax)-mean(xmin),xmax-xmin);
  const offset=new THREE.Vector3();root.updateMatrixWorld(true);
  root.position.y=Math.max(...samples.map(p=>{offset.set(p.x,p.y,p.z).applyQuaternion(root.quaternion);return p.h-offset.y;}));
 }
 placeAt(prop,tr,id,t){
  if(tr.attach)this.placeAttached(prop,tr.attach,id,t);
  else{if(tr.p)prop.root.position.copy(this.landingPoint(id,tr));prop.root.rotation.order='YXZ';prop.root.rotation.set(0,tr.ry,0);}
 }
 /** Set a loose part down on the working side of a braced container. */
 landingPoint(id,tr){
  if(!this.world.props[id]?.topPinch||!tr.k.travel||tr.attach)return this.countingPoint(id,tr);
  const start=tr.k.travel.t;
  for(const aid of Object.keys(this.world.actors)){
   const key=this.segment(aid,start)?.a;
   if(!key?.rp||!key.reach?.L||!key.reach.R)continue;
   for(const side of ['L','R']){
    const ref=key.reach[side],brace=key.reach[side==='L'?'R':'L'];
    if(typeof ref!=='string'||ref.split('.')[0]!==id||typeof brace!=='string'||!this.world.props[brace.split('.')[0]]?.outlet)continue;
    const axis=new THREE.Vector3(Math.cos(key.ry),0,-Math.sin(key.ry));
    const lateral=tr.p.clone().sub(v3(key.rp)).dot(axis);
    if((side==='R'?1:-1)*lateral>=0)return tr.p;
    const point=tr.p.clone().addScaledVector(axis,-2*lateral);
    const support=p=>this.surfaces.heightAt(p.x,p.z,p.y+.02,id).support;
    return support(tr.p)===support(point)?point:tr.p;
   }
  }
  return tr.p;
 }
 /** Position a receiving stack on its support within the seated worker's forearm reach. */
 countingPoint(id,tr){
  if(!this.world.props[id]?.carrySheets)return tr.p;
  const station=this.countingStations.find(s=>s.pile===id&&this.segment(id,s.start)?.a.p===tr.k.p);
  if(!station)return tr.p;
  const worker=this.segment(station.actor,station.start)?.a;
  if(!worker?.rp||!worker.seat)return tr.p;
  const shoulderSpan=RIG.upper+RIG.fore;
  const delta=new THREE.Vector2(tr.p.x-worker.rp[0],tr.p.z-worker.rp[2]).clampLength(0,shoulderSpan*.87);
  const x=worker.rp[0]+delta.x,z=worker.rp[2]+delta.y;
  const old=this.surfaces.heightAt(tr.p.x,tr.p.z,tr.p.y+.01,id);
  const next=this.surfaces.heightAt(x,z,tr.p.y+.01,id);
  if(old.support!==next.support)return tr.p;
  return new THREE.Vector3(x,tr.p.y,z);
 }
 /** Alternate support and swing along this linear path segment. Both feet meet the
  * endpoint before a new heading or action starts. Seeking needs only this segment. */
 plantSteps(actor,tr,t){
  const {a,b}=tr.step,start=v3(a.rp),end=v3(b.rp);
  const span=b.t-a.t,u=Math.min(1,Math.max(0,(t-a.t)/span));
  const count=b.stepCount;
  const phase=u*count,index=Math.min(count-1,Math.floor(phase)),f=phase-index;
  const anchor=(side,k)=>{
   const v=Math.min(1,Math.max(0,k/count));
   const heading=lerpAngle(a.ry,b.ry,Math.min(1,v*span/Math.min(.35,span)));
   const lateral=actor.legs[side].thigh.position.x;
   const p=start.clone().lerp(end,v);
   p.x+=Math.cos(heading)*lateral+Math.sin(heading)*RIG.soleZ;
   p.z+=-Math.sin(heading)*lateral+Math.cos(heading)*RIG.soleZ;
   // Path heights are compiled against static supports; use the same support
   // set for a sought landing before animated props have been placed.
   p.y=this.surfaces.heightAt(p.x,p.z,p.y+.3,surface=>Boolean(surface.owner)).y;
   return p;
  };
  const targets={};
  for(const side of ['L','R']){
   const swing=(index%2===0)===(side==='L');
   const target=swing?anchor(side,index<=1?0:index-.5):anchor(side,index===0?0:(index===count-1?count:index+.5));
   if(swing){
    const next=anchor(side,index>=count-2?count:index+1.5);
    target.lerp(next,f*f*(3-2*f));
    target.y+=.075*Math.sin(Math.PI*f)**2;
   }
   const local=actor.root.worldToLocal(target.clone());
   const thigh=actor.legs[side].thigh.position;
   const horizontal=Math.hypot(local.x-thigh.x,local.z-thigh.z);
   const length=RIG.thigh+Math.hypot(RIG.shin,RIG.soleZ)-.001;
   const maxHeight=local.y-thigh.y+Math.sqrt(Math.max(0,length*length-horizontal*horizontal));
   actor.hips.position.y=Math.min(actor.hips.position.y,maxHeight);
   targets[side]=target;
  }
  for(const side of ['L','R'])solveLeg(actor,side,targets[side],1,true);
 }
 /** Keep soles on the support beneath them; seated figures plant their feet on the step below. */
 groundFeet(actor,tr){
  actor.root.updateMatrixWorld(true);
  const seated=tr.blend>.5?SEATED.has(tr.pose):SEATED.has(tr.prevPose);
  if(!seated){
   // Pelvis drop: lower the hips until the lowest sole touches its support (keeps the stance foot planted).
   let gap=Infinity;
   for(const side of ['L','R']){const sole=soleWorld(actor,side),g=this.surfaces.heightAt(sole.x,sole.z,sole.y+.3).y;gap=Math.min(gap,sole.y-g);}
   if(gap>0&&gap<.4){actor.hips.position.y-=gap;actor.root.updateMatrixWorld(true);}
  }
  for(const side of ['L','R']){
   const sole=soleWorld(actor,side);
   const g=this.surfaces.heightAt(sole.x,sole.z,sole.y+.3).y;
   const gap=sole.y-g;
   if(gap<-.002||(seated&&gap<.3)){solveLeg(actor,side,new THREE.Vector3(sole.x,g,sole.z),1);}
  }
 }
 palmOrientation(actor,prop,socket){
  if(socket&&(prop?.topPinch===socket||prop?.surfaceTouch===socket))return actor.root.getWorldQuaternion(new THREE.Quaternion())
   .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),-Math.PI/2+.55));
  const local=prop?.palmOrientations?.[socket];
  return local?prop.root.getWorldQuaternion(new THREE.Quaternion()).multiply(local):null;
 }
 /** A palm constrained to a surface shortens the reach available at the wrist. */
 wristGoal(actor,side,ref,point){
  const [id,socket]=typeof ref==='string'?ref.split('.'):[];
  const prop=this.world.props[id],orientation=this.palmOrientation(actor,prop,socket);
  if(!orientation)return {side,point};
  const arm=actor.arms[side],offset=arm.hand.position.clone();
  if(prop.fingertipSockets?.includes(socket))offset.add(arm.hand.worldToLocal(fingertipWorld(actor,side)));
  return {side,point:point.clone().sub(offset.applyQuaternion(orientation)),span:RIG.upper-arm.wrist.position.y-.012};
 }
 reachSocket(actor, side, ref, weight, lift = 0, {from = null, u = 1, turn = 1, grip = weight} = {}) {
  const target = this.socketWorld(ref);
  if (from) target.copy((from.isVector3 ? from.clone() : this.socketWorld(from)).lerp(target,u));
  target.y += lift;
  if (typeof ref !== 'string') return solveArm(actor, side, target, weight);
  const [id, socket] = ref.split('.');
  const prop = this.world.props[id];
  const orientation=this.palmOrientation(actor,prop,socket);
  // A prop may say which way the elbow goes for a socket (torso frame, mirrored for the left arm).
  const direction=prop?.elbowDirections?.[socket];
  const attachment=this.segment(id,this.time)?.a.attach;
  const atEar=attachment?.to===actor.root.name&&attachment.socket===`ear${side}`;
  const hint=atEar?[-.55,1,-.35]:direction?direction.map(v=>-v):prop?.elbowHints?.[socket];
  if(prop?.fingertipSockets?.includes(socket)){
   const arm=actor.arms[side];
   gripFingers(actor,side,prop.gripCurl?.[socket],grip);
   // Place the finger pad on the control. Its distance from the palm depends
   // on the curl, and joint limits can change the final palm orientation.
   const offset=arm.hand.worldToLocal(fingertipWorld(actor,side));
   const goal=target.clone().sub(offset.applyQuaternion(orientation));
   solveArm(actor,side,goal,weight,orientation,hint,turn);
   if(weight===1){
    goal.add(target.clone().sub(fingertipWorld(actor,side)));
    solveArm(actor,side,goal,weight,orientation,hint,turn);
   }
   return;
  }
  solveArm(actor, side, target, weight, orientation, hint, turn);
  if(atEar&&weight===1){
   const arm=actor.arms[side],contact=arm.hand.getWorldPosition(new THREE.Vector3());
   if(contact.distanceTo(target)>.012){
    // At full elbow flexion let the wrist turn within its stop while retaining the grip.
    const wrist=arm.wrist.getWorldQuaternion(new THREE.Quaternion());
    solveArm(actor,side,target,1,wrist,hint);
    if(arm.hand.getWorldPosition(contact).distanceTo(target)>.012)solveArm(actor,side,target,1,null,hint);
   }
  }
  // A hand on a handle closes round it.
  gripFingers(actor, side, prop?.gripCurl?.[socket], grip);
 }
 /** 'entity.socket' or 'entity' to a world point. */
 socketWorld(ref){
  if(Array.isArray(ref))return v3(ref);
  const [id,socket]=ref.split('.');
  const actor=this.world.actors[id];if(actor)return actorSocket(actor,socket??'head');
  const prop=this.world.props[id];if(!prop)throw new Error(`Unknown entity "${id}" in "${ref}"`);
  if(!socket)return prop.root.getWorldPosition(new THREE.Vector3());
  const local=prop.sockets?.[socket]??prop.ports?.[socket]?.p;if(!local)throw new Error(`Prop "${id}" has no socket "${socket}"`);
  prop.root.updateMatrixWorld(true);return prop.root.localToWorld(v3(local));
 }
 /** 'prop.port' to {dir, size} in world space, or null when the socket is not a port. */
 portWorld(ref){
  const [id,name]=ref.split('.'),port=this.world.props[id]?.ports?.[name];if(!port)return null;
  const root=this.world.props[id].root;root.updateMatrixWorld(true);
  const scale=root.getWorldScale(new THREE.Vector3()).x;
  return {dir:v3(port.dir).transformDirection(root.matrixWorld).toArray(),size:(port.size??[.012,.006]).map(v=>v*scale)};
 }
 lookTarget(ref){if(Array.isArray(ref))return v3(ref);const [id]=ref.split('.');if(this.world.actors[id]&&!ref.includes('.'))return actorSocket(this.world.actors[id],'head');return this.socketWorld(ref);}
 /** Align a prop's `by` socket (default: its origin) with a target socket; heading follows the target. */
 placeAttached(prop,attach,id=null,t=this.time){
  const [toId]=attach.to.split('.');
  const actor=this.world.actors[toId],host=this.world.props[toId];
  if(!actor&&!host)return;
  const targetRoot=(actor??host).root;
  if(actor&&attach.handFrame){
   const hand=actor.arms[attach.socket.slice(-1)].hand;
   hand.updateWorldMatrix(true,false);
   prop.root.parent.updateWorldMatrix(true,false);
   const local=prop.root.parent.matrixWorld.clone().invert().multiply(hand.matrixWorld).multiply(attach.handFrame);
   local.decompose(prop.root.position,prop.root.quaternion,prop.root.scale);
   return;
  }
  const target=attach.socket?this.socketWorld(`${toId}.${attach.socket}`):new THREE.Vector3(...(attach.offset??[0,0,0])).applyMatrix4(targetRoot.matrixWorld);
  if(actor&&attach.offer&&attach.socket){
   const u=THREE.MathUtils.smoothstep(t,attach.offer.at,attach.offer.at+attach.offer.dur);
   target.lerp(actorSocket(actor,'offer'+attach.socket.slice(-1)),u);
  }
  const r=attach.rotation??[0,0,0];
  if(actor&&attach.orient&&attach.socket){
   // Oriented hold: the item turns with the bone of the socket; `rotation` is in that bone's frame.
   const frame=actorSocketFrame(actor,attach.socket);
   const side=attach.socket==='handR'?'R':attach.socket==='handL'?'L':null;
   const palm=side&&attach.rotation===undefined?prop.palmOrientations?.[attach.by]:null;
   if(palm){
    // The prop defines the wrist relative to itself. For a held prop, invert
    // that same frame so the gripping face follows the inside of the hand.
    prop.root.quaternion.copy(palm).invert().premultiply(frame.q);
    gripFingers(actor,side,prop.gripCurl?.[attach.by]);
   }else prop.root.quaternion.copy(frame.q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(r[0],r[1],r[2],'XYZ')));
   prop.root.position.set(0,0,0);prop.root.updateMatrixWorld(true);
   const local=attach.by?prop.sockets?.[attach.by]:null;
   // The offset is measured before the move: localToWorld refreshes the world matrix.
   const offset=local?prop.root.localToWorld(v3(local)):new THREE.Vector3();
   prop.root.position.copy(frame.p).sub(offset);
   return;
  }
  prop.root.rotation.order='YXZ';prop.root.rotation.set(r[0],targetRoot.rotation.y+(id?this.heldYaw(id,attach):r[1]),r[2]);
  if(host&&attach.socket){
   const relative=new THREE.Quaternion().setFromEuler(new THREE.Euler(...r,'YXZ'));
   prop.root.quaternion.copy(targetRoot.getWorldQuaternion(new THREE.Quaternion())).multiply(relative);
  }
  // Settling: right after a pick-up the item still has the orientation it rested in, easing into the hold.
  const st=attach.settle;
  if(st&&id&&t<st.at+st.dur){
   const rest=this.transformAt(id,st.at-1e-3),u=EASE.inOut(Math.max(0,(t-st.at)/st.dur));
   const from=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,rest?.ry??0,0,'YXZ'));
   prop.root.quaternion.copy(from.slerp(prop.root.quaternion.clone(),u));
  }
  prop.root.position.set(0,0,0);prop.root.updateMatrixWorld(true);
  const local=attach.by?prop.sockets?.[attach.by]:null;
  const offset=local?prop.root.localToWorld(v3(local)):new THREE.Vector3();
  prop.root.position.copy(target).sub(offset);
 }
 /**
  * Heading of a held item relative to its holder. A picked-up item keeps the heading it lay with,
  * a handed-over item the heading it had in the giver's hand; both then turn with the holder.
  */
 heldYaw(id,attach,depth=0){
  const r1=attach.rotation?.[1]??0,holder=attach.to.split('.')[0],at=(attach.settle??attach.align)?.at;
  if(at===undefined||depth>4)return r1;
  const before=this.worldYaw(id,at-1e-3,depth+1),holderRy=this.transformAt(holder,at)?.ry??0;
  return (attach.settle?r1:0)+before-holderRy;
 }
 worldYaw(id,t,depth=0){
  const tr=this.transformAt(id,t);if(!tr)return 0;if(!tr.attach)return tr.ry;
  return (this.transformAt(tr.attach.to.split('.')[0],t)?.ry??0)+this.heldYaw(id,tr.attach,depth);
 }
 /** World position of a prop socket at an arbitrary time, from the host's own track (for releases). */
 socketAt(ref,time){
  const [id,socket]=ref.split('.'),tr=this.transformAt(id,time),prop=this.world.props[id];
  const m=new THREE.Matrix4().compose(tr.p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,tr.ry,0)),prop.root.scale);
  return v3(prop.sockets[socket]).applyMatrix4(m).toArray();
 }
 entityPosition(id,t){const tr=this.transformAt(id,t);return tr?.p??new THREE.Vector3();}
 /** For a close-up of a manipulation keep its active prop inside the portrait frame. */
 frameHands(position,focus,fov){
  const delta=position.clone().sub(focus),distance=delta.length();
  if(distance<.001||distance>1)return;
  const halfHeight=Math.tan(THREE.MathUtils.degToRad(fov)/2)*distance;
  const box=new THREE.Box3();
  for(const prop of Object.values(this.world.props)){
   if(!prop.root.visible||!prop.palmOrientations)continue;
   const near=prop.root.position.distanceTo(focus);
   if(near>.35)continue;
   box.setFromObject(prop.root);
   const radius=box.getSize(new THREE.Vector3()).length()/2;
   if(radius>.25)continue;
   const offset=box.getCenter(new THREE.Vector3()).distanceTo(focus);
   const needed=(radius+offset)/(Math.tan(THREE.MathUtils.degToRad(fov)/2)*9/16);
   const weight=(1-THREE.MathUtils.smoothstep(near,.12,.35))*(1-THREE.MathUtils.smoothstep(distance,.65,1));
   const pull=weight*Math.min(.48,Math.max(0,needed-distance));
   if(pull>0)position.copy(focus).addScaledVector(delta,Math.max(position.distanceTo(focus),distance+pull)/distance);
  }
 }
 /** Raise a perspective camera when a foreground actor crosses its line of sight.
  * Project the head, trunk and hands onto the horizontal sightline. The required
  * rise follows the silhouette continuously and is independent of playback order. */
 clearCamera(position,focus){
  const dx=position.x-focus.x,dz=position.z-focus.z,length2=dx*dx+dz*dz;
  if(length2<.01)return;
  const point=new THREE.Vector3();let rise=0;
  const avoid=(bone,radius)=>{
   bone.getWorldPosition(point);
   const along=((point.x-focus.x)*dx+(point.z-focus.z)*dz)/length2;
   if(along<=0||along>1+radius/Math.sqrt(length2))return;
   const u=Math.min(1,along);
   const distance=Math.hypot(point.x-focus.x-u*dx,point.z-focus.z-u*dz);
   if(distance>=radius)return;
   const rayHeight=lerp(focus.y,position.y,u);
   const vertical=1-THREE.MathUtils.smoothstep(Math.abs(point.y-rayHeight),radius,radius+.30);
   const fade=(1-THREE.MathUtils.smoothstep(along,1,1+radius/Math.sqrt(length2)))*THREE.MathUtils.smoothstep(u,.13,.43)*(1-THREE.MathUtils.smoothstep(distance,radius*.55,radius));
   rise=Math.max(rise,vertical*fade*(point.y+radius-rayHeight)/u);
  };
  for(const actor of Object.values(this.world.actors)){
   if(!actor.root.visible)continue;
   if(Math.hypot(actor.root.position.x-focus.x,actor.root.position.z-focus.z)>Math.sqrt(length2)+1)continue;
   avoid(actor.head,.21);avoid(actor.neck,.24);
   for(const arm of Object.values(actor.arms)){avoid(arm.shoulder,.18);avoid(arm.elbow,.11);avoid(arm.hand,.10);}
  }
  position.y+=Math.min(rise,Math.sqrt(length2));
 }
 cameraAt(t,correct=true){
  const shots=this.shots;let i=0;while(i<shots.length-1&&shots[i+1].t<=t)i++;
  const s=shots[i],end=shots[i+1]?.t??this.duration,u=Math.min(1,Math.max(0,(t-s.t)/Math.max(.001,(s.dur??(end-s.t))))),e=(EASE[s.ease??'inOut'])(u);
  const from=s.from,to=s.to??s.from;
  // Look targets may name an entity or socket ('laptop', 'moxie.head'); they follow it.
  const target=x=>typeof x==='string'?this.socketWorld(x):v3(x);
  let p=target(from.p).lerp(target(to.p),e),l=target(from.l).lerp(target(to.l),e);
  let fov=lerp(from.fov??40,to.fov??from.fov??40,e);
  // `ortho`: the frame height in metres for an orthographic shot (no perspective, a flat 2D-game view).
  const ortho=from.ortho?lerp(from.ortho,to.ortho??from.ortho,e):0;
  // `follow` adds an entity's position to p and l; with `track: 'x'` only its x, so a side view scrolls
  // along with a walker while keeping its own height and distance.
  if(s.follow){const base=this.entityPosition(s.follow,t).clone();if(s.track)for(const k of ['x','y','z'])if(!s.track.includes(k))base[k]=0;p.add(base);l.add(base);}
  // Establish a working station from the aisle side, with the work surface in frame.
  if(!s.follow&&!ortho&&Array.isArray(from.l)&&p.distanceTo(l)>1.5){
   const focus=v3(from.l);
   const active=this.workstations.filter(station=>station.work.view&&Object.values(this.world.actors).some(actor=>
    actor.root.visible&&Math.hypot(actor.root.position.x-station.p[0],actor.root.position.z-station.p[1])<.12));
   const distance=station=>Math.hypot(focus.x-station.p[0],focus.z-station.p[1]);
   const station=active.sort((a,b)=>distance(a)-distance(b))[0];
   if(station&&distance(station)<1.55){
    const mount=station.work.view,origin=new THREE.Vector3(station.p[0],0,station.p[1]);
    const axis=new THREE.Vector3(0,1,0),point=xyz=>v3(xyz).applyAxisAngle(axis,station.ry??0).add(origin);
    p=point(mount.eye).add(p.sub(target(from.p)));
    l=point(mount.focus).add(l.sub(focus));fov=mount.fov;
   }
  }
  if(s.shake){p.x+=Math.sin(t*37)*s.shake;p.y+=Math.sin(t*41+1)*s.shake;}
  if(correct&&!ortho){this.frameHands(p,l,fov);this.clearCamera(p,l);}
  return {p,l,fov,ortho,shot:i};
 }
}
