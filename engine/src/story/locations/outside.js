import * as THREE from 'three';
import { createStreetTree } from '../look/trees.js';
import { photoMat, block, prism, panel, glow, coronaSprite } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * Places seen from outside or at another scale, in the engine's 2000-era look:
 *
 * - `block-exterior`: a building seen from the street, the facade along X at z = 0 facing +Z. Options:
 *   `facade` 'plaster' (a rendered apartment block: windows as frames and glass, lit ones warm behind a
 *   curtain) or 'brick' (a brick building, one bay of a CC0 photo per bay and floor), `color`, `floors`,
 *   `bays`, `bay` (metres), `floorH`, `lit` ([[bay, floor], …] windows with the light on), `ground`
 *   'snow' / 'asphalt' / 'grass', `night` (street lamps on, dark sky) and `backdrop` (a view texture for
 *   the sky behind the roofs). Use `BLOCK.window(options, bay, floor)` for the centre of a window.
 * - `pc-interior`: inside a PC at the scale of a person. The floor is a circuit board (CC0 macro photo),
 *   memory modules stand as walls, a CPU cooler towers with its fan turning, capacitors stand about, the
 *   back of the case closes the space at z = -6 with an opening at x = 0 for a door (a prop).
 */
const PI=Math.PI;
const DEFAULTS={facade:'plaster',color:'#d8d0c0',floors:5,bays:7,bay:3.2,floorH:3.0,lit:[],ground:'asphalt',night:true,backdrop:null,trees:false};
export const BLOCK={
 window(options,b,f){const o={...DEFAULTS,...options};return [(b-(o.bays-1)/2)*o.bay,f*o.floorH+(o.facade==='brick'?o.floorH*.55:1.65),0];},
};

