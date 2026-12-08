import { Quaternion, Vector3 } from 'three';

const zeroRotation = new Quaternion();
const delta = .0002;
const bounded = (v, low, high) => Math.max(low, Math.min(high, v));

// A damped least-squares step over the shoulder, elbow, wrist and trunk.
// The residual is measured in world space at the actual contact points.
function stepFor(columns, residual) {
 const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
 const n=columns.length;
 const rows=columns.map((col,i)=>[
  ...columns.map((other,j)=>dot(col,other)+(i===j?.00004:0)),
  dot(col,residual),
 ]);
 for (let k=0;k<n;k++) {
  let pivot=k;
  for(let i=k+1;i<n;i++) if(Math.abs(rows[i][k])>Math.abs(rows[pivot][k]))pivot=i;
  [rows[k],rows[pivot]]=[rows[pivot],rows[k]];
  const scale=rows[k][k];
  for(let j=k;j<=n;j++)rows[k][j]/=scale;
  for(let i=0;i<n;i++) {
   if(i===k)continue;
   const factor=rows[i][k];
   for(let j=k;j<=n;j++)rows[i][j]-=factor*rows[k][j];
  }
 }
 return rows.map(row=>row[n]);
}

export function fitHandContacts(actor,side,measure,articulate=false,moveTorso=true) {
 const arm=actor.arms[side];
 const joints=[
  [arm.shoulder,'x',-Math.PI,Math.PI],[arm.shoulder,'y',-Math.PI,Math.PI],[arm.shoulder,'z',-Math.PI,Math.PI],
  [arm.elbow,'x',-2.68,0],[arm.elbow,'y',-1.55,1.55],
  [arm.wrist,'x',-1.48,1.48],[arm.wrist,'y',-1.48,1.48],[arm.wrist,'z',-1.48,1.48],
 ];
 if(moveTorso)joints.push([actor.torso,'x',-.2,1.05]);
 if(articulate)joints.push([arm.fingers[0],'x',0,1.6],[arm.fingers[1],'x',0,1.6],
  [arm.thumb,'x',-.9,.9],[arm.thumb,'y',-.7,.7]);
 for(let iteration=0;iteration<36;iteration++) {
  const values=joints.map(([joint,key])=>joint.rotation[key]);
  const r=measure(),cost=r.reduce((sum,v)=>sum+v*v,0);
  if(cost<.00000015)break;
  const columns=joints.map(([joint,key],i)=>{
   joint.rotation[key]=values[i]+delta;
   const changed=measure();joint.rotation[key]=values[i];
   return changed.map((v,j)=>(r[j]-v)/delta);
  });
  const shift=stepFor(columns,r);
  let progress=false;
  for(const fraction of [1,.5,.25,.125]) {
   joints.forEach(([joint,key,min,max],i)=>{joint.rotation[key]=bounded(values[i]+fraction*bounded(shift[i],-.25,.25),min,max);});
   const bend=arm.wrist.quaternion.angleTo(zeroRotation);
   if(bend>1.48)arm.wrist.quaternion.slerp(zeroRotation,1-1.48/bend);
   if(measure().reduce((sum,v)=>sum+v*v,0)<cost){progress=true;break;}
  }
  if(!progress){
   joints.forEach(([joint,key],i)=>{joint.rotation[key]=values[i];});
   // At an active limit the unconstrained direction can point through the
   // joint stop. Descend along the free joint coordinates in that case.
   let best=cost;
   for (const [joint,key,min,max] of joints) {
    const old=joint.rotation[key];let chosen=old;
    for(const d of [.04,-.04,.012,-.012,.003,-.003]) {
     joint.rotation[key]=bounded(old+d,min,max);
     if(arm.wrist.quaternion.angleTo(zeroRotation)>1.481)continue;
     const score=measure().reduce((sum,v)=>sum+v*v,0);
     if(score<best){best=score;chosen=joint.rotation[key];}
    }
    joint.rotation[key]=chosen;
   }
   if(best>=cost)break;
  }
 }
}

const axes=[new Vector3(),new Vector3(.10,0,0),new Vector3(0,0,.10)];
export function carryFrame(actor,side,targetFrame,handToItem,clearance) {
 const hand=actor.arms[side].hand;
 fitHandContacts(actor,side,()=>{
  hand.updateWorldMatrix(true,false);
  const target=targetFrame(),actual=hand.matrixWorld.clone().multiply(handToItem);
  return [...axes.flatMap(p=>p.clone().applyMatrix4(target).sub(p.clone().applyMatrix4(actual)).toArray()),...clearance()];
 });
}
