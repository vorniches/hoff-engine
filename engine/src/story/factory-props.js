import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, flat, panel, photoMat, prism, glow, coronaSprite } from './look/blocks.js';
import { photoTexture } from './look/photo.js';

/**
 * Moving parts of the phone works (locations/phone-factory.js), in the engine's 2000-era look: the belt
 * of the assembly line, the rows of fluorescent tubes, the lit sign on the roof, a shipping crate and the
 * pallet truck that pulls it.
 */
const PI=Math.PI;

/**
 * Belt conveyor along X, `length` long, the belt top at y = 0 (place it on the frame). State `run`
 * (metres per second) moves the belt; the belt texture scrolls with story time.
 */
export function createConveyor({length=9,width=.4}={}){
 const root=new THREE.Group();
 const tex=photoTexture('rubber').clone();tex.wrapS=tex.wrapT=THREE.RepeatWrapping;tex.repeat.set(length/.3,width/.3);
 const belt=new THREE.MeshStandardMaterial({map:tex,color:'#3a3c40',roughness:.85,flatShading:true});
 block(length,.012,width,belt,{parent:root,y:-.006});
 // Cleats every 0.6 m so the motion reads.
 const cleats=new THREE.Group();root.add(cleats);
 for(let x=-length/2;x<length/2;x+=.6)block(.012,.006,width-.02,flat('#5a5c60'),{parent:cleats,x,y:.003,shadow:false});
 for(const x of [-length/2,length/2])prism(.03,.03,width+.04,photoMat('metal-panels',{color:'#9aa0a4',metal:.5}),{parent:root,x,y:-.03,rx:PI/2,sides:8});
 let last=0;
 return {root,sockets:{top:[0,0,0]},update(state,t=0){
  // Position of the belt = run × time, kept continuous by integrating per evaluation in story time.
  const run=state.run??0,d=(run*t)%(.6);
  cleats.position.x=d-(d>.3?.6:0);tex.offset.x=-(run*t/.3)%1;last=t;
 }};
}

/**
 * Rows of fluorescent tubes under the fixture housings: `rows` rows along X at z = z0 + r·step, each a
 * line of `cols` fittings. State `row0`… (0..1) switches each row; every row carries a light.
 */
export function createLightRows({rows=4,cols=5,x0=-5.4,dx=2.6,z0=-3,dz=2,y=3.6}={}){
 const root=new THREE.Group(),rowsOut=[];
 for(let r=0;r<rows;r++){
  const on=flat('#f4f8ff',{emissive:'#eef4ff',emissiveIntensity:1.6}),off=flat('#7a7e84');
  const tubes=[];
  for(let k=0;k<cols;k++)for(const dzz of [-.05,.05])tubes.push(block(1.2,.03,.03,on,{parent:root,x:x0+k*dx,y,z:z0+r*dz+dzz,shadow:false}));
  const light=new THREE.PointLight('#eef2ff',0,14,1.2);light.position.set(x0+dx*(cols-1)/2,y-.3,z0+r*dz);root.add(light);
  rowsOut.push({tubes,light,on,off});
 }
 return {root,sockets:{},update(state){
  rowsOut.forEach((row,r)=>{const v=state[`row${r}`]??1;row.light.intensity=v*9;for(const t of row.tubes)t.material=v>.5?row.on:row.off;});
 }};
}

/**
 * A sign box on a roof: two steel legs, a white box with the maker's name in blue letters (a word that
 * exists in the world), lit from inside. State `on` 0..1. The front faces +Z.
 */
