import * as THREE from 'three';
import { canvasTexture, rng } from '../kit.js';
import { block, gable, panel, photoMat, prism, glow, coronaSprite, coronaTexture } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { createStreetTree } from '../look/trees.js';
import { createFanPalm } from '../look/palms.js';
import { createCar } from '../vehicles.js';

/**
 * Outdoor sets of a Los Angeles suburb, built full: no vacant lots, no bare horizon.
 *
 * - `createBungalow`: a residential street of single-storey stucco ranch houses on both sides, the
 *   hero house at the origin (front door towards +Z), driveways, lawns, Washingtonia palms in rows,
 *   wooden utility poles with sagging wires, bins at the kerb, parked cars, a second row of roofs and
 *   trees behind, and the San Gabriel-like range on a backdrop ring.
 * - `createBoulevard`: a wide commercial boulevard along X with strip malls and their signs on both
 *   sides, a gas station, a billboard, palms and cobra-head street lights, a cross street at x = -1,
 *   the stop line at x = 6. The boulevard runs straight for 300 m to -X, so a low sun at azimuth 180
 *   (preset `california-sunset`) sets at the far end of the road, behind palms and poles.
 *   Options: `dusk` (signs and windows lit, lamps on), `signs` (rename stores: {'AUTO PARTS': 'BOOKS'}, or
 *   {'AUTO PARTS': {text: 'BOOKS', roof: 1.5}} to lift the sign onto a welded frame on the roof),
 *   `range` (false: no mountains, a flat horizon with a tree line, for a flat coast such as Florida; the
 *   same option on `createBungalow`).
 *
 * Surfaces are photo textures; words exist only on signs. Layout constants are exported in `CALIFORNIA`.
 */
const PI=Math.PI;
const M=(name,color,o={})=>photoMat(name,{color,...o});
const stucco=M('painted-plaster','#e4c8a9'),paint=M('painted-plaster','#f9edcf'),roof=M('roof-tiles','#aa6445');
const concrete=M('driveway-concrete','#cac1ae'),asphalt=M('road-aggregate','#a9a399'),lawn=M('grass','#8a9a58'),dry=M('grass','#a99d6a');
const trim=M('wood','#665649'),glass=M('plastic','#4f646c',{rough:.2}),white=M('painted-plaster','#eee4c6');
const STUCCO=['#e4c8a9','#d9b99a','#cdbf9f','#e8d9bd','#c9b49c','#dcc3a0','#bfb59a','#e2cdb1','#d3a98a','#c4bba7'];
const ROOFS=['#aa6445','#9a5a40','#8c8478','#7d7468','#b06a48','#6f6a63'];

export const CALIFORNIA=Object.freeze({
 street:{roadZ:[9.3,15.7],northKerb:9.16,southKerb:15.85,south:26},
 boulevard:{half:6.6,walk:4.2,cross:-1,stopLine:6.2,length:300},
});

/* ---------------- Shared pieces ---------------- */

const brick=M('bricks','#b77e61'), fascia=M('wood','#d7cdb6');
const reflection=M('camry-glass','#9baab0',{rough:.35});
function garageDoor(g,x,z,detailed){
 const width=3.24,frame=M('wood','#887761'),door=M('painted-plaster','#d9c8ac');
 block(width+.17,2.25,.12,frame,{parent:g,x,y:1.125,z});
 for(let row=0;row<5;row++){
  const y=.224+row*.43;
  block(width,.406,.07,door,{parent:g,x,y,z:z+.088,tile:.65});
  if(detailed)for(let col=0;col<4;col++){
   const cx=x+(col-1.5)*.775;
   block(.68,.27,.030,frame,{parent:g,x:cx,y,z:z+.129});
   block(.635,.224,.036,row===4?reflection:door,{parent:g,x:cx,y,z:z+.149,tile:.65});
  }
 }
}
function coveredEntry(g,x,z,width){
 const canopy=gable(width,1.56,.53,roof,{parent:g,x,y:2.27,z:z+.52,ry:PI/2,tile:.74});
 canopy.scale.x=1.56/width;canopy.scale.z=width/1.56;
 for(const side of [-1,1]){
  const cx=x+side*(width/2-.16);
  block(.31,.43,.31,brick,{parent:g,x:cx,y:.215,z:z+1.10,tile:.55});
  block(.13,1.82,.13,fascia,{parent:g,x:cx,y:1.34,z:z+1.10});
 }
 block(width,.15,.15,fascia,{parent:g,x,y:2.23,z:z+1.1});
}
function chimney(g,x,z){
 block(.81,3.83,.68,brick,{parent:g,x,y:1.915,z,tile:.72});
 block(.94,.13,.81,concrete,{parent:g,x,y:3.85,z});
 prism(.16,.18,.27,M('metal-grime','#716859'),{parent:g,x,y:4.04,z,sides:10});
}
function planting(g,x,z){
 const leaves=M('grass','#596943'),soil=M('driveway-concrete','#97836b');
 block(2.4,.15,.76,soil,{parent:g,x,y:.075,z,tile:.64});
 for(let i=0;i<5;i++){
  const shrub=new THREE.Mesh(new THREE.IcosahedronGeometry(.41,0),leaves);
  shrub.scale.set(1.05,.72+(i%3)*.17,.82);shrub.rotation.y=i*1.7;
  shrub.position.set(x+(i-2)*.44,.32,z+(i%2)*.10);shrub.castShadow=true;g.add(shrub);
 }
}

