import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCar, MODELS } from '../../src/story/vehicles.js';

test('each front photo wraps both fenders and each tyre meets its own road surface',()=>{
  for(const model of Object.keys(MODELS)){
    const car=createCar({model}),front=car.root.children.find(mesh=>
      mesh.material?.[0]?.map?.name===model+'-front');
    assert.ok(front,model);
    const group=front.geometry.groups.find(g=>g.materialIndex===0);
    const normals=front.geometry.attributes.normal;
    let left=false,right=false,center=false;
    for(let i=group.start;i<group.start+group.count;i++){
      left ||= normals.getZ(i)<-.5;
      right ||= normals.getZ(i)>.5;
      center ||= normals.getX(i)>.9;
    }
    assert.ok(left&&right&&center,model+' fascia covers both corners');
    const ground=x=>x>0?.06:0;
    for(const distance of [0,.45,1.8,0]){
      car.update({distance,ground,followRoad:true});
      car.root.updateMatrixWorld(true);
      for(const wheel of car.wheels){
        const bottom=new THREE.Box3().setFromObject(wheel,true).min.y;
        assert.ok(Math.abs(bottom-ground(wheel.position.x))<1e-5,model+' tyre clearance');
      }
    }
  }
});
