import { Matrix4, Quaternion, Vector3 } from 'three';
import { fitHandContacts } from './hand-constraint.js';
import { fitReach, solveArm } from './actors.js';

// Points on the inside of the thumb and distal mitten plate of the character rig.
function pads(actor, side) {
 const arm = actor.arms[side];
 const sign = side === 'R' ? 1 : -1;
 return {
  thumb: arm.thumb.localToWorld(new Vector3(sign * .012, -.040, 0)),
  finger: arm.fingers[1].localToWorld(new Vector3(-sign * .024, -.044, 0)),
 };
}

function basis(across, forward) {
 const x = across.clone().normalize();
 const z = forward.clone().addScaledVector(x, -forward.dot(x)).normalize();
 if (z.lengthSq() < .5) throw new RangeError('A grasp needs a transverse approach direction');
 return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, z.clone().cross(x), z));
}

// Solve the two finger contacts together. A root transform or an elapsed cue
// cannot establish a grip. Only both pads reaching the selected faces can.
export function reachGrasp(actor, side, thumb, finger, forward, weight = 1, clearance = () => []) {
 const arm = actor.arms[side];
 const start = arm.fingers.map(joint => joint.rotation.x);
 const opening = thumb.distanceTo(finger);
 const close = curl => {
  arm.fingers[0].rotation.x = curl;
  arm.fingers[1].rotation.x = curl;
  const points = pads(actor, side);
  return points.thumb.distanceTo(points.finger);
 };
 let lo = 0, hi = 1.6;
 for (let i = 0; i < 16; i++) {
  const mid = (lo + hi) / 2;
  if (close(mid) > opening) lo = mid;
  else hi = mid;
 }
 for (let i = 0; i < 2; i++) arm.fingers[i].rotation.x = start[i] + (hi - start[i]) * weight;
 const rest = pads(actor, side);
 const localThumb = arm.hand.worldToLocal(rest.thumb);
 const localFinger = arm.hand.worldToLocal(rest.finger);
 const localFrame = basis(localFinger.clone().sub(localThumb), new Vector3(0, -1, 0));
 const axis = finger.clone().sub(thumb).normalize();
 const desired = basis(axis, forward).multiply(localFrame.invert());
 const localMid = localThumb.add(localFinger).multiplyScalar(.5);
 const midpoint = thumb.clone().lerp(finger, .5);
 const initial = [actor.hips,actor.torso,...Object.values(actor.legs).flatMap(l=>[l.thigh,l.knee]),arm.shoulder,arm.elbow,arm.wrist,arm.thumb,...arm.fingers];
 const before = initial.map(j=>[j.position.clone(), j.quaternion.clone()]);
 let best, bestError = Infinity;
 const candidates=[];
 // Two pads constrain five degrees of freedom. Use the remaining roll to
 // keep the wrist inside its bend limit while retaining both contacts.
 for (const roll of [0,.45,-.45,.9,-.9,1.35,-1.35,1.8,-1.8,2.25,-2.25,2.7,-2.7,Math.PI]) {
  initial.forEach((j,i)=>{j.position.copy(before[i][0]);j.quaternion.copy(before[i][1]);});
  const rotation = new Quaternion().setFromAxisAngle(axis,roll).multiply(desired);
  const goal = midpoint.clone().sub(localMid.clone().applyQuaternion(rotation));
  const wrist = goal.clone().sub(arm.hand.position.clone().applyQuaternion(rotation));
  fitReach(actor,[{side,point:wrist,span:-arm.elbow.position.y-arm.wrist.position.y-.012}],weight);
  solveArm(actor,side,goal,weight,rotation);
  const points = pads(actor,side);
  const error = Math.max(points.thumb.distanceTo(thumb),points.finger.distanceTo(finger),...clearance().map(depth=>3*depth));
  const pose=initial.map(j=>[j.position.clone(),j.quaternion.clone()]);
  candidates.push({error,pose,roll});
  if (error < bestError) {
   bestError=error;
   best=pose;
  }
  if ((error<=.003&&clearance().every(depth=>depth<=.001)) || weight<1) break;
 }
 // A thin item leaves little room between the pads and its faces: refine
 // the roll around the best coarse one before giving up on it.
 if (weight===1 && !(bestError<=.003&&clearance().every(depth=>depth<=.001))) {
  const coarse=candidates.reduce((a,b)=>a.error<b.error?a:b).roll;
  for (const step of [-.3,-.2,-.1,-.05,.05,.1,.2,.3]) {
   const roll=coarse+step;
   initial.forEach((j,i)=>{j.position.copy(before[i][0]);j.quaternion.copy(before[i][1]);});
   const rotation = new Quaternion().setFromAxisAngle(axis,roll).multiply(desired);
   const goal = midpoint.clone().sub(localMid.clone().applyQuaternion(rotation));
   const wrist = goal.clone().sub(arm.hand.position.clone().applyQuaternion(rotation));
   fitReach(actor,[{side,point:wrist,span:-arm.elbow.position.y-arm.wrist.position.y-.012}],weight);
   solveArm(actor,side,goal,weight,rotation);
   const points = pads(actor,side);
   const error = Math.max(points.thumb.distanceTo(thumb),points.finger.distanceTo(finger),...clearance().map(depth=>3*depth));
   const pose=initial.map(j=>[j.position.clone(),j.quaternion.clone()]);
   candidates.push({error,pose,roll});
   if (error < bestError) {bestError=error;best=pose;}
   if (error<=.003&&clearance().every(depth=>depth<=.001)) break;
  }
 }
 initial.forEach((j,i)=>{j.position.copy(best[i][0]);j.quaternion.copy(best[i][1]);});
 // The analytic wrist solve may stop at the wrist limit. Share the
 // residual with the shoulder and elbow while retaining their joint stops.
 if (weight===1 && (bestError>.003||clearance().some(depth=>depth>.001))) {
  for(const candidate of candidates.sort((a,b)=>a.error-b.error)){
   initial.forEach((j,i)=>{j.position.copy(candidate.pose[i][0]);j.quaternion.copy(candidate.pose[i][1]);});
   fitHandContacts(actor,side,()=>{
    const p=pads(actor,side);
    return [...thumb.clone().sub(p.thumb).toArray(),...finger.clone().sub(p.finger).toArray(),...clearance().map(depth=>3*depth)];
   },true);
   const p=pads(actor,side);
   const score=Math.max(p.thumb.distanceTo(thumb),p.finger.distanceTo(finger),...clearance().map(depth=>3*depth));
   if(score<bestError){
    bestError=score;
    best=initial.map(j=>[j.position.clone(),j.quaternion.clone()]);
   }
   if(bestError<=.003&&clearance().every(depth=>depth<=.001))break;
  }
  initial.forEach((j,i)=>{j.position.copy(best[i][0]);j.quaternion.copy(best[i][1]);});
 }
 const points=pads(actor,side);
 const error=Math.max(points.thumb.distanceTo(thumb),points.finger.distanceTo(finger));
 return {...points,error,closed:error<=.003&&clearance().every(depth=>depth<=.001)};
}