/** The hero's house, as first built (the story's door, path and driveway positions depend on it). */
function heroHouse(parent, x, z, color=stucco, entrance=false) {
  block(3.9,2.52,5,color,{parent,x:x-2.85,y:1.26,z:z-2.70,tile:1.6});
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
  garageDoor(parent,x-2.55,z-.174,true);
  coveredEntry(parent,x+1.12,z,3.2);
  chimney(parent,x+3.68,z-2.85);
  windows(parent,x+2.86,z-.10,1.48,1.62,1.16);
  sideWindows(parent,x,z);
  planting(parent,x+3.1,z+.53);
  // A projecting garage gable breaks the ridge and shelters the sectional door.
  gable(3.7,3.68,.78,roof,{parent,x:x-2.55,y:2.48,z:z-1.37,ry:PI/2,tile:.82});
  for(const dx of [-3.99,-1.10])block(.12,.25,.14,white,{parent,x:x+dx,y:1.86,z:z+.16});

}




/** Ranch house in a group at (x, z) turned by ry; its front (door, garage) faces local +Z. */
function house(parent,{x,z,ry=0,color,roof,entrance=false,garage=-1,seed=1,simple=false}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;parent.add(g);
 const r=rng(seed),wall=M('painted-plaster',color),tiles=M('roof-tiles',roof);
 const W=9.6,D=5+r()*1.2,H=2.52;
 if(simple){block(W,H,D,wall,{parent:g,y:H/2,z:-D/2,tile:1.6});gable(W,D+.1,1+r()*.3,tiles,{parent:g,y:H,z:-D/2,tile:1.1});return g;}
 const gx=garage*2.85;   // garage on the left (-1) or right (+1)
 if(entrance){
  block(3.9,H,D,wall,{parent:g,x:gx,y:H/2,z:-D/2,tile:1.6});
  block(1.48,H,D-.15,wall,{parent:g,x:-gx*.06-.16*garage,y:H/2,z:-D/2-.075,tile:1.6});
 }
 block(W,H,D-.15,wall,{parent:g,y:H/2,z:-D/2-.075,tile:1.6});
 gable(W,D+.1,.94+r()*.3,tiles,{parent:g,y:H,z:-D/2,tile:1.1});
 block(W+.1,.18,.18,trim,{parent:g,y:H-.04,z:.14});
 // Garage door, panels and a porch light.
 const close=Math.abs(x)<53,variant=seed%3;
 garageDoor(g,gx,.026,close);
 const wx=-gx*.98,doorX=-gx*.27;
 windows(g,wx,.0,1.49,variant===1?2.45:1.78,1.12);
 block(.97,2.09,.07,trim,{parent:g,x:doorX,y:1.045,z:.04});
 if(close){
  if(variant===0)coveredEntry(g,doorX,.03,2.12);
  else if(variant===1){
   block(3.25,.13,1.3,fascia,{parent:g,x:wx,y:2.32,z:.43,rx:.12});
   for(const side of [-1,1])block(.13,2.26,.13,brick,{parent:g,x:wx+side*1.45,y:1.13,z:.91});
  }else{
   gable(3.55,3.82,.89,tiles,{parent:g,x:gx,y:2.49,z:-1.30,ry:PI/2,tile:.82});
   block(3.65,.45,.16,brick,{parent:g,x:wx,y:.225,z:.06,tile:.7});
  }
  if(variant!==1)chimney(g,-gx*1.34,-2.61);
  sideWindows(g,0,0);
  planting(g,wx,.55);
  block(.93,.10,2.27,concrete,{parent:g,x:doorX,y:.04,z:1.08,tile:.8});
 }
 return g;
}
function sideWindows(parent,x,z){
 for(const side of [-1,1]){
  const frame=new THREE.Group();
  frame.position.set(x+side*4.82,0,z-2.72);
  frame.rotation.y=side*PI/2;
  parent.add(frame);
  for(const offset of [-1.12,1.12])windows(frame,offset,0,1.52,1.14,.91);
 }
}
function windows(parent,x,z,y,w,h){
 block(w+.08,h+.08,.075,trim,{parent,x,y,z});
 panel(w,h,reflection,{parent,x,y,z:z+.078});
 block(w+.18,.075,.22,fascia,{parent,x,y:y-h/2-.045,z:z+.08});
 block(.026,h,.05,white,{parent,x,y,z:z+.09});
 block(w,.026,.05,white,{parent,x,y,z:z+.078});
}

