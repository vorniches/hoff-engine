import * as THREE from 'three';
import { block, coronaSprite, gable, glow, panel, photoMat, prism } from '../look/blocks.js';

const PI = Math.PI;
import { canvasTexture } from '../kit.js';
import { photoTexture } from '../look/photo.js';

const concrete = photoMat('driveway-concrete', {color:'#cac1ae'});
const stucco = photoMat('painted-plaster', {color:'#e4c8a9'});
const asphalt = photoMat('road-aggregate', {color:'#b0aaa1'});
const lawn = photoMat('grass', {color:'#889858'});
const trim = photoMat('wood', {color:'#665649'});
const glass = photoMat('plastic', {color:'#576c72', rough:.25});
const paint = photoMat('painted-plaster', {color:'#f9edcf'});
const white = photoMat('painted-plaster', {color:'#eee4c6'});
const roof = photoMat('roof-tiles', {color:'#aa6445'});

function house(parent, x, z, color=stucco, entrance=false) {
  block(3.9,2.52,5,color,{parent,x:x-2.85,y:1.26,z:z-2.5,tile:1.6});
  if(entrance){
    block(1.48,2.52,4.85,color,{parent,x:x-.16,y:1.26,z:z-2.575,tile:1.6});
    block(3.24,2.52,4.85,color,{parent,x:x+3.18,y:1.26,z:z-2.575,tile:1.6});
    block(.98,.36,4.85,color,{parent,x:x+1.07,y:2.34,z:z-2.575,tile:1.6});
    block(.99,2.16,.06,trim,{parent,x:x+1.07,y:1.08,z:z-.85});
    for(const dx of [.57,1.56])block(.085,2.19,.13,trim,{parent,x:x+dx,y:1.095,z:z-.10});
    block(1.07,.09,.13,trim,{parent,x:x+1.07,y:2.15,z:z-.10});
  }else block(5.7,2.52,4.85,color,{parent,x:x+1.95,y:1.26,z:z-2.575,tile:1.6});
  gable(9.6,5.1,.94,roof,{parent,x,y:2.52,z:z-2.5,tile:1.1});
  block(9.7,.18,.18,trim,{parent,x,y:2.48,z:z+.14});
  block(3.2,2.15,.095,photoMat('metal-panels',{color:'#ded0b5'}),{parent,x:x-2.55,y:1.075,z:z+.026});
  for(let i=1;i<5;i++)block(3.2,.018,.072,trim,{parent,x:x-2.55,y:.43*i,z:z+.065});
  windows(parent,x+2.55,z-.10,1.66,2.15,.92);
}

function windows(parent,x,z,y,w,h) {
  block(w+.08,h+.08,.075,trim,{parent,x,y,z});
  block(w,h,.04,glass,{parent,x,y,z:z+.055});
  block(.026,h,.05,white,{parent,x,y,z:z+.078});
  block(w,.026,.05,white,{parent,x,y,z:z+.078});
}


export { createBungalow, createBoulevard } from './california-exterior.js';

function room(floor, wall) {
  const scene=new THREE.Scene();
  block(7,.13,7,floor,{parent:scene,y:-.065,tile:1.5,surface:'room.floor'});
  for(const x of [-3.5,3.5])block(.12,2.85,7,wall,{parent:scene,x,y:1.425,tile:1.8});
  return scene;
}

function table(parent,x,y,z,w,d,name) {
  const wood=photoMat('wood',{color:'#b28863'});
  block(w,.048,d,wood,{parent,x,y:y-.024,z,surface:name});
  for(const dx of [-w/2+.065,w/2-.065])for(const dz of [-d/2+.065,d/2-.065]){
    block(.055,y-.048,.055,wood,{parent,x:x+dx,y:(y-.048)/2,z:z+dz});
  }
}

/**
 * Domestic kitchen with a real window opening and a seated table anchor. Options: `view` (the photo
 * behind the window, default 'view-day'; 'view-night' after dark), `ceiling` (a ceiling with a dome
 * light, and wall cabinets either side of the window; off by default so older stories keep their look),
 * `lamp` (the dome light is on: a bulb glow and a warm point light over the table).
 */