export function createBlockExterior(options={}){
 const o={...DEFAULTS,...options},scene=new THREE.Scene(),W=o.bays*o.bay,H=o.floors*o.floorH;
 const groundMat=o.ground==='snow'?photoMat('plaster',{color:'#e8ecf4',rough:1}):o.ground==='grass'?photoMat('grass',{rough:1}):photoMat('road-aggregate',{color:'#8a8884'});
 // `ground: 'none'` leaves the ground to another set (the far side of a street built from two blocks).
 // The ground runs past both ends of the block, so a long street does not end in the void.
 if(o.ground!=='none')block(Math.max(120,W+60),.1,60,groundMat,{parent:scene,y:-.05,z:20,tile:o.ground==='grass'?2:3,surface:'outside.ground'});
 // A path or pavement along the facade.
 block(W+6,.02,2.4,o.ground==='snow'?photoMat('plaster',{color:'#c8ccd4',rough:1}):photoMat('paving',{color:'#a8a49c'}),{parent:scene,y:.01,z:2.2,tile:1,surface:'outside.path'});
 const lit=new Set(o.lit.map(([b,f])=>`${b},${f}`));
 if(o.facade==='glass'){
  // A convention centre's glass curtain wall (CC0 photo of panes with sky in them), one photo every 10 m
  // across and 6.25 m up; the lobby behind the two lowest floors is lit and shows through warm; a deep
  // canopy over the entrance, glass doors under it.
  const frame=photoMat('metal-panels',{color:'#8a8e94',metal:.6,rough:.4});
  const g=new THREE.PlaneGeometry(W,H),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*W/10,uv.getY(i)*H/6.25);
  block(W,H,12,[frame,frame,frame,frame,frame,frame],{parent:scene,y:H/2,z:-6.02});
  const glassMat=new THREE.MeshStandardMaterial({map:photoTexture('glass-curtain'),roughness:.25,metalness:.35,color:o.glassColor??(o.night?'#7a8498':'#e8ecf2')});
  const front=new THREE.Mesh(g,glassMat);front.position.set(0,H/2,.0);scene.add(front);
  const lobbyH=Math.min(H,o.floorH*1.1),lg=new THREE.PlaneGeometry(W,lobbyH),luv=lg.attributes.uv;
  for(let i=0;i<luv.count;i++)luv.setXY(i,luv.getX(i)*W/10,luv.getY(i)*lobbyH/6.25);
  const lobby=new THREE.Mesh(lg,new THREE.MeshStandardMaterial({map:photoTexture('glass-curtain'),color:'#c8b8a0',emissive:'#ffd8a0',emissiveMap:photoTexture('glass-curtain'),emissiveIntensity:o.night?.75:.25,roughness:.3}));
  lobby.position.set(0,lobbyH/2,.01);scene.add(lobby);
  block(W+.4,.5,12.4,frame,{parent:scene,y:H+.25,z:-6});
  for(let x=-W/2;x<=W/2+.01;x+=10)block(.3,H,.4,frame,{parent:scene,x,y:H/2,z:.15});
  block(W*.36,.45,4.2,frame,{parent:scene,y:5.2,z:2.1});
  for(const x of [-W*.17,W*.17])prism(.15,.15,5.0,frame,{parent:scene,x,y:2.5,z:3.9,sides:8});
  const door=new THREE.MeshStandardMaterial({color:'#1a2028',roughness:.15,metalness:.4,emissive:'#3a2a18',emissiveIntensity:.4});
  for(let i=-4;i<=4;i++){panel(1.6,2.6,door,{parent:scene,x:i*1.8,y:1.3,z:.03});block(.08,2.7,.08,frame,{parent:scene,x:i*1.8+.9,y:1.35,z:.06,shadow:false});}
  if(o.night){for(const x of [-W*.12,0,W*.12]){const l=new THREE.PointLight('#ffd8a8',8,14,1.3);l.position.set(x,4.6,2);scene.add(l);}}
 }else if(o.facade==='brick'){
  block(W,H,12,photoMat('brick-bay',{rough:.95}),{parent:scene,y:H/2,z:-6,tile:o.bay});
  block(W+.3,.4,12.3,photoMat('metal-panels',{color:'#6a3a30'}),{parent:scene,y:H+.2,z:-6});
  for(const key of lit){const [b,f]=key.split(',').map(Number);const [x,y]=BLOCK.window(o,b,f);
   panel(o.bay*.46,o.floorH*.42,glow(new THREE.MeshBasicMaterial({color:'#ffcf80',transparent:true,opacity:.55})),{parent:scene,x:x-o.bay*.06,y:y-o.floorH*.08,z:.02});}
 }else{
  const wall=photoMat('plaster',{color:o.color,rough:.95});
  block(W,H,12,wall,{parent:scene,y:H/2,z:-6,tile:2});
  block(W+.4,.35,12.4,photoMat('metal-panels',{color:'#5a5c60'}),{parent:scene,y:H+.17,z:-6});
  const frame=photoMat('plastic',{color:'#ecebe6'}),dark=new THREE.MeshStandardMaterial({color:'#141a26',roughness:.2,metalness:.3});
  const curtain=new THREE.MeshBasicMaterial({map:photoTexture('cloth'),color:'#ffc878',toneMapped:false});
  for(let f=0;f<o.floors;f++)for(let b=0;b<o.bays;b++){
   const [x,y]=BLOCK.window(o,b,f),on=lit.has(`${b},${f}`),ww=1.3,wh=1.45;
   panel(ww,wh,on?curtain:dark,{parent:scene,x,y,z:.01});
   for(const dx of [-ww/2,0,ww/2])block(.06,wh,.06,frame,{parent:scene,x:x+dx,y,z:.03,shadow:false});
   for(const dy of [-wh/2,wh/2])block(ww+.06,.06,.06,frame,{parent:scene,x,y:y+dy,z:.03,shadow:false});
   block(ww+.2,.05,.18,photoMat('metal-panels',{color:'#8a8c90'}),{parent:scene,x,y:y-wh/2-.05,z:.09});
   if(on){const l=new THREE.PointLight('#ffc070',2.5,7,1.4);l.position.set(x,y,1.2);scene.add(l);}
  }
  // An entrance in the middle bay.
  block(1.6,2.3,.2,photoMat('wood',{color:'#4a3a30'}),{parent:scene,x:0,y:1.15,z:.05});
 }
 // A raised pavement with a kerb in front of the path, street trees in it (`trees`).
 if(o.trees){
  block(W+6,.12,3.2,photoMat('paving',{color:'#a8a49c'}),{parent:scene,y:.06,z:2.2,tile:1,surface:'outside.pavement'});
  block(W+6,.14,.18,photoMat('plaster',{color:'#9a9894'}),{parent:scene,y:.07,z:3.85});
  for(let i=0;i<Math.floor(W/7);i++){const x=-W/2+3.5+i*7;
   createStreetTree(scene,{base:new THREE.Vector3(x,.12,3.3),crown:[x,4.8,3.3],size:[1.9,1.4,1.7],seed:i+37,trunkHeight:2.6});}
 }
 // Street lamps along the path, lit at night.
 const lz=o.trees?3.55:4.2;
 for(let i=-1;i<=1;i++){const x=i*W/3+(o.trees?3.5:0);
  prism(.06,.08,4.2,photoMat('metal-panels',{color:'#3a3c40',metal:.5}),{parent:scene,x,y:2.1,z:lz,sides:6});
  block(.5,.12,.25,photoMat('metal-panels',{color:'#3a3c40',metal:.5}),{parent:scene,x,y:4.25,z:lz-.15});
  if(o.night){coronaSprite('#ffd8a0',1.2,{parent:scene,x,y:4.12,z:lz-.2,opacity:.6});const l=new THREE.PointLight('#ffd0a0',6,12,1.3);l.position.set(x,4.0,lz-.2);scene.add(l);}
 }
 if(o.backdrop){panel(W*4,W*2,new THREE.MeshBasicMaterial({map:photoTexture(o.backdrop),color:o.night?'#9a9aa0':'#ffffff'}),{parent:scene,y:H-W*.15,z:-30});}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={};
 return {scene,light:o.night?'room-night':'midday',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...o,W,H}};
}