/** Washingtonia fan palm: a tall thin trunk, a skirt of dry fronds, a small crown of green ones. */
/** A Washingtonia street palm (see look/palms.js). */
export function fanPalm(parent,x,z,height,seed=1){
 return createFanPalm(parent,{x,z,height,seed,dry:((seed*7919)%10)/10});
}

/** Wooden utility pole with a crossarm; returns the three wire points (world) at the arm. */
function utilityPole(parent,x,z,h=10.5){
 const wood=M('wood','#6d5a48');
 prism(.12,.16,h,wood,{parent,x,y:h/2,z,sides:7,tile:.6});
 block(2.2,.12,.12,wood,{parent,x,y:h-.5,z});
 for(const dx of [-.95,0,.95])prism(.03,.03,.12,M('plastic','#d8d8d0'),{parent,x:x+dx,y:h-.38,z,sides:6});
 return [-.95,0,.95].map(dx=>new THREE.Vector3(x+dx,h-.32,z));
}
/** A sagging wire between two points. */
function wire(parent,a,b,sag=.55){
 const pts=[];for(let i=0;i<=10;i++){const t=i/10,p=new THREE.Vector3().lerpVectors(a,b,t);p.y-=sag*4*t*(1-t);pts.push(p);}
 const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),12,.014,4,false),M(null,'#1d1d1f'));parent.add(m);return m;
}
function poleLine(parent,xs,z){
 let prev=null;for(const x of xs){const pts=utilityPole(parent,x,z);if(prev)prev.forEach((p,i)=>wire(parent,p,pts[i]));prev=pts;}
}

/** Kerbside bins: black, green and blue wheelie bins. */
function bins(parent,x,z,ry=0){
 ['#262829','#3d6a3d','#2f4f86'].forEach((c,i)=>{
  const g=new THREE.Group();g.position.set(x+i*.72,0,z);g.rotation.y=ry;parent.add(g);
  block(.6,1.0,.72,M('plastic',c,{rough:.6}),{parent:g,y:.5,tile:.5});block(.64,.06,.78,M('plastic',c,{rough:.5}),{parent:g,y:1.03});
 });
}

/** Ring backdrop of the mountain range (photo strip, transparent sky) around `center`. */
function backdrop(parent,center,radius,height){
 const tex=photoTexture('backdrop-hills').clone();tex.wrapS=THREE.RepeatWrapping;tex.repeat.set(3,1);tex.needsUpdate=true;
 const mat=new THREE.MeshLambertMaterial({map:tex,transparent:true,alphaTest:.5,side:THREE.BackSide,color:'#d8d4cc'});
 const ring=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,64,1,true),mat);
 ring.position.set(center[0],height/2-height*.12,center[2]);parent.add(ring);
 // The ground reaches the ring, in a dusty tone, so nothing shows under the range.
 const ground=new THREE.Mesh(new THREE.CircleGeometry(radius+2,48),M('grass','#9a9068'));ground.rotation.x=-PI/2;ground.position.set(center[0],-.2,center[2]);parent.add(ground);
 return ring;
}

/**
 * A flat horizon instead of the range (option `range: false`): the same dusty ground out to the ring and
 * a loose band of big trees on it, the way a flat coastal town ends in woods.
 */
function treeLine(parent,center,radius,seed=7){
 const ground=new THREE.Mesh(new THREE.CircleGeometry(radius+2,48),M('grass','#7f8a5a'));ground.rotation.x=-PI/2;ground.position.set(center[0],-.2,center[2]);parent.add(ground);
 const random=rng(seed);
 for(let i=0;i<70;i++){
  const a=i/70*PI*2+random()*.05,r=radius*(.5+random()*.35),x=center[0]+Math.cos(a)*r,z=center[2]+Math.sin(a)*r,h=7+random()*6;
  createStreetTree(parent,{base:new THREE.Vector3(x,0,z),crown:[x,h,z],size:[5+random()*4,3.5+random()*2.5,5+random()*4],seed:seed*100+i,trunkHeight:h*.45});
 }
}

function parked(parent,list){
 for(const [model,color,x,z,ry,plate] of list){const c=createCar({model,color,plate,sounds:{}});c.root.position.set(x,0,z);c.root.rotation.y=ry;parent.add(c.root);}
}

