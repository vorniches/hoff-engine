import { Box3, Matrix4, Quaternion, Raycaster, Vector3 } from 'three';
import { OBB } from 'three/examples/jsm/math/OBB.js';
import { partMatrix } from './physical.js';
import { actorSocket, applyPose, fingertipWorld, fitReach, POSES, RIG, soleWorld, solveArm, solveLeg } from './actors.js';
import { capsuleBoxDepth, limbCapsules } from './contacts.js';
import { eventView } from './event-view.js';
import { carryFrame, fitHandContacts } from './hand-constraint.js';
import { reachGrasp } from './grasp.js';
import { reachSpace, routeReach } from './reach-space.js';
import { routeWalk, walkSpace } from './walk-space.js';
import { Timeline } from './timeline.js';

const vec = xyz => new Vector3(...xyz);
const yaw = angle => new Quaternion().setFromAxisAngle(new Vector3(0,1,0), angle);
const smooth = u => u*u*(3-2*u);
const at = (mesh, point) => mesh.localToWorld(vec(point));
const matrix = (p, q) => new Matrix4().compose(p,q,new Vector3(1,1,1));
const position = m => new Vector3().setFromMatrixPosition(m);
const rotation = m => new Quaternion().setFromRotationMatrix(m);
function worldBox(box,transform){
 const obb=new OBB().fromBox3(box).applyMatrix4(transform);
 box.getCenter(obb.center).applyMatrix4(transform);
 return obb;
}
function moveTo(node, worldMatrix) {
 const local = node.parent.matrixWorld.clone().invert().multiply(worldMatrix);
 local.decompose(node.position,node.quaternion,node.scale);
 node.updateWorldMatrix(false,true);
}

function snapshot(nodes, holders=null) {
 const poses = nodes.map(n => [n,n.position.clone(),n.quaternion.clone()]);
 const ownership = holders&&new Map(holders);
 return () => {
  for (const [node,p,q] of poses) {node.position.copy(p);node.quaternion.copy(q);}
  if(!holders)return;
  holders.clear();
  for (const [id,h] of ownership) holders.set(id,h);
 };
}

