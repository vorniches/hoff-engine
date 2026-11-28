import * as THREE from 'three';
import { ease as EASE } from './kit.js';
import { applyPose, actorSocket, soleWorld, solveLeg, solveArm, fitReach, hangHair, lookAt, POSES, RIG, typingMotion, typingSeed } from './actors.js';

const STRIDE=4.8; // walk-cycle radians per meter
const lerp=(a,b,t)=>a+(b-a)*t;
const lerpAngle=(a,b,t)=>{let d=((b-a+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;return a+d*t;};
const v3=a=>new THREE.Vector3(...a);
const SEATED=new Set(Object.entries(POSES).filter(([,p])=>p.seated).map(([k])=>k));

/**
 * Keyframe fields (all optional except t):
 *  p        position: [x,y,z] explicit, [x,z] with height from supports, or '@anchor'
 *  seat     anchor name of a seat; the root is placed so the hips rest on the seat surface
 *  ry       heading in radians (auto-faces the walk direction when omitted)
 *  pose     named pose; blends in over `blend` seconds
 *  reach    {R?, L?} hand targets as 'entity.socket' strings, or null to release
 *  look     'entity', 'entity.socket', [x,y,z] or null
 *  attach   {to, socket?, by?, rotation?}; release: true detaches
 *  set      prop state channels; numbers tween over `dur`, strings switch
 *  arc      vertical arc height for a thrown/falling segment; airborne: true marks it in flight
 *  ease, cut, face, visible
 */
function compileTrack(keys){
 const ks=[...keys].sort((a,b)=>a.t-b.t),out=[];
 let seat=null,p=null,ry=0,pose='stand',prevPose='stand',dist=0,attach=null,visible=true,reach=null,prevReach=null,reachT=-1e9,reachBlend=.35,look=null,lookT=-1e9,prevLook=null;
 for(let i=0;i<ks.length;i++){
  const k=ks[i],prev=out[i-1];
  if(k.attach!==undefined)attach=k.attach;
  if(k.release)attach=null;
  let turnFrom=ry;
  if(k.p||k.seat){const np=k.p??k.seat;const moved=p&&Array.isArray(np)&&Array.isArray(p)?Math.hypot(np[0]-p[0],np.at(-1)-p.at(-1)):0;
   if(k.ry===undefined&&p&&moved>.05&&k.face!==false&&Array.isArray(np)){ry=Math.atan2(np[0]-p[0],np.at(-1)-p.at(-1));turnFrom=ry;}
   dist+=moved||0;p=np;seat=k.seat??null;}
  if(k.ry!==undefined)ry=k.ry;
  // Repeating the current pose is not a new pose: it must not restart the blend from the previous one.
  const changed=Boolean(k.pose&&k.pose!==pose);
  if(changed){prevPose=pose;pose=k.pose;}
  if(k.visible!==undefined)visible=k.visible;
  if(k.reach!==undefined){prevReach=reach;reach=k.reach;reachT=k.t;reachBlend=k.reachBlend??.35;}
  if(k.look!==undefined){prevLook=look;look=k.look;lookT=k.t;}
  out.push({...k,seat,start:{ry:turnFrom},p,ry,pose,prevPose:changed?prevPose:prev?.prevPose??'stand',poseT:changed?k.t:prev?.poseT??-1e9,poseBlend:changed?(k.blend??.3):prev?.poseBlend??.3,dist,attach,visible,release:Boolean(k.release),reach,prevReach,reachT,reachBlend,look,prevLook,lookT});
 }
 return out;
}

/** Story runtime: evaluates every entity, camera and overlay as a pure function of time. */
export class Timeline {
 constructor(story,world){
  this.story=story;this.world=world;this.duration=story.duration;this.surfaces=world.surfaces;
  this.tracks=Object.fromEntries(Object.entries(story.tracks).map(([id,keys])=>[id,compileTrack(keys)]));
  this.shots=[...story.camera].sort((a,b)=>a.t-b.t);
  this.resolveActorPositions();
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
  let i=0;while(i<ks.length-1&&ks[i+1].t<=t)i++;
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
  const moving=b&&!b.cut&&b.p&&a.p&&Array.isArray(a.p)&&Array.isArray(b.p)&&Math.hypot(b.p[0]-a.p[0],b.p.at(-1)-a.p.at(-1))>.05&&b.face!==false&&b.t>a.t;
  if(moving)ry=lerpAngle(a.ry,b.ry,Math.min(1,(t-a.t)/Math.min(.35,b.t-a.t)));
  else if(a.cut)ry=a.ry; // a cut changes heading instantly
  else ry=lerpAngle(a.start.ry,a.ry,Math.min(1,(t-a.t)/.35));
  const blendDur=a.poseBlend??.3,blend=blendDur<.01?1:Math.min(1,(t-a.poseT)/blendDur);
  return {p,ry,pose:a.pose,prevPose:a.prevPose,blend,phase,attach:a.attach,visible:a.visible,airborne,k:a,isActor};
 }
 /** Numeric state channels tween from the previous value; strings switch instantly. */
 stateAt(id,t){
  const ks=this.tracks[id];const s={};if(!ks)return s;const prev={};
  for(const k of ks){if(k.t>t)break;if(!k.set)continue;
   for(const [key,val] of Object.entries(k.set)){
    if(typeof val==='number'){const from=prev[key]??s[key]??val,u=Math.min(1,(t-k.t)/(k.dur??.5));s[key]=lerp(from,val,EASE.inOut(u));prev[key]=val;}
    else s[key]=val;
   }
  }
  return s;
 }
 /** Apply the full world state for time t. Returns the camera for that time. */
 evaluate(t){
  const {actors,props}=this.world;this.time=t;this.flags={};this.frame=(this.world.frame=(this.world.frame??0)+1);
  // 1. Actors: forward pose, then feet onto whatever support is under them.
  for(const [id,actor] of Object.entries(actors)){
   const tr=this.transformAt(id,t);if(!tr)continue;
   actor.root.visible=tr.visible;if(tr.p)actor.root.position.copy(tr.p);actor.root.rotation.y=tr.ry;
   applyPose(actor,{from:tr.prevPose,to:tr.pose,blend:tr.blend,phase:tr.phase,time:t});
   this.groundFeet(actor,tr);
  }
  // 2. Props not held in hands (free, on laps, on vehicles, on other props).
  const handHeld=[];
  for(const [id,prop] of Object.entries(props)){
   const tr=this.transformAt(id,t);
   if(tr?.attach&&actors[tr.attach.to]&&/^hand/.test(tr.attach.socket??'')){handHeld.push([id,prop,tr]);continue;}
   this.placeProp(id,prop,tr,t);
  }
  // 3–4. Arms reach for sockets, then props held in hands follow the solved arms. A hand reaching
  // for an item in someone else's hand (a handover) waits until that item has been placed; a hand
  // reaching for the item it holds itself just keeps its pose, the item follows it.
  const holderOf=Object.fromEntries(handHeld.map(([pid,,tr])=>[pid,tr.attach.to.split('.')[0]]));
  const entity=ref=>typeof ref==='string'?ref.split('.')[0]:null;
  const waits=id=>{const seg=this.segment(id,t);if(!seg||t<seg.a.t)return false;const k=seg.a;
   return ['L','R'].some(side=>{for(const ref of [k.reach?.[side],k.prevReach?.[side]]){const h=holderOf[entity(ref)];if(h&&h!==id)return true;}return false;});};
  const ids=Object.keys(actors),later=new Set(ids.filter(waits));
  for(const id of ids)if(!later.has(id))this.solveUpperBody(id,actors[id],t,holderOf);
  for(const entry of handHeld)if(!later.has(holderOf[entry[0]]))this.placeProp(entry[0],entry[1],entry[2],t);
  for(const id of ids)if(later.has(id))this.solveUpperBody(id,actors[id],t,holderOf);
  for(const entry of handHeld)if(later.has(holderOf[entry[0]]))this.placeProp(entry[0],entry[1],entry[2],t);
  this.story.effects?.(t,this.world,this);
  return this.cameraAt(t);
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
   targets.push({side,point:this.socketWorld(ref)});tw=Math.max(tw,now?(before?1:w):1-w);
  }
  fitReach(actor,targets,tw,{seated:SEATED.has(k.pose)});
  for(const side of ['L','R']){
   const now=k.reach?.[side],before=k.prevReach?.[side];
   const a=now&&!held(now)?now:null,b=before&&!held(before)?before:null;
   // Typing hands rise before each strike and come down on it.
   const lift=POSES[k.pose]?.cycle==='type'?typingMotion(t,side,typingSeed(id)).lift:0;
   if(a)this.reachSocket(actor,side,a,b?1:w,lift);
   else if(b&&w<1)this.reachSocket(actor,side,b,1-w,lift);
  }
  const lw=Math.min(1,(t-k.lookT)/.4);
  if(k.look){const target=this.lookTarget(k.look);if(target)lookAt(actor,target,k.prevLook?1:lw);}
  else if(k.prevLook&&lw<1){const target=this.lookTarget(k.prevLook);if(target)lookAt(actor,target,1-lw);}
  hangHair(actor); // after the final body and head pose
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
   const holder=tr.attach&&this.world.actors[tr.attach.to.split('.')[0]];
   prop.root.visible=tr.visible&&(!holder||holder.root.visible);
   if(tr.attach)this.placeAttached(prop,tr.attach,id,t);
   else{if(tr.p)prop.root.position.copy(tr.p);prop.root.rotation.order='YXZ';prop.root.rotation.set(0,tr.ry,0);}
   st.distance=tr.phase/STRIDE;
   this.flags[id]={airborne:tr.airborne,attached:Boolean(tr.attach)};
  }
  prop.update?.(st,t);
  prop.root.updateMatrixWorld(true);
 }
 /** Keep soles on the support beneath them; seated figures plant their feet on the step below. */
 groundFeet(actor,tr){
  actor.root.updateMatrixWorld(true);
  const seated=SEATED.has(tr.pose)&&tr.blend>.5;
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
 reachSocket(actor, side, ref, weight, lift = 0) {
  const target = this.socketWorld(ref);target.y += lift;
  if (typeof ref !== 'string') return solveArm(actor, side, target, weight);
  const [id, socket] = ref.split('.');
  const prop = this.world.props[id];
  const palm = prop?.palmOrientations?.[socket];
  const orientation = palm ? prop.root.getWorldQuaternion(new THREE.Quaternion()).multiply(palm) : null;
  solveArm(actor, side, target, weight, orientation);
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
  const target=attach.socket?this.socketWorld(`${toId}.${attach.socket}`):new THREE.Vector3(...(attach.offset??[0,0,0])).applyMatrix4(targetRoot.matrixWorld);
  const r=attach.rotation??[0,0,0];
  prop.root.rotation.order='YXZ';prop.root.rotation.set(r[0],targetRoot.rotation.y+(id?this.heldYaw(id,attach):r[1]),r[2]);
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
 cameraAt(t){
  const shots=this.shots;let i=0;while(i<shots.length-1&&shots[i+1].t<=t)i++;
  const s=shots[i],end=shots[i+1]?.t??this.duration,u=Math.min(1,Math.max(0,(t-s.t)/Math.max(.001,(s.dur??(end-s.t))))),e=(EASE[s.ease??'inOut'])(u);
  const from=s.from,to=s.to??s.from;
  // Look targets may name an entity or socket ('laptop', 'moxie.head'); they follow it.
  const target=x=>typeof x==='string'?this.socketWorld(x):v3(x);
  let p=v3(from.p).lerp(v3(to.p),e),l=target(from.l).lerp(target(to.l),e);
  const fov=lerp(from.fov??40,to.fov??from.fov??40,e);
  // `ortho`: the frame height in metres for an orthographic shot (no perspective, a flat 2D-game view).
  const ortho=from.ortho?lerp(from.ortho,to.ortho??from.ortho,e):0;
  // `follow` adds an entity's position to p and l; with `track: 'x'` only its x, so a side view scrolls
  // along with a walker while keeping its own height and distance.
  if(s.follow){const base=this.entityPosition(s.follow,t).clone();if(s.track)for(const k of ['x','y','z'])if(!s.track.includes(k))base[k]=0;p.add(base);l.add(base);}
  if(s.shake){p.x+=Math.sin(t*37)*s.shake;p.y+=Math.sin(t*41+1)*s.shake;}
  return {p,l,fov,ortho,shot:i};
 }
}