export function createKitchen({view='view-day',ceiling=false,lamp=false}={}) {
  const wall=photoMat('painted-plaster',{color:'#dbcfab'});
  const scene=room(photoMat('wood-floor',{color:'#c8ae88'}),wall);
  const wood=photoMat('wood',{color:'#a47f5b'});
  block(7,2.85,.13,wall,{parent:scene,y:1.425,z:3.47,tile:1.6});
  block(7,.09,.04,white,{parent:scene,y:.045,z:3.38,tile:1.5});
  for(const [w,h,x,y] of [[7,1.14,0,.57],[7,.37,0,2.665],[2.25,1.34,-2.375,1.81],[2.25,1.34,2.375,1.81]]){
    block(w,h,.12,wall,{parent:scene,x,y,z:-2.45,tile:1.5});
  }
  panel(7,3,new THREE.MeshBasicMaterial({map:photoTexture(view)}),{parent:scene,y:1.5,z:-3.2});
  for(const x of [-1.25,0,1.25])block(.065,1.34,.10,white,{parent:scene,x,y:1.81,z:-2.37});
  for(const y of [1.14,2.48])block(2.56,.075,.22,white,{parent:scene,y,z:-2.37});
  block(3.9,.87,.61,wood,{parent:scene,x:-.56,y:.435,z:-2.04});
  block(3.98,.045,.67,concrete,{parent:scene,x:-.56,y:.887,z:-2.02,surface:'kitchen.counter'});
  for(const x of [-2.2,-1.56,-.92,-.28,.36,1]){
    block(.56,.68,.045,wood,{parent:scene,x,y:.4,z:-1.71});
    block(.14,.02,.033,trim,{parent:scene,x:x+.11,y:.64,z:-1.68});
  }
  table(scene,0,.78,.26,1.65,.86,'kitchen.table');
  block(.42,.055,.4,wood,{parent:scene,y:.45,z:-.64,surface:'kitchen.seat'});
  block(.42,.44,.038,wood,{parent:scene,y:.70,z:-.83});
  for(const x of [-.17,.17])for(const z of [-.80,-.48])block(.037,.43,.037,wood,{parent:scene,x,y:.215,z});
  if(ceiling){
    block(7.2,.1,6.2,photoMat('plaster',{color:'#ece6d6'}),{parent:scene,y:2.9,z:.5,tile:1.2});
    // Wall cabinets either side of the window, doors with a pull each.
    for(const x of [-2.35,2.35]){
      block(1.9,.72,.34,wood,{parent:scene,x,y:2.06,z:-2.22});
      for(const dx of [-.47,.47]){block(.9,.66,.02,wood,{parent:scene,x:x+dx,y:2.06,z:-2.04});block(.02,.12,.025,trim,{parent:scene,x:x+dx+(dx<0?.38:-.38),y:1.82,z:-2.02});}
    }
    // A flush dome light over the table.
    const shade=new THREE.MeshStandardMaterial({color:'#f4ead4',emissive:'#ffe2b0',emissiveIntensity:lamp?.9:0,roughness:.6,flatShading:true});
    prism(.16,.2,.09,shade,{parent:scene,sides:10,y:2.8,z:.26});
    prism(.05,.05,.02,photoMat('metal-grime',{color:'#b8a878',metal:.5}),{parent:scene,sides:8,y:2.84,z:.26});
    if(lamp){
      coronaSprite('#ffd9a0',.7,{parent:scene,y:2.74,z:.26,opacity:.55});
      const bulb=new THREE.PointLight('#ffd6a0',3.2,7,1.4);bulb.position.set(0,2.55,.26);scene.add(bulb);
    }
  }
  return {scene,light:'midday',shadowMap:2048,anchors:{'kitchen.chair':{p:[0,-.64],ry:0,support:'kitchen.seat'}}};
}

/** Public agency counter, with office partitions and a recessed service window. */
/**
 * Option `signs` ({main, window, display: arrays of lines}) replaces the hall's sign texts, so the same
 * counter serves as another public office (an agency's staff security office). Default: a California DMV.
 */
