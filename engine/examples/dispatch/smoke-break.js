import * as T from 'three';
import { applyPose, solveArm } from '../../src/actors/index.js';
import { coronaTexture, photoMat, prism } from '../../src/story/look/blocks.js';

export function createSmokeBreak(worker, scene) {
  const hand=worker.arms.R.hand;
  const [knuckle,distal]=worker.arms.R.fingers;
  // Open a narrow slot between the index and the remaining finger pad.
  // Both pieces keep the original atlas, joints and coarse hand silhouette.
  for(const joint of [knuckle,distal]){
    const pad=joint.children.find(child=>child.isMesh);
    const index=pad.clone();
    index.scale.x=.24;index.position.x=-.028;
    pad.scale.x=.62;pad.position.x=.011;
    joint.add(index);
  }
  const cigarette=new T.Group();
  distal.add(cigarette);
  // The filter starts at the lips. The grip is farther out along the paper.
  cigarette.name='cigarette';
  cigarette.position.set(-.015,-.012,0);
  cigarette.rotation.x=-.28;
  const tube={parent:cigarette,rx:Math.PI/2,sides:8};
  prism(.0048,.0048,.022,photoMat('paper',{color:'#bb884d'}),{...tube,z:-.032});
  prism(.0048,.0048,.063,photoMat('paper',{color:'#eee6d3'}),{...tube,z:.0105});
  const coal=new T.MeshBasicMaterial();
  prism(.005,.0046,.006,coal,{...tube,z:.045});

  const smoke=Array.from({length:13},()=>{
    const sprite=new T.Sprite(new T.SpriteMaterial({
      map:coronaTexture(),color:'#c0cbd0',transparent:true,depthWrite:false,
    }));
    scene.add(sprite);
    return sprite;
  });
  const mouth=new T.Vector3(),rest=new T.Vector3(),target=new T.Vector3();
  const orientation=new T.Quaternion(),offset=new T.Vector3(),forward=new T.Vector3();
  const tip=new T.Vector3(),headRotation=new T.Quaternion();
  const lowered=new T.Quaternion().setFromEuler(new T.Euler(.38,.9,-.55,'YXZ'));
  const raised=new T.Quaternion().setFromEuler(new T.Euler(.12,.95,-2.55,'YXZ'));
  return t=>{
    const phase=t%9;
    const lift=T.MathUtils.smootherstep(phase,.6,1.85)*(1-T.MathUtils.smootherstep(phase,3.1,4.15));
    applyPose(worker,{from:'stand',to:'lookDown',blend:.28*lift,time:t});
    knuckle.rotation.x=.13;distal.rotation.x=.15;
    worker.head.localToWorld(mouth.set(.014,-.064,.105));
    worker.head.getWorldQuaternion(headRotation);
    orientation.copy(lowered).slerp(raised,lift).premultiply(headRotation);
    cigarette.localToWorld(offset.set(0,0,-.043));
    hand.worldToLocal(offset).applyQuaternion(orientation);
    target.copy(mouth).sub(offset);
    worker.root.localToWorld(rest.set(.255,1.01,.13));
    rest.lerp(target,lift);
    forward.set(.055,0,.095).applyQuaternion(headRotation);
    rest.addScaledVector(forward,Math.sin(Math.PI*lift));
    solveArm(worker,'R',rest,1,orientation,[-.30,1,-.80]);
    const draw=T.MathUtils.smoothstep(phase,1.85,2.7)*(1-T.MathUtils.smoothstep(phase,3,3.7));
    coal.color.setRGB(.36+draw*1.9,.041+draw*.43,.009);
    cigarette.localToWorld(tip.set(0,0,.048));
    forward.set(.28,0,1).applyQuaternion(headRotation).normalize();
    smoke.forEach((p,i)=>{
      const breath=i>=5;
      const age=breath?(phase-3.55-(i-5)*.12)/1.55:(t*.72+i/5)%1;
      p.visible=age>=0&&age<1;
      if(!p.visible)return;
      p.position.copy(breath?mouth:tip);
      if(breath)p.position.addScaledVector(forward,.56*age);
      p.position.x+=age*(.12+.043*Math.sin(i+t*2));
      p.position.y+=age*(breath?.28:.38);
      p.scale.setScalar((breath?.046:.016)+age*(breath?.21:.088));
      p.material.opacity=(breath?.50:.31)*(1-age)*Math.min(1,age*12);
    });
  };
}
