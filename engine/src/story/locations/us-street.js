import * as THREE from 'three';
import { mat, box, cyl, sphere, rng } from '../kit.js';
import { createSedan } from '../props.js';
import { surface, streakAlpha } from '../look/materials.js';
import { createStreetTree } from '../look/trees.js';

/**
 * American city street: painted row houses with stoops on the north side,
 * a two-lane road along X, a lower brick commercial block and more houses on the south side.
 * Light comes from the story light rig (default preset `late-afternoon`); surfaces use the
 * world-space materials of `look/materials.js`.
 *
 * Option `parked: false` leaves out the parked sedans on the south curb (they are legacy models).
 * Coordinates: road z in [-4.5, 4.5]; north sidewalk z in [4.5, 8.5]; north facades at z = 8.5 facing -Z.
 */
export const STREET={roadHalf:4.5,sidewalk:5,curb:.15,stoopX:0};
const FACADE=STREET.roadHalf+STREET.sidewalk;
const PALETTE=[['#e9c46a','#fdf6e3'],['#8ecae6','#ffffff'],['#f4a7b9','#fff7f0'],['#a7c957','#f9f7ef'],['#f6bd60','#fefae0'],['#cdb4db','#ffffff'],['#90be6d','#fbfbf2'],['#f28482','#fff5ee'],['#84a59d','#f7ede2'],['#ffd6a5','#ffffff']];

export function createUsStreet({seed=7,parked=true}={}){
 const scene=new THREE.Scene(),random=rng(seed),windows=[];
 ground(scene);
 // North side: row houses. Moxie's house sits at the origin.
 rowHouse(scene,{x:0,w:6,color:'#7fb3c9',trim:'#ffffff',stories:3,stoop:true,random,hero:true,windows,seed:1});
 for(const dir of [-1,1]){
  let edge=dir*3.01;
  while(Math.abs(edge)<66){const w=5.2+random()*1.6,p=PALETTE[Math.floor(random()*PALETTE.length)];
   rowHouse(scene,{x:edge+dir*w/2,w,color:p[0],trim:p[1],stories:random()<.3?2:3,stoop:random()<.6,random,hero:false,windows,seed:Math.round(edge*7)});edge+=dir*(w+.02);}
 }
 // South side: brick commercial block and more houses.
 southSide(scene,random,windows);
 streaks(scene,windows,seed);
 dressing(scene,random,parked);
 hills(scene,random);
 scene.traverse(n=>{if(n.isMesh&&!n.userData.outline){n.receiveShadow=true;}});
 // Named anchors: seats face the street (heading PI = -Z). Heights come from the support map at runtime.
 const anchors={
  'stoop.front':{p:[0,FACADE-3.45],ry:Math.PI,kind:'spot'},
  'stoop.landing':{p:[0,FACADE-.75],ry:Math.PI,kind:'spot'},
  door:{p:[0,FACADE-.3],ry:Math.PI,kind:'spot'},
 };
 for(let i=0;i<6;i++)anchors[`stoop.step${i}`]={p:[0,FACADE-1.35-i*.3],ry:Math.PI,kind:'seat',support:`stoop.step${i}`};
 // A quiet residential street: neighbourhood air, birds, traffic a few blocks away, a dog now and then.
 const ambience={beds:[{sound:'amb-neighborhood',gain:.35},{sound:'amb-birds',gain:.22},{sound:'amb-traffic',gain:.1}],extras:[{sound:'dog-distant',every:21,gain:.22,first:12}]};
 return {scene,light:'late-afternoon',ambience,anchors,windows,layout:{facadeZ:FACADE,walkZ:5.9,farSidewalkZ:-6.4,farLaneZ:-2.2,nearLaneZ:2.2,sidewalkY:STREET.curb}};
}


