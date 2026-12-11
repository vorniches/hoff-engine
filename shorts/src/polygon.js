// Test view only: scene composition, input and rendering live here.
// Character actions and animation belong exclusively to the reusable engine.
import * as THREE from 'three';
import {buildWorld,DirectWalker,DirectInteractions,setRoomCutaway} from 'hoff-engine/story';
import {loadActorTextures} from 'hoff-engine/actors';
import {photoTexturesReady} from '../../engine/src/story/look/photo.js';
import {applyLight} from '../../engine/src/story/look/light.js';
import {PostChain} from '../../engine/src/engine/visual/post.js';
import {room,targets} from './polygon-room.js';

async function start(){
 await loadActorTextures();
 const world=buildWorld(room);
 await photoTexturesReady();
 const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
 renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
 renderer.toneMapping=THREE.ACESFilmicToneMapping;document.body.prepend(renderer.domElement);
 // A horizontal cutaway reveals the room from the follow camera.
 renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,-1,0),2.05)];
 const light=applyLight(world.scene,renderer,'office-morning');
 const camera=new THREE.PerspectiveCamera(42,1,.05,100);
 const post=new PostChain(renderer,{...light.post,bloomStrength:0,analog:.7});
 const actor=world.actors.engineer;actor.root.position.set(0,0,2.8);
 const walker=new DirectWalker(world,'engineer');
 const controls=new DirectInteractions(world,'engineer',walker,targets);
 const keys=new Set();
 const status=document.querySelector('#status');
 let feedback='';
 const bindings=new Map([['KeyW','up'],['ArrowUp','up'],['KeyS','down'],['ArrowDown','down'],['KeyA','left'],['ArrowLeft','left'],['KeyD','right'],['ArrowRight','right']]);
 addEventListener('keydown',event=>{
  if(bindings.has(event.code)){
   keys.add(event.code);event.preventDefault();
  }
  if(event.repeat||!['Space','KeyE'].includes(event.code))return;
  event.preventDefault();
  try{
   const started=event.code==='Space'?controls.interact():controls.raise();
   feedback=started?'':event.code==='Space'?'Подойди к предмету или креслу':'Возьми предмет клавишей Space';
  }catch(error){feedback=error.message;console.error(error);}
 });
 addEventListener('keyup',event=>{if(keys.delete(event.code))event.preventDefault();});
 addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>keys.clear());
 const offset=new THREE.Vector3(-3.55,1.25,1.65),focus=new THREE.Vector3();
 setRoomCutaway(world.location,offset);
 const forward=new THREE.Vector3(-offset.x,0,-offset.z).normalize(),right=new THREE.Vector3(-forward.z,0,forward.x);
 function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();post.resize();}
 addEventListener('resize',resize);resize();
 let previous=performance.now();
 function frame(now){
  const dt=(now-previous)/1000;previous=now;
  const active=action=>Number([...keys].some(code=>bindings.get(code)===action));
  const vertical=active('up')-active('down'),horizontal=active('right')-active('left');
  const direction=forward.clone().multiplyScalar(vertical).addScaledVector(right,horizontal);
  controls.update(direction,dt);
  if(direction.lengthSq())feedback='';
  focus.copy(actor.root.position);focus.y+=1.05;camera.position.copy(focus).add(offset);camera.lookAt(focus);
  light.fit?.(camera,15);post.render(world.scene,camera,now/1000);
  const target=controls.nearby();
  status.textContent=feedback||(controls.clip?'Выполняется действие':controls.held?'E · поднести ко рту':target?'Space · '+target.label:'Подойди к компьютеру, креслу или предмету');
  requestAnimationFrame(frame);
 }
 window.polygon={ready:true,world,walker,controls,actor,position:()=>actor.root.position.toArray()};
 requestAnimationFrame(frame);
}
start().catch(e=>{document.querySelector('#error').style.display='block';document.querySelector('#error').textContent=e.stack;document.querySelector('#status').textContent='Ошибка загрузки';console.error(e);});