/* ---------------- Residential street ---------------- */

/** Stucco bungalow street in a Los Angeles suburb; the hero house at the origin. `palms: false` lines it with round street trees, `range: false` puts a tree line where the mountains are. */
export function createBungalow({range=true,palms=true}={}){
 const scene=new THREE.Scene(),random=rng(41),{roadZ,northKerb,southKerb,south}=CALIFORNIA.street;
 const L=520;
 // Lawns stop at the kerbs: the road between them is asphalt.
 const north=northKerb-.09,southEdge=southKerb+.09;
 block(L,.16,north+44,lawn,{parent:scene,y:-.09,z:(north-44)/2,tile:2,surface:'garden.ground'});
 block(L,.16,58-southEdge,lawn,{parent:scene,y:-.09,z:(58+southEdge)/2,tile:2});
 block(L,.12,roadZ[1]-roadZ[0],asphalt,{parent:scene,y:-.12,z:(roadZ[0]+roadZ[1])/2,tile:2,surface:'garden.road'});
 block(L,.07,1.45,concrete,{parent:scene,y:-.035,z:8.42,tile:1.5,surface:'garden.walk'});
 block(L,.17,.18,concrete,{parent:scene,y:-.035,z:northKerb});
 block(L,.07,1.45,concrete,{parent:scene,y:-.035,z:17.1,tile:1.5});
 block(L,.17,.18,concrete,{parent:scene,y:-.035,z:southKerb});
 // Centre line: faded double yellow.
 for(const dz of [-.08,.08])block(L,.004,.07,M('painted-plaster','#c8a64a'),{parent:scene,y:.003,z:12.5+dz,shadow:false});
 // Hero driveway and the walk to the door (as before; the story's positions depend on them).
 block(4.5,.1,9.3,concrete,{parent:scene,x:-1.35,y:-.05,z:4.65,tile:1.7,surface:'garden.drive'});
 block(1.13,.09,1.1,concrete,{parent:scene,x:1.1,y:-.045,z:.48,tile:.9});
 heroHouse(scene,.6,0,M('painted-plaster',STUCCO[0]),true);
 // North row (front to +Z) and south row (front to -Z), driveways to the kerb.
 for(let k=-9;k<=9;k++){
  if(k===0)continue;
  const x=.6+k*13+(random()-.5)*1.2,zN=-(random()*1.4),side=random()<.5?-1:1;
  house(scene,{x,z:zN,color:STUCCO[(k+20)%STUCCO.length],roof:ROOFS[(k+12)%ROOFS.length],garage:side,seed:k+50});
  block(4.3,.1,9.2-zN,concrete,{parent:scene,x:x+side*2.85,y:-.05,z:(zN+9.2)/2,tile:1.7});
  const xs=.6+k*13+6.5+(random()-.5)*1.5,sideS=random()<.5?-1:1;
  house(scene,{x:xs,z:south,ry:PI,color:STUCCO[(k+25)%STUCCO.length],roof:ROOFS[(k+15)%ROOFS.length],garage:sideS,seed:k+90});
  block(4.3,.1,south-17.8,concrete,{parent:scene,x:xs-sideS*2.85,y:-.05,z:(south+17.8)/2,tile:1.7});
  if(random()<.55)bins(scene,x+side*.5+(side>0?2:-4.5),8.95);
 }
 house(scene,{x:1.6,z:south+.3,ry:PI,color:'#d6c6ad',roof:'#8e785e',garage:1,seed:75});
 block(4.3,.09,8.5,concrete,{parent:scene,x:-1.25,y:-.04,z:21.95,tile:1.7});
 // Second rows of roofs and yard trees behind both sides.
 for(let k=-10;k<=10;k++){
  house(scene,{x:k*13+3,z:-17,ry:PI,color:STUCCO[(k+30)%STUCCO.length],roof:ROOFS[(k+20)%ROOFS.length],seed:k+130,simple:true});
  house(scene,{x:k*13-3,z:44,color:STUCCO[(k+33)%STUCCO.length],roof:ROOFS[(k+23)%ROOFS.length],seed:k+170,simple:true});
  if(k%2===0){createStreetTree(scene,{base:new THREE.Vector3(k*13+9,0,-9),crown:[k*13+9,4.6,-9],size:[2.2,1.6,2],seed:k+300,trunkHeight:2.4});
   createStreetTree(scene,{base:new THREE.Vector3(k*13-8,0,34),crown:[k*13-8,4.4,34],size:[2,1.5,1.9],seed:k+400,trunkHeight:2.3});}
 }
 // Palms along the parkways: tall, thin, in rows; a pole line on the south side.
 // `palms: false` plants round street trees instead (a street anywhere but the south-west).
 for(let x=-200;x<=200;x+=16){
  if(!palms){
   if(Math.abs(x-6)>4)createStreetTree(scene,{base:new THREE.Vector3(x,0,7.35),crown:[x,5.2,7.35],size:[2.6,2.0,2.4],seed:x+700,trunkHeight:2.6});
   createStreetTree(scene,{base:new THREE.Vector3(x+8,0,18.2),crown:[x+8,5.4,18.2],size:[2.7,2.1,2.5],seed:x+1700,trunkHeight:2.7});
   continue;
  }
  if(Math.abs(x-6)>4)fanPalm(scene,x,7.35,13+((x*7)%5+5)%5,x);
  fanPalm(scene,x+8,18.2,14+((x*3)%4+4)%4,x+1000);
 }
 poleLine(scene,Array.from({length:15},(_,i)=>-210+i*30),18.75);
 // Cars at the kerbs, clear of the hero's frontage.
 parked(scene,[['accord','#6e7276',-27,15.0,PI,'4NKA552'],['civic','#8a1e24',-12,15.0,PI,'6BPL903'],['crownvic','#c9c3b4',24,15.0,PI,'3TQV118'],
  ['camry','#2f3d55',40,15.0,PI,'5RWE447'],['civic','#d8d6cf',-38,10.0,0,'7CDF210'],['accord','#4a3c34',32,10.0,0,'4HMS671']]);
 if(range)backdrop(scene,[0,0,12],360,46);else treeLine(scene,[0,0,12],300,41);
 return {scene,light:'midday',shadowMap:2048};
}

