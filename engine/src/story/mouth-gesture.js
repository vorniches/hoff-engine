import { Matrix4, Quaternion, Vector3 } from 'three';
import { actorSocket, solveArm } from './actors.js';

const liftTime=.65, pauseTime=.14;
export const MOUTH_GESTURE_DURATION=2*liftTime+pauseTime;

const vec=xyz=>new Vector3(...xyz);
const smooth=u=>u*u*(3-2*u);
const matrix=(p,q)=>new Matrix4().compose(p,q,new Vector3(1,1,1));
const position=m=>new Vector3().setFromMatrixPosition(m);
const rotation=m=>new Quaternion().setFromRotationMatrix(m);

// Fit one end pose to the actor and held shape, then animate the joints while the item follows the hand.
export function createMouthGesture(person,prop,side,offset) {
 const arm=person.arms[side];
 const joints=[arm.shoulder,arm.elbow,arm.wrist];
 const pose=()=>joints.map(joint=>joint.quaternion.clone());
 const start=pose(),sign=side==='R'?1:-1;
 const mouth=actorSocket(person,'mouth');
 const headInverse=person.head.matrixWorld.clone().invert();
 const mouthLocal=mouth.clone().applyMatrix4(headInverse);
 const sockets=prop.sockets??{};
 const socket=sockets.lip??sockets.bite??sockets.mouth;
 const palmTurn=new Quaternion().setFromAxisAngle(vec([0,1,0]),sign*Math.PI);

 // Keep the elbow below the hand and let the forearm lead the lift.
 arm.shoulder.rotation.set(-.42,-.28*sign,.13*sign);
 arm.elbow.rotation.set(-2.28,arm.elbow.rotation.y,0);
 for(let i=0;i<2;i++){
  arm.hand.updateWorldMatrix(true,false);
  const hand=arm.hand.matrixWorld,handPosition=position(hand),orientation=rotation(hand);
  if(i===0){
   // Turn the palm around its long axis as the forearm rises.
   orientation.multiply(palmTurn);
   if(socket){
    const from=vec(socket).applyMatrix4(offset).applyQuaternion(orientation).normalize();
    const towardFace=vec([0,.25,-1]).transformDirection(person.head.matrixWorld);
    if(from.lengthSq()>0){
     const turn=new Quaternion().setFromUnitVectors(from,towardFace);
     const angle=turn.angleTo(new Quaternion());
     if(angle>.95)turn.slerp(new Quaternion(),1-.95/angle);
     orientation.premultiply(turn);
    }
   }
  }
  const itemToHead=headInverse.clone().multiply(matrix(handPosition,orientation)).multiply(offset);
  const bounds=prop.localBounds.clone().applyMatrix4(itemToHead);
  const contact=socket?vec(socket):prop.localBounds.clampPoint(
   mouthLocal.clone().applyMatrix4(itemToHead.clone().invert()),new Vector3());
  contact.applyMatrix4(itemToHead);
  const goal=handPosition.applyMatrix4(headInverse).add(
   new Vector3(mouthLocal.x-contact.x,mouthLocal.y-contact.y,mouthLocal.z+.035-bounds.min.z));
  solveArm(person,side,person.head.localToWorld(goal),1,orientation,[-.5,1,.28]);
 }
 const raised=pose();
 const fraction=(u,from,to)=>smooth(Math.max(0,Math.min(1,(u-from)/(to-from))));
 const timing=[[.06,.88],[0,.92],[.32,1]];
 const lift=u=>joints.forEach((joint,i)=>{
  joint.quaternion.slerpQuaternions(start[i],raised[i],fraction(u,...timing[i]));
 });
 lift(0);
 return time=>{
  const u=time<liftTime?time/liftTime:1-Math.max(0,time-liftTime-pauseTime)/liftTime;
  lift(Math.max(0,Math.min(1,u)));
 };
}
