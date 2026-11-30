import test from 'node:test';
import assert from 'node:assert/strict';
import { createActor,applyPose,soleWorld } from '../../src/actors/index.js';
import { createFootwork } from '../../examples/dispatch/footwork.js';

test('walking, sidestepping and settling leave a sole in world contact',()=>{
  const actor=createActor({id:'inspector',workwear:'inspector'});
  const controller=createFootwork(actor),dt=1/60;
  let previous=null,swings=0;
  for(let frame=0;frame<170;frame++){
    const vx=frame>60&&frame<110?1:0,vz=frame>0&&frame<=60?1.5:0;
    actor.root.position.x+=vx*dt;actor.root.position.z+=vz*dt;
    applyPose(actor,{from:'stand',to:'walk',blend:1,phase:frame*.1});
    controller.update(dt,vx,vz,false);
    const soles=['L','R'].map(s=>soleWorld(actor,s));
    assert.ok(soles.some(p=>Math.abs(p.y)<1e-6));
    if(previous){
      assert.ok(soles.some((p,i)=>p.distanceTo(previous[i])<1e-6));
      if(soles.some(p=>p.y>.04))swings++;
    }
    previous=soles;
  }
  assert.ok(swings>30);
  assert.ok(previous.every(p=>Math.abs(p.y)<1e-6));
  actor.dispose();
});