/* ---------------- Boulevard ---------------- */

const STORES=[['DONUTS','#c2412d','#f5e9cf'],['LAUNDROMAT','#2c5d8a','#eef2f4'],['PHO 88','#2f6b3b','#f3efe0'],['TACOS','#d09a28','#2a1d12'],['AUTO PARTS','#a82424','#f2f0ea'],
 ['NAIL SALON','#c86b8f','#fff4f7'],['LIQUOR','#1e3c6e','#ffd84a'],['INSURANCE','#e7e3d8','#1d3d73'],['DENTAL','#e9eef0','#2f7a8a'],['PIZZA','#b9302a','#f6e7c5'],['CELL PHONES','#203040','#7ee0ff'],['TAX SERVICE','#f0ead8','#7a2c2c']];
const signCache=new Map();
// After sundown (`dusk`) the box signs are lit from inside, windows glow and the street lamps are on.
let DUSK=false;
// A story may rename stores (`signs: {'AUTO PARTS': 'BOOKS'}`): the sign keeps its colours and place.
// `{text, roof: m}` instead of a name lifts the sign off the facade onto a welded frame on the roof,
// its bottom `roof` metres above the roof line.
let SIGNS={};
const signText=name=>{const s=SIGNS[name];return typeof s==='string'?s:s?.text??name;};
const signRoof=name=>{const s=SIGNS[name];return typeof s==='object'?s.roof??0:0;};
function signMat(text,bg,fg){
 text=signText(text);
 const key=text+bg+fg+DUSK;if(signCache.has(key))return signCache.get(key);
 // A long name shrinks to fit the board; the stock names keep the full 30 px.
 const t=canvasTexture(256,48,(ctx,_,w,h)=>{ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.fillStyle=fg;ctx.font='bold 30px Arial, sans-serif';
  const fit=(w-16)/ctx.measureText(text).width;if(fit<1)ctx.font=`bold ${Math.floor(30*fit)}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,h/2+1);},{pixel:2});
 t.set(text);const m=new THREE.MeshStandardMaterial({map:t.texture,roughness:.6,emissive:'#ffffff',emissiveMap:t.texture,emissiveIntensity:DUSK?.6:.12});signCache.set(key,m);return m;
}

const WINDOW_TONES=['#ffd9a0','#ffe8c4','#cfe6ff','#ffc78a','#f4f0e0'];
const litCache=new Map();
/** A shop window lit from inside after sundown: the glass shows a warm or fluorescent interior. */
function litWindow(random){
 const tone=WINDOW_TONES[Math.floor(random()*WINDOW_TONES.length)];
 if(!litCache.has(tone)){const m=M('camry-glass',tone,{rough:.4});m.emissive=new THREE.Color(tone);m.emissiveIntensity=.55;m.emissiveMap=m.map;litCache.set(tone,m);}
 return litCache.get(tone);
}

/**
 * A sign cabinet on the roof edge of a store whose roof line is at `h`, its bottom `lift` m above it: a
 * welded angle-iron frame of posts, two rails, and braces raking back to the roof behind it.
 */
function rooftopSign(g,w,h,lift,face){
 const iron=M('metal-grime','#3b3a38'),sh=1.05,y0=h+lift,z=-.45,back=-2.1;
 block(w+.14,sh+.14,.34,iron,{parent:g,y:y0+sh/2,z});
 panel(w,sh,face,{parent:g,y:y0+sh/2,z:z+.175});
 const posts=Math.max(2,Math.round(w/2.2)+1);
 for(let i=0;i<posts;i++){
  const x=-w/2+.2+i*(w-.4)/(posts-1);
  block(.1,lift+.1,.1,iron,{parent:g,x,y:h+(lift+.1)/2,z:z-.12});
  // The brace runs from the post's top back down to the roof.
  const rise=lift,run=z-.12-back,len=Math.hypot(rise,run);
  block(.08,len,.08,iron,{parent:g,x,y:h+rise/2,z:back+run/2,rx:Math.atan2(run,rise)});
  block(.14,.04,.5,iron,{parent:g,x,y:h+.02,z:back});
 }
 for(const y of [h+.3,y0-.06])block(w,.07,.07,iron,{parent:g,y,z:z-.12});
}

/** A strip-mall run of storefronts along X between x0 and x1, facing `facing` (+1: +Z, -1: -Z), front at z. */
function stripMall(parent,x0,x1,z,facing,random){
 let x=x0;
 while(x<x1){
  const w=Math.min(x1-x,7+random()*9);
  if(w<2)break;
  const type=Math.floor(random()*4),h=[3.9,5.1,4.35,5.8][type],d=10+type;
  const c=STUCCO[Math.floor(random()*STUCCO.length)],s=STORES[Math.floor(random()*STORES.length)];
  const cx=x+w/2,g=new THREE.Group();g.position.set(cx,0,z+facing*(type===2?-1.35:0));g.rotation.y=facing>0?0:PI;parent.add(g);
  const wall=type===1?brick:M('painted-plaster',c),roofLine=M('metal-panels','#a7a08a');
  block(w,h,d,wall,{parent:g,y:h/2,z:-d/2,tile:type===1?.85:1.6});
  block(w+.14,.12,.41,roofLine,{parent:g,y:h+.05,z:-.05});
  if(type===3){
   block(w*.45,.68,.37,wall,{parent:g,y:h+.27,z:-.03});
   block(w*.45+.09,.12,.43,roofLine,{parent:g,y:h+.65,z:-.03});
  }
  if(signRoof(s[0]))rooftopSign(g,Math.min(w-.9,6.1),h,signRoof(s[0]),signMat(...s));
  else panel(Math.min(w-.9,6.1),.87,signMat(...s),{parent:g,y:h-.58,z:.035});
  const bays=Math.max(2,Math.floor(w/2.5)),bay=(w-.58)/bays,door=Math.floor(bays/2);
  for(let i=0;i<bays;i++){
   const bx=-w/2+.29+(i+.5)*bay,isDoor=i===door,hh=isDoor?2.30:1.82,yy=isDoor?1.15:1.40;
   block(bay-.05,hh+.14,.10,trim,{parent:g,x:bx,y:yy,z:.035});
   panel(bay-.18,hh-.1,DUSK&&random()<.7?litWindow(random):reflection,{parent:g,x:bx,y:yy,z:.093});
   block(bay-.12,.06,.085,roofLine,{parent:g,x:bx,y:isDoor?1:1.91,z:.11});
   if(isDoor)block(.032,.24,.055,white,{parent:g,x:bx+bay*.29,y:1.14,z:.14});
  }
  const awning=type===0||type===2;
  if(awning){
   const cloth=M('fabric',type===0?'#874b39':'#476a68');
   block(w-.2,.105,1.48,cloth,{parent:g,y:2.83,z:.63,rx:.26,tile:.72});
   block(w-.2,.21,.08,cloth,{parent:g,y:2.57,z:1.35});
  }else{
   block(w+.1,.12,.64,roofLine,{parent:g,y:2.77,z:.24});
   for(const dx of [-w/2+.18,w/2-.18])block(.30,2.74,.40,wall,{parent:g,x:dx,y:1.37,z:.12,tile:.8});
  }
  if(Math.abs(cx)<65){
   block(1.35,.58,.98,M('copier-vent','#92948e'),{parent:g,x:w*.23,y:h+.36,z:-2.4,tile:.92});
   block(.90,.13,.45,concrete,{parent:g,x:-w*.27,y:.068,z:.40});
  }
  x+=w+.05;
 }
}

/** Broad commercial boulevard along X, junction at x = -1, stop line at x = 6. */
export function createBoulevard({dusk=false,signs={},range=true}={}){
 DUSK=dusk;SIGNS=signs;LAMPS.length=0;
 const scene=new THREE.Scene(),random=rng(77),{half,walk,cross,length}=CALIFORNIA.boulevard;
 const L=length*2+40;
 // After sundown the road is matte asphalt in a cooler tone: no specular sheen, the lamps mark it.
 const road=dusk?M('road-aggregate','#b4acc0',{rough:1}):asphalt;
 block(L,.1,2*half,road,{parent:scene,x:-length/2,y:-.05,tile:2,surface:'boulevard.road'});
 block(12,.1,2*length,road,{parent:scene,x:cross,y:-.06,tile:2});
 for(const s of [-1,1]){
  block(L,.17,walk,concrete,{parent:scene,x:-length/2,y:-.035,z:s*(half+walk/2),tile:1.7,surface:'boulevard.walk'});
  block(L,.15,.22,concrete,{parent:scene,x:-length/2,y:-.04,z:s*half});
 }
 const white2=M('painted-plaster','#ece8dc'),yellow=M('painted-plaster','#d2ad48');
 const mark=(w,d,x,z,m=white2)=>block(w,.004,d,m,{parent:scene,x,y:.003,z,shadow:false});
 // Lane lines, the double yellow, the stop line and two crosswalks.
 for(let x=-length;x<=length;x+=9){if(Math.abs(x-cross)>8){mark(3,.1,x,-3.2);mark(3,.1,x,3.2);}}
 mark(L,.08,-length/2,-.09,yellow);mark(L,.08,-length/2,.09,yellow);
 mark(.32,half,6.2,half/2);
 for(let i=-6;i<=6;i++){mark(2.2,.41,4.6,i*.92);mark(2.2,.41,-6.6,i*.92);}
 // Ground beyond the buildings.
 block(L,.1,240,dry,{parent:scene,x:-length/2,y:-.1,z:half+walk+120});block(L,.1,240,dry,{parent:scene,x:-length/2,y:-.1,z:-half-walk-120});
 // Strip malls on both sides, broken by the cross street; a gas station on the south-west corner.
 const front=half+walk;
 stripMall(scene,-length,cross-8,front,-1,random);stripMall(scene,cross+8,length*.6,front,-1,random);
 stripMall(scene,-length,cross-24,-front,1,random);stripMall(scene,cross+8,length*.6,-front,1,random);
 gasStation(scene,cross-15,-front-6);
 // Second-storey blocks and roofs behind, so the skyline is never empty.
 for(let x=-length;x<length*.6;x+=11){for(const s of [-1,1]){
  const h=6+random()*5,z=s*(front+18+random()*8);
  block(10,h,10,M('painted-plaster',STUCCO[Math.floor(random()*STUCCO.length)]),{parent:scene,x,y:h/2,z,tile:1.6});
  // Upper-floor windows, some lit, on the face towards the boulevard.
  if(dusk)for(let i=0;i<4;i++)if(random()<.45)panel(1.3,1.1,litWindow(random),{parent:scene,x:x-3.6+i*2.4,y:h-1.6,z:z-s*5.02,ry:s>0?PI:0});
 }}
 // A billboard on the north side past the junction.
 billboard(scene,22,front+3,dusk);
 // Palms on both sidewalks, street lights, a pole line behind the north side.
 for(let x=-length;x<=length*.6;x+=18){
  if(Math.abs(x-cross)<10||Math.abs(x-6)<6)continue;
  fanPalm(scene,x,half+1.1,13+((x*5)%6+6)%6,x+3);fanPalm(scene,x+9,-half-1.1,14+((x*7)%5+5)%5,x+700);
 }
 for(let x=-length;x<=length*.6;x+=30)for(const s of [-1,1])streetLight(scene,x+(s>0?0:15),s*(half+.4),s,dusk);
 poleLine(scene,Array.from({length:Math.floor(length*1.6/32)},(_,i)=>-length+i*32),front+14);
 // Traffic at the kerbs far from the junction.
 parked(scene,[['crownvic','#2b2f36',-40,5.4,PI,'2RCK550'],['accord','#9a9fa4',-58,5.4,PI,'5JXP218'],['camry','#6a2a2a',-86,-5.4,0,'4LMB901'],['civic','#2c4a6e',34,-5.4,0,'6WDA332']]);
 if(range){
  const ring=backdrop(scene,[0,0,0],520,70);
  // Against the afterglow the range is a dark silhouette.
  if(dusk)ring.material.color.set('#5a4a5e');
 }else treeLine(scene,[0,0,0],420,77);
 DUSK=false;
 const update=dusk?lampUpdater([...LAMPS]):undefined;
 return {scene,light:dusk?'california-dusk':'midday',shadowMap:2048,update};
}

function gasStation(parent,x,z){
 const steel=M('metal-panels','#e4e2dc');
 block(16,.5,9,steel,{parent,x,y:5.2,z});
 block(16.1,.45,9.1,M('painted-plaster','#c0302a'),{parent,x,y:4.85,z});
 for(const dx of [-5,0,5]){prism(.22,.22,4.6,steel,{parent,x:x+dx,y:2.3,z,sides:8});block(.9,1.6,.5,M('plastic','#d8d4cc'),{parent,x:x+dx+1.2,y:.8,z});}
 block(10,4,8,M('painted-plaster','#e8e0d0'),{parent,x:x-1,y:2,z:z-12});
 panel(4.2,.8,signMat('GAS  FOOD  ATM','#c0302a','#ffffff'),{parent,x:x-1,y:3.4,z:z-7.95});
}
function billboard(parent,x,z,dusk=false){
 const steel=M('metal-grime','#8a8c8e');
 prism(.25,.3,9,steel,{parent,x,y:4.5,z,sides:8});
 block(11,4,.35,steel,{parent,x,y:10.5,z});
 panel(10.6,3.6,signMat('INJURED?  1-800-555-0199','#f2c230','#1c1c1c'),{parent,x,y:10.5,z:z-.19,ry:PI});
 // Flood lamps on a catwalk under the face.
 if(dusk)for(const dx of [-3.5,0,3.5]){block(.5,.25,.4,steel,{parent,x:x+dx,y:8.2,z:z-.9});coronaSprite('#fff1cf',1.6,{parent,x:x+dx,y:8.32,z:z-1.05,opacity:.8});}
}
const SODIUM='#ffb35c';
/** A lamp's pool of light as an old game drew it: a tiny radial texture in a few hard steps. */
function poolTexture(){
 const t=canvasTexture(32,32,(ctx,_,w,h)=>{
  const img=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const d=Math.hypot(x-15.5,y-15.5)/16,v=Math.max(0,Math.round((1-d)**1.4*5)/5)*255,i=(y*w+x)*4;img.data[i]=img.data[i+1]=img.data[i+2]=v;img.data[i+3]=255;}
  ctx.putImageData(img,0,0);
 });t.set(1);t.texture.magFilter=THREE.NearestFilter;return t.texture;
}
const LAMPS=[];
function streetLight(parent,x,z,s,dusk=false){
 const steel=M('metal-grime','#8f9294');
 prism(.08,.11,8.5,steel,{parent,x,y:4.25,z,sides:7});
 const arm=block(2.4,.1,.1,steel,{parent,x,y:8.4,z:z-s*1.1});arm.rotation.y=PI/2;
 block(.7,.18,.32,steel,{parent,x,y:8.3,z:z-s*2.2});
 if(!dusk)return;
 // Sodium lamp on: the lens, its corona and the pool it throws on the road, all additive geometry.
 const lens=block(.5,.05,.22,glow(new THREE.MeshBasicMaterial({color:SODIUM})),{parent,x,y:8.2,z:z-s*2.2,shadow:false});
 const corona=coronaSprite(SODIUM,2.0,{parent,x,y:8.1,z:z-s*2.2,opacity:.55});
 const pool=new THREE.Mesh(new THREE.PlaneGeometry(9,9),glow(new THREE.MeshBasicMaterial({map:poolTexture(),color:SODIUM,opacity:.16})));
 pool.rotation.x=-PI/2;pool.position.set(x,.02,z-s*2.6);pool.renderOrder=2;parent.add(pool);
 LAMPS.push({lens,corona,pool,seed:LAMPS.length+1});
}
/**
 * Sodium lamps after sundown, as a function of story time: most burn steady with a faint hum in their
 * brightness; every seventh is dying and cycles (dims, stutters, drops out, comes back). The pattern
 * repeats every 24 s, so a scene looping on that period loops seamlessly.
 */
function lampUpdater(lamps){
 const hash=n=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v);};
 return t=>{
  const u=((t%24)+24)%24;
  for(const l of lamps){
   let k=.94+.06*Math.sin(u*2*PI*(3+l.seed%4)/24*8+l.seed);
   if(l.seed%7===3){
    // A dying lamp: out for a stretch, then a stutter of quick drop-outs while it strikes again.
    const phase=((u/24*3+hash(l.seed)))%1;
    if(phase<.18)k=.04;
    else if(phase<.32)k=hash(Math.floor(u*18)+l.seed*31)<.5?.08:.9;
    else if(phase<.4)k=.35+.65*(phase-.32)/.08;
   }
   l.lens.material.color.setStyle(SODIUM).multiplyScalar(.1+.9*k);
   l.corona.material.opacity=.55*k;l.pool.material.opacity=.16*k;
  }
 };
}