export function createServiceCounter({signs={}}={}) {
  const wall=photoMat('painted-plaster',{color:'#decfb4'}),oak=photoMat('wood-paneling',{color:'#ad8861'});
  const steel=photoMat('metal-grime',{color:'#838986'}),edge=photoMat('plastic',{color:'#394a47'});
  const scene=room(photoMat('paving',{color:'#aaada2'}),wall);
  const label=(w,h,lines,bg,ink,x,y,z)=>{
    const t=canvasTexture(512,Math.round(512*h/w),(ctx,_,cw,ch)=>{
      ctx.fillStyle=bg;ctx.fillRect(0,0,cw,ch);ctx.fillStyle=ink;ctx.textAlign='center';ctx.textBaseline='middle';
      lines.forEach((line,i)=>{ctx.font='bold '+Math.floor(ch/(lines.length*1.50))+'px Arial';ctx.fillText(line,cw/2,ch*(i+.5)/lines.length,cw*.91);});
    });t.set(lines.join(' '));
    panel(w,h,new THREE.MeshStandardMaterial({map:t.texture,roughness:.72}),{parent:scene,x,y,z});
  };
  block(7,2.85,.13,wall,{parent:scene,y:1.425,z:-2.9,tile:1.5});
  block(7,1.10,.055,oak,{parent:scene,y:.55,z:-2.80,tile:1.35});
  block(7,.09,.08,steel,{parent:scene,y:1.10,z:-2.77});
  block(7,.06,6,photoMat('ceiling-tiles',{color:'#dad9ca'}),{parent:scene,y:2.85,tile:.65});
  for(const x of [-1.6,.95])block(.48,.045,1.12,new THREE.MeshBasicMaterial({color:'#fff3ce'}),{parent:scene,x,y:2.80,z:-1.30});
  label(2.42,.43,signs.main??['CALIFORNIA DMV'],'#365451','#f6f1db',-.24,2.12,-2.81);
  for(const x of [-2.63,2.48]){
    block(.84,1.35,.49,steel,{parent:scene,x,y:.675,z:-2.50});
    for(let i=0;i<4;i++){
      const y=.18+.32*i;
      block(.76,.285,.045,photoMat('metal-panels',{color:'#b8b6a7'}),{parent:scene,x,y,z:-2.22});
      block(.18,.032,.055,edge,{parent:scene,x,y:y+.055,z:-2.17});
    }
  }
  block(5.42,.91,.53,oak,{parent:scene,y:.455,tile:1.4});
  block(5.50,.07,.69,photoMat('driveway-concrete',{color:'#9fa39a'}),{parent:scene,y:.945,surface:'service.counter',tile:.69});
  block(5.51,.028,.032,steel,{parent:scene,y:.941,z:.354});
  for(const x of [-2.52,-.91,.91,2.52]){
    block(.056,1.41,.077,edge,{parent:scene,x,y:1.69});
  }
  const divider=new THREE.MeshStandardMaterial({color:'#b7ccca',transparent:true,opacity:.105,depthWrite:false});
  for(const x of [-1.71,0,1.71]){
    const central=x===0,w=central?1.77:1.53,base=central?1.34:1.18;
    panel(w,2.29-base,divider,{parent:scene,x,y:(base+2.29)/2,z:.003});
    block(w,.025,.039,steel,{parent:scene,x,y:base});
  }
  block(5.12,.12,.17,edge,{parent:scene,y:2.34});
  label(.90,.20,signs.window??['REGISTRATION'],'#35534f','#f6f0dc',0,2.35,.091);
  // Slotted forms rack and the public copy of the service notice.
  for(let i=0;i<3;i++){
    block(.25,.22,.032,photoMat('paper',{color:'#e4ddc4'}),{parent:scene,x:-1.25+i*.027,y:1.10+i*.019,z:-.05,rx:-.21});
  }
  block(.42,.075,.16,edge,{parent:scene,x:-1.23,y:1.016,z:-.04});
  label(.64,.39,signs.display??['NOW SERVING','B 047'],'#263834','#e7ba77',1.50,1.82,-2.80);
  return {scene,light:'office-morning',shadowMap:2048};
}

/**
 * Citation processor's back office after hours: rows of cubicles with their monitors off, filing
 * cabinets, a window with half-open blinds on the night outside, ceiling troffers of which only the one
 * over the story's desk is on, and a laser printer beside that desk's workstation.
 */
