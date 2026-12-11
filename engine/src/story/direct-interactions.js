import {Vector3} from 'three';
import {createTimeline} from './build.js';
import {LIVE_CAMERA} from './direct-walk.js';
import {MOUTH_GESTURE_DURATION} from './mouth-gesture.js';
import {walkSpace} from './walk-space.js';


// Drive existing story actions from a live scene. Targets describe affordances;
// the caller supplies input and renders the world.
export class DirectInteractions {
 constructor(world, actorId, walker, targets) {
  Object.assign(this, {world, actorId, walker, targets});
  this.actor = world.actors[actorId];
 }

 nearby() {
  const position = this.actor.root.position;
  return this.targets
   .filter(()=>!this.held)
   .filter(target => !this.seat || target.kind === 'type' && target.seat === this.seat)
   .map(target => ({target, distance: Math.hypot(position.x-target.at[0], position.z-target.at[1])}))
   .filter(({target,distance}) => distance <= target.range)
   .sort((a,b) => a.distance-b.distance)[0]?.target;
 }

 play(actions, duration, finish) {
  const root = this.actor.root;
  const start = this.seat ? {seat:this.seat,pose:'sit'} : {p:root.position.toArray(),ry:root.rotation.y,pose:this.walker.restPose};
  const story = {duration,camera:LIVE_CAMERA,actions:{...this.walker.propActions(),[this.actorId]:[{do:'place',...start},...actions]}};
  const timeline = createTimeline(story,this.world);
  this.clip = {duration,time:0,draw:t=>timeline.evaluate(t),finish:()=>finish?.(timeline)};
 }

 interact() {
  if(this.clip)return false;
  const target = this.nearby();
  if(!target)return false;
  if(target.kind === 'seat') {
   this.play([{do:'sit',on:target.seat}],1.1,()=>{this.seat=target.seat; this.exit=target.exit;});
  } else if(target.kind === 'type') {
   if(this.seat === target.seat) {
    this.play([{do:'type',on:target.item,dur:2.5}],2.5);
   } else {
    this.play([{do:'sit',on:target.seat},{do:'type',on:target.item,dur:2.5}],3.6,()=>{
     this.seat=target.seat; this.exit=target.exit;
    });
   }
  } else {
   const item = this.world.props[target.item];
   const p = this.actor.root.position, q = item.root.position;
   const ry = Math.atan2(q.x-p.x,q.z-p.z);
   this.play([{do:'place',p:p.toArray(),ry,pose:'stand'},
    {do:'pickUp',item:target.item,hands:'R',low:false,grip:target.grip,orient:true}],1.2,timeline=>{
    const {settle,...attach}=timeline.transformAt(target.item,1.2).attach;
    this.held = {item:target.item,actor:this.actorId,side:'R',attach};
    this.walker.refresh(new Map([[target.item,this.held]]));
   });
  }
  return true;
 }

 raise() {
  if(this.clip||!this.held)return false;
  this.play([{do:'raiseToMouth',item:this.held.item}],MOUTH_GESTURE_DURATION);
  return true;
 }

 update(direction,dt) {
  if(this.clip){
   const clip = this.clip;
   clip.time=Math.min(clip.duration,clip.time+Math.min(dt,.05));
   clip.draw(clip.time);
   if(clip.time===clip.duration){this.clip=null;clip.finish?.();}
   return;
  }
  if(this.seat){
   if(direction.lengthSq()>0){
    const p=new Vector3(...this.exit);
    const space=walkSpace(this.world,this.actorId,p,p);
    if(space.clear(p,p))this.play([{do:'stand',to:this.exit}],.8,()=>{
     this.seat=null;this.walker.refresh();
    });
   }
   return;
  }
  this.walker.update(direction,dt);
 }
}