function ground(scene){
 const ROAD='#575450';
 const asphalt=surface('asphalt',{color:ROAD,seed:3,tracks:[STREET.roadHalf-3.1,STREET.roadHalf-1.5],trackWidth:.42,patches:.38});
 // Slabs start behind a narrow darker strip along the curb.
 const edge=STREET.roadHalf+.2,stripW=.35;
 const walk=surface('concrete-slab',{color:'#bcb6aa',seed:5,slab:[1.55,(STREET.sidewalk-.2-stripW)/3],origin:[0,edge+stripW],band:[edge,edge+stripW],bandShade:.16});
 const curb=surface('concrete',{color:'#b9b3a9',seed:6,edge:.03,edgeAmount:.18});
 const line=surface('marking',{color:'#e3bf4f',alt:ROAD,seed:8,coverage:.85}),white=surface('marking',{color:'#eeece4',alt:ROAD,seed:9,coverage:.8});
 box(400,.1,9,asphalt,{parent:scene,y:-.05,shadow:false,surface:'road'});
 for(const side of [-1,1]){
  box(400,STREET.curb,STREET.sidewalk,walk,{parent:scene,y:STREET.curb/2,z:side*(STREET.roadHalf+STREET.sidewalk/2),shadow:false,surface:'sidewalk'});
  box(400,STREET.curb+.02,.2,curb,{parent:scene,y:STREET.curb/2,z:side*(STREET.roadHalf+.1),shadow:false,surface:'curb'});
 }
 const back=surface('concrete',{color:'#bdb7ab',seed:4});
 box(400,.1,40,back,{parent:scene,y:.05,z:28.5,shadow:false});box(400,.1,40,back,{parent:scene,y:.05,z:-28.5,shadow:false});
 for(let x=-140;x<=140;x+=6){box(3,.01,.12,line,{parent:scene,x,y:.006,z:-.1,shadow:false});box(3,.01,.12,line,{parent:scene,x,y:.006,z:.1,shadow:false});}
 // Crosswalk at the corner to the east.
 for(let z=-3.8;z<=3.8;z+=.9)box(2.6,.012,.45,white,{parent:scene,x:30,y:.007,z,shadow:false});
}

