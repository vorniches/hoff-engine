import * as T from 'three';
import { RIG,solveLeg } from '../../src/actors/index.js';

/** Interactive locomotion uses persistent world contacts. Only the swinging foot
 * moves; releasing the keys or turning on the spot takes a final settling step. */
export function createFootwork(actor){
  const feet={L:new T.Vector3(),R:new T.Vector3()};
  const start=new T.Vector3(),end=new T.Vector3(),nominal=new T.Vector3();
  let active=null,next='L',elapsed=0,duration=0,ready=false;
  function rest(side,target){
    const leg=actor.legs[side];
    target.set(leg.thigh.position.x,0,RIG.soleZ);
    return actor.root.localToWorld(target);
  }
  return {
    reset(){ready=false;active=null;next='L';},
    update(dt,vx,vz,running){
      actor.root.updateMatrixWorld(true);
      if(!ready){
        for(const side of ['L','R'])rest(side,feet[side]).y=0;
        ready=true;
      }
      const speed=Math.hypot(vx,vz);
      if(!active){
        const errors={};
        for(const side of ['L','R']){
          rest(side,nominal);errors[side]=Math.hypot(nominal.x-feet[side].x,nominal.z-feet[side].z);
        }
        const other=next==='L'?'R':'L';
        const side=errors[other]>errors[next]+.13?other:next;
        if(Math.max(errors.L,errors.R)>(speed>.1?.065:.034)){
          active=side;next=side==='L'?'R':'L';elapsed=0;duration=running?.145:.205;
          start.copy(feet[side]);rest(side,end);end.y=0;
          end.x+=vx*duration*.84;end.z+=vz*duration*.84;
        }
      }
      if(active){
        elapsed+=dt;const u=Math.min(1,elapsed/duration);
        feet[active].lerpVectors(start,end,u*u*(3-2*u));
        feet[active].y=Math.sin(Math.PI*u)*(running?.106:.072);
        if(u===1)active=null;
      }
      // Lower the pelvis only as far as the shorter available leg reach requires.
      const length=RIG.thigh+Math.hypot(RIG.shin,RIG.soleZ)-.001;
      for(const side of ['L','R']){
        const local=actor.root.worldToLocal(nominal.copy(feet[side]));
        const hip=actor.legs[side].thigh.position;
        const r=Math.hypot(local.x-hip.x,local.z-hip.z);
        actor.hips.position.y=Math.min(actor.hips.position.y,local.y-hip.y+Math.sqrt(Math.max(.18,length*length-r*r)));
      }
      for(const side of ['L','R'])solveLeg(actor,side,feet[side],1,true);
    },
  };
}