export function createRoofSign({text='NOKIA',width=8,height=1.8}={}){
 const root=new THREE.Group(),steel=photoMat('metal-panels',{color:'#8a9096',metal:.5});
 for(const x of [-width*.35,width*.35]){block(.25,2.2,.25,steel,{parent:root,x,y:1.1});block(.15,2.0,.15,steel,{parent:root,x,y:1.0,z:-.6,rx:.3});}
 const art=canvasTexture(512,Math.round(512*height/width),(ctx,on,w,h)=>{
  ctx.fillStyle=on?'#ffffff':'#9aa0a6';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=on?'#1a3fa0':'#2a3850';ctx.font=`bold ${h*.72}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(text,w/2,h*.54);
 },{pixel:2});art.set(1);
 const box=new THREE.Group();box.position.y=2.2+height/2;root.add(box);
 block(width,height,.5,photoMat('sheet-panels',{color:'#d8dce0',metal:.3}),{parent:box});
 const face=new THREE.MeshStandardMaterial({map:art.texture,emissive:'#ffffff',emissiveMap:art.texture,emissiveIntensity:1,roughness:.5});
 panel(width-.2,height-.2,face,{parent:box,z:.26});
 const halo=coronaSprite('#d8e4ff',width*1.2,{parent:box,z:.6,opacity:.25});
 return {root,sockets:{face:[0,2.2+height/2,.3]},update(state){
  const on=state.on??1;art.set(on>.5?1:0);face.emissiveIntensity=on*1.1;halo.visible=on>.5;
 }};
}

/**
 * A shipping crate on a pallet with a destination stencilled on its side (`label`, words that exist in
 * the world) and a machine of the line wrapped in film inside (hidden). `fork` is where a pallet truck's
 * forks go in (the -X side).
 */
export function createCrate({label='CLUJ-NAPOCA  RO',w=1.2,d=1.0,h=1.1}={}){
 const root=new THREE.Group(),ply=photoMat('wood',{color:'#c8a878',rough:.9}),slat=photoMat('wood',{color:'#a88858',rough:.9});
 for(const z of [-d/2+.05,0,d/2-.05])block(w,.1,.1,slat,{parent:root,y:.05,z});
 block(w,.03,d,slat,{parent:root,y:.115});
 block(w,h,d,ply,{parent:root,y:.13+h/2,tile:.6});
 for(const y of [.2,h-.05])block(w+.01,.06,d+.01,slat,{parent:root,y:.13+y});
 const sten=canvasTexture(512,128,(ctx,_,W,H)=>{ctx.clearRect(0,0,W,H);ctx.fillStyle='#1a1a1a';ctx.font=`bold ${H*.42}px "Courier New", monospace`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,W/2,H*.4);ctx.font=`bold ${H*.22}px "Courier New", monospace`;ctx.fillText('THIS WAY UP  ↑',W/2,H*.8);},{pixel:2});sten.set(1);
 panel(w*.9,w*.225,new THREE.MeshStandardMaterial({map:sten.texture,transparent:true,roughness:.9}),{parent:root,y:.13+h*.55,z:d/2+.002});
 return {root,sockets:{fork:[-w/2,.05,0],top:[0,.13+h,0],center:[0,.13+h/2,0]}};
}

/**
 * Hand pallet truck: two forks, a hydraulic unit with steering wheels, a long tiller with a loop handle.
 * The forks point to -X from the origin; `handle` is the loop (for both hands), `forks` where a pallet
 * sits. State `tiller` tips the tiller back (radians).
 */
export function createPalletJack(){
 const root=new THREE.Group(),red=photoMat('metal-panels',{color:'#c03a2a',metal:.4,rough:.5}),black=flat('#1a1a1a');
 for(const z of [-.27,.27])block(1.15,.06,.16,red,{parent:root,x:-.6,y:.06,z});
 block(.2,.3,.6,red,{parent:root,x:.06,y:.2});
 const wheels=[];
 for(const z of [-.12,.12])wheels.push(prism(.09,.09,.06,black,{parent:root,x:.1,y:.09,z,rx:PI/2,sides:10}));
 for(const z of [-.27,.27])wheels.push(prism(.035,.035,.07,black,{parent:root,x:-1.08,y:.035,z,rx:PI/2,sides:8}));
 const tiller=new THREE.Group();tiller.position.set(.1,.35,0);root.add(tiller);
 block(.04,1.0,.04,red,{parent:tiller,y:.5});
 block(.04,.04,.3,black,{parent:tiller,y:1.02});for(const z of [-.13,.13])block(.04,.14,.04,black,{parent:tiller,y:.95,z});
 const sockets={forks:[-.6,.09,0]};
 return {root,sockets,wheels,rolling:{contacts:[[-1.08,0,-.27],[-1.08,0,.27],[.1,0,-.12],[.1,0,.12]]},restOffset:0,update(state){const a=state.tiller??.35;tiller.rotation.z=-a;
  const v=new THREE.Vector3(0,1.02,0).applyAxisAngle(new THREE.Vector3(0,0,1),-a).add(tiller.position);
  sockets.handleL=[v.x,v.y,-.1];sockets.handleR=[v.x,v.y,.1];sockets.handle=[v.x,v.y,0];}};
}
