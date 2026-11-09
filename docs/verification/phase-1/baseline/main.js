import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GeometryBatch } from './procedural.js';
import { buildNeighborhood } from './architecture.js';
import { buildCourtyard } from './courtyard.js';
import { createWeather } from './weather.js';
import '/src/style.css';
globalThis.migrationInventory=[];
const baselineLoadStart=performance.now();

const scene=new THREE.Scene();
scene.background=new THREE.Color('#4e606d');
scene.fog=new THREE.FogExp2('#52636f',.0088);
const camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.07,500);
scene.add(camera);
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}
catch(error){const message=document.querySelector('#error');message.hidden=false;message.textContent='This scene requires WebGL. Enable hardware acceleration and reload.';throw error;}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.91;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
const canvas=renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive winter courtyard. Drag to orbit, right-drag to pan, WASD to move, Q and E to change height.');
document.querySelector('#scene').append(canvas);
canvas.addEventListener('pointerdown',()=>canvas.focus({preventScroll:true}));

// A broad cold sky illuminates the whole court; lamps provide local highlights.
scene.add(new THREE.HemisphereLight('#b4c7d7','#465965',1.15));
scene.add(new THREE.AmbientLight('#6f8595',.12));
const daylight=new THREE.DirectionalLight('#b3c6d6',.28);daylight.position.set(-45,90,25);
daylight.castShadow=true;daylight.shadow.mapSize.set(2048,2048);
Object.assign(daylight.shadow.camera,{left:-120,right:120,top:120,bottom:-120,near:1,far:250});
daylight.shadow.bias=-.00025;daylight.shadow.normalBias=.12;daylight.shadow.radius=5;scene.add(daylight);
const sky=new THREE.Mesh(new THREE.SphereGeometry(400,24,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
  vertexShader:'varying vec3 vPos;void main(){vPos=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec3 vPos;
    void main(){float h=smoothstep(-10.,210.,vPos.y);vec3 color=mix(vec3(.32,.387,.431),vec3(.269,.328,.375),h);gl_FragColor=vec4(color,1.);}`,
}));scene.add(sky);
const batch=new GeometryBatch(scene);
const neighborhood=buildNeighborhood(batch,scene);
buildCourtyard(batch,scene);batch.flush();
globalThis.migrationWeatherSeed = globalThis.migrationInventory.length;
const weather=createWeather(scene,renderer,camera);

const controls=new OrbitControls(camera,canvas);
controls.enableDamping=true;controls.dampingFactor=.075;controls.minDistance=.2;controls.maxDistance=270;
controls.maxPolarAngle=Math.PI-.015;controls.screenSpacePanning=true;controls.zoomToCursor=true;
let viewMode='window',paused=false,elapsed=0,lastTime;
const held=new Set();
const presets={
  'rear-review':{position:[0,30,-85],target:[0,12,-30]},
  'side-review':{position:[110,32,-65],target:[20,12,-30]},
  'window-outside':{position:[4,21,32],target:[0,21,42]},
  window:{position:[0,20.5,42],target:[-.7,20.1,-48]},
  overview:{position:[105,69,110],target:[0,3,-15]},
  ground:{position:[-47,1.8,-18],target:[-5,5,-45]},
};
function setView(mode){
  if(!presets[mode])return;
  held.clear();controls.enableDamping=false;controls.update();
  camera.position.fromArray(presets[mode].position);controls.target.fromArray(presets[mode].target);
  controls.update();controls.enableDamping=true;viewMode=mode;
  for(const button of document.querySelectorAll('[data-view]'))button.setAttribute('aria-pressed',String(button.dataset.view===mode));
}
for(const button of document.querySelectorAll('[data-view]'))button.addEventListener('click',()=>setView(button.dataset.view));
setView('window');
const forward=new THREE.Vector3(),right=new THREE.Vector3(),movement=new THREE.Vector3();
addEventListener('keydown',event=>{
  if(event.target.closest('button,input,textarea,select'))return;
  if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)){event.preventDefault();held.add(event.code);}
  if(event.code==='Space'){event.preventDefault();setPaused(!paused);}
});
addEventListener('keyup',event=>held.delete(event.code));addEventListener('blur',()=>held.clear());
document.addEventListener('visibilitychange',()=>{lastTime=undefined;held.clear();});
function moveCamera(dt){
  camera.getWorldDirection(forward);forward.y=0;forward.normalize();right.crossVectors(forward,camera.up).normalize();movement.set(0,0,0);
  if(held.has('KeyW'))movement.add(forward);if(held.has('KeyS'))movement.sub(forward);
  if(held.has('KeyA'))movement.sub(right);if(held.has('KeyD'))movement.add(right);
  if(held.has('KeyQ'))movement.y-=1;if(held.has('KeyE'))movement.y+=1;
  if(movement.lengthSq()){
    movement.normalize().multiplyScalar(dt*(held.has('ShiftLeft')||held.has('ShiftRight')?29:9));
    const next=camera.position.clone().add(movement);next.y=THREE.MathUtils.clamp(next.y,.55,150);
    next.x=THREE.MathUtils.clamp(next.x,-230,230);next.z=THREE.MathUtils.clamp(next.z,-230,230);
    movement.copy(next).sub(camera.position);camera.position.copy(next);controls.target.add(movement);
  }
}
const pauseButton=document.querySelector('#pause');
function setPaused(value){paused=value;pauseButton.textContent=value?'Resume snow':'Pause snow';pauseButton.setAttribute('aria-label',value?'Resume snowfall':'Pause snowfall');}
pauseButton.addEventListener('click',()=>setPaused(!paused));
document.querySelector('#fullscreen').addEventListener('click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{/* Keep the current view if fullscreen is unavailable. */}});
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();weather.resize();}
addEventListener('resize',resize);
function baselineFrame(time=0){
  const dt=lastTime===undefined?0:Math.min((time-lastTime)/1000,.05);lastTime=time;
  if(!paused)elapsed+=dt;moveCamera(dt);controls.update();
  if(camera.position.y<.55){const lift=.55-camera.position.y;camera.position.y+=lift;controls.target.y+=lift;}
  weather.update(0);sky.position.copy(camera.position);renderer.render(scene,camera);
}
globalThis.baselineSetPaused=setPaused;globalThis.baselineSetView=setView;globalThis.baselineFrame=baselineFrame;baselineFrame();const initialLoadMs=performance.now()-baselineLoadStart;
window.sceneDiagnostics=()=>({ready:true,initialLoadMs,paused,elapsed,viewMode,camera:camera.position.toArray(),target:controls.target.toArray(),room:neighborhood.room.position.toArray(),buildings:neighborhood.footprints,snowCount:weather.count,instances:batch.count,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,geometries:renderer.info.memory.geometries,width:innerWidth,height:innerHeight,pixelRatio:renderer.getPixelRatio(),proceduralMaterials:true});