export function createBackOffice(){
  const wall=photoMat('painted-plaster',{color:'#8c9286'});
  const scene=room(photoMat('carpet',{color:'#6b6d59'}),wall);
  const divider=photoMat('fabric',{color:'#636e66'}),rail=photoMat('metal-panels',{color:'#8d918c'});
  const beige=photoMat('plastic',{color:'#c9c1ad'}),dark=photoMat('plastic',{color:'#1b1e1f',rough:.3});
  const steelGrey=photoMat('metal-panels',{color:'#9a9d98',rough:.5});
  // Back wall with a window: night glass, half-open blinds.
  block(7,.85,.13,wall,{parent:scene,y:.425,z:-2.3,tile:1.5});
  block(7,.65,.13,wall,{parent:scene,y:2.525,z:-2.3,tile:1.5});
  block(1.45,1.35,.13,wall,{parent:scene,x:-2.775,y:1.525,z:-2.3,tile:1.5});
  block(2.85,1.35,.13,wall,{parent:scene,x:2.075,y:1.525,z:-2.3,tile:1.5});
  panel(2.7,1.35,new THREE.MeshBasicMaterial({color:'#0e1626'}),{parent:scene,x:-.7,y:1.525,z:-2.33});
  for(const [x,y] of [[-1.7,1.3],[-1.2,1.42],[-.3,1.25],[.2,1.5],[-.9,1.62]])panel(.035,.035,new THREE.MeshBasicMaterial({color:'#e8c27a'}),{parent:scene,x,y,z:-2.32});
  const slat=photoMat('plastic',{color:'#c8c6bb'});
  for(let k=0;k<16;k++)block(2.74,.012,.06,slat,{parent:scene,x:-.7,y:2.17-k*.04-(k>9?.38:0),z:-2.2,rx:.9,shadow:false});
  // Ceiling: tiles and troffers; the one above the story's desk is on.
  block(7,.12,6,photoMat('ceiling-tiles'),{parent:scene,y:2.86,z:.34});
  for(const [x,z,on] of [[0,-.7,true],[-2.2,-.7,false],[2.2,-.7,false],[0,1.6,false],[-2.2,1.6,false],[2.2,1.6,false]]){
    block(1.2,.04,.6,on?glow(new THREE.MeshBasicMaterial({color:'#f2f0e4'})):photoMat('plastic',{color:'#b9bbb4'}),{parent:scene,x,y:2.79,z,shadow:false});
  }
  const lamp=new THREE.PointLight('#f4eedb',22,6,1.4);lamp.position.set(0,2.55,-.55);scene.add(lamp);
  // The story's cubicle: back panel, side panel, desk.
  block(2.28,1.34,.075,divider,{parent:scene,x:.12,y:.67,z:-1.45,tile:1.2});
  block(.065,1.34,2,divider,{parent:scene,x:1.3,y:.67,z:-.46,tile:1.2});
  block(.065,1.34,2,divider,{parent:scene,x:-1.06,y:.67,z:-.46,tile:1.2});
  for(const x of [-1.06,1.3])block(.08,.04,2,rail,{parent:scene,x,y:1.36,z:-.46});
  table(scene,0,.75,-.91,1.78,.93,'processor.desk');
  // Laser printer on the desk, its ready lamp lit.
  block(.42,.24,.38,beige,{parent:scene,x:.62,y:.87,z:-1.06});
  block(.3,.012,.2,dark,{parent:scene,x:.62,y:.996,z:-1.0,shadow:false});
  block(.016,.016,.01,glow(new THREE.MeshBasicMaterial({color:'#62e07a'})),{parent:scene,x:.78,y:.95,z:-.866,shadow:false});
  // Office chair, pushed in; a person sits on it at 'processor.chair', facing the desk.
  officeChair(scene,-.62,.05,'processor.seat');
  // Neighbouring cubicles, dark: desks with monitors off, chairs.
  for(const [x,z,ry] of [[-2.3,-.91,0],[2.5,-.91,0],[-2.3,2.1,PI],[-.2,2.1,PI]]){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
    block(2.2,1.34,.075,divider,{parent:g,y:.67,z:-.54,tile:1.2});
    table(g,0,.75,0,1.6,.88,null);
    block(.4,.34,.36,beige,{parent:g,x:-.2,y:.92,z:-.1});
    block(.31,.24,.01,dark,{parent:g,x:-.2,y:.94,z:.085,shadow:false});
    block(.44,.025,.16,beige,{parent:g,x:-.2,y:.765,z:.22});
    officeChair(g,-.2,.7);
  }
  // Filing cabinets on the left wall.
  for(const z of [-1.6,-.95,-.3]){
    block(.62,1.32,.46,steelGrey,{parent:scene,x:-3.18,y:.66,z,ry:PI/2});
    for(let k=0;k<4;k++)block(.12,.025,.02,rail,{parent:scene,x:-2.94,y:.25+k*.31,z});
  }
  const anchors={'processor.chair':{p:[-.62,.05],ry:Math.PI,kind:'seat',support:'processor.seat'}};
  return {scene,light:'office-night',shadowMap:1024,anchors};
}

function officeChair(parent,x,z,surface=false){
  const fabric=photoMat('fabric',{color:'#2f3434'}),metal=photoMat('metal-panels',{color:'#4a4d4e'});
  block(.48,.08,.46,fabric,{parent,x,y:.47,z,surface});
  block(.46,.5,.07,fabric,{parent,x,y:.8,z:z+.24});
  prism(.025,.025,.4,metal,{parent,x,y:.25,z,sides:6});
  for(let k=0;k<5;k++){const a=k*2*PI/5;block(.32,.03,.04,metal,{parent,x:x+Math.cos(a)*.15,y:.05,z:z+Math.sin(a)*.15,ry:-a});}
}
