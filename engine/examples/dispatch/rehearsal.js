import * as T from 'three';
import { block,prism,photoMat } from '../../src/story/look/blocks.js';
import { createKeyboard } from '../../src/story/retro-props.js';
import { POSES,RIG,solveArm,typingMotion,typingSeed } from '../../src/actors/index.js';

/** Equipment for reviewing seated, carrying and handheld poses at the staff mirror. */
export function buildRehearsal(scene,actor){
  const chair=new T.Group(),tray=new T.Group(),parcel=new T.Group(),radio=new T.Group(),horn=new T.Group();
  scene.add(chair,tray,parcel);
  actor.arms.R.hand.add(radio,horn);
  const metal=photoMat('metal-panels',{color:'#627377'}),cloth=photoMat('fabric',{color:'#5c6961'}),rubber=photoMat('rubber-cup',{color:'#3e4543'});
  block(.44,.065,.42,cloth,{parent:chair,y:-.032});
  block(.44,.35,.05,cloth,{parent:chair,y:.18,z:-.23});
  for(const x of [-.16,.16])for(const z of [-.16,.16])block(.032,.43,.032,metal,{parent:chair,x,y:-.24,z});
  const keyboard=createKeyboard();tray.add(keyboard.root);
  block(.56,.025,.24,metal,{parent:tray,y:-.015});
  prism(.026,.026,.67,metal,{parent:tray,y:-.35,x:.24,sides:8});
  block(.40,.25,.25,cloth,{parent:parcel});
  for(const x of [-.14,.14])block(.031,.258,.258,rubber,{parent:parcel,x});
  block(.064,.13,.036,rubber,{parent:radio,y:.038});block(.012,.075,.012,metal,{parent:radio,y:.13});
  block(.04,.09,.04,rubber,{parent:horn});
  prism(.105,.033,.21,metal,{parent:horn,y:.06,z:.11,rx:Math.PI/2,sides:10});
  const objects=[chair,tray,parcel,radio,horn],temp=new T.Vector3();
  return (pose,t)=>{
    for(const obj of objects)obj.visible=false;
    if(!pose)return;
    const yaw=actor.root.rotation.y;
    if(POSES[pose].seated){
      chair.visible=true;chair.position.copy(actor.hips.getWorldPosition(temp));chair.position.y-=RIG.seatDrop;chair.rotation.y=yaw;
    }
    if(pose==='type'){
      tray.visible=true;tray.position.copy(actor.root.localToWorld(temp.set(0,.73,.39)));tray.rotation.y=yaw+Math.PI;
      for(const side of ['L','R']){
        const point=keyboard.root.localToWorld(temp.fromArray(keyboard.sockets['keys'+side]));
        point.y+=typingMotion(t,side,typingSeed(actor.id)).lift;solveArm(actor,side,point,1);
      }
    }
    if(['give','carry','carryWalk'].includes(pose)){
      parcel.visible=true;parcel.position.copy(actor.root.localToWorld(temp.set(0,1.04,pose==='give'?.42:.32)));parcel.rotation.y=yaw;
      for(const [side,sign] of [['L',-1],['R',1]])solveArm(actor,side,parcel.localToWorld(temp.set(sign*.19,.015,0)),1);
    }
    radio.visible=pose==='holdR'||pose==='holdRWalk';horn.visible=pose==='megaphone';
  };
}
