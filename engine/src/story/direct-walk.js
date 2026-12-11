import {Vector3} from 'three';
import {compileActions,WALK_BLEND_IN,WALK_BLEND_OUT,WALK_SPEED} from './actions.js';
import {Timeline} from './timeline.js';
import {walkSpace} from './walk-space.js';

export const LIVE_CAMERA=[{t:0,from:{p:[0,2,3],l:[0,0,0],fov:40}}];

// Reusable direct locomotion. Views supply a world-space direction, not joint animation.
export class DirectWalker {
 constructor(world,actorId,{speed=WALK_SPEED}={}){
  this.world=world;this.actorId=actorId;this.actor=world.actors[actorId];this.speed=speed;
  if(!this.actor)throw new Error('Unknown walking actor '+actorId);
  this.distance=0;this.time=0;this.refresh();this.update({x:0,z:0},0);
 }
 propActions(){
  return Object.fromEntries(Object.entries(this.world.props).map(([id,prop])=>{
   const attach=this.holders?.get(id)?.attach;
   return [id,[{do:'place',p:prop.root.position.toArray(),ry:prop.root.rotation.y,visible:prop.root.visible,set:prop.liveState,attach}]];
  }));
 }
 refresh(holders=this.holders){
  this.holders=holders;
  const {position,rotation}=this.actor.root;
  this.space=walkSpace(this.world,this.actorId,position,position,holders);
  this.restPose=holders?.size?'holdR':'stand';
  this.pose=this.prevPose=this.restPose;this.poseTime=this.time;
  const actions={...this.propActions(),[this.actorId]:[{do:'place',p:position.toArray(),ry:rotation.y,pose:this.restPose}]};
  const story={duration:Infinity,camera:LIVE_CAMERA,actions};
  this.timeline=new Timeline({...story,tracks:compileActions(story,this.world.location)},this.world);
 }
 update(direction,dt){
  dt=Math.max(0,Math.min(dt,.05));this.time+=dt;
  const actor=this.actor,p=actor.root.position,from=p.clone();
  const d=new Vector3(direction.x??0,0,direction.z??0);if(d.lengthSq()>1)d.normalize();
  const target=p.clone().addScaledVector(d,this.speed*dt);
  if(this.space.clear(p,target))p.copy(target);
  else{
   const x=p.clone();x.x=target.x;if(this.space.clear(p,x))p.copy(x);
   const z=p.clone();z.z=target.z;if(this.space.clear(p,z))p.copy(z);
  }
  const distance=p.distanceTo(from),moving=distance>1e-6;
  const ry=moving?Math.atan2(p.x-from.x,p.z-from.z):actor.root.rotation.y;
  this.distance+=distance;
  const pose=moving?(this.holders?.size?'holdRWalk':'walk'):this.restPose;
  if(pose!==this.pose){
   this.prevPose=this.pose;this.pose=pose;this.poseTime=this.time-dt;
  }
  const blend=Math.min(1,(this.time-this.poseTime)/(moving?WALK_BLEND_IN:WALK_BLEND_OUT));
  this.timeline.evaluateWalkFrame(this.actorId,{p,ry,pose,prevPose:this.prevPose,blend,distance:this.distance,time:this.time});
  return {moving,distance,position:p.toArray()};
 }
}
