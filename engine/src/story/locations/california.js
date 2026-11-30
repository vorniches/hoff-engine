import * as THREE from 'three';
import { block, gable, panel, photoMat, prism } from '../look/blocks.js';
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

function palm(parent,x,z,height) {
  const bark=photoMat('wood',{color:'#8e7358'});
  const leaf=photoMat('grass',{color:'#657b4a',side:THREE.DoubleSide});
  prism(.11,.18,height,bark,{parent,x,y:height/2,z,sides:7,tile:.65});
  const crown=new THREE.Group();crown.position.set(x,height,z);parent.add(crown);
  for(let i=0;i<9;i++){
    const frond=new THREE.Group();frond.rotation.y=i*2.399;crown.add(frond);
    const reach=1.35+(i%3)*.17,drop=.45+(i%2)*.27;
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0, -.26,.22,reach*.48, 0,.3,reach*.56,
      0,0,0, 0,.3,reach*.56, .26,.22,reach*.48,
      -.26,.22,reach*.48, 0,-drop,reach, 0,.3,reach*.56,
      0,.3,reach*.56, 0,-drop,reach, .26,.22,reach*.48,
    ],3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute([.5,0,0,.5,.5,.55,.5,0,.5,.55,1,.5,0,.5,.5,1,.5,.55,.5,.55,.5,1,1,.5],2));
    geometry.computeVertexNormals();
    const mesh=new THREE.Mesh(geometry,leaf);mesh.castShadow=true;frond.add(mesh);
  }
}

/** Stucco bungalow, garage, driveway and curb in a California suburb. */
export function createBungalow() {
  const scene=new THREE.Scene();
  block(72,.16,48,lawn,{parent:scene,y:-.09,z:1,tile:2,surface:'garden.ground'});
  block(72,.12,7,asphalt,{parent:scene,y:-.12,z:12.5,tile:2,surface:'garden.road'});
  block(72,.07,1.45,concrete,{parent:scene,y:-.035,z:8.42,tile:1.5,surface:'garden.walk'});
  block(72,.17,.18,concrete,{parent:scene,y:-.035,z:9.16});
  block(4.5,.1,9.3,concrete,{parent:scene,x:-1.35,y:-.05,z:4.65,tile:1.7,surface:'garden.drive'});
  block(1.13,.09,1.1,concrete,{parent:scene,x:1.1,y:-.045,z:.48,tile:.9});
  for(const z of [1.7,3.8,5.9,7.9])block(4.44,.002,.013,asphalt,{parent:scene,x:-1.35,y:.001,z,shadow:false}).userData.decal=true;
  house(scene,.6,0,stucco,true);
  house(scene,13,-1,photoMat('painted-plaster',{color:'#c1b19b'}));
  house(scene,-13,-.7,photoMat('painted-plaster',{color:'#d2bf92'}));
  house(scene,-10,22,photoMat('painted-plaster',{color:'#c6b4a6'}));
  house(scene,10,23,photoMat('painted-plaster',{color:'#dbb497'}));
  for(const [x,z,h] of [[5.6,3.4,5.8],[-6.3,1,6.6],[11.3,5.8,5.9],[-13,17,6.9],[8.7,18,6.8]])palm(scene,x,z,h);
  return {scene,light:'midday',shadowMap:2048};
}

/** Broad commercial junction, with the stop line and crosswalk at x=6. */
export function createBoulevard() {
  const scene=new THREE.Scene();
  block(95,.1,49,asphalt,{parent:scene,y:-.05,tile:2,surface:'boulevard.road'});
  for(const z of [-8.7,8.7]){
    block(95,.17,4.25,concrete,{parent:scene,y:-.035,z,tile:1.7,surface:'boulevard.walk'});
    block(95,.15,.22,concrete,{parent:scene,y:-.04,z:z>0?6.6:-6.6});
  }
  block(12,.19,49,asphalt,{parent:scene,x:-1,y:-.125,tile:2});
  const marking=(w,d,x,z)=>block(w,.004,d,white,{parent:scene,x,y:.003,z,shadow:false});
  for(const x of [-36,-29,-22,-15,-9,12,20,28,36])marking(3,.09,x,0);
  marking(.32,6,6.2,3.05);
  for(let i=-6;i<=6;i++)marking(2.2,.41,4.6,i*.92);
  for(const [x,z,w,wallColor] of [[-19,-12,8,'#cfbca6'],[-10,-12,8,'#a8b8ba'],[9,-12,9,'#c7a48a'],[19,-12,9,'#d7c7a2'],[28,-12,8,'#a8b2ad'],[30,12,11,'#ccbb96']]){
    const facing=z<0?1:-1;
    const wall=photoMat('painted-plaster',{color:wallColor});
    block(w,3.4,5,wall,{parent:scene,x,y:1.7,z:z-2.5*facing,tile:1.5});
    block(w+.28,.19,.3,trim,{parent:scene,x,y:3.37,z});
    block(w-.4,.13,1.2,trim,{parent:scene,x,y:2.48,z:z+.42*facing});
    for(let i=-1;i<=1;i++){
      block(w/3.5,1.57,.14,glass,{parent:scene,x:x+i*w/3.6,y:1.25,z:z+.08*facing});
      block(.05,1.63,.18,trim,{parent:scene,x:x+i*w/3.6,y:1.25,z:z+.1*facing});
    }
  }
  for(const [x,z,h] of [[-16,-9.6,5.6],[15,-9.5,6.5],[21,9.9,5.4]])palm(scene,x,z,h);
  return {scene,light:'midday',shadowMap:2048};
}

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