function rowHouse(scene,{x,w,color,trim,stories,stoop,random,hero,windows,seed}){
 const g=new THREE.Group();g.position.set(x,STREET.curb,FACADE);scene.add(g);
 // The hero house has a raised entry over a half basement; neighbours have a full garage level under
 // the living floors (a car-height door), entered at grade beside the garage so no stoop crosses the sidewalk.
 const floorH=3.1,baseH=hero?1.4:2.45,H=baseH+stories*floorH,D=12;
 // Neighbours differ: lap siding or plaster, a seed per house. The hero house is blue siding.
 // The choice uses its own generator so the shared layout sequence (widths, cars) stays as it was.
 const kind=hero||rng(seed*7919+13)()<.65?'paint-siding':'plaster';
 const bottom=STREET.curb,top=STREET.curb+H;
 const wall=surface(kind,{color,seed,bottom,top}),trimM=surface('wood-paint',{color:trim,seed,edge:.02,edgeAmount:.5}),glass=surface('glass',{seed,interior:1});
 const base=surface('plaster',{color:shade(color,-.15),seed:seed+1,bottom,top:bottom+baseH,fade:.3,grime:.5});
 const step=surface('concrete',{color:'#c6bfb2',seed:seed+2,edge:.035,edgeAmount:.32});
 box(w,H,D,wall,{parent:g,y:H/2,z:D/2});
 // Base / garage level.
 box(w,baseH,.06,base,{parent:g,y:baseH/2,z:-.02});
 const doorX=stoop?(hero?0:-w/2+1.1):w/2-1.1;
 if(!hero){
  // Sectional garage door, 2.4 x 2.15 m, in a trim frame; panel joints every 0.43 m.
  const gx=stoop?w/2-1.6:-w/2+1.6,garage=surface('wood-paint',{color:'#ebe6dc',seed,edge:.02,edgeAmount:.4});
  box(2.4,2.15,.08,garage,{parent:g,x:gx,y:1.075,z:-.05});
  for(let i=1;i<5;i++)box(2.4,.02,.02,mat('#c9c3b6'),{parent:g,x:gx,y:i*.43,z:-.1,shadow:false});
  box(2.62,.12,.1,trimM,{parent:g,x:gx,y:2.21,z:-.06});for(const s of [-1,1])box(.11,2.15,.1,trimM,{parent:g,x:gx+s*1.255,y:1.075,z:-.06});
 }
 // Bay window over the upper floors.
 const bayW=Math.min(2.8,w*.45),bayX=hero?1.7:(stoop?w/2-bayW/2-.6:-w/2+bayW/2+.6);
 const facing=(lx,ly,lz,ww,hh)=>windows.push({x:x+lx,y:STREET.curb+ly,z:FACADE+lz,dir:-1,w:ww,h:hh,sill:STREET.curb+ly-hh/2-.08});
 for(let f=0;f<stories;f++){
  const y0=baseH+f*floorH;
  box(bayW,floorH-.2,.8,wall,{parent:g,x:bayX,y:y0+floorH/2,z:-.4});
  box(bayW+.2,.14,.95,trimM,{parent:g,x:bayX,y:y0+floorH-.07,z:-.42});
  box(bayW+.2,.12,.95,trimM,{parent:g,x:bayX,y:y0+.08,z:-.42});
  windowAt(g,bayX,y0+1.55,-.81,bayW*.62,1.7,glass,trimM);facing(bayX,y0+1.55,-.8,bayW*.62,1.7);
  for(const s of [-1,1])windowAt(g,bayX+s*(bayW/2+.001),y0+1.55,-.4,.45,1.7,glass,trimM,true);
  const wx=hero?-1.4:(stoop?-w/2+1.1:w/2-1.1);
  if(f>0||!stoop||!hero){windowAt(g,wx,y0+1.55,-.01,.9,1.7,glass,trimM);facing(wx,y0+1.55,0,.9,1.7);}
 }
 // Cornice and false front.
 box(w+.3,.35,.7,trimM,{parent:g,y:H+.1,z:-.2});
 for(let i=0;i<Math.floor(w/.5);i++)box(.12,.18,.25,trimM,{parent:g,x:-w/2+.3+i*.5,y:H-.15,z:-.1,shadow:false});
 if(stoop&&!hero){
  // Street-level entry beside the garage: panelled door under a small hood, one step up.
  const dX=-w/2+1.1;
  box(1.0,2.15,.1,surface('wood-paint',{color:shade(trim,-.45),seed,edge:.03,edgeAmount:.4}),{parent:g,x:dX,y:.12+1.075,z:-.02});
  box(1.24,.1,.1,trimM,{parent:g,x:dX,y:2.36,z:-.06});for(const s of [-1,1])box(.1,2.27,.1,trimM,{parent:g,x:dX+s*.57,y:1.135,z:-.06});
  box(1.3,.12,.32,step,{parent:g,x:dX,y:.06,z:-.16,surface:true});
  box(.06,.06,.06,mat('#d4b25c',{metal:.8,rough:.3}),{parent:g,x:dX+.36,y:1.15,z:-.09,shadow:false});
 }
 if(stoop&&hero){
  const dX=0;
  // Raised entry on the first living floor, reached by a straight stoop toward the street.
  box(1.25,2.3,.1,surface('wood-paint',{color:hero?'#2d4b73':shade(trim,-.45),seed,edge:.03,edgeAmount:.4}),{parent:g,x:dX,y:1.5+1.15,z:-.02});
  box(.06,.06,.06,mat('#d4b25c',{metal:.8,rough:.3}),{parent:g,x:dX+.45,y:2.6,z:-.09,shadow:false});
  box(1.6,.35,.35,trimM,{parent:g,x:dX,y:3.95,z:-.15});
  box(1.6,.12,1.2,step,{parent:g,x:dX,y:1.44,z:-.6,surface:hero?'stoop.landing':true});
  const steps=6;for(let i=0;i<steps;i++){const top=(steps-i)*.225;box(1.4,top,.3,step,{parent:g,x:dX,y:top/2,z:-1.2-.15-i*.3,surface:hero?`stoop.step${i}`:true});}
  for(const s of [-1,1]){
   box(.14,1.75,1.2,trimM,{parent:g,x:dX+s*.77,y:.88,z:-.6});
   const rail=box(.12,.12,2.1,trimM,{parent:g,x:dX+s*.77,y:1.25,z:-2.0});rail.rotation.x=-.64;
   box(.14,.95,.25,trimM,{parent:g,x:dX+s*.77,y:.48,z:-3.05});
  }
 }
 // Small potted plant on the hero stoop.
 if(hero){const pot=cyl(.16,.12,.3,mat('#a65e3a'),{parent:g,x:.55,y:1.65,z:-.25});sphere(.24,surface('foliage',{color:'#5b8a3c',seed:2}),{parent:g,x:.55,y:1.95,z:-.25});}
 return g;
}
function windowAt(parent,x,y,z,w,h,glass,trim,side=false){
 const g=new THREE.Group();g.position.set(x,y,z);if(side)g.rotation.y=Math.PI/2;parent.add(g);
 box(w,h,.04,glass,{parent:g,shadow:false});
 box(w+.16,.1,.08,trim,{parent:g,y:h/2+.05});box(w+.2,.08,.14,trim,{parent:g,y:-h/2-.04,z:-.03});
 for(const s of [-1,1])box(.07,h,.07,trim,{parent:g,x:s*(w/2+.02)});
 box(w,.05,.05,trim,{parent:g,y:h*.12,shadow:false});
 return g;
}
function shade(hex,amount){const c=new THREE.Color(hex);const hsl={};c.getHSL(hsl);c.setHSL(hsl.h,hsl.s,Math.min(1,Math.max(0,hsl.l+amount)));return '#'+c.getHexString();}