// The history records action boundaries. A seek starts at its preceding
// boundary and solves just the active motion, independent of the last draw.
//
// Every actor has its own lane of time. An intention starts when all of its
// actors are free, and not before its `t`; intentions of different actors run
// at the same time. Intentions are performed in the order given: while one is
// solved, every other actor stands where it is at that intention's start.
// Holders and device states are logged with their times, so a seek
// reconstructs who holds what and what each screen shows at any moment.
export class InteractionTimeline extends Timeline {
 constructor(story, world) {
  super({...story, tracks:{}},world);
  this.renderables=[];
  world.scene.traverse(n=>{if(n.isMesh&&!n.userData.outline&&n.material?.depthWrite!==false)this.renderables.push(n);});
  this.holders = new Map();
  this.events = [];
  this.spans = [];
  this.nodes = [];
  this.gateSpans=new Map();
  this.approaches = [];
  this.flags = {};
  this.elapsed=0;
  this.holderLog=[];
  this.stateLog=[];
  this.lanes={};
  this.lastEnd=0;
  this.seated=new Map();
  this.actorNodes={};
  this.initialPose={};
  this.initialStates={};
  for (const [id,actor] of Object.entries(world.actors)) {
   applyPose(actor,{from:'stand',to:'stand',blend:1});
   const own=[actor.root,actor.hips,actor.torso,actor.head];
   for (const side of ['L','R']) {
    const {thigh,knee}=actor.legs[side],{shoulder,elbow,wrist,fingers,thumb}=actor.arms[side];
    own.push(thigh,knee,shoulder,elbow,wrist,thumb,...fingers);
   }
   this.actorNodes[id]=own;
   this.nodes.push(...own);
  }
  for (const [id,prop] of Object.entries(world.props)) {
   const initial=story.props[id].state??{};
   this.checkStates(id,initial);
   this.initialStates[id]=initial;
   prop.update?.(initial,0);
   this.nodes.push(prop.root);
   const closure=prop.physical?.interior?.gate??prop.physical?.passage?.leaf;
   if(closure)this.nodes.push(closure);
   if (!story.layout[id]) throw new Error('Missing initial holder for '+id);
  }
  for (const [id,actor] of Object.entries(world.actors)) {
   const layout=story.layout[id];
   if(!layout)throw new Error('Missing initial layout for '+id);
   if(layout.seat)this.seat(id,layout.seat);
   else {actor.root.position.copy(vec(layout.position));actor.root.quaternion.copy(yaw(layout.heading??0));}
  }
  const pending=new Set(Object.keys(world.props));
  while (pending.size) {
   const count=pending.size;
   // Items held in a hand come last, so the clearance of the holding hand
   // sees every other item where it rests.
   const resting=[...pending].some(id=>!story.layout[id].hand);
   for (const id of pending) {
    const layout=story.layout[id],parent=layout.inside??layout.fitted?.host??layout.on;
    if (pending.has(parent)||(resting&&layout.hand)) continue;
    this.place(id,layout);
    pending.delete(id);
   }
   if (pending.size===count) throw new Error('Cyclic initial holders');
  }
  for(const [id,actor] of Object.entries(world.actors)){
   if(this.seated.has(id))continue;
   const origin=actor.root.position;
   const space=walkSpace(world,id,origin,origin,this.holders);
   if(!space.clear(origin,origin))throw new Error('Initial position is unsupported or occupied for '+id);
  }
  for(const id of Object.keys(world.actors))this.initialPose[id]=snapshot(this.actorNodes[id]);
  for (const intent of story.intentions) this.perform(intent);
  const end=Math.max(this.lastEnd,...Object.values(this.lanes));
  if (end>story.duration) throw new Error('World actions require '+end.toFixed(2)+' seconds');
  this.evaluate(0);
 }
 perform(intent) {
  const people=[intent.actor,intent.to].filter(id=>id!==undefined&&(id===intent.actor||this.world.actors[id]));
  for(const id of people)if(!this.world.actors[id])throw new Error('Unknown actor '+id);
  let start=people.length?Math.max(intent.t??0,...people.map(id=>this.lanes[id]??0)):intent.t??this.lastEnd;
  this.elapsed=start;
  this.poseWorldAt(start);
  const action=intent.action;
  if(action==='walk'){
   if(this.seated.has(intent.actor))throw new Error(intent.actor+' is seated and cannot walk');
   const anchor=this.world.location.anchors?.[intent.to];
   const dest=anchor?new Vector3(anchor.p[0],0,anchor.p[1]):vec(intent.to);
   this.walk(intent.actor,dest,anchor?.ry);
  }else if(action==='open'||action==='close')this.moveGate(intent);
  else if (action==='putDown'||action==='putIn') this.deposit(intent);
  else if (action==='take'||action==='remove') this.take(intent);
  else if (action==='takeOut') this.takeOut(intent);
  else if (action==='handOver') this.handOver(intent);
  else if (action==='raiseToEar') this.raiseToEar(intent);
  else if (action==='lower') this.lower(intent);
  else if (action==='press') this.press(intent);
  else if (action==='drink') this.drink(intent);
  else if (action==='pose') this.changePose(intent);
  else if (action==='device') this.device(intent);
  else throw new Error('Unknown world action '+action);
  for(const id of people)this.lanes[id]=this.elapsed;
  this.lastEnd=this.elapsed;
 }
 // Seat an actor on a seat anchor of the location: the hips on its support,
 // the feet on the floor in front of it.
 seat(id,name) {
  const anchor=this.world.location.anchors?.[name],actor=this.world.actors[id];
  if(anchor?.kind!=='seat')throw new Error(name+' is not a seat');
  if([...this.seated.values()].includes(name))throw new Error('Seat '+name+' is taken');
  const top=this.surfaces.static.find(s=>s.name===anchor.support)?.box.max.y;
  if(top===undefined)throw new Error('Missing seat support '+anchor.support);
  applyPose(actor,{from:'sit',to:'sit',blend:1});
  actor.root.position.set(anchor.p[0],top+RIG.seatDrop-POSES.sit.hipsY,anchor.p[1]);
  actor.root.quaternion.copy(yaw(anchor.ry??0));
  actor.root.updateMatrixWorld(true);
  for(const side of ['L','R']){
   const sole=soleWorld(actor,side),floor=this.surfaces.heightAt(sole.x,sole.z,sole.y+.05).y;
   solveLeg(actor,side,new Vector3(sole.x,floor,sole.z),1);
  }
  this.seated.set(id,name);
 }
 // Every actor at its state at time t: inside a span of its lane, idle
 // before the next one, or at the end of its last one.
 poseActorAt(id,t) {
  const spans=this.laneSpans?.[id]??this.spans.filter(s=>s.actor===id);
  const next=spans.find(s=>t<s.end);
  if(next){
   next.restore();
   if(t>=next.start)next.draw((t-next.start)/(next.end-next.start));
  }else if(spans.length)spans.at(-1).final();
  else this.initialPose[id]();
 }
 poseWorldAt(t) {
  for(const id of Object.keys(this.world.actors))this.poseActorAt(id,t);
  for(const id of this.gateSpans.keys()){
   const door=this.world.location.doors?.[id];
   if(door)door.setOpen(this.gateAt(id,t));
  }
  this.world.scene.updateMatrixWorld(true);
 }
 setHolder(id,h) {
  const last=this.holderLog.findLast(e=>e.id===id);
  if(last&&last.time>this.elapsed+1e-9)throw new Error(id+' changes holder at '+this.elapsed.toFixed(2)+'s, before its change at '+last.time.toFixed(2)+'s');
  this.holders.set(id,h);
  this.holderLog.push({time:this.elapsed,id,h});
 }
 holdersAt(t) {
  const map=new Map();
  for(const e of this.holderLog)if(e.time<=t+1e-9)map.set(e.id,e.h);
  return map;
 }
 // A device state is what a device shows or does by itself (a screen, a
 // light, a mast's motor). Only the keys a prop declares in `states` can
 // change; position, visibility and holders are never device states.
 checkStates(id,state) {
  const allowed=this.world.props[id]?.states??[];
  for(const key of Object.keys(state))if(!allowed.includes(key))throw new Error(id+' has no device state '+key);
 }
 device({item,state,over=0}) {
  if(!this.world.props[item])throw new Error('Unknown item '+item);
  this.checkStates(item,state);
  this.stateLog.push({time:this.elapsed,item,state,over});
 }
 statesAt(t) {
  const states={};
  for(const [id,initial] of Object.entries(this.initialStates))states[id]={...initial};
  for(const e of this.stateLog){
   if(e.time>t+1e-9)continue;
   const current=states[e.item],u=e.over>0?Math.min(1,(t-e.time)/e.over):1;
   for(const [key,to] of Object.entries(e.state)){
    const from=current[key];
    current[key]=typeof to==='number'&&typeof from==='number'?from+(to-from)*smooth(u):to;
   }
  }
  // A display that mirrors a device (a projector fed from the demo phone)
  // shows whatever that device's screen shows.
  for(const [id,spec] of Object.entries(this.story.props))if(spec.mirror)states[id]={...states[id],face:states[spec.mirror]?.screen??'default'};
  return states;
 }
 stateAt(id,t) {
  return this.statesAt(t)[id]??{};
 }
 place(id,layout) {
  const prop=this.world.props[id],root=prop.root;
  const choices=['inside','fitted','hand','on'].filter(key=>Object.hasOwn(layout,key));
  if(choices.length!==1)throw new Error(id+' needs exactly one initial holder');
  if (layout.hand) {
   const {actor,side}=layout.hand;
   if (this.occupied(actor,side)) throw new Error('Occupied initial hand');
   const a=this.world.actors[actor],grips=Object.keys(prop.physical.grips??{});
   if(!grips.length)throw new Error(id+' is not carryable');
   // Place an initially held item at a natural reachable hold, then close
   // the actual rig before publishing the hand as its holder: in front of
   // the hips, at the waist when standing, over the knees when seated. The
   // initial hold obeys the same clearance as a taken one. The item keeps
   // the actor's heading first; failing that, it turns so the fingers of a
   // grip point away from the body, then a quarter or a half turn further.
   const seated=this.seated.has(actor),sign=side==='R'?1:-1,hips=a.hips.position.y;
   const places=(seated?[[.22,.2,.3],[.18,.26,.26],[.24,.14,.34],[.16,.2,.22]]:[[.22,.14,.24],[.18,.2,.22],[.24,.08,.28],[.16,.14,.3]])
    .map(([x,y,z])=>at(a.root,[sign*x,hips+y,z]));
   const ahead=vec([0,0,1]).transformDirection(a.root.matrixWorld);
   const facing=Math.atan2(ahead.x,ahead.z);
   const turns=[[grips[0],a.root.quaternion.clone()]];
   for(const grip of grips){
    // A grip whose fingers run level turns by where they point; one whose
    // fingers run up or down (a flask held upright) turns by its across.
    const g=prop.physical.grips[grip],f=vec(g.forward),level=Math.hypot(f.x,f.z)>=.5;
    const across=g.thumb&&g.finger?vec(g.finger).sub(vec(g.thumb)):vec(g.axis??[1,0,0]);
    const ref=level?Math.atan2(f.x,f.z):Math.atan2(across.x,across.z)-Math.PI/2;
    for(const turn of [0,Math.PI/2,-Math.PI/2,Math.PI])turns.push([grip,yaw(facing+turn-ref)]);
   }
   const candidates=places.flatMap(place=>turns.map(([grip,q])=>[grip,q,place]));
   const rest=snapshot(this.actorNodes[actor]);
   let best=null,seatedBest=null;
   for(const [grip,q,place] of candidates){
    rest();
    root.position.copy(place);root.quaternion.copy(q);root.updateWorldMatrix(true,true);
    const clearance=reachSpace(this.world,a,side,id,true);
    const contacts=this.grip(actor,side,id,grip,root.matrixWorld,1,clearance);
    if(contacts.closed){this.bind(id,actor,side,grip);return;}
    if(contacts.error<.012){
     // The item is already in the hand: seat its grip on the pads where
     // the fingers closed, then require the same clearance there.
     const g=prop.physical.grips[grip],thumb=vec(g.thumb),finger=vec(g.finger),forward=vec(g.forward);
     const frame=(x,f,origin)=>{
      const z=f.clone().addScaledVector(x,-f.dot(x)).normalize();
      return new Matrix4().makeBasis(x,new Vector3().crossVectors(z,x),z).setPosition(origin);
     };
     const local=frame(finger.clone().sub(thumb).normalize(),forward,thumb.clone().lerp(finger,.5));
     const across=contacts.finger.clone().sub(contacts.thumb).normalize();
     const pads=frame(across,forward.clone().transformDirection(root.matrixWorld),contacts.thumb.clone().lerp(contacts.finger,.5));
     moveTo(root,pads.multiply(local.invert()));
     const span=Math.abs(contacts.thumb.distanceTo(contacts.finger)-thumb.distanceTo(finger))/2;
     const seated=Math.max(0,...reachSpace(this.world,a,side,id,true)());
     if(span<=.003&&seated<=.001){this.bind(id,actor,side,grip);return;}
     if(!seatedBest||span+seated<seatedBest[0]+seatedBest[1])seatedBest=[span,seated];
    }
    const depth=Math.max(0,...clearance());
    if(!best||contacts.error+depth<best[0]+best[1])best=[contacts.error,depth];
   }
   throw new Error('Initial hand cannot grasp '+id+' (pad error '+best[0].toFixed(4)+', depth '+best[1].toFixed(4)+
    (seatedBest?'; seated on the pads: span '+seatedBest[0].toFixed(4)+', depth '+seatedBest[1].toFixed(4):'')+')');
  }
  const frame=this.restFrame(id,layout);
  moveTo(root,frame);
  this.attachRest(id,layout);
 }
 restFrame(id,layout) {
  const prop=this.world.props[id],bounds=prop.localBounds,q=yaw(layout.heading??0);
  const fit=bounds.clone().applyMatrix4(new Matrix4().makeRotationFromQuaternion(q));
  if(layout.fitted){
   const {host,slot}=layout.fitted,parent=this.world.props[host];
   const mount=parent?.mounts?.[slot];
   if(!mount||mount.kind!==this.story.props[id].kind)throw new Error('Incompatible housing for '+id);
   if([...this.holders.values()].some(h=>h.fitted?.host===host&&h.fitted.slot===slot))throw new Error('Housing already occupied');
   return parent.root.matrixWorld.clone().multiply(matrix(vec(parent.sockets[slot]),q));
  }
  if(layout.inside){
   const host=this.world.props[layout.inside],volume=host?.physical.interior;
   if(!volume)throw new Error('Missing container for '+id);
   const p=volume.box.getCenter(new Vector3()).sub(fit.getCenter(new Vector3()));
   p.y=volume.box.min.y-fit.min.y;
   for(const axis of ['x','z']){
    const sign=vec(volume.normal)[axis];
    if(sign)p[axis]=(sign>0?volume.box.max[axis]-fit.max[axis]:volume.box.min[axis]-fit.min[axis]);
   }
   const inverse=host.root.matrixWorld.clone().invert();
   const occupied=[];
   for(const [other,holder] of this.holders){
    if(other===id||holder.inside!==layout.inside)continue;
    const prop=this.world.props[other];
    occupied.push(prop.localBounds.clone().applyMatrix4(inverse.clone().multiply(prop.root.matrixWorld)));
   }
   // Try the original mouth-aligned position first. Other available slots
   // start at an occupied face; two contents may touch but never overlap.
   const candidates=axis=>[p[axis],...occupied.flatMap(b=>[b.max[axis]-fit.min[axis],b.min[axis]-fit.max[axis]])];
   const axes=['x','y','z'];
   for(const y of candidates('y'))for(const x of candidates('x'))for(const z of candidates('z')){
    const offset=new Vector3(x,y,z),box=fit.clone().translate(offset);
    if(!volume.box.containsBox(box))continue;
    if(occupied.some(b=>axes.every(axis=>Math.min(box.max[axis],b.max[axis])-Math.max(box.min[axis],b.min[axis])>1e-8)))continue;
    return host.root.matrixWorld.clone().multiply(matrix(offset,q));
   }
   throw new Error(id+' does not fit its container');
  }
  const parent=this.world.props[layout.on];
  if(parent&&!parent.physical.roles.includes('support'))throw new Error(layout.on+' is not a support');
  const box=parent?.localBounds??this.surfaces.static.find(s=>s.name===layout.on)?.box;
  if(!box)throw new Error('Missing support '+layout.on);
  const p=box.getCenter(new Vector3()),[dx,dz]=layout.offset??[0,0];
  p.x+=dx;p.z+=dz;p.y=box.max.y-fit.min.y;
  // The footprint, including its rotated edges, must fit on the support.
  for(const axis of ['x','z'])if(p[axis]+fit.min[axis]<box.min[axis]-1e-6||p[axis]+fit.max[axis]>box.max[axis]+1e-6)throw new Error(id+' extends outside its support');
  const frame=matrix(p,q);
  return parent?frame.premultiply(parent.root.matrixWorld):frame;
 }
 attachRest(id,layout) {
  const host=layout.inside??layout.fitted?.host??layout.on;
  const parent=this.world.props[host]?.root,root=this.world.props[id].root;
  const h=layout.inside?{inside:host}:layout.fitted?{fitted:layout.fitted}:{on:host};
  root.updateWorldMatrix(true,false);
  if(parent){
   h.host=host;
   h.offset=parent.matrixWorld.clone().invert().multiply(root.matrixWorld);
  }else h.frame=root.matrixWorld.clone();
  this.setHolder(id,h);
 }
 occupied(actor,side) {
  return [...this.holders.values()].some(h=>h.actor===actor&&h.side===side);
 }
 bind(id,actor,side,grip) {
  const hand=this.world.actors[actor].arms[side].hand,root=this.world.props[id].root;
  hand.updateWorldMatrix(true,false);root.updateWorldMatrix(true,false);
  this.setHolder(id,{actor,side,grip,offset:hand.matrixWorld.clone().invert().multiply(root.matrixWorld)});
 }
 follow() {
  const placed=new Set(),pending=new Set();
  const apply=id=>{
   if(placed.has(id))return;
   if(pending.has(id))throw new Error('Cyclic holder chain');
   pending.add(id);
   const h=this.holders.get(id);
   if(h.host)apply(h.host);
   const host=h.actor?this.world.actors[h.actor].arms[h.side].hand:this.world.props[h.host]?.root;
   if(host){
    host.updateWorldMatrix(true,false);
    moveTo(this.world.props[id].root,host.matrixWorld.clone().multiply(h.offset));
   }else if(h.frame)moveTo(this.world.props[id].root,h.frame);
   pending.delete(id);placed.add(id);
  };
  for(const id of this.holders.keys())apply(id);
 }
 span(duration,draw,sounds=[],moving=null,knots=[]) {
  if(!this.actorNodes[moving])throw new Error('A motion needs the actor who moves');
  const restore=snapshot(this.actorNodes[moving]);
  let phaseAt=u=>u;
  {
   const subdivisions=Math.max(2,Math.ceil(duration*120)),times=[0];
   const phases=[...new Set([...Array.from({length:subdivisions+1},(_,i)=>i/subdivisions),...knots])].sort((a,b)=>a-b);
   const count=phases.length-1;
   const actor=this.world.actors[moving];
   const tips=Object.values(actor.arms).flatMap(arm=>[arm.hand,arm.elbow]);
   const joints=Object.values(actor.arms).flatMap(arm=>[arm.shoulder,arm.elbow,arm.wrist]);
   const positions=()=>tips.map(tip=>tip.getWorldPosition(new Vector3()));
   let previous=positions(),rotations=joints.map(j=>j.quaternion.clone());
   for(let i=1;i<=count;i++){
    restore();draw(phases[i]);
    const next=positions();
    let dt=duration*(phases[i]-phases[i-1]);
    for(let j=0;j<tips.length;j++)dt=Math.max(dt,previous[j].distanceTo(next[j])/1.65);
    for(let j=0;j<joints.length;j++)dt=Math.max(dt,rotations[j].angleTo(joints[j].quaternion)/9.8);
    times.push(times[i-1]+dt);
    previous=next;rotations=joints.map(j=>j.quaternion.clone());
   }
   for(const cue of sounds){
    const phase=Math.min(1,Math.max(0,(cue.t-this.elapsed)/duration));
    const i=Math.max(1,phases.findIndex(p=>p>=phase));
    const mix=(phase-phases[i-1])/(phases[i]-phases[i-1]);
    cue.t=this.elapsed+times[i-1]+(times[i]-times[i-1])*mix;
   }
   duration=times[count];
   const trajectory=draw;
   phaseAt=u=>{
    const time=u*duration;
    let lo=0,hi=count;
    while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]>time)hi=mid;else lo=mid;}
    return phases[lo]+(phases[hi]-phases[lo])*(time-times[lo])/(times[hi]-times[lo]);
   };
   draw=u=>trajectory(phaseAt(u));
   restore();
  }
  const span={actor:moving,start:this.elapsed,end:this.elapsed+duration,restore,draw,sounds,phaseAt};
  this.spans.push(span);
  draw(1);span.final=snapshot(this.actorNodes[moving]);this.follow();this.elapsed+=duration;
  return span;
 }
 grip(actor,side,id,grip,frame,weight,clearance) {
  const g=this.world.props[id].physical.grips?.[grip];
  if (!g) throw new Error('Missing grip '+id+'.'+grip);
  return reachGrasp(this.world.actors[actor],side,vec(g.thumb).applyMatrix4(frame),
   vec(g.finger).applyMatrix4(frame),vec(g.forward).transformDirection(frame),weight,clearance);
 }
 acquire(actor,side,id,grip) {
  if (this.occupied(actor,side)) return false;
  const root=this.world.props[id].root;root.updateWorldMatrix(true,false);
  const target=root.matrixWorld.clone();
  const hand=this.world.actors[actor].arms[side].hand;
  const distance=hand.getWorldPosition(new Vector3()).distanceTo(position(target));
  const person=this.world.actors[actor],arm=person.arms[side];
  const soles=['L','R'].map(s=>soleWorld(person,s));
  const joints=[person.hips,person.torso,arm.shoulder,arm.elbow,arm.wrist,arm.thumb,...arm.fingers];
  const pose=node=>[node.position.clone(),node.quaternion.clone()];
  const rest=joints.map(pose);
  const clearance=reachSpace(this.world,person,side,id,true);
  const contact=this.grip(actor,side,id,grip,target,1,clearance);
  if (!contact.closed) throw new Error(actor+' cannot grasp '+id+' with '+side+' ('+grip+', pad error '+contact.error+')');
  const end=joints.map(pose);
  const inward=vec(this.world.props[id].physical.grips[grip].forward).transformDirection(target);
  const entry=hand.getWorldPosition(new Vector3()).addScaledVector(inward,-.055);
  const orientation=hand.getWorldQuaternion(new Quaternion());
  solveArm(person,side,entry,1,orientation);
  fitHandContacts(person,side,()=>[...entry.clone().sub(hand.getWorldPosition(new Vector3())).toArray(),...clearance()]);
  const ready=joints.map(pose);
  // Weight shift leads the reach. The elbow follows the shoulder, then
  // the wrist lines up the palm before the fingers finish closing.
  const timings=[[0,.78],[0,.84],[.03,.86],[.09,.92],[.16,.96],...Array(joints.length-5).fill([.53,1])];
  let duration=.35+distance/.65;
  joints.forEach((node,i)=>{
   const [start,finish]=timings[i];
   duration=Math.max(duration,1.5*rest[i][1].angleTo(end[i][1])/(10*(finish-start)));
   node.position.copy(rest[i][0]);node.quaternion.copy(rest[i][1]);
  });
  const plant=()=>['L','R'].forEach((side,i)=>solveLeg(person,side,soles[i],1,true));
  plant();
  let frames=[rest];
  const steps=Math.max(2,Math.ceil(duration*24));
  for(let step=1;step<=steps;step++){
   const u=step/steps;
   joints.forEach((node,i)=>{
    const [start,finish]=timings[i];
    const closing=u>.72, from=closing?ready[i]:rest[i],to=closing?end[i]:ready[i];
    const t=closing?smooth((u-.72)/.28):smooth(Math.max(0,Math.min(1,(u/.72-start)/(finish-start))));
    node.position.lerpVectors(from[0],to[0],t);
    node.quaternion.slerpQuaternions(from[1],to[1],t);
   });
   if(step<steps&&clearance().some(depth=>depth>.0002)){
    fitHandContacts(person,side,clearance);
   }
   frames.push(joints.map(pose));
  }
  frames=routeReach(frames,joints,clearance,person,side,goal=>solveArm(person,side,goal,1));
  const segments=frames.length-1;
  joints.forEach((node,i)=>{node.position.copy(rest[i][0]);node.quaternion.copy(rest[i][1]);});
  this.span(duration,u=>{
   const f=u*segments,index=Math.min(segments-1,Math.floor(f));
   joints.forEach((node,i)=>{
    const first=frames[index][i],next=frames[index+1][i];
    node.position.lerpVectors(first[0],next[0],f-index);
    node.quaternion.slerpQuaternions(first[1],next[1],f-index);
   });
   plant();
  },[],actor,frames.map((_,i)=>i/segments));
  this.bind(id,actor,side,grip);
  this.events.push({time:this.elapsed,item:id,actor,side,action:'grasp'});
  return true;
 }
 carry(id,p,q,followTarget=null) {
  const h=this.holders.get(id),root=this.world.props[id].root;
  root.updateWorldMatrix(true,false);
  const from=root.matrixWorld.clone(),a=position(from),r=rotation(from);
  const duration=Math.max(.35,a.distanceTo(p)/.43,r.angleTo(q)/2);
  const actor=this.world.actors[h.actor],arm=actor.arms[h.side];
  const freeSide=h.side==='R'?'L':'R',free=actor.arms[freeSide];
  const freeSpace=this.occupied(h.actor,freeSide)?null:reachSpace(this.world,actor,freeSide,id);
  const joints=[actor.hips,actor.torso,arm.shoulder,arm.elbow,arm.wrist];
  if(freeSpace)joints.push(free.shoulder,free.elbow,free.wrist);
  const soles=['L','R'].map(side=>soleWorld(actor,side));
  const pose=()=>joints.map(j=>[j.position.clone(),j.quaternion.clone()]);
  const frames=[{time:0,pose:pose()}];
  const count=Math.max(2,Math.ceil(duration*24));
  const handPose=()=>arm.hand.getWorldPosition(new Vector3());
  let previousHand=handPose();
  const clearance=reachSpace(this.world,actor,h.side,id);
  for(let i=1;i<=count;i++){
   const t=smooth(i/count),orientation=r.clone().slerp(q,t);
   // Continuation from the preceding grasp keeps the same elbow solution
   // while the handset turns. The torso may move the ear during the solve.
   const goal=()=>matrix(a.clone().lerp(followTarget?followTarget():p,t),orientation);
   const target=goal().multiply(h.offset.clone().invert());
   const wrist=position(target).sub(arm.hand.position.clone().applyQuaternion(rotation(target)));
   fitReach(actor,[{side:h.side,point:wrist,span:-arm.elbow.position.y-arm.wrist.position.y-.012}]);
   carryFrame(actor,h.side,goal,h.offset,clearance);
   if(freeSpace&&freeSpace().some(depth=>depth>0))fitHandContacts(actor,freeSide,freeSpace,false,false);
   const hand=handPose(),current=pose(),last=frames.at(-1);
   let dt=Math.max(duration/count,hand.distanceTo(previousHand)/1.8);
   for(let j=0;j<joints.length;j++)dt=Math.max(dt,current[j][1].angleTo(last.pose[j][1])/10);
   frames.push({time:last.time+dt,pose:current});
   previousHand=hand;
  }
  const length=frames.at(-1).time;
  const apply=(first,next,t)=>{
   joints.forEach((j,i)=>{
    j.position.lerpVectors(first[i][0],next[i][0],t);
    j.quaternion.slerpQuaternions(first[i][1],next[i][1],t);
   });
   ['L','R'].forEach((side,i)=>solveLeg(actor,side,soles[i],1,true));
  };
  apply(frames[0].pose,frames[0].pose,0);
  this.span(length,u=>{
   const time=length*u;
   let lo=0,hi=frames.length-1;
   while(hi-lo>1){const mid=(lo+hi)>>1;if(frames[mid].time>time)hi=mid;else lo=mid;}
   const first=frames[lo],next=frames[hi];
   apply(first.pose,next.pose,(time-first.time)/(next.time-first.time));
  },[],h.actor,frames.map(f=>f.time/length));
 }
 walk(actorId,to,heading,faceTarget=false,route=null) {
  const start=this.world.actors[actorId].root.position.clone();
  let path;
  try {path=route??routeWalk(this.world,actorId,start,to,this.holders);}
  catch(blocked){
   if(this.operatingGate)throw blocked;
   // Work on a candidate layout: first find a passage whose open leaf
   // actually connects this route, then let the actor operate that door.
   const doors=Object.entries(this.world.location.doors??{}).map(([id,d])=>[id,d.setOpen]);
   for(const [id,p] of Object.entries(this.world.props))if(p.physical?.passage)doors.push([id,u=>p.update({open:u},this.elapsed)]);
   const closed=doors.map(([id,set])=>({id,set,was:this.gateAt(id,this.elapsed)})).filter(d=>d.was<1);
   if(!closed.length)throw blocked;
   // Find a supported route through the open passages, then operate the
   // first closed leaf on that route. Replan from the handle after opening.
   let passage,first=Infinity;
   try{
    for(const door of closed)door.set(1);
    const openRoute=routeWalk(this.world,actorId,start,to,this.holders);
    for(const door of closed){
     door.set(door.was);
     const space=walkSpace(this.world,actorId,start,to,this.holders);
     let origin=start,dist=0;
     for(const point of openRoute){
      if(!space.clear(origin,point)){
       // Two leaves may cut the same straight segment. Locate its first
       // blocked prefix, rather than relying on door declaration order.
       let lo=0,hi=1;
       for(let i=0;i<16;i++){
        const mid=(lo+hi)/2;
        if(space.clear(origin,origin.clone().lerp(point,mid)))lo=mid;else hi=mid;
       }
       dist+=origin.distanceTo(point)*hi;
       if(dist<first){first=dist;passage=door;}
       break;
      }
      dist+=origin.distanceTo(point);origin=point;
     }
     door.set(1);
    }
   }finally{for(const door of closed)door.set(door.was);}
   if(!passage)throw blocked;
   this.moveGate({action:'open',actor:actorId,item:passage.id});
   return this.walk(actorId,to,heading,faceTarget);
  }
  for(const [i,p] of path.entries()){
   const from=this.world.actors[actorId].root.position;
   const ry=heading!==undefined&&(i===path.length-1||(faceTarget&&p.distanceTo(to)<.65))?heading:Math.atan2(p.x-from.x,p.z-from.z);
   this.walkSegment(actorId,p,ry);
  }
 }
 walkSegment(actorId,to,heading) {
  const actor=this.world.actors[actorId],root=actor.root,from=root.position.clone();
  const dist=Math.hypot(to.x-from.x,to.z-from.z);
  const start=root.quaternion.clone(),end=yaw(heading);
  const count=Math.max(2,Math.ceil(dist/.32));
  const feet=['L','R'].map(side=>soleWorld(actor,side).sub(from));
  const swinging=['L','R'].filter(side=>!this.occupied(actorId,side)).map(side=>{
   const arm=actor.arms[side];
   return {side,shoulder:arm.shoulder,rest:arm.shoulder.quaternion.clone()};
  });
  const swingAngle=Math.min(.18,dist/count*.5);
  const duration=Math.max(.3,dist/1.2,start.angleTo(end)/3);
  const sounds=Array.from({length:count},(_,i)=>{
   // Invert smoothstep so the cue coincides with the swing foot landing.
   const fraction=.5-Math.sin(Math.asin(1-2*(i+1)/count)/3);
   return {t:this.elapsed+duration*fraction,sound:'footstep',at:actorId,gain:.6};
  });
  return this.span(duration,u=>{
   if(u===0)return;
   const t=smooth(u);
   root.position.lerpVectors(from,to,t);root.quaternion.copy(start).slerp(end,t);
   for(const {side,shoulder,rest} of swinging){
    const swing=Math.sin(Math.PI*count*t)*(side==='L'?1:-1)*swingAngle;
    shoulder.quaternion.copy(rest).multiply(new Quaternion().setFromAxisAngle(vec([1,0,0]),swing));
   }
   const phase=t*count,index=Math.min(count-1,Math.floor(phase)),f=phase-index;
   const targets={};
   for(const [i,side] of ['L','R'].entries()){
    const anchor=k=>{
     if(k<=0)return from.clone().add(feet[i]);
     const v=Math.min(1,k/count),heading=start.clone().slerp(end,v);
     const lateral=actor.legs[side].thigh.position.x;
     const foot=from.clone().lerp(to,v).add(vec([lateral,0,RIG.soleZ]).applyQuaternion(heading));
     foot.y=this.surfaces.heightAt(foot.x,foot.z,from.y+.16).y;
     return foot;
    };
    const swing=index%2===i;
    const planted=swing?(index<=1?0:index-.5):(index===0?0:index===count-1?count:index+.5);
    const foot=anchor(planted);
    if(swing){
     foot.lerp(anchor(index>=count-2?count:index+1.5),smooth(f));
     foot.y+=.065*Math.sin(Math.PI*f)**2;
    }
    const local=root.worldToLocal(foot.clone()),leg=actor.legs[side];
    const horizontal=Math.hypot(local.x-leg.thigh.position.x,local.z-leg.thigh.position.z);
    const legLength=RIG.thigh+Math.hypot(RIG.shin,RIG.soleZ)-.001;
    actor.hips.position.y=Math.min(actor.hips.position.y,local.y-leg.thigh.position.y+Math.sqrt(Math.max(0,legLength**2-horizontal**2)));
    targets[side]=foot;
   }
   for(const side of ['L','R'])solveLeg(actor,side,targets[side],1,true);
  },sounds,actorId);
 }
 approach(actorId,p,direction,distance,side,arrive=null) {
  const forward=direction.clone();forward.y=0;
  if(forward.lengthSq()<1e-8){
   forward.subVectors(this.world.actors[actorId].root.position,p);forward.y=0;
   if(forward.lengthSq()<1e-8)forward.set(0,0,1);
  }
  forward.normalize();
  if(this.seated.has(actorId))return arrive?.();
  const actor=this.world.actors[actorId],space=walkSpace(this.world,actorId,actor.root.position,actor.root.position,this.holders);
  const shoulder=actor.arms[side].shoulder.position.x;
  const start=this.elapsed,spanCount=this.spans.length,eventCount=this.events.length,logs=[this.holderLog.length,this.stateLog.length];
  const restore=snapshot(this.nodes,this.holders);
  const gates=new Map([...this.gateSpans].map(([id,spans])=>[id,spans.slice()]));
  let failure;
  const candidates=[];
  for(const extra of [0,.08,.16,.24])for(const angle of [0,.35,-.35,.7,-.7,1.05,-1.05]){
   const dir=forward.clone().applyAxisAngle(vec([0,1,0]),angle),heading=Math.atan2(-dir.x,-dir.z);
   const stop=p.clone().addScaledVector(dir,distance+extra);
   stop.addScaledVector(vec([1,0,0]).applyQuaternion(yaw(heading)),-shoulder);
   stop.y=actor.root.position.y;
   if(!space.clear(stop,stop))continue;
   const cost=stop.distanceTo(actor.root.position)/1.2+actor.root.quaternion.angleTo(yaw(heading))/3+extra/.65;
   candidates.push({stop,heading,cost});
  }
  while(candidates.length){
   candidates.sort((a,b)=>a.cost-b.cost);
   const candidate=candidates.shift(),{stop,heading}=candidate;
   if(!candidate.measured){
    candidate.measured=true;
    try{
     candidate.path=routeWalk(this.world,actorId,actor.root.position,stop,this.holders);
     let from=actor.root.position,travel=0;
     for(const point of candidate.path){travel+=Math.max(.3,point.distanceTo(from)/1.2);from=point;}
     candidate.cost+=travel-stop.distanceTo(actor.root.position)/1.2;
    }catch(error){
     if(!error.message.startsWith('No supported walking route'))throw error;
     candidate.cost+=1; // The door has to be operated before this approach.
    }
    candidates.push(candidate);continue;
   }
   try{
    this.walk(actorId,stop,heading,true,candidate.path);
    return arrive?.();
   }catch(error){
    failure=error;
    this.spans.length=spanCount;this.events.length=eventCount;this.elapsed=start;
    this.holderLog.length=logs[0];this.stateLog.length=logs[1];
    for(const id of this.gateSpans.keys()){
     this.gateSpans.set(id,gates.get(id)?.slice()??[]);
     const value=this.gateAt(id,start),door=this.world.location.doors?.[id];
     if(door)door.setOpen(value);
     else this.world.props[id].update({open:value},start);
    }
    restore();this.world.scene.updateMatrixWorld(true);
   }
  }
  if(failure)throw failure;
  throw new Error('No supported approach to the target for '+actorId);
 }
 takeOut({actor,side,item}) {
  if (this.occupied(actor,side)) return;
  const host=this.holders.get(item)?.inside,container=this.world.props[host];
  if (!container) throw new Error('Take-out needs a contained item');
  const root=this.world.props[item].root;
  const opening=container.physical.interior;
  if(opening.gate&&this.gateAt(this.holders.get(item).inside,this.elapsed)<1)this.moveGate({action:'open',actor,side,item:this.holders.get(item).inside});
  const dir=vec(opening.normal).transformDirection(container.root.matrixWorld);
  const mouth=at(container.root,opening.opening);
  const grips=this.world.props[item].physical.grips;
  const closest=Object.keys(grips).sort((a,b)=>at(root,grips[a].thumb).distanceToSquared(mouth)-at(root,grips[b].thumb).distanceToSquared(mouth))[0];
  if (!this.approach(actor,mouth,dir,.32,side,()=>this.acquire(actor,side,item,closest))) return;
  const sound=container.sounds?.withdraw;
  if(sound)this.spans.at(-1).sounds.push({sound,t:this.elapsed,at:host,gain:.6});
  const extent=new Box3().setFromObject(root,true).getSize(new Vector3()).length();
  this.carry(item,root.position.clone().addScaledVector(dir,extent+.035),root.quaternion.clone());
 }
 gateAt(id,t) {
  const segments=this.gateSpans.get(id)??[];
  const s=segments.findLast(s=>t>=s.start);
  if(!s)return 0;
  const u=s.progress(s.phaseAt(Math.min(1,(t-s.start)/(s.end-s.start))));
  return s.from+(s.to-s.from)*u;
 }
 // Plan leaf travel in leaf-local space. Expand each stationary body capsule
 // by the maximum displacement to the next pose of the moving leaf.
 gateCanMove(leaf,set,from,to,operator,side,includeOperator=true) {
  const box=new Box3();
  leaf.updateWorldMatrix(true,true);
  const inverse=leaf.matrixWorld.clone().invert();
  leaf.traverse(mesh=>{
   if(!mesh.isMesh||mesh.userData.outline)return;
   if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();
   box.union(mesh.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(mesh.matrixWorld)));
  });
  // Forearms end at the wrist; a hand is its own mesh, so a closure may pass
  // close over the hand that holds its item without touching it.
  const people=Object.entries(this.world.actors).filter(([id])=>includeOperator||id!==operator);
  const bones=people.flatMap(([id,actor])=>limbCapsules(actor)
   .filter(b=>id!==operator||!b.arm||b.side!==side)
   .map(b=>b.name.startsWith('forearm')?{...b,b:actor.arms[b.side].wrist.getWorldPosition(new Vector3())}:b));
  const hands=people.flatMap(([id,actor])=>['L','R'].filter(s=>id!==operator||s!==side).map(s=>{
   const points=[];
   actor.arms[s].hand.traverse(mesh=>{
    if(!mesh.isMesh||mesh.userData.outline)return;
    mesh.updateWorldMatrix(true,false);
    const p=mesh.geometry.attributes.position;
    for(let i=0;i<p.count;i++)points.push(new Vector3().fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld));
   });
   return points;
  }));
  const props=[];
  for(const p of Object.values(this.world.props)){
   if(p.physical?.passage?.leaf===leaf||p.physical?.interior?.gate===leaf)continue;
   for(const part of p.physical.solid){
    if(!part.geometry?.boundingBox)continue;
    props.push(worldBox(part.geometry.boundingBox,partMatrix(part)));
   }
  }
  const initial=leaf.matrixWorld.clone();
  try{
   set(to);leaf.updateWorldMatrix(true,false);
   const length=box.getSize(new Vector3()).length()+box.getCenter(new Vector3()).length();
   const travel=position(initial).distanceTo(position(leaf.matrixWorld))+
    length*rotation(initial).angleTo(rotation(leaf.matrixWorld));
   const steps=Math.max(1,Math.ceil(travel/.025));
   for(let i=0;i<steps;i++){
    set(from+(to-from)*(i+.5)/steps);leaf.updateWorldMatrix(true,false);
    const solid={matrix:leaf.matrixWorld,inverse:leaf.matrixWorld.clone().invert(),box};
    const swept=worldBox(box,leaf.matrixWorld);
    swept.halfSize.addScalar(travel/(2*steps));
    if(props.some(solid=>swept.intersectsOBB(solid)))return false;
    if(bones.some(b=>capsuleBoxDepth(b.a,b.b,b.radius+travel/(2*steps),solid)>0))return false;
    if(hands.some(points=>points.some(point=>swept.containsPoint(point))))return false;
   }
   return true;
  }finally{set(from);leaf.updateWorldMatrix(true,true);}
 }
 moveGate({action,actor,side='R',item}) {
  if(this.occupied(actor,side))throw new Error('Operating a closure needs a free hand');
  const prop=this.world.props[item],builtIn=this.world.location.doors?.[item];
  const gate=prop?.physical?.passage??builtIn;
  const leaf=gate?.leaf??prop?.physical?.interior?.gate;
  if(!leaf)throw new Error(item+' has no moving closure');
  const start=this.elapsed,from=this.gateAt(item,start),to=action==='open'?1:0;
  if(from===to)return;
  const a=this.world.actors[actor],arm=a.arms[side];
  const set=value=>builtIn?builtIn.setOpen(value):prop.update({open:value},this.elapsed);
  const localSocket=prop?.sockets?.knob??prop?.sockets?.button??prop?.sockets?.latch??prop?.sockets?.lidEdge;
  const contact=localSocket?at(prop.root,localSocket):new Box3().setFromObject(leaf,true).getCenter(new Vector3());
  const local=leaf.worldToLocal(contact.clone());
  const target=()=>prop?.sockets?.button?at(prop.root,prop.sockets.button):leaf.localToWorld(local.clone());
  const direction=a.root.position.clone().sub(contact);direction.y=0;
  if(direction.lengthSq()<.001)direction.set(0,0,1);
  if(!this.gateCanMove(leaf,set,from,to,actor,side,false))throw new Error('Closure travel is occupied: '+item);
  this.operatingGate=true;
  const own=this.holders.get(item)?.actor===actor;
  try{
   (own?(d,f)=>f():(d,f)=>this.approach(actor,contact,direction,.35,side,f))(null,()=>{
    const soles=[soleWorld(a,'L'),soleWorld(a,'R')];
    const reach=weight=>{
     const point=target();
     fitReach(a,[{side,point}],weight);solveArm(a,side,point,weight);
     solveLeg(a,'L',soles[0],1,true);solveLeg(a,'R',soles[1],1,true);
     return arm.hand.getWorldPosition(new Vector3()).distanceTo(point);
    };
    this.span(.55,u=>reach(smooth(u)),[],actor);
    if(reach(1)>.018)throw new Error('Closure handle outside reach');
    if(!this.gateCanMove(leaf,set,from,to,actor,side))throw new Error('Closure travel is occupied: '+item);
    const rest=snapshot(this.nodes,this.holders);
    let release=1;
    if(gate?.hinge&&!prop?.sockets?.button){
     // The hand accelerates the hinged leaf. When the handle moves out of
     // reach, the free leaf coasts to its stop under hinge friction.
     for(let i=1;i<=32;i++){
      rest();set(from+(to-from)*i/32);
      if(reach(1)>.014){release=(i-1)/32;break;}
     }
     rest();set(from);
     if(release<=0)throw new Error('No room to push the closure');
    }
    const progress=release===1?smooth:u=>u<=release?u*u/release:1-(1-u)**2/(1-release);
    const motion=this.span(.9,u=>{
     const position=progress(u);
     // Keep the last driven hand pose after it releases the handle.
     set(from+(to-from)*Math.min(position,release));reach(1);
     set(from+(to-from)*position);
    },[],actor);
    const cue=prop?.sounds?.[action];
    if(cue)motion.sounds.push({t:motion.start,sound:cue,at:item,gain:.6});
    const s={start:motion.start,end:motion.end,phaseAt:motion.phaseAt,progress,release,from,to};
    if(!this.gateSpans.has(item))this.gateSpans.set(item,[]);
    this.gateSpans.get(item).push(s);
    this.events.push({time:this.elapsed,item,action});
   });
  }finally{this.operatingGate=false;}
 }
 take({actor,side,item}) {
  if(this.occupied(actor,side))return;
  const h=this.holders.get(item);
  if(!h||h.actor||h.inside)throw new Error('Take needs a resting or fitted item');
  const root=this.world.props[item].root,a=this.world.actors[actor],p=position(root.matrixWorld);
  if(h.fitted){
   const mount=this.world.props[h.host].mounts[h.fitted.slot];
   if(mount.coveredBy&&[...this.holders.values()].some(other=>other.host===h.host&&other.fitted?.slot===mount.coveredBy))throw new Error('Housing cover is still attached');
  }
  const dir=a.root.position.clone().sub(p);dir.y=0;dir.normalize();
  this.approach(actor,p,dir,.32,side);
  const names=Object.keys(this.world.props[item].physical.grips??{});
  if(!names.length)throw new Error(item+' is not carryable');
  this.acquire(actor,side,item,names[0]);
 }
 deposit({actor,item,on,inside}) {
  const h=this.holders.get(item);
  if(!h||h.actor!==actor)throw new Error('Putting down needs an item in the acting hand');
  const layout=inside?{inside}:{on};
  for(let parent=inside??on;parent;parent=this.holders.get(parent)?.host){
   if(parent===item)throw new Error('A container cannot hold itself');
  }
  const host=this.world.props[inside],opening=host?.physical.interior;
  if(opening?.gate&&this.gateAt(inside,this.elapsed)<1)throw new Error('Open the container before insertion');
  const actorRoot=this.world.actors[actor].root;
  if(on){
   const support=this.world.props[on],box=support?.localBounds??this.surfaces.static.find(s=>s.name===on)?.box;
   if(!box)throw new Error('Missing support '+on);
   const from=support?support.root.worldToLocal(actorRoot.position.clone()):actorRoot.position;
   const center=box.getCenter(new Vector3()),shape=this.world.props[item].localBounds;
   const x=Math.max(box.min.x-shape.min.x,Math.min(box.max.x-shape.max.x,from.x));
   const z=Math.max(box.min.z-shape.min.z,Math.min(box.max.z-shape.max.z,from.z));
   layout.offset=[x-center.x,z-center.z];
  }
  const frame=this.restFrame(item,layout),p=position(frame),q=rotation(frame);
  const dir=opening?vec(opening.normal).transformDirection(host.root.matrixWorld):new Vector3(0,1,0);
  const approach=dir.clone();approach.y=0;
  if(approach.lengthSq()<.001){approach.subVectors(actorRoot.position,p);approach.y=0;}
  this.approach(actor,p,approach,.32,h.side,()=>{
   const clearance=this.world.props[item].localBounds.getSize(new Vector3()).length();
   this.carry(item,p.clone().addScaledVector(dir,clearance),q);
   this.carry(item,p,q);
   const root=this.world.props[item].root;
   if(root.position.distanceTo(p)>.003||root.quaternion.angleTo(q)>.05)throw new Error('The hand cannot reach the requested holder');
   this.attachRest(item,layout);
   this.events.push({time:this.elapsed,item,action:inside?'putIn':'putDown'});
  });
 }
 handOver({actor,to,side,item}) {
  const h=this.holders.get(item);
  if (h?.actor!==actor||this.occupied(to,side)) return;
  const giver=this.world.actors[actor],receiver=this.world.actors[to],root=this.world.props[item].root;
  const dir=receiver.root.position.clone().sub(giver.root.position);dir.y=0;
  const between=dir.length();dir.normalize();
  const free=Object.keys(this.world.props[item].physical.grips).find(g=>g!==h.grip);
  // The receiver's fingers come in along the free grip. When they run up or
  // down the item (a flask held upright) the turn about the vertical is open:
  // try it an eighth of a turn at a time.
  const g=this.world.props[item].physical.grips[free],approach=vec(g.forward).negate();
  const level=Math.hypot(approach.x,approach.z)>=.5;
  const span=g.thumb&&g.finger?vec(g.finger).sub(vec(g.thumb)):vec(g.axis??[1,0,0]);
  const base=Math.atan2(dir.x,dir.z)-(level?Math.atan2(approach.x,approach.z):Math.atan2(span.x,span.z)-Math.PI/2);
  const headings=level?[base]:[0,1,-1,2,-2,3,-3,4].map(k=>base+k*Math.PI/4);
  const shoulder=giver.arms[h.side].shoulder.getWorldPosition(new Vector3()).y;
  // Standing people turn to each other and the receiver steps into reach.
  // People in a row of seats cannot: the item passes in front of them,
  // ahead of both chests (chest height first: seated arms meet there most
  // easily), at the first distance and height where both
  // arms reach it without touching each other.
  const seatedPair=this.seated.has(actor)||this.seated.has(to);
  const ahead=vec([0,0,1]).applyQuaternion(giver.root.quaternion);ahead.y=0;ahead.normalize();
  const across=1-Math.abs(ahead.dot(dir));
  const offers=seatedPair?[[.4,.45],[.3,.4],[.38,.34],[.38,.26],[.3,.22],[.46,.3],[.46,.22],[.54,.3]]:[[0,.22]];
  let failure;
  for(const [forward,drop] of offers)for(const offerHeading of headings){
   const rewind=this.checkpoint();
   try{
    const offer=giver.root.position.clone().addScaledVector(dir,Math.min(.31,between/2)).addScaledVector(ahead,forward*across);
    offer.y=shoulder-drop;
    this.carry(item,offer,yaw(offerHeading));
    this.approach(to,root.position.clone(),dir,.36,side,()=>this.acquire(to,side,item,free));
    return;
   }catch(error){
    failure=error;rewind();
   }
  }
  throw failure;
 }
 // Everything a trial motion may change, to be undone if it fails.
 checkpoint() {
  const elapsed=this.elapsed,spans=this.spans.length,events=this.events.length;
  const logs=[this.holderLog.length,this.stateLog.length],pose=snapshot(this.nodes,this.holders);
  const gates=new Map([...this.gateSpans].map(([id,list])=>[id,list.slice()]));
  return ()=>{
   this.elapsed=elapsed;this.spans.length=spans;this.events.length=events;
   this.holderLog.length=logs[0];this.stateLog.length=logs[1];
   this.gateSpans=new Map([...gates].map(([id,list])=>[id,list.slice()]));
   pose();this.world.scene.updateMatrixWorld(true);
  };
 }
 // A fingertip presses a point of an item: a screen, a button, a switch. The
 // hand comes in over the point, the fingertip touches it, a device state
 // may change at that moment, and the hand returns to where it was.
 press({actor,item,at:name,side,then,over=0}) {
  const prop=this.world.props[item];
  if(!prop?.sockets?.[name])throw new Error(item+' has no point '+name+' to press');
  if(then)this.checkStates(item,then);
  side??=['R','L'].find(s=>!this.occupied(actor,s));
  if(!side||this.occupied(actor,side))throw new Error('Pressing needs a free hand');
  const point=()=>at(prop.root,prop.sockets[name]);
  const normal=()=>vec(prop.pressNormals?.[name]??[0,1,0]).transformDirection(prop.root.matrixWorld);
  const person=this.world.actors[actor];
  const direction=person.root.position.clone().sub(point());direction.y=0;
  if(direction.lengthSq()<.001)direction.set(0,0,1);
  const touch=()=>this.touch(actor,side,point(),normal(),item,then,over,prop.sounds?.press);
  if(this.holders.get(item)?.actor===actor)touch();
  else this.approach(actor,point(),direction,.4,side,touch);
 }
 touch(actor,side,point,normal,item,then,over,sound) {
  const person=this.world.actors[actor],arm=person.arms[side],seated=this.seated.has(actor);
  const joints=[person.hips,person.torso,arm.shoulder,arm.elbow,arm.wrist,arm.thumb,...arm.fingers];
  const pose=()=>joints.map(n=>[n.position.clone(),n.quaternion.clone()]);
  const set=f=>joints.forEach((n,i)=>{n.position.copy(f[i][0]);n.quaternion.copy(f[i][1]);});
  const soles=['L','R'].map(s=>soleWorld(person,s));
  const plant=()=>{if(!seated)['L','R'].forEach((s,i)=>solveLeg(person,s,soles[i],1,true));};
  const rest=pose();
  // The rig's fingers extend along the hand's -Y and curl towards its -Z, so
  // the palm faces -Z. The finger points into the surface at a slant, the
  // palm faces it, the fingertip touches first.
  const slant=.62;
  const shoulder=arm.shoulder.getWorldPosition(new Vector3());
  const along=point.clone().sub(shoulder);along.addScaledVector(normal,-along.dot(normal));
  if(along.lengthSq()<1e-6)along.set(0,0,1).applyQuaternion(person.root.quaternion);
  along.normalize();
  const fingers=along.clone().multiplyScalar(Math.cos(slant)).addScaledVector(normal,-Math.sin(slant)).normalize();
  const palm=normal.clone().multiplyScalar(-Math.cos(slant)).addScaledVector(along,-Math.sin(slant)).normalize();
  const y=fingers.clone().negate(),z=palm.clone().negate(),x=new Vector3().crossVectors(y,z);
  const orientation=new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z));
  const reach=goal=>{
   let target=goal.clone();
   for(let i=0;i<6;i++){
    set(rest);
    arm.fingers.forEach(f=>{f.rotation.x=.04;});arm.thumb.quaternion.copy(rest[5][1]);
    fitReach(person,[{side,point:target}],1,{seated});
    solveArm(person,side,target,1,orientation);
    plant();
    person.root.updateMatrixWorld(true);
    target.add(goal.clone().sub(fingertipWorld(person,side)));
   }
   return fingertipWorld(person,side).distanceTo(goal);
  };
  if(reach(point.clone().addScaledVector(normal,.035))>.006)throw new Error(actor+' cannot reach '+item+' to press it');
  const hover=pose();
  if(reach(point)>.004)throw new Error(actor+' cannot reach '+item+' to press it');
  const contact=pose();
  set(rest);
  const blend=(a,b)=>u=>{
   const t=smooth(u);
   joints.forEach((n,i)=>{n.position.lerpVectors(a[i][0],b[i][0],t);n.quaternion.slerpQuaternions(a[i][1],b[i][1],t);});
   plant();
  };
  const toHover=blend(rest,hover),down=blend(hover,contact);
  this.span(.45,u=>u<.8?toHover(u/.8):down((u-.8)/.2),[],actor);
  const contactTime=this.elapsed;
  if(then)this.stateLog.push({time:contactTime,item,state:then,over});
  this.span(.12,()=>set(contact),sound?[{t:contactTime,sound,at:item,gain:.5}]:[],actor);
  const up=blend(contact,hover),back=blend(hover,rest);
  this.span(.45,u=>u<.2?up(u/.2):back((u-.2)/.8),[],actor);
  this.events.push({time:contactTime,item,actor,side,action:'press'});
 }
 // A swig: the held item's mouth comes to the actor's mouth, tips up for the
 // swallow and comes back down to where the hand held it.
 drink({actor,item,tilt=.45,swallows=1}) {
  const h=this.holders.get(item),prop=this.world.props[item];
  if(h?.actor!==actor)throw new Error(actor+' does not hold '+item);
  if(!prop.sockets?.mouth)throw new Error(item+' has no mouth to drink from');
  if(prop.physical.interior?.gate&&this.gateAt(item,this.elapsed)<1)throw new Error('Open '+item+' before drinking');
  const person=this.world.actors[actor],root=prop.root;
  root.updateWorldMatrix(true,false);
  const held=root.matrixWorld.clone();
  const sign=h.side==='R'?1:-1;
  const frame=angle=>{
   const forward=vec([0,0,1]).transformDirection(person.head.matrixWorld);forward.y=0;forward.normalize();
   const across=vec([1,0,0]).transformDirection(person.root.matrixWorld).multiplyScalar(sign);
   // The item's up axis points from its body to the lips: back towards the
   // face and down by the tilt; its wide faces stay to the sides.
   const up=forward.clone().multiplyScalar(-Math.cos(angle)).addScaledVector(vec([0,1,0]),-Math.sin(angle)).normalize();
   const z=across.clone().addScaledVector(up,-across.dot(up)).normalize(),x=new Vector3().crossVectors(up,z);
   return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,up,z));
  };
  const lips=q=>{
   const mouth=actorSocket(person,'mouth');
   const forward=vec([0,0,1]).transformDirection(person.head.matrixWorld);
   return mouth.addScaledVector(forward,.006).sub(vec(prop.sockets.mouth).applyQuaternion(q));
  };
  const sip=frame(-.35),swig=frame(tilt);
  this.carry(item,lips(sip),sip,()=>lips(sip));
  for(let i=0;i<swallows;i++){
   const start=this.elapsed;
   this.carry(item,lips(swig),swig,()=>lips(swig));
   const cue=prop.sounds?.drink;
   if(cue)this.spans.at(-1).sounds.push({t:start+.1,sound:cue,at:item,gain:.6});
   if(i<swallows-1)this.carry(item,lips(sip),sip,()=>lips(sip));
  }
  this.carry(item,lips(sip),sip,()=>lips(sip));
  this.carry(item,position(held),rotation(held));
  this.events.push({time:this.elapsed,item,actor,action:'drink'});
 }
 // A change of posture from the pose library: a seated actor slumps or sits
 // up, a standing one kneels or stands. A hand that holds an item keeps its
 // arm as it is, so the item moves only with the body.
 changePose({actor,pose}) {
  const target=POSES[pose];
  if(!target)throw new Error('Unknown pose '+pose);
  const seated=this.seated.has(actor);
  if(Boolean(target.seated)!==seated)throw new Error(actor+(seated?' is seated: ':' is standing: ')+pose+' does not fit');
  const person=this.world.actors[actor],nodes=this.actorNodes[actor];
  const capture=()=>nodes.map(n=>[n.position.clone(),n.quaternion.clone()]);
  const from=capture(),root=[person.root.position.clone(),person.root.quaternion.clone()];
  const soles=['L','R'].map(side=>soleWorld(person,side));
  const keep=['L','R'].filter(side=>this.occupied(actor,side)).flatMap(side=>{
   const arm=person.arms[side];
   return [arm.shoulder,arm.elbow,arm.wrist,arm.thumb,...arm.fingers].map(n=>[n,n.quaternion.clone()]);
  });
  applyPose(person,{from:pose,to:pose,blend:1});
  person.root.position.copy(root[0]);person.root.quaternion.copy(root[1]);
  for(const [n,q] of keep)n.quaternion.copy(q);
  person.root.updateMatrixWorld(true);
  if(!seated){
   // Standing poses keep the feet where they were planted.
   ['L','R'].forEach((side,i)=>solveLeg(person,side,soles[i],1,true));
  }else for(const side of ['L','R']){
   const sole=soleWorld(person,side),floor=this.surfaces.heightAt(sole.x,sole.z,sole.y+.05).y;
   solveLeg(person,side,new Vector3(sole.x,floor,sole.z),1);
  }
  const to=capture();
  this.span(.6,u=>{
   const t=smooth(u);
   nodes.forEach((n,i)=>{n.position.lerpVectors(from[i][0],to[i][0],t);n.quaternion.slerpQuaternions(from[i][1],to[i][1],t);});
  },[],actor);
  this.events.push({time:this.elapsed,actor,action:'pose',pose});
 }
 // After a call the hand brings the handset back down to where it held it.
 lower({actor,item}) {
  const h=this.holders.get(item),frame=this.raised?.[item];
  if(h?.actor!==actor||!frame)throw new Error(actor+' has not raised '+item);
  this.carry(item,position(frame),rotation(frame));
  delete this.raised[item];
 }
 raiseToEar({actor,item}) {
  const h=this.holders.get(item);
  if (h?.actor!==actor) return;
  this.world.props[item].root.updateWorldMatrix(true,false);
  (this.raised??={})[item]=this.world.props[item].root.matrixWorld.clone();
  const a=this.world.actors[actor];
  const sign=h.side==='R'?1:-1;
  const q=a.root.quaternion.clone().multiply(new Quaternion().setFromRotationMatrix(
   new Matrix4().makeBasis(vec([0,0,sign]),vec([-sign,0,0]),vec([0,-1,0]))));
  // The contact plane includes the character's actual ear, hair and jaw.
  // Fit the earpiece and the lower part of the handset against that surface.
  const side=vec([sign,0,0]).transformDirection(a.head.matrixWorld);
  const ear=actorSocket(a,'ear'+h.side),meshes=[];
  a.head.traverse(n=>{if(n.isMesh&&!n.userData.outline)meshes.push(n);});
  const ray=new Raycaster(),front=vec(this.world.props[item].sockets.ear);
  const shell=new Box3().setFromObject(this.world.props[item].root,true);
  const diameter=shell.getSize(new Vector3()).length();
  let clearance=0;
  for(const height of [0,-diameter*.35,-diameter*.7]) {
   const origin=ear.clone().addScaledVector(side,diameter*2);
   origin.y+=height;
   ray.set(origin,side.clone().negate());ray.far=diameter*2;
   const hit=ray.intersectObjects(meshes,false)[0];
   if(hit)clearance=Math.max(clearance,diameter*2-hit.distance);
  }
  const target=()=>actorSocket(a,'ear'+h.side).addScaledVector(side,clearance).sub(front.clone().applyQuaternion(q));
  this.carry(item,target(),q,target);
 }
 applyWorld(t) {
  this.time=t;
  this.laneSpans??=Object.fromEntries(Object.keys(this.world.actors).map(id=>[id,this.spans.filter(s=>s.actor===id)]));
  const states=this.statesAt(t);
  for(const [id,prop] of Object.entries(this.world.props)){
   const state=states[id]??{};
   if(this.gateSpans.has(id))state.open=this.gateAt(id,t);
   if(Object.keys(state).length||this.stateLog.some(e=>e.item===id))prop.update?.(state,t);
  }
  for(const id of this.gateSpans.keys()){
   const fixture=this.world.location.doors?.[id];
   if(fixture)fixture.setOpen(this.gateAt(id,t));
  }
  for(const id of Object.keys(this.world.actors))this.poseActorAt(id,t);
  this.holders=this.holdersAt(t);
  this.follow();
  this.world.scene.updateMatrixWorld(true);
 }
 evaluate(t){
  this.applyWorld(t);
  return this.cameraAt(t);
 }
 cameraAt(t){
  if(this.time!==t)this.applyWorld(t);
  const shot=super.cameraAt(t,false),spec=this.shots[shot.shot];
  if(!spec.show)return shot;
  const subjects=spec.show.map(id=>this.world.props[id].root);
  for(const id of spec.show) {
   const h=this.holders.get(id);
   if(h?.actor)subjects.push(this.world.actors[h.actor].arms[h.side].fingers[0]);
  }
  return eventView(shot,subjects,this.renderables);
 }
}