/** Domestic kitchen with a real window opening and a seated table anchor. */
export function createKitchen() {
  const wall=photoMat('painted-plaster',{color:'#dbcfab'});
  const scene=room(photoMat('wood-floor',{color:'#c8ae88'}),wall);
  const wood=photoMat('wood',{color:'#a47f5b'});
  for(const [w,h,x,y] of [[7,1.14,0,.57],[7,.37,0,2.665],[2.25,1.34,-2.375,1.81],[2.25,1.34,2.375,1.81]]){
    block(w,h,.12,wall,{parent:scene,x,y,z:-2.45,tile:1.5});
  }
  panel(7,3,new THREE.MeshBasicMaterial({map:photoTexture('view-day')}),{parent:scene,y:1.5,z:-3.2});
  for(const x of [-1.25,0,1.25])block(.065,1.34,.10,white,{parent:scene,x,y:1.81,z:-2.37});
  for(const y of [1.14,2.48])block(2.56,.075,.22,white,{parent:scene,y,z:-2.37});
  block(3.9,.87,.61,wood,{parent:scene,x:-.56,y:.435,z:-2.04});
  block(3.98,.045,.67,concrete,{parent:scene,x:-.56,y:.887,z:-2.02});
  for(const x of [-2.2,-1.56,-.92,-.28,.36,1]){
    block(.56,.68,.045,wood,{parent:scene,x,y:.4,z:-1.71});
    block(.14,.02,.033,trim,{parent:scene,x:x+.11,y:.64,z:-1.68});
  }
  table(scene,0,.78,.26,1.65,.86,'kitchen.table');
  block(.42,.055,.4,wood,{parent:scene,y:.45,z:-.64,surface:'kitchen.seat'});
  block(.42,.44,.038,wood,{parent:scene,y:.70,z:-.83});
  for(const x of [-.17,.17])for(const z of [-.80,-.48])block(.037,.43,.037,wood,{parent:scene,x,y:.215,z});
  return {scene,light:'midday',shadowMap:2048,anchors:{'kitchen.chair':{p:[0,-.64],ry:0,support:'kitchen.seat'}}};
}

/** Public agency counter, with office partitions and a recessed service window. */
export function createServiceCounter() {
  const wall=photoMat('painted-plaster',{color:'#b0b4a0'});
  const scene=room(photoMat('driveway-concrete',{color:'#a19c89'}),wall);
  block(7,2.85,.13,wall,{parent:scene,y:1.425,z:-2.9,tile:1.6});
  const front=photoMat('wood-paneling',{color:'#799292'});
  block(4.7,.91,.52,front,{parent:scene,y:.455,z:0});
  block(4.78,.07,.63,concrete,{parent:scene,y:.945,z:0,surface:'service.counter'});
  for(const x of [-2.16,-.76,.76,2.16])block(.055,1.47,.085,trim,{parent:scene,x,y:1.72,z:.01});
  block(4.6,.19,.3,front,{parent:scene,y:2.39,z:0});
  const divider=new THREE.MeshStandardMaterial({color:'#a5bcbc',transparent:true,opacity:.18,roughness:.2});
  for(const x of [-1.46,0,1.46])panel(1.37,1.06,divider,{parent:scene,x,y:1.79,z:.01});
  for(const x of [-1.5,1.5])block(.5,.32,.50,front,{parent:scene,x,y:.16,z:-.75});
  return {scene,light:'office-morning',shadowMap:2048};
}

/** Late-shift back office with an open desk for the story's workstation. */
export function createBackOffice(){
  const wall=photoMat('painted-plaster',{color:'#8c9286'});
  const scene=room(photoMat('carpet',{color:'#6b6d59'}),wall);
  const divider=photoMat('fabric',{color:'#636e66'});
  block(7,2.85,.13,wall,{parent:scene,y:1.425,z:-2.3,tile:1.5});
  block(2.28,1.34,.075,divider,{parent:scene,x:.12,y:.67,z:-1.45,tile:1.2});
  block(.065,1.34,2,divider,{parent:scene,x:1.3,y:.67,z:-.46,tile:1.2});
  table(scene,0,.75,-.91,1.78,.93,'processor.desk');
  block(7,.12,6,photoMat('ceiling-tiles'),{parent:scene,y:2.86,z:.34});
  return {scene,light:'office-night',shadowMap:1024};
}