/**
 * Short dark streaks under a seeded subset of street-facing windows: thin decal quads on the wall,
 * hanging from the sill. Positions come from the house generator, not from guesses.
 */
function streaks(scene,windows,seed){
 const random=rng(seed*31+5),geometry=new THREE.PlaneGeometry(1,1);
 const material=new THREE.MeshStandardMaterial({color:'#2e2822',roughness:1,alphaMap:streakAlpha(),transparent:true,opacity:.62,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
 for(const win of windows){
  if(random()>.45)continue;
  const len=.55+random()*.75,mesh=new THREE.Mesh(geometry,material);
  mesh.scale.set(win.w*(.75+random()*.3),len,1);
  // The quad faces +Z by default; north facades face -Z.
  mesh.rotation.y=win.dir<0?Math.PI:0;mesh.position.set(win.x+(random()-.5)*.1,win.sill-len/2,win.z+win.dir*.004);
  mesh.castShadow=false;mesh.receiveShadow=true;mesh.userData.decal=true;mesh.userData.streak=true;scene.add(mesh);
 }
}

function southSide(scene,random,windows){
 const z0=-FACADE;
 // Corner brick commercial building.
 const g=new THREE.Group();g.position.set(-13,STREET.curb,z0);scene.add(g);
 const brick=surface('brick',{color:'#a8604a',seed:11}),trim=surface('wood-paint',{color:'#e8e0d0',seed:11,edge:.02}),glass=surface('glass',{color:'#3c4b57',seed:11,interior:1});
 box(16,7,12,brick,{parent:g,y:3.5,z:-6});
 // Upper floor: framed sash windows facing the street (+Z): built in a turned group so the shared window maker applies.
 const upper=new THREE.Group();upper.rotation.y=Math.PI;g.add(upper);
 for(let i=0;i<5;i++){const wx=-6+i*3;windowAt(upper,-wx,5,-.01,2.0,1.4,glass,trim);windows.push({x:-13+wx,y:STREET.curb+5,z:z0,dir:1,w:2.0,h:1.4,sill:STREET.curb+5-.7-.08});}
 // Ground floor: shop fronts with a shallow lit display behind clear glass.
 for(let i=0;i<5;i++)shopFront(g,-6+i*3,i);
 box(16.3,.4,.4,trim,{parent:g,y:3.2,z:.1});box(16.4,.5,.5,trim,{parent:g,y:7.1,z:-.1});
 const awning=box(15,.08,1.3,surface('plastic-rough',{color:'#2f6f5e',seed:12,edge:0}),{parent:g,y:3.0,z:.7});awning.rotation.x=.18;
 // Rooftop water tank and HVAC units break up the skyline.
 cyl(1.1,1.1,1.8,mat('#7d6a55',{rough:.9}),{parent:g,x:-4,y:8.4,z:-6});box(1.6,.9,1.2,mat('#9aa0a4',{metal:.4}),{parent:g,x:3.5,y:7.6,z:-4});
 // Other south-side buildings.
 let x=-60;
 while(x<60){const w=5+random()*2.5;const cx=x+w/2;
  if(cx<-21.5||cx>-4.5){
   const p=PALETTE[Math.floor(random()*PALETTE.length)];const h=6+Math.floor(random()*3)*1.6;
   const b=new THREE.Group();b.position.set(cx,STREET.curb,z0);scene.add(b);
   const seed=Math.round(cx*5);
   box(w,h,10,surface(rng(seed*7919+17)()<.5?'plaster':'paint-siding',{color:p[0],seed,bottom:STREET.curb,top:STREET.curb+h}),{parent:b,y:h/2,z:-5});box(w+.2,.3,.5,surface('wood-paint',{color:p[1],seed}),{parent:b,y:h,z:-.1});
   const front=new THREE.Group();front.rotation.y=Math.PI;b.add(front);
   const wTrim=surface('wood-paint',{color:p[1],seed,edge:.02,edgeAmount:.5}),wGlass=surface('glass',{seed,interior:1});
   for(let fy=2;fy<h-1;fy+=2.4)for(let fx=-w/2+1;fx<w/2-.6;fx+=1.6){
    windowAt(front,-(fx+.3),fy,-.01,.9,1.4,wGlass,wTrim);
    windows.push({x:cx+fx+.3,y:STREET.curb+fy,z:z0,dir:1,w:.9,h:1.4,sill:STREET.curb+fy-.7-.08});
   }
  }
  x+=w+.02;
 }
}

/** A shop window: satin frame, transom, kick plate, a shallow display lit from inside behind clear glass. */
function shopFront(parent,x,i){
 const frame=surface('metal',{color:'#5f656b',metal:.6,rough:.45,seed:i}),kick=surface('metal',{color:'#3a3e42',metal:.5,rough:.5,seed:i});
 const back=mat('#5a4a3a',{rough:.9,emissive:'#ffcf96',emissiveIntensity:.12}),shelf=mat('#d9d2c4',{rough:.8});
 const clear=new THREE.MeshPhysicalMaterial({color:'#a9bcc8',roughness:.04,metalness:0,transparent:true,opacity:.28,depthWrite:false});
 box(2.4,2.3,.02,back,{parent,x,y:1.55,z:.03,shadow:false});
 for(const y of [1.05,1.75])box(2.3,.03,.26,shelf,{parent,x,y,z:.16});
 const goods=['#c94f3d','#e3c04f','#3d7cc9','#f2efe6','#6aa84f','#9b59b6'];
 for(let k=0;k<7;k++){const gx=x-1+k*.32+((i*7+k*13)%5)*.02,gh=.12+((i*3+k*5)%4)*.05,row=k%2?1.75:1.05;box(.18,gh,.14,mat(goods[(i+k)%goods.length],{rough:.7}),{parent,x:gx,y:row+.015+gh/2,z:.16,shadow:false});}
 const pane=box(2.3,2.2,.01,clear,{parent,x,y:1.6,z:.31,shadow:false});pane.castShadow=false;
 box(2.5,.08,.08,frame,{parent,x,y:2.74,z:.31});box(2.5,.3,.08,kick,{parent,x,y:.35,z:.31});
 for(const s of [-1,1])box(.08,2.5,.08,frame,{parent,x:x+s*1.21,y:1.5,z:.31});
 box(2.4,.05,.06,frame,{parent,x,y:2.35,z:.31});
}

function dressing(scene,random,parked=true){
 const pole=surface('metal',{color:'#3d4348',seed:13});
 const soil=surface('concrete',{color:'#4b4036',seed:15}),edging=surface('concrete',{color:'#a39d92',seed:16,edge:.02,edgeAmount:.2});
 for(const side of [-1,1])for(let x=-58+(side>0?3:0);x<60;x+=11){
  if(side>0&&Math.abs(x)<3.5)continue;
  const z=side*(STREET.roadHalf+.8);
  // Tree pit: soil inside a low concrete edging, flush with the sidewalk.
  box(1.1,.012,1.1,soil,{parent:scene,x,y:STREET.curb+.006,z,shadow:false});
  for(const [w,d,dx,dz] of [[1.2,.06,0,.57],[1.2,.06,0,-.57],[.06,1.1,.57,0],[.06,1.1,-.57,0]])box(w,.04,d,edging,{parent:scene,x:x+dx,y:STREET.curb+.02,z:z+dz,shadow:false});
  // Crowns draw from their own generator; the shared one advances as it always did, so parked cars stay put.
  for(let i=0;i<16;i++)random();
  const crown=rng(Math.round(x*13+side*7+101));
  // The crown stays high and leans toward the houses, so trucks in the near lane pass under it.
  createStreetTree(scene,{base:new THREE.Vector3(x,STREET.curb,z),crown:[x+(crown()-.5)*.4,STREET.curb+4.35+crown()*.3,z+side*(.45+crown()*.3)],size:[1.45+crown()*.3,1.0,1.05],seed:Math.round(x*7+side*3+500)});
 }
 for(const side of [-1,1])for(let x=-52+(side>0?13.5:0);x<60;x+=22){
  const z=side*(STREET.roadHalf+.35);
  cyl(.07,.1,5.6,pole,{parent:scene,x,y:STREET.curb+2.8,z});
  const arm=box(1.4,.08,.08,pole,{parent:scene,x,y:STREET.curb+5.5,z:z-side*.6});arm.rotation.y=Math.PI/2;
  box(.5,.14,.28,mat('#2b2f33'),{parent:scene,x,y:STREET.curb+5.42,z:z-side*1.2});
 }
 // Parked cars on the south curb.
 const colors=['#c0392b','#2e86de','#dfe4ea','#2f3542','#e1b12c','#7f8fa6'];
 for(let x=-46,i=0;x<50;x+=8.5+random()*4,i++){
  if(x>-26&&x<-2)continue;
  const flip=random()<.5;
  if(!parked)continue;
  const car=createSedan(colors[i%colors.length]);car.root.position.set(x,0,-3.45);car.root.rotation.y=flip?0:Math.PI;scene.add(car.root);
 }
 // Hydrant and bins near the hero stoop.
 hydrant(scene,-3.6,5.1);
 for(const [bx,c] of [[2.4,'#2c6e49'],[3.05,'#1f4e79']]){box(.55,.95,.6,mat(c),{parent:scene,x:bx,y:STREET.curb+.48,z:FACADE-.6});box(.6,.06,.66,mat(c),{parent:scene,x:bx,y:STREET.curb+.98,z:FACADE-.62});}
}

/**
 * Fire hydrant in the same drawn style as the props: a few chunky faceted pieces with an outline
 * (flange, barrel, bonnet, two side outlets and a pumper outlet toward the street), no small hardware.
 */
function hydrant(scene,x,z){
 const g=new THREE.Group();g.position.set(x,STREET.curb,z);scene.add(g);
 const body=surface('wood-paint',{color:'#d6a21e',seed:17}),cap=mat('#4a5248',{rough:.7});
 const part=(rt,rb,h,y,m,seg=10)=>cyl(rt,rb,h,m,{parent:g,y,seg,line:.02});
 part(.16,.17,.06,.03,body);
 part(.11,.12,.48,.3,body);
 part(.145,.145,.05,.55,body);
 part(.06,.12,.13,.64,body);
 const outlet=(r,dir)=>{const o=new THREE.Group();o.position.y=.38;o.rotation.y=dir;g.add(o);const n=cyl(r,r,.12,cap,{parent:o,z:.13,seg:8,line:.02});n.rotation.x=Math.PI/2;};
 outlet(.05,Math.PI/2);outlet(.05,-Math.PI/2);outlet(.07,Math.PI); // pumper outlet faces the street (-Z)
 return g;
}

function hills(scene,random){
 const m=[mat('#9db7a1',{rough:1}),mat('#a9c0b0',{rough:1}),mat('#b7c9c4',{rough:1})];
 for(let i=0;i<14;i++){const s=sphere(40+random()*40,m[i%3],{parent:scene,x:-220+i*34+random()*10,y:-22,z:i%2?-170-random()*40:170+random()*40,seg:14,shadow:false});s.scale.y=.45+random()*.2;}
 // Distant downtown towers to the west for depth.
 for(let i=0;i<9;i++){const h=20+random()*45;box(8+random()*6,h,8,mat(['#b8c4cf','#c5ced6','#aab7c2'][i%3]),{parent:scene,x:-140-random()*40,y:h/2,z:-50+i*12,shadow:false});}
}
