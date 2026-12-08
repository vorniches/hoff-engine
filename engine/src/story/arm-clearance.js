import * as THREE from 'three';
import { capsuleBoxDepth, capsuleDepth } from './contacts.js';
import { solveArm } from './actors.js';

/**
 * Arms against support tops (desks, tables, counters). A pose is a set of joint angles and knows nothing
 * of the furniture, so a forearm laid "on the desk" sinks into a desk that is a few centimetres higher than
 * the pose assumed, or runs into its front edge. After the pose and the reach are solved, an arm that is
 * inside a top is moved to the nearest place where it rests on it: the hand is raised until the forearm,
 * palm and fingers clear the slab, and when raising does not help (the arm comes in under the front edge)
 * it is drawn back toward the shoulder. The palm keeps its orientation, the elbow keeps its side.
 */
export const CLEARANCE_TOLERANCE=.006;
const STEP=.0125,MAX_LIFT=.5,MAX_PULL=.5;
const FINGER=new THREE.Vector3(0,-.07,0);
// Sample spheres along the arm: forearm (elbow to wrist), palm, fingertips.
const FOREARM=[[0,.045],[.25,.045],[.5,.045],[.75,.045],[1,.045]]; // the contact check's forearm capsule
const _e=new THREE.Vector3(),_w=new THREE.Vector3(),_p=new THREE.Vector3(),_c=new THREE.Vector3();

function armSpheres(arm){
 const e=arm.elbow.getWorldPosition(_e),w=arm.wrist.getWorldPosition(_w),out=[];
 const shoulder=arm.shoulder.getWorldPosition(new THREE.Vector3());
 for(const u of [0,.25,.5,.75,1])out.push([new THREE.Vector3().lerpVectors(shoulder,e,u),.055]);
 for(const [u,r] of FOREARM)out.push([new THREE.Vector3().lerpVectors(e,w,u),r]);
 out.push([arm.hand.getWorldPosition(new THREE.Vector3()),.045]);
 out.push([arm.hand.localToWorld(FINGER.clone()),.014]);
 return out;
}

/** Deepest overlap of the arm's sample spheres with the slabs (axis-aligned boxes); <= 0 is clear. */
export function armPenetration(arm,slabs,limbs=[]){
 let worst=-Infinity;
 if(limbs.length){
  const shoulder=arm.shoulder.getWorldPosition(new THREE.Vector3()),elbow=arm.elbow.getWorldPosition(new THREE.Vector3()),hand=arm.hand.getWorldPosition(new THREE.Vector3());
  for(const limb of limbs){
   const other={a:limb.line.start,b:limb.line.end,radius:limb.radius};
   worst=Math.max(worst,capsuleDepth({a:shoulder,b:elbow,radius:.055},other),capsuleDepth({a:elbow,b:hand,radius:.045},other));
  }
 }
 for(const [p,r] of armSpheres(arm)){
  for(const limb of limbs){
   limb.line.closestPointToPoint(p,true,_c);
   worst=Math.max(worst,r+limb.radius-p.distanceTo(_c));
  }
  for(const b of slabs){
  if(b.bounds&&b.bounds.distanceToPoint(p)>r)continue;
  let depth;
  if(b.round)depth=r+b.round.radius-b.round.center.distanceTo(p);
  else if(b.matrix)depth=capsuleBoxDepth(p,p,r,b);
  else if(b.containsPoint(p))depth=r+Math.min(p.x-b.min.x,b.max.x-p.x,p.y-b.min.y,b.max.y-p.y,p.z-b.min.z,b.max.z-p.z);
  else depth=r-_c.copy(p).clamp(b.min,b.max).distanceTo(p);
  if(depth>worst)worst=depth;
  }
 }
 return worst;
}

function save(arm){return [arm.shoulder.quaternion.clone(),arm.elbow.quaternion.clone(),arm.wrist.quaternion.clone()];}
function restore(arm,[s,e,w]){arm.shoulder.quaternion.copy(s);arm.elbow.quaternion.copy(e);arm.wrist.quaternion.copy(w);arm.shoulder.updateMatrixWorld(true);}