export const PC_INTERIOR={door:[0,-5.9],floor:[[-6,6],[-6,6]]};

export function createPcInterior({gpu=false}={}){
 const scene=new THREE.Scene(),pcb=photoMat('pcb',{color:'#8aa078',rough:.6,metal:.2}),steel=photoMat('metal-panels',{color:'#5a5e66',metal:.6,rough:.4});
 block(14,.1,14,pcb,{parent:scene,y:-.05,tile:3.2,surface:'pc.floor'});
 // The door opens onto a supported passage behind the case wall.
 block(2.4,.1,5,pcb,{parent:scene,y:-.05,z:-8.5,tile:3.2,surface:'pc.entry-floor'});
 for(const x of [-1.25,1.25])block(.12,2.7,5,steel,{parent:scene,x,y:1.35,z:-8.5,tile:1.5});
 // The back of the case with its port shield, an opening at x = 0 for the door.
 for(const [a,b] of [[-7,-.6],[.6,7]])block(b-a,5,.3,steel,{parent:scene,x:(a+b)/2,y:2.5,z:-6.15,tile:1.5});
 block(1.2,2.75,.3,steel,{parent:scene,x:0,y:2.25+2.75/2,z:-6.15,tile:1.5});
 for(const x of [-7,7])block(.3,5,14,steel,{parent:scene,x,y:2.5,z:0,tile:1.5});
 // Memory modules: four tall boards with black chips.
 const chip=photoMat('plastic',{color:'#18191c',rough:.5});
 for(let i=0;i<4;i++){const x=-4.6+i*.7;
  block(.12,2.2,6,pcb,{parent:scene,x,y:1.1+.3,z:-1,tile:.8});
  block(.3,.3,6.2,photoMat('plastic',{color:'#2a2c30'}),{parent:scene,x,y:.15,z:-1});
  for(let k=0;k<6;k++)for(const s of [-1,1])block(.05,.6,.7,chip,{parent:scene,x:x+s*.085,y:1.5,z:-3.4+k*.95});
 }
 // CPU cooler: a ring of fins round a core, a fan turning on top.
 const fins=photoMat('metal-panels',{color:'#9aa0a8',metal:.8,rough:.3});
 block(2.6,.25,2.6,steel,{parent:scene,x:2.6,y:.12,z:-1.2});
 prism(.5,.5,1.6,photoMat('metal-panels',{color:'#c08050',metal:.8,rough:.35}),{parent:scene,x:2.6,y:1.05,z:-1.2,sides:10});
 for(let k=0;k<24;k++){const a=k/24*PI*2,f=block(1.0,1.6,.04,fins,{parent:scene,x:2.6+Math.cos(a)*.95,y:1.05,z:-1.2+Math.sin(a)*.95});f.rotation.y=-a;}
 const fan=new THREE.Group();fan.position.set(2.6,2.0,-1.2);scene.add(fan);
 prism(1.5,1.5,.12,photoMat('plastic',{color:'#1e1f22'}),{parent:scene,x:2.6,y:1.92,z:-1.2,sides:12,open:true});
 for(let k=0;k<7;k++){const blade=block(1.3,.03,.42,photoMat('plastic',{color:'#2a2c30'}),{parent:fan});blade.geometry.translate(.65,0,0);blade.rotation.set(.35,k/7*PI*2,0,'YXZ');}
 prism(.3,.3,.14,photoMat('plastic',{color:'#3a3c40'}),{parent:fan,sides:10});
 // Capacitors and small parts.
 const sleeve=['#2a3a6a','#1a1a1c','#5a2a2a'];
 [[-1.4,1.8],[-1.1,2.6],[-.6,1.4],[.8,2.9],[1.3,3.4],[4.6,1.6],[4.9,2.4],[4.2,3.6],[-1.8,-4.2],[3.0,-4.9],[4.8,-3.8],[-.9,3.8]].forEach(([x,z],i)=>{
  const h=.9+((i*37)%5)*.15;prism(.32,.32,h,photoMat('plastic',{color:sleeve[i%3],rough:.4}),{parent:scene,x,y:h/2,z,sides:10});
  prism(.3,.3,.04,photoMat('metal-panels',{color:'#c8ccd0',metal:.8}),{parent:scene,x,y:h+.02,z,sides:10,surface:`pc.capacitor${i}`});
 });
 // `gpu`: the graphics card standing in its slot along the front, two fans on its shroud facing the room,
 // and the bus from the processor to the slot: copper traces on the board with pulses running along them.
 const fans=[fan],pulses=[];
 if(gpu){
  const card=new THREE.Group();card.position.set(-1,0,4.3);scene.add(card);
  block(9.4,.45,.5,photoMat('plastic',{color:'#1a1b1e',rough:.5}),{parent:card,y:.22});
  block(9.0,.08,.36,photoMat('metal-panels',{color:'#c8a040',metal:.8,rough:.3}),{parent:card,y:.47});
  block(9.0,2.7,.12,photoMat('pcb',{color:'#3a4a3a',rough:.6,metal:.2}),{parent:card,y:1.85,tile:.9});
  block(8.6,2.3,.55,photoMat('plastic',{color:'#2a2c30',rough:.5}),{parent:card,y:1.95,z:-.33,tile:.8});
  block(8.62,.12,.57,photoMat('metal-panels',{color:'#8a8e96',metal:.7,rough:.35}),{parent:card,y:3.12,z:-.33});
  block(.12,3.4,.7,photoMat('metal-panels',{color:'#9aa0a8',metal:.7,rough:.35}),{parent:card,x:4.6,y:1.7,z:-.2,tile:.6});
  for(const fx of [-2.2,1.8]){
   prism(1.05,1.05,.06,photoMat('plastic',{color:'#151618'}),{parent:card,x:fx,y:1.95,z:-.62,rx:PI/2,sides:12,open:true});
   const f=new THREE.Group();f.position.set(fx,1.95,-.64);f.rotation.x=PI/2;card.add(f);
   for(let k=0;k<9;k++){const blade=block(.95,.025,.32,photoMat('plastic',{color:'#26282c'}),{parent:f});blade.geometry.translate(.47,0,0);blade.rotation.set(.4,k/9*PI*2,0,'YXZ');}
   prism(.22,.22,.08,photoMat('plastic',{color:'#3a3c40'}),{parent:f,sides:10});
   fans.push(f);
  }
  const copper=photoMat('metal-panels',{color:'#b87a40',metal:.8,rough:.35});
  const pulse=glow(new THREE.MeshBasicMaterial({color:'#7ad8ff',transparent:true,opacity:.95}));
  for(let i=0;i<8;i++){const x=2.05+i*.15;
   block(.06,.012,3.9,copper,{parent:scene,x,y:.006,z:2.0,shadow:false});
   for(let k=0;k<3;k++){const m=block(.08,.02,.45,pulse,{parent:scene,x,y:.02,z:0,shadow:false});pulses.push({m,phase:(k/3+i*.137)%1});}
  }
  const l=new THREE.PointLight('#7ad8ff',6,6,1.4);l.position.set(2.6,.6,2);scene.add(l);
 }
 // Light: a cool fill, LED glows on the board, a warm light over the door.
 const fill=new THREE.PointLight('#7aa0ff',30,18,1.0);fill.position.set(0,5,3);scene.add(fill);
 const front=new THREE.PointLight('#c0c8e0',14,10,1.0);front.position.set(1.5,3,-2.5);scene.add(front);
 for(const [x,z,c] of [[-3,2,'#40ff80'],[3.5,2.5,'#40a0ff'],[-2,-4.5,'#ff8040']]){coronaSprite(c,.9,{parent:scene,x,y:.25,z,opacity:.8});const l=new THREE.PointLight(c,2.5,4,1.4);l.position.set(x,.5,z);scene.add(l);}
 const doorLight=new THREE.PointLight('#ffe0b0',12,8,1.1);doorLight.position.set(0,3.2,-4.8);scene.add(doorLight);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'pc.door':{p:[0,-5.2],ry:PI,kind:'spot'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...PC_INTERIOR},
  update(t){fan.rotation.y=t*7;for(const f of fans.slice(1))f.rotation.y=t*9;for(const p of pulses)p.m.position.z=.15+((t*.9+p.phase)%1)*3.75;}};
}
