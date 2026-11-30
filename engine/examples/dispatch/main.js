import * as T from 'three';
import { createActor,applyPose,POSES } from '../../src/actors/index.js';
import { photoTexturesReady } from '../../src/story/look/photo.js';
import { prism,photoMat } from '../../src/story/look/blocks.js';
import { buildStation } from './station.js';
import { buildRehearsal } from './rehearsal.js';
import { createFootwork } from './footwork.js';
import { buildCrew,ground } from './crew.js';

const $=q=>document.querySelector(q),canvas=$('#world'),enter=$('#enter');
const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.35));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;
const scene=new T.Scene();scene.background=new T.Color('#1c303c');scene.fog=new T.FogExp2('#42565b',.029);
const camera=new T.PerspectiveCamera(74,1,.037,48);
camera.rotation.order='YXZ';camera.layers.enable(2);
const station=buildStation(scene),crew=buildCrew(scene,station);
const player=createActor({id:'shift inspector',workwear:'inspector',texturedSkin:true,appearance:{seed:'night relief',outfit:'workshirt',build:'athletic',face:'lined'},top:'#3f666b',bottom:'#464e52',hair:'short',skin:'#cda380',style:{sleeves:'long'}});
const footwork=createFootwork(player),reviewEquipment=buildRehearsal(scene,player);
player.head.traverse(n=>n.layers.set(1));scene.add(player.root);
const torch=new T.Group();player.arms.L.hand.add(torch);
const rubber=photoMat('rubber-cup',{color:'#344343'}),steel=photoMat('metal-panels',{color:'#8b8980'});
prism(.031,.031,.14,rubber,{parent:torch,sides:8,rx:Math.PI/2});
prism(.047,.035,.045,steel,{parent:torch,z:.083,sides:8,rx:Math.PI/2});
prism(.04,.04,.006,new T.MeshBasicMaterial({color:'#fff0c5'}),{parent:torch,z:.107,sides:12,rx:Math.PI/2});
const beam=new T.SpotLight('#ffe3b5',8,7,.42,.62,1.5);scene.add(beam,beam.target);
let lamp=true,doorOpen=0;
let x=.8,z=2.75,yaw=Math.PI+.26,pitch=-.045,phase=0,time=0,last=0;
let mode='entry',hasLock=false,drag=false,selected='stand',previous='stand',poseTime=0,crouch=0,gait=0;
const keys=new Set(),poseMenu=$('#poses');
for(const key of Object.keys(POSES))poseMenu.add(new Option(key.replace(/([A-Z])/g,' $1').toLowerCase(),key));
function clear(){keys.clear();drag=false;}
function show(next){
  footwork.reset();mode=next;camera.fov=next==='review'?54:74;camera.updateProjectionMatrix();$('#entry').hidden=next!=='entry';$('#review').hidden=next!=='review';$('#status').hidden=next!=='walk';clear();
}
function play(){
  show('walk');canvas.focus();
  const fallback=()=>{$('#status').textContent='Drag or arrow keys to look · WASD move · Shift run · C crouch · L lamp · F review';};
  try{
    if(canvas.requestPointerLock)canvas.requestPointerLock()?.catch(fallback);else fallback();
  }catch{fallback();}
}
enter.onclick=play;$('#resume').onclick=play;
function review(){
  if(document.pointerLockElement)document.exitPointerLock();
  show('review');
  x=station.staffMirror.x;z=station.staffMirror.z+1.53;yaw=Math.PI;pitch=-.245;
  previous=selected;selected=poseMenu.value;poseTime=time;poseMenu.focus();
}
$('#gear').onchange=e=>player.setWorkwearVisible(e.target.checked);
poseMenu.onchange=()=>{previous=selected;selected=poseMenu.value;poseTime=time;};
document.addEventListener('pointerlockchange',()=>{
  const locked=document.pointerLockElement===canvas;
  if(hasLock&&!locked&&mode==='walk')show('entry');
  hasLock=locked;
  if(locked)$('#status').textContent='WASD · Shift run · C crouch · L lamp · F review · Esc release';
});
window.addEventListener('blur',clear);
function look(dx,dy){yaw-=dx*.0023;pitch=T.MathUtils.clamp(pitch-dy*.0023,-1.49,1.15);}
canvas.addEventListener('pointerdown',e=>{if(mode==='walk'&&!hasLock){drag=true;canvas.setPointerCapture(e.pointerId);}});
canvas.addEventListener('pointerup',()=>{drag=false;});
document.addEventListener('mousemove',e=>{if(mode==='walk'&&(hasLock||drag))look(e.movementX,e.movementY);});
window.addEventListener('keydown',e=>{
  if(mode==='review'){if(e.code==='Escape'||e.code==='KeyF'){e.preventDefault();play();}return;}
  if(mode!=='walk')return;
  if(e.code==='KeyF'&&!e.repeat){e.preventDefault();review();return;}
  if(e.code==='Escape'){show('entry');if(document.pointerLockElement)document.exitPointerLock();return;}
  if(e.code==='KeyL'&&!e.repeat)lamp=!lamp;
  if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();
  keys.add(e.code);
});
window.addEventListener('keyup',e=>keys.delete(e.code));
function openAt(px,pz){
  if(Math.abs(px)>7.60||pz>5.60||pz< -9.64)return false;
  if(pz< -5.62 && (Math.abs(px)>6.22 || (pz> -6.32 && Math.abs(px)>1.53*doorOpen-.22)))return false;
  for(const b of station.walls)if(Math.abs(px-b.x)<b.w/2+.21&&Math.abs(pz-b.z)<b.d/2+.21)return false;
  return crew.people.every(a=>Math.hypot(px-a.root.position.x,pz-a.root.position.z)>.42);
}
const eye=new T.Vector3(),direction=new T.Vector3(),hand=new T.Vector3(),torchAxis=new T.Quaternion();
function draw(now){
  const dt=Math.min((now-last)/1000,.075);last=now;time+=dt;crew.update(time);
  const atDoor=Math.abs(x)<2.1&&Math.abs(z+5.9)<2.35;
  doorOpen=T.MathUtils.damp(doorOpen,atDoor?1:0,5,dt);
  station.doors.forEach((leaf,i)=>{leaf.position.x=(i?1:-1)*1.56*doorOpen;});
  const railTime=time%27;
  const approach=T.MathUtils.smootherstep(railTime,0,8),depart=T.MathUtils.smootherstep(railTime,15,23);
  station.train.position.set(-25+25*approach+25*depart,0,-11.36);
  const down=key=>Number(keys.has(key));
  yaw+=(down('ArrowLeft')-down('ArrowRight'))*dt*1.7;
  pitch=T.MathUtils.clamp(pitch+(down('ArrowUp')-down('ArrowDown'))*dt*1.5,-1.49,1.15);
  const forward=down('KeyW')-down('KeyS'),side=down('KeyD')-down('KeyA');
  crouch=T.MathUtils.damp(crouch,down('KeyC'),12,dt);
  const run=keys.has('ShiftLeft')||keys.has('ShiftRight');
  const speed=crouch>.3?1:run?3.8:2.05,dist=dt*speed/Math.max(1,Math.hypot(forward,side));
  const dx=dist*(forward*Math.sin(yaw)-side*Math.cos(yaw)),dz=dist*(forward*Math.cos(yaw)+side*Math.sin(yaw));
  const oldX=x,oldZ=z;
  if(openAt(x+dx,z))x+=dx;if(openAt(x,z+dz))z+=dz;
  const moved=Math.hypot(x-oldX,z-oldZ);phase+=moved*(forward<0?-1:1)*5.6;
  gait=T.MathUtils.damp(gait,moved>.0001?1:0,12,dt);
  player.root.position.set(x,0,z);player.root.rotation.y=yaw;
  if(mode==='review'){
    applyPose(player,{from:previous,to:selected,blend:Math.min(1,(time-poseTime)/.45),phase:time*7,time});
  }else{
    applyPose(player,{from:crouch>.4?'crouch':'stand',to:run?'run':'walk',blend:gait*(1-crouch*.75),phase,time});
    // Raise the actual rigged forearm into the lower field of view. The second
    // arm counter-swings. Both are seen from outside by the reflection camera.
    const a=player.arms.L;
    a.shoulder.rotation.x=-1.10-.18*gait*Math.sin(phase);
    a.elbow.rotation.x=-1.30+.17*gait*Math.sin(phase);
    player.arms.R.shoulder.rotation.x-=.29*gait;
  }
  if(mode==='walk'){
    const lean=T.MathUtils.smoothstep(-pitch,.34,1.47);
    player.torso.rotation.x+=.22*lean;
    player.head.rotation.x+=.38*lean;
  }
  if(mode==='walk')footwork.update(dt,(x-oldX)/Math.max(.001,dt),(z-oldZ)/Math.max(.001,dt),run);
  else ground(player);
  const bob=gait*Math.sin(phase*2)*.013;
  reviewEquipment(mode==='review'?selected:null,time);
  player.head.getWorldPosition(eye);eye.y+=.037+bob;
  // Looking at one's boots moves the eyes ahead of the breastbone. The
  // upper body leans with the view while the feet remain beneath the hips.
  const lean=T.MathUtils.smoothstep(-pitch,.34,1.47);
  const offset=.09+.34*lean;
  eye.x+=Math.sin(yaw)*offset;eye.z+=Math.cos(yaw)*offset;
  eye.y-=lean*.14;
  // Clamp the lean against solid boundaries, including the wall behind a mirror.
  if(!openAt(eye.x,eye.z)){
    let near=0,far=1;
    for(let i=0;i<6;i++){
      const mid=(near+far)/2;
      if(openAt(x+(eye.x-x)*mid,z+(eye.z-z)*mid))near=mid;else far=mid;
    }
    eye.x=x+(eye.x-x)*near;eye.z=z+(eye.z-z)*near;
  }
  camera.position.copy(eye);
  camera.rotation.set(pitch-.22*lean,yaw+Math.PI,0,'YXZ');
  camera.getWorldDirection(direction);
  player.arms.L.hand.getWorldQuaternion(torchAxis);
  torch.quaternion.copy(torchAxis.invert()).multiply(new T.Quaternion().setFromEuler(new T.Euler(-pitch,yaw,0,'YXZ')));
  torch.getWorldPosition(hand);beam.position.copy(hand);
  beam.target.position.copy(hand).addScaledVector(direction,5);beam.visible=lamp&&mode!=='review';torch.visible=mode!=='review';
  renderer.render(scene,camera);
}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
await Promise.all([photoTexturesReady(),player.ready,...crew.people.map(p=>p.ready)]);
enter.textContent='Enter station';enter.disabled=false;renderer.setAnimationLoop(draw);