/**
 * Move one arm out of the given slabs if it is inside one. Returns true when the arm was moved.
 * `slabs`: world-space Box3 list of the tops near the actor.
 */
export function clearArm(actor,side,slabs,limbs=[]){
 const arm=actor.arms[side];if(!slabs.length&&!limbs.length)return false;
 actor.root.updateMatrixWorld(true);
 const origin=arm.shoulder.getWorldPosition(new THREE.Vector3());
 slabs=slabs.filter(s=>(s.bounds??s).distanceToPoint(origin)<.8);
 if(!slabs.length&&!limbs.length)return false;
 const before=armPenetration(arm,slabs,limbs);if(before<=CLEARANCE_TOLERANCE)return false;
 const original=save(arm),hand=arm.hand.getWorldPosition(new THREE.Vector3());
 const orientation=arm.wrist.getWorldQuaternion(new THREE.Quaternion());
 const elbow=arm.elbow.getWorldPosition(new THREE.Vector3()),shoulder=arm.shoulder.getWorldPosition(new THREE.Vector3());
 // The elbow keeps the side the pose gave it: of the candidate bend directions, take the one that puts it
 // back where it was when solved for the unchanged hand.
 const sign=side==='R'?1:-1,d=actor.torso.worldToLocal(elbow.clone()).sub(arm.shoulder.position).normalize();
 let hint=null,best=Infinity;
 for(const h of [null,[d.x*sign,d.y,d.z],[-d.x*sign,-d.y,-d.z]]){
  solveArm(actor,side,hand,1,orientation,h);
  const miss=arm.elbow.getWorldPosition(_p).distanceTo(elbow);if(miss<best){best=miss;hint=h;}
 }
 // Swivel the elbow around the shoulder-to-wrist axis before moving a grip.
 // Both the target and the bend pole are expressed in the torso frame.
 const axis=actor.torso.worldToLocal(hand.clone()).sub(arm.shoulder.position).normalize();
 for(const angle of [0,.35,-.35,.7,-.7,1.05,-1.05,1.4,-1.4,1.85,-1.85,2.4,-2.4,Math.PI]){
  const pole=d.clone().negate().applyAxisAngle(axis,angle);
  solveArm(actor,side,hand,1,orientation,[pole.x*sign,pole.y,pole.z]);
  if(arm.hand.getWorldPosition(_p).distanceTo(hand)>.012)continue;
  if(armPenetration(arm,slabs,limbs)<=CLEARANCE_TOLERANCE)return true;
 }
 const tryAt=target=>{solveArm(actor,side,target,1,orientation,hint);return armPenetration(arm,slabs,limbs);};
 const target=new THREE.Vector3();let bestPen=before,bestTarget=null;
 const consider=t=>{const pen=tryAt(t);if(pen<bestPen-1e-4){bestPen=pen;bestTarget=t.clone();}return pen<=CLEARANCE_TOLERANCE;};
 // Up first: a hand on a desk rests on it.
 for(let dy=STEP;dy<=MAX_LIFT+1e-9;dy+=STEP)if(consider(target.copy(hand).setY(hand.y+dy)))return true;
 // Then back toward the shoulder, level: an arm coming in under the front edge stays in front of it.
 const back=new THREE.Vector3(shoulder.x-hand.x,0,shoulder.z-hand.z);
 if(back.lengthSq()>1e-8){back.normalize();for(let s=STEP;s<=MAX_PULL+1e-9;s+=STEP)if(consider(target.copy(hand).addScaledVector(back,s)))return true;}
 // An arm beside a table can clear its edge sideways as well as backwards.
 const outward=new THREE.Vector3(sign,0,0).applyQuaternion(actor.root.quaternion);
 for(let d=STEP;d<=MAX_PULL;d+=STEP)if(consider(target.copy(hand).addScaledVector(outward,d)))return true;
 if(bestTarget){tryAt(bestTarget);return true;}
 restore(arm,original);return false;
}
