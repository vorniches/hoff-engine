import { interior } from './physical.js';
import * as THREE from 'three';
import { mat, box, rbox, cyl, sphere, canvasTexture, outline } from './kit.js';
import { panel, photoMat } from './look/blocks.js';
import { surface } from './look/materials.js';

// Moving props keep their patterns in object space so nothing slides while they drive or are carried.
const OBJ={space:'object'};
// Device screens: a low-resolution panel with hard, visible pixels.
const SCREEN={pixel:3};

const L=.02;
/**
 * Wheels for vehicles driving along X: a tyre with a rounded sidewall (lathe profile), a dark alloy rim
 * with spokes and a centre cap, and a brake disc behind the spokes.
 */
function tyreGeometry(r,w){
 const rim=r*.62,pts=[];
 for(let i=0;i<=12;i++){const a=-Math.PI/2+i/12*Math.PI;pts.push(new THREE.Vector2(r-w*.18+Math.cos(a)*w*.18,Math.sin(a)*w*.5));}
 pts.unshift(new THREE.Vector2(rim,-w*.44));pts.push(new THREE.Vector2(rim,w*.44));
 const g=new THREE.LatheGeometry(pts,28);g.rotateX(Math.PI/2);return g;
}
function wheels(parent,positions,r=.38,w=.26){
 const tire=surface('rubber',{...OBJ,color:'#1a1b1e'}),rimM=surface('metal',{...OBJ,color:'#5d6268',metal:.7,rough:.35}),disc=surface('metal',{...OBJ,color:'#7c7f82',metal:.6,rough:.5}),list=[];
 const tyre=tyreGeometry(r,w);
 for(const [x,z] of positions){
  const g=new THREE.Group();g.position.set(x,r,z);parent.add(g);
  const side=Math.sign(z)||1;
  const t=new THREE.Mesh(tyre,tire);t.castShadow=t.receiveShadow=true;g.add(t);outline(t,L);
  const face=w*.44*side;
  const dsk=cyl(r*.42,r*.42,.02,disc,{parent:g,seg:18,z:face-side*.07});dsk.rotation.x=Math.PI/2;
  const dish=cyl(r*.62,r*.6,.03,rimM,{parent:g,seg:24,z:face-side*.02});dish.rotation.x=Math.PI/2;
  const hole=cyl(r*.5,r*.5,.032,mat('#151618',{rough:.8}),{parent:g,seg:24,z:face-side*.012,shadow:false});hole.rotation.x=Math.PI/2;
  for(let k=0;k<6;k++){const sp=box(r*.1,r*.46,.03,rimM,{parent:g,z:face-side*.004,shadow:false});sp.geometry.translate(0,r*.25,0);sp.rotation.z=k/6*Math.PI*2;}
  const capc=cyl(r*.14,r*.14,.035,rimM,{parent:g,seg:12,z:face});capc.rotation.x=Math.PI/2;
  list.push(g);
 }
 return list;
}
function spinWheels(list,distance,r){for(const w of list)w.rotation.z=-distance/r;}

/** Box truck. Front faces +X. Cargo door at the back (-X). */
export function createTruck({body='#f2f2ee',cab='#d9483b',label='FAST FREIGHT'}={}){
 const root=new THREE.Group(),glass=surface('glass',{...OBJ,color:'#2c3a46'}),rubber=surface('rubber',{...OBJ,color:'#17181a'});
 // A working vehicle: road dust climbs the lower body.
 const boxPaint=surface('car-paint',{...OBJ,color:body,alt:'#74695a',seed:31,clearcoat:.15,rough:.55,metal:.1,dust:1.7,dustAmount:.85});
 const cabPaint=surface('car-paint',{...OBJ,color:cab,alt:'#74695a',seed:32,clearcoat:.45,dust:1.3,dustAmount:.75});
 const seam=mat('#8d8f8c',{rough:.8}),chrome=surface('metal',{...OBJ,color:'#d7d9dc',metal:.6,rough:.3});
 const cargo=box(4.6,2.5,2.3,boxPaint,{parent:root,x:-.9,y:1.85,line:L});
 // The side sign exists in the world but stays quiet: muted letters close to the body colour.
 const ink=new THREE.Color(cab).lerp(new THREE.Color(body),.62).getStyle();
 const sign=canvasTexture(512,128,(ctx,_,w,h)=>{ctx.clearRect(0,0,w,h);ctx.fillStyle=ink;ctx.font='bold 54px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,w/2,h/2);});sign.set(1);
 // Letters only, painted on the box: the body's own shading, dust and shadows show around them.
 const signMaterial=new THREE.MeshStandardMaterial({map:sign.texture,roughness:.8,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 for(const side of [-1,1]){const p=new THREE.Mesh(new THREE.PlaneGeometry(3.6,.9),signMaterial);p.position.set(-.9,2.1,side*1.16);if(side<0)p.rotation.y=Math.PI;p.receiveShadow=true;p.userData.decal=true;root.add(p);}
 // Panel seams on the cargo box and a door seam on the cab.
 for(const side of [-1,1]){
  for(const x of [-2.6,-1.75,-.05,.8])box(.02,2.42,.01,seam,{parent:root,x,y:1.85,z:side*1.152,shadow:false});
  box(.02,1.5,.01,mat('#6e2a24',{rough:.7}),{parent:root,x:1.62,y:1.5,z:side*1.102,shadow:false});
 }
 box(1.8,1.9,2.2,cabPaint,{parent:root,x:2.3,y:1.45,line:L});
 // Glass set in dark rubber frames.
 box(.04,.9,2.0,rubber,{parent:root,x:3.205,y:1.85});
 box(.05,.8,1.9,glass,{parent:root,x:3.215,y:1.85});
 for(const side of [-1,1]){box(1.0,.8,.03,rubber,{parent:root,x:2.45,y:1.85,z:side*1.105});box(.9,.7,.05,glass,{parent:root,x:2.45,y:1.85,z:side*1.11});}
 box(5.9,.35,2.1,surface('metal',{...OBJ,color:'#2b2d31',metal:.3,rough:.7}),{parent:root,x:-.25,y:.55});
 box(.1,.3,2.2,chrome,{parent:root,x:3.25,y:.75});
 // Headlight units: a dark housing with a lens in front.
 for(const side of [-1,1]){
  box(.04,.24,.46,rubber,{parent:root,x:3.215,y:1.0,z:side*.8});
  box(.06,.18,.4,mat('#fff6d8',{emissive:'#fff1c4',emissiveIntensity:.6}),{parent:root,x:3.24,y:1.0,z:side*.8});
 }
 // Rear roller door frame; the door group can open.
 box(.06,2.3,2.1,surface('metal',{...OBJ,color:'#cfd2d4',metal:.4,rough:.5}),{parent:root,x:-3.21,y:1.85});
 const list=wheels(root,[[2.3,-1.05],[2.3,1.05],[-2.2,-1.05],[-2.2,1.05]],.45);
 return {root,cargo,sounds:{pass:'truck-pass'},sockets:{cargoDoor:[-3.6,1.25,.4]},update(state){spinWheels(list,state.distance??0,.45);}};
}

/**
 * Daylight headlight unit: a dark housing, a chrome reflector with two projector lenses behind clear
 * glass, and a thin running-light strip along the top. Only the strip glows, and only faintly.
 */
function headlight(parent,{x,y,z,side}){
 const housing=surface('plastic-smooth',{...OBJ,color:'#15171a',rough:.35}),lens=mat('#7f8a94',{rough:.08,metal:.7}),reflector=mat('#5d646b',{rough:.3,metal:.8});
 rbox(.05,.16,.44,housing,{r:.03,parent,x,y,z});
 rbox(.02,.12,.38,reflector,{r:.02,parent,x:x+.02,y:y-.01,z});
 for(const dz of [-.09,.08]){const p=cyl(.04,.04,.02,lens,{parent,x:x+.032,y:y-.015,z:z+dz*side,seg:16});p.rotation.z=Math.PI/2;}
 box(.012,.014,.36,mat('#f2f6ff',{emissive:'#dfe9ff',emissiveIntensity:.5}),{parent,x:x+.03,y:y+.055,z,shadow:false});
}

/**
 * Full-size body-on-frame SUV, black. Front faces +X. Boxy proportions: a tall flat front, a long
 * greenhouse with blacked-out pillars, plastic wheel-arch flares, running boards, roof rails.
 */
export function createSUV({color='#1d2025'}={}){
 const root=new THREE.Group(),glass=surface('glass',{...OBJ,color:'#141b22',metal:.45}),paint=surface('car-paint',{...OBJ,color,seed:41,rough:.3,metal:.45,clearcoat:.9,dust:.7,dustAmount:.35});
 const trim=surface('rubber',{...OBJ,color:'#121315',rough:.75}),plastic=surface('plastic-rough',{...OBJ,color:'#1a1b1d',edge:0}),satin=surface('metal',{...OBJ,color:'#8a9097',metal:.75,rough:.35});
 const L2=.018;
 // Body below the belt line, the hood, and the greenhouse.
 rbox(4.86,.74,1.96,paint,{r:.09,parent:root,y:.83,line:L2});
 rbox(1.42,.1,1.9,paint,{r:.05,parent:root,x:1.66,y:1.22});                  // hood skin, flat with a crease
 box(1.2,.012,.02,trim,{parent:root,x:1.66,y:1.272,z:.5,shadow:false});box(1.2,.012,.02,trim,{parent:root,x:1.66,y:1.272,z:-.5,shadow:false});
 rbox(3.12,.62,1.86,glass,{r:.06,parent:root,x:-.82,y:1.52});               // glass band all round
 rbox(3.0,.09,1.8,paint,{r:.045,parent:root,x:-.86,y:1.86,line:L2});        // roof
 // Windscreen raked back from the hood.
 const ws=rbox(.05,.7,1.76,glass,{r:.02,parent:root,x:.78,y:1.54});ws.rotation.z=.5;
 for(const side of [-1,1]){
  // Body-coloured A and D pillars; blacked-out B and C pillars, like the real thing.
  const a=box(.07,.72,.06,paint,{parent:root,x:.8,y:1.53,z:side*.9});a.rotation.z=.5;
  box(.08,.6,.04,paint,{parent:root,x:-2.32,y:1.52,z:side*.91});
  for(const x of [-.25,-1.35])box(.09,.6,.03,trim,{parent:root,x,y:1.52,z:side*.925});
  // Door seams, handles, belt moulding.
  for(const x of [.62,-.3,-1.38])box(.012,.68,.012,trim,{parent:root,x,y:.86,z:side*.982,shadow:false});
  for(const x of [.3,-.85])rbox(.18,.05,.03,satin,{r:.012,parent:root,x,y:1.08,z:side*.99});
  box(3.1,.025,.015,satin,{parent:root,x:-.82,y:1.205,z:side*.97,shadow:false});
  // Mirrors on short arms.
  rbox(.08,.05,.12,trim,{r:.02,parent:root,x:.68,y:1.3,z:side*1.0});
  rbox(.12,.16,.2,trim,{r:.04,parent:root,x:.66,y:1.34,z:side*1.12});
  // Wheel-arch flares: half rings of black plastic over each wheel.
  for(const x of [1.5,-1.5]){
   const flare=new THREE.Mesh(new THREE.CylinderGeometry(.54,.54,.12,20,1,false,Math.PI/2,Math.PI),plastic);
   flare.rotation.x=Math.PI/2;flare.position.set(x,.46,side*.95);flare.castShadow=true;root.add(flare);
  }
  // Running board between the arches.
  rbox(1.9,.06,.2,plastic,{r:.02,parent:root,x:0,y:.38,z:side*1.0});
  // Roof rails.
  box(2.3,.035,.04,trim,{parent:root,x:-.9,y:1.93,z:side*.78});
  for(const x of [.2,-2.0])box(.08,.06,.05,trim,{parent:root,x,y:1.92,z:side*.78});
  // Tail lamps: tall red lenses on the rear corners, lit faintly.
  rbox(.04,.34,.16,trim,{r:.015,parent:root,x:-2.425,y:1.05,z:side*.82});
  rbox(.03,.3,.13,mat('#8f1517',{rough:.2,emissive:'#4a0000',emissiveIntensity:.3}),{r:.012,parent:root,x:-2.445,y:1.05,z:side*.82});
  headlight(root,{x:2.40,y:1.07,z:side*.64,side});
 }
 // Rear glass and a step bumper.
 rbox(.04,.5,1.5,glass,{r:.02,parent:root,x:-2.36,y:1.55});
 // Front: a tall flat fascia with a recessed mesh grille in a satin surround, bumper, intake, fog lamps.
 const mesh=surface('plastic-rough',{...OBJ,color:'#0d0e10',edge:0});
 rbox(.03,.36,1.0,mesh,{r:.01,parent:root,x:2.425,y:.98});
 for(let i=0;i<5;i++)box(.025,.012,.96,satin,{parent:root,x:2.44,y:.84+i*.07,shadow:false});
 for(let i=0;i<9;i++)box(.025,.32,.01,mesh,{parent:root,x:2.442,y:.98,z:-.44+i*.11,shadow:false});
 for(const y of [1.17,.79])box(.03,.025,1.06,satin,{parent:root,x:2.445,y});
 for(const z of [-.52,.52])box(.03,.4,.025,satin,{parent:root,x:2.445,y:.98,z});
 rbox(.24,.26,2.0,plastic,{r:.08,parent:root,x:2.36,y:.52});rbox(.24,.24,2.0,plastic,{r:.08,parent:root,x:-2.38,y:.52});
 rbox(.03,.08,1.0,mesh,{r:.01,parent:root,x:2.485,y:.47});
 for(const z of [-.78,.78]){const f=cyl(.045,.045,.03,mat('#c9cfd4',{rough:.12,metal:.3}),{parent:root,x:2.475,y:.52,z,seg:14});f.rotation.z=Math.PI/2;}
 for(const x of [2.488,-2.508]){rbox(.012,.12,.42,mat('#eceee8',{rough:.5}),{r:.008,parent:root,x,y:.68});}
 const list=wheels(root,[[1.5,-.9],[1.5,.9],[-1.5,-.9],[-1.5,.9]],.43,.3);
 return {root,sounds:{arrive:'car-arrive'},update(state){spinWheels(list,state.distance??0,.43);}};
}

/** Side-profile prism along Z: `points` are [x, y] pairs, `width` the extrusion across the car. */
function profile(points,width,material,{parent,bevel=.03,line=0}={}){
 const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
 const g=new THREE.ExtrudeGeometry(shape,{depth:width-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,curveSegments:4});
 g.translate(0,0,-(width-2*bevel)/2);
 const m=new THREE.Mesh(g,material);m.castShadow=m.receiveShadow=true;parent.add(m);if(line)outline(m,line);return m;
}

/**
 * Parked sedan for street dressing. Front faces +X. Three-box body: a long hood, a cabin with raked
 * windscreen and rear window between painted pillars, a short trunk, bumpers, lamps and dark wheel wells.
 */
export function createSedan(color){
 const root=new THREE.Group(),glass=surface('glass',{...OBJ,color:'#1f2a33',metal:.45}),paint=surface('car-paint',{...OBJ,color,seed:51,dust:.7,dustAmount:.35,clearcoat:.8});
 const trim=surface('rubber',{...OBJ,color:'#141517',rough:.7}),satin=surface('metal',{...OBJ,color:'#9aa0a6',metal:.75,rough:.3});
 // Lower body: wedge from a low nose to a higher tail, with a rounded section.
 profile([[2.22,.32],[2.25,.62],[2.12,.82],[1.0,.92],[-1.55,.95],[-2.15,.9],[-2.2,.62],[-2.17,.32]],1.78,paint,{parent:root,bevel:.06,line:L});
 // Greenhouse: dark glass all round, a painted roof over it.
 profile([[.98,.9],[.3,1.36],[-.85,1.37],[-1.5,.94]],1.56,glass,{parent:root,bevel:.04});
 profile([[.36,1.33],[.3,1.4],[-.86,1.41],[-.92,1.34]],1.58,paint,{parent:root,bevel:.03,line:L});
 for(const side of [-1,1]){
  const z=side*.8;
  // A, B and C pillars in body colour.
  const a=box(.06,.62,.05,paint,{parent:root,x:.64,y:1.13,z});a.rotation.z=.98;
  box(.08,.44,.04,paint,{parent:root,x:-.28,y:1.15,z:side*.81});
  const c=box(.07,.58,.05,paint,{parent:root,x:-1.2,y:1.15,z});c.rotation.z=-.88;
  // Door seams, handles, mirrors, side moulding.
  for(const x of [.85,-.28,-1.35])box(.012,.5,.012,trim,{parent:root,x,y:.65,z:side*.9,shadow:false});
  for(const x of [.25,-.85])rbox(.16,.045,.03,satin,{r:.01,parent:root,x,y:.84,z:side*.905});
  rbox(.1,.1,.16,paint,{r:.03,parent:root,x:.85,y:1.0,z:side*.95});
  box(3.3,.03,.015,trim,{parent:root,x:-.1,y:.56,z:side*.9,shadow:false});
  // Wheel wells: dark half discs on the body side behind the tyres.
  for(const x of [1.35,-1.35]){const well=new THREE.Mesh(new THREE.CircleGeometry(.42,20,0,Math.PI),trim);well.position.set(x,.32,side*.893);if(side<0)well.rotation.y=Math.PI;root.add(well);}
  // Lamps.
  rbox(.05,.1,.36,mat('#dfe5ea',{rough:.08,metal:.4}),{r:.02,parent:root,x:2.2,y:.7,z:side*.6});
  rbox(.05,.12,.4,mat('#8f1517',{rough:.2,emissive:'#4a0000',emissiveIntensity:.25}),{r:.02,parent:root,x:-2.19,y:.78,z:side*.58});
 }
 // Grille, bumpers, plates.
 rbox(.03,.12,.7,trim,{r:.01,parent:root,x:2.235,y:.66});
 rbox(.16,.16,1.8,trim,{r:.06,parent:root,x:2.2,y:.38});rbox(.16,.16,1.8,trim,{r:.06,parent:root,x:-2.18,y:.4});
 for(const x of [2.285,-2.265])rbox(.012,.11,.4,mat('#eceee8',{rough:.5}),{r:.008,parent:root,x,y:.5});
 wheels(root,[[1.35,-.82],[1.35,.82],[-1.35,-.82],[-1.35,.82]],.33,.22);
 return {root};
}

/**
 * Cardboard package with a hinged lid. state.open in [0,1].
 * The body is open at the top: four walls and a bottom, so whatever is packed inside sits in a real
 * cavity, deep enough for a case inside to open its lid. The tape seals the lid's front edge and runs down the front wall; opening the lid splits it.
 */
export function createPackage(){
 const W=.64,H=.36,D=.64,T=.012;
 const root=new THREE.Group(),card=surface('cardboard',{...OBJ,color:'#a98559'}),inner=surface('cardboard',{...OBJ,color:'#8e6f49',seed:2}),tape=mat('#d9c08f',{rough:.55});
 box(W,T,D,inner,{parent:root,y:T/2,line:L});
 for(const s of [-1,1]){
  box(T,H,D,card,{parent:root,x:s*(W-T)/2,y:H/2,line:L});
  box(W-2*T,H,T,card,{parent:root,y:H/2,z:s*(D-T)/2,line:L});
 }
 box(.08,.12,.004,tape,{parent:root,y:H-.06,z:D/2+.002,shadow:false});
 const lid=new THREE.Group();lid.position.set(0,H,-D/2);root.add(lid);
 const flap=box(W,.016,D,card,{parent:lid,y:.008,z:D/2,line:.012});flap.userData.support=true;
 box(.08,.004,.12,tape,{parent:flap,y:.01,z:D/2-.06,shadow:false});
 box(.2,.004,.14,mat('#f4f1e8'),{parent:flap,x:.16,y:.01,z:.02,shadow:false});
 return {root,lid,interior:interior([-W/2+T,T,-D/2+T],[W/2-T,H,D/2-T],[0,1,0],lid),sounds:{land:'box-drop',open:'box-open'},sockets:{gripL:[-W/2-.01,H-.06,0],gripR:[W/2+.01,H-.06,0],inside:[0,T,0],top:[0,H+.016,0],center:[0,H/2,0],lidEdge:[0,H+.03,D/2-.03]},update(state){lid.rotation.x=-(state.open??0)*1.9;}};
}

/** Rugged black forensic case. Opens around its back hinge; inner screen can change state. */
export function createForensicCase(){
 // Rough black plastic with scuffed, lighter ribs and corners: it must read apart from the laptop's smooth lid.
 const root=new THREE.Group(),shell=surface('plastic-rough',{...OBJ,color:'#1c2024',edge:.02,edgeAmount:.7}),inner=mat('#2e3238',{rough:.9}),metal=surface('metal',{...OBJ,color:'#9aa1a8',metal:.8,rough:.3}),rubber=surface('rubber',{...OBJ,color:'#141517',edge:.012,edgeAmount:2.2});
 rbox(.56,.14,.4,shell,{r:.025,parent:root,y:.07,line:L}).userData.support=true;
 rbox(.5,.02,.34,inner,{r:.008,parent:root,y:.145}).userData.support=true;
 // Reader module on the tray, its data port facing the front; the phone being read lies in the bay beside it.
 const module=mat('#3b4048',{rough:.6});
 rbox(.11,.032,.08,module,{r:.008,parent:root,x:-.165,y:.171,z:-.07});
 box(.022,.012,.004,mat('#08090a'),{parent:root,x:-.165,y:.169,z:-.0285,shadow:false});
 box(.03,.002,.003,mat('#59c7ff',{emissive:'#59c7ff',emissiveIntensity:1.4}),{parent:root,x:-.165,y:.18,z:-.0295,shadow:false});
 rbox(.15,.002,.23,mat('#24282d',{rough:.95}),{r:.001,parent:root,x:.08,y:.156,z:-.055,shadow:false});
 // Ribs, corner bumpers and front latches.
 for(const y of [.035,.105])box(.562,.012,.402,rubber,{parent:root,y});
 for(const x of [-.262,.262])for(const z of [-.182,.182])rbox(.04,.13,.04,rubber,{r:.012,parent:root,x,y:.07,z});
 for(const x of [-.17,.17])rbox(.06,.05,.02,metal,{r:.008,parent:root,x,y:.12,z:.205});
 const screen=canvasTexture(256,160,(ctx,state,w,h)=>{
  const bad=state==='pwned';ctx.fillStyle=bad?'#3a0c0e':'#0e1e2c';ctx.fillRect(0,0,w,h);
  ctx.fillStyle=bad?'#ff4a4a':'#59c7ff';ctx.font='bold 30px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';
  if(state==='pwned'){ctx.font='bold 40px ui-monospace, monospace';ctx.fillText('ERROR',w/2,h/2-16);ctx.font='bold 30px ui-monospace, monospace';ctx.fillText('???',w/2,h/2+26);}
  else if(state?.startsWith?.('stocks'))drawStocks(ctx,Number(state.split('|')[1])||0,w,h);
  else if(state==='extract'){
   // Message bubbles pouring out of the connected phone; no words, only shapes.
   ctx.fillStyle='#0e1e2c';ctx.fillRect(0,0,w,h);
   const rows=[[0,.55],[1,.4],[0,.7],[1,.5],[0,.35],[1,.62]];
   rows.forEach(([right,len],i)=>{const bw=(w-40)*len,x=right?w-20-bw:20,y=12+i*22;ctx.fillStyle=right?'#3a76f0':'#d9dee5';ctx.beginPath();ctx.roundRect(x,y,bw,16,8);ctx.fill();});
  }
  else if(state==='patch'){
   ctx.fillStyle='#2b2208';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ffc93c';
   ctx.beginPath();ctx.arc(w/2,h/2-22,22,0,Math.PI*2);ctx.lineWidth=8;ctx.strokeStyle='#ffc93c';ctx.stroke();
   ctx.fillRect(40,h-44,w-80,14);ctx.fillStyle='#2b2208';ctx.fillRect(40+(w-80)*.18,h-42,(w-80)*.8,10);
  }
  else if(state==='scan'){ctx.fillText('UFED',w/2,h/2-24);ctx.font='20px ui-monospace, monospace';ctx.fillText('extracting...',w/2,h/2+14);ctx.fillRect(40,h-36,w-80,10);}
  else{ctx.fillText('UFED',w/2,h/2-10);ctx.font='18px ui-monospace, monospace';ctx.fillText('ready',w/2,h/2+24);}
 },SCREEN);screen.set('ready');
 const lid=new THREE.Group();lid.position.set(0,.14,-.2);root.add(lid);
 const lidShell=rbox(.56,.1,.4,shell,{r:.025,parent:lid,y:.05,z:.2,line:L});
 for(const x of [-.262,.262])for(const z of [.018,.382])rbox(.04,.09,.04,rubber,{r:.012,parent:lid,x,y:.05,z});
 const display=new THREE.Mesh(new THREE.PlaneGeometry(.42,.27),new THREE.MeshStandardMaterial({map:screen.texture,emissive:'#ffffff',emissiveMap:screen.texture,emissiveIntensity:.9,roughness:.4}));
 display.rotation.x=Math.PI/2;display.position.set(0,-.003,.2);lid.add(display);
 const logo=canvasTexture(256,64,(ctx,_,w,h)=>{ctx.fillStyle='#1d2024';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e6e9ee';ctx.font='bold 30px system-ui, sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('CELLEBRITE',w/2,h/2);});logo.set(1);
 const plate=new THREE.Mesh(new THREE.PlaneGeometry(.4,.1),new THREE.MeshStandardMaterial({map:logo.texture,roughness:.5}));plate.rotation.x=-Math.PI/2;plate.position.set(0,.102,.2);lid.add(plate);
 // Carry handle: an arch with two mounts on the front face.
 const handle=new THREE.Mesh(new THREE.TorusGeometry(.07,.012,8,16,Math.PI),rubber);handle.rotation.set(Math.PI/2,0,0);handle.position.set(0,.06,.215);handle.castShadow=true;root.add(handle);
 for(const x of [-.07,.07])rbox(.03,.03,.025,metal,{r:.006,parent:root,x,y:.06,z:.21});
 // Latches on opening and closing; the scanner chirps while it reads a phone; the error buzzes once.
 return {root,lid,screen,interior:interior([.005,.157,-.168],[.155,.24,.055],[0,1,0],lid),sounds:{land:'box-drop',landGain:.5,open:'latch',close:'latch',screen:{extract:{sound:'data-beeps',loop:true,gain:.25},scan:{sound:'data-beeps',loop:true,gain:.35},pwned:{sound:'error-buzzer',gain:.55},stocks:{sound:'chime',gain:.5}}},sockets:{handle:[0,.06,.28],gripL:[-.3,.07,0],gripR:[.3,.07,0],bay:[.08,.157,-.06],top:[0,.24,0],center:[0,.07,0]},
  ports:{port:{p:[-.165,.169,-.027],dir:[0,0,1],size:[.018,.009]}},update(state,t=0){lid.rotation.x=-(state.open??0)*1.75;
  // The market screen moves with story time: the ticker scrolls, the last point of the chart keeps sliding.
  const s=state.screen??'ready';screen.set(s==='stocks'?`stocks|${Math.floor(t*12)}`:s);}};
}

/**
 * Market screen: the share price falling on a dark chart and a ticker crawling along the bottom.
 * `frame` is story time in twelfths of a second, so seeking shows the same picture as playing.
 */
function drawStocks(ctx,frame,w,h){
 const time=frame/12;
 ctx.fillStyle='#0b0f14';ctx.fillRect(0,0,w,h);
 ctx.font='bold 22px ui-monospace, monospace';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle='#d9dee5';ctx.fillText('CLBT',10,16);
 const drop=(11.2+((frame>>2)%5)*.3).toFixed(1);
 ctx.textAlign='right';ctx.fillStyle='#ff4a4a';ctx.fillText(`-${drop}%`,w-10,16);
 // Grid and a price line that slides down to the right; the newest point jitters with time.
 const top=34,bottom=h-34,left=10,right=w-10;
 ctx.strokeStyle='#1f2a36';ctx.lineWidth=2;for(let i=0;i<4;i++){const y=top+(bottom-top)*i/3;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();}
 const pts=[];let v=.12;for(let i=0;i<16;i++){v+=.055+((i*37)%7)/7*.05-(i%4===1?.07:0);pts.push(Math.min(.96,v));}
 pts.push(Math.min(.98,pts.at(-1)+.03+Math.sin(time*5)*.02));
 ctx.strokeStyle='#ff4a4a';ctx.lineWidth=4;ctx.beginPath();
 pts.forEach((p,i)=>{const x=left+(right-left)*i/(pts.length-1),y=top+(bottom-top)*p;i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.stroke();
 // Ticker crawl.
 ctx.fillStyle='#1a0d0f';ctx.fillRect(0,h-26,w,26);
 ctx.font='bold 18px ui-monospace, monospace';ctx.textAlign='left';
 const item=`CLBT \u25BC ${drop}%    `,iw=ctx.measureText(item).width,off=(time*45)%iw;
 for(let x=-off;x<w;x+=iw){ctx.fillStyle='#ff4a4a';ctx.fillText(item,x,h-13);}
}

/** Open laptop. Screen content comes from a canvas texture keyed by state. */
/**
 * Terminal screen drawn from authored lines. `screen` = {bg, lines:[[text, color], ...]}; `typed` reveals
 * that many characters of the whole text (all of it when undefined) with a block cursor at the end.
 */
function drawTerminal(ctx,screen,typed,w,h){
 ctx.fillStyle=screen.bg??'#14171c';ctx.fillRect(0,0,w,h);
 const size=screen.size??24,lh=size*1.45;ctx.font=`bold ${size}px ui-monospace, monospace`;ctx.textBaseline='alphabetic';ctx.textAlign='left';
 let left=typed??Infinity,y=size+12,end=14,endY=y;
 for(const [text,color] of screen.lines){
  if(left<=0)break;
  const shown=text.slice(0,left);left-=text.length+1;
  ctx.fillStyle=color??'#c9d1d9';ctx.fillText(shown,14,y);end=14+ctx.measureText(shown).width;endY=y;y+=lh;
 }
 if(typed!==undefined){ctx.fillStyle='#c9d1d9';ctx.fillRect(end+3,endY-size*.8,size*.55,size*.95);}
}

export function createLaptop({screens=null,drawScreen=null,photoCase=false}={}){
 const root=new THREE.Group(),shell=photoCase?photoMat('notebook-shell'):surface('aluminium',{...OBJ,color:'#c3c7cc',rough:.34,metal:.85});
 box(.36,.018,.25,shell,{parent:root,y:.009,line:.012});
 if(photoCase){
  panel(.353,.241,photoMat('notebook-deck'),{parent:root,y:.0185,rx:-Math.PI/2});
  for(const x of [-.136,.136])box(.045,.013,.019,shell,{parent:root,x,y:.022,z:-.116});
 }else box(.3,.003,.13,mat('#2a2d31'),{parent:root,y:.02,z:-.03});
 const hinge=new THREE.Group();hinge.position.set(0,.018,-.125);root.add(hinge);
 box(.36,.24,.012,shell,{parent:hinge,y:.12,line:photoCase?0:.012});
 if(photoCase)panel(.356,.236,photoMat('notebook-rim'),{parent:hinge,y:.12,z:.0062});
 const screen=canvasTexture(384,256,(ctx,state,w,h)=>{
  ctx.fillStyle='#f5f6f8';ctx.fillRect(0,0,w,h);ctx.fillStyle='#1b1e24';
  const [key,typed]=String(state).split('|');
  if(drawScreen){drawScreen(ctx,key,Number(typed??0),w,h);return;}
  if(screens?.[key]){drawTerminal(ctx,screens[key],typed===undefined?undefined:Number(typed),w,h);return;}
  if(state==='code'){ctx.fillStyle='#14171c';ctx.fillRect(0,0,w,h);const lines=['$ unzip ufed.zip','> ffmpeg.dll  (2012)','> 0 updates since','> parser: trusts input','$ ./poc --target ufed'];ctx.font='18px ui-monospace, monospace';lines.forEach((l,i)=>{ctx.fillStyle=i%2?'#7ee787':'#c9d1d9';ctx.fillText(l,14,36+i*40);});}
  else if(state==='post'){ctx.fillStyle='#3a76f0';ctx.fillRect(0,0,w,46);ctx.fillStyle='#fff';ctx.font='bold 22px system-ui';ctx.fillText('Signal Blog',14,31);ctx.fillStyle='#1b1e24';ctx.font='bold 20px system-ui';ctx.fillText('Exploiting vulnerabilities',14,90);ctx.fillText('in Cellebrite UFED',14,118);ctx.fillStyle='#8a9099';for(let i=0;i<4;i++)ctx.fillRect(14,150+i*22,w-40-i*30,9);ctx.fillStyle='#3a76f0';ctx.fillRect(w-120,h-46,100,30);ctx.fillStyle='#fff';ctx.font='bold 16px system-ui';ctx.fillText('Publish',w-102,h-25);}
  else{ctx.fillStyle='#e4e7eb';ctx.fillRect(0,0,w,40);ctx.fillStyle='#1b1e24';ctx.font='bold 21px system-ui';ctx.fillText('TECH NEWS',14,28);ctx.font='bold 24px system-ui';ctx.fillText('Cellebrite says it can',14,90);ctx.fillText('now decode Signal',14,122);ctx.fillStyle='#9aa0a8';for(let i=0;i<4;i++)ctx.fillRect(14,152+i*22,w-40-i*25,9);}
 },drawScreen?{pixel:1}:SCREEN);screen.set('news');
 const display=new THREE.Mesh(new THREE.PlaneGeometry(.33,.215),new THREE.MeshStandardMaterial({map:screen.texture,emissive:'#ffffff',emissiveMap:screen.texture,emissiveIntensity:.75,roughness:.4}));
 display.position.set(0,.12,.0065);hinge.add(display);
 hinge.rotation.x=-.25;
 // The operator sits on the +Z side of the keyboard, facing the hinge.
 const palm = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI/2, Math.PI, 0, 'YXZ'));
 return {root,screen,sounds:{screen:{post:{sound:'click',gain:.6}}},palmOrientations:{keysL:palm,keysR:palm},
  sockets:{base:[0,0,0],keysL:[.085,.045,-.025],keysR:[-.085,.045,-.025],side:[-.2,.03,-.05]},
  // USB port on the left side; a cable plugs in along -X.
  ports:{port:{p:[-.18,.009,-.05],dir:[-1,0,0],size:[.012,.006]}},
  update(state){const name=state.screen??(screens?Object.keys(screens)[0]:'news');screen.set(state.typed===undefined?name:`${name}|${Math.floor(state.typed)}`);hinge.rotation.x=-(state.open??1)*.25-(1-(state.open??1))*1.57;}};
}

/** Smartphone lying flat. */
export function createPhone({scale=1,photoCase=false,drawScreen=null}={}){
 const root=new THREE.Group();root.scale.setScalar(scale);
 const body=photoCase?photoMat('notebook-shell'):mat('#202327',{rough:.3,metal:.4}),frame=mat('#8d939a',{rough:.25,metal:.85});
 rbox(.078,.009,.158,body,{r:.004,parent:root,y:.0055,line:.006});
 rbox(.08,.006,.16,frame,{r:.003,parent:root,y:.004});                       // metal rim
 rbox(.024,.003,.024,body,{r:.002,parent:root,x:-.02,y:.001,z:-.055});         // camera bump underneath
 for(const z of [-.03,.0])box(.002,.003,.018,frame,{parent:root,x:.0405,y:.006,z}); // side buttons
 if(photoCase)panel(.074,.15,photoMat('phone-face'),{parent:root,y:.0103,rx:-Math.PI/2});
 const s=canvasTexture(drawScreen?256:64,drawScreen?512:128,drawScreen??((ctx,state,w,h)=>{if(photoCase){
   ctx.fillStyle='#283b44';ctx.fillRect(0,0,w,h);
   ctx.fillStyle='#ecf0e9';ctx.textAlign='center';ctx.font='bold 11px Arial';
   ctx.fillText('Xerox',w/2,42);ctx.font='9px Arial';ctx.fillText('Incoming call',w/2,62);
   ctx.fillStyle='#82bc86';ctx.fillText('Answer',w/2,112);return;
 }ctx.fillStyle=state==='file'?'#123':'#0f1726';ctx.fillRect(0,0,w,h);ctx.fillStyle='#3a76f0';ctx.beginPath();ctx.arc(w/2,h/2,18,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(w/2,h/2,9,0,Math.PI*2);ctx.fill();ctx.fillStyle='#000';ctx.beginPath();ctx.roundRect(w/2-9,4,18,6,3);ctx.fill();}),{pixel:photoCase||drawScreen?1:2});s.set(drawScreen?'off':1);
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(photoCase?.065:.07,photoCase?.099:.148),new THREE.MeshStandardMaterial({map:s.texture,emissive:'#fff',emissiveMap:s.texture,emissiveIntensity:.8,roughness:.15}));scr.rotation.x=-Math.PI/2;scr.position.y=.0105;root.add(scr);
 // USB-C on the bottom edge (+Z); a cable plugs in along +Z.
 const tapPalm=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(
  new THREE.Vector3(0,0,-1),new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0)));
 return {root,fingertipSockets:['tap'],palmOrientations:{tap:tapPalm},gripCurl:{tap:[.06,.08]},
  update:state=>{if(drawScreen)s.set(state.screen??'off');scr.visible=Boolean(drawScreen)||!photoCase||Boolean(state.ringing);},sockets:{grip:[0,.006,0],screen:[0,.011,0],tap:[.017,.020,.034],edge:[.035,-.028,.052]},ports:{port:{p:[0,.0055,.08],dir:[0,0,1],size:[.009,.0035]}}};
}

/** Handheld megaphone, held from its grip at the origin. */
export function createMegaphone(){
 const root=new THREE.Group(),white=mat('#eceae4'),red=mat('#c9362c');
 const cone=cyl(.12,.05,.3,white,{parent:root,line:.012});cone.rotation.x=Math.PI/2;cone.position.z=.18;
 box(.04,.12,.05,red,{parent:root,y:-.07,z:.06});
 return {root,sockets:{grip:[0,-.07,.06]}};
}

/**
 * Cable between two ports. A port is a prop socket with a direction and a plug size
 * (`ports:{name:{p, dir, size:[w, h]}}` in the prop's local space); the timeline resolves `from` / `to`
 * port names to world points plus `fromPort` / `toPort` ({dir, size}). Each end gets a plug seated in
 * its port; the lead leaves straight along the port direction and bends toward the other end, so a
 * cable between two ports that face the same way makes the loose loop a real cable makes. Where a
 * support is under it the cable lies on it (along a step, down a riser) instead of cutting through.
 * Rebuilt whenever an end moves. Option `coil: {radius, pitch}` makes it a coiled telephone cord: the
 * wire winds round the hanging line and goes straight into the ports, without plugs.
 *
 * `state.packet` in (0, 1) sends a signal along it: a hot band runs down the cable with a flickering
 * glowing trail, sheds sparks as it goes and throws a burst out of the far plug when it arrives.
 * The sparks are a function of story time (`state.before` gives the state at an earlier time), so a
 * seek shows the same sparks as playback.
 */
const SPARKS=56,SPARK_CYCLE=.32;
function hash(n){const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);}
/**
 * The line of a real cable between fixed points: an inextensible chain, `slack` longer than the straight
 * runs, settled under gravity. It sags between the points, hangs straight down where it falls free and
 * lies on what is under it (`ground(x, z, below)` gives the top of the support under a point), with a
 * little bending stiffness so it curves instead of kinking. A run that lies on a support between its
 * points gets almost no slack and lies along it. `pins` are the points it passes through.
 */
function hangCable(pins,{ground=null,radius=.006,slack=.12}={}){
 const nodes=[],fixed=[],rest=[];
 for(let i=0;i<pins.length;i++){
  if(i===0){nodes.push(pins[0].clone());fixed.push(true);continue;}
  const a=pins[i-1],b=pins[i],len=a.distanceTo(b),m=Math.max(2,Math.ceil(len/.02));
  // A run lying on a support (both ends and the middle on it) is laid out with almost no spare length,
  // so it lies along the surface instead of bunching up; a run through the air sags with all of it.
  const mid=a.clone().lerp(b,.5),lies=ground&&Math.abs(a.y-b.y)<.02&&Math.abs(ground(mid.x,mid.z,mid.y+.03)+radius-mid.y)<.02;
  const seg2=len*(1+(lies?.01:slack))/m;
  for(let k=1;k<=m;k++){nodes.push(a.clone().lerp(b,k/m));fixed.push(k===m);rest.push(seg2);}
 }
 const n=nodes.length,floor=p=>ground?ground(p.x,p.z,p.y+.03)+radius:-Infinity,mid=new THREE.Vector3(),d=new THREE.Vector3();
 for(let it=0;it<180;it++){
  for(let i=0;i<n;i++)if(!fixed[i])nodes[i].y-=.004;
  for(let pass=0;pass<6;pass++){
   for(let i=0;i<n-1;i++){
    const p=nodes[i],q=nodes[i+1];d.subVectors(q,p);const l=d.length();if(l<1e-9)continue;
    const fa=fixed[i]?0:fixed[i+1]?1:.5,fb=fixed[i+1]?0:fixed[i]?1:.5,e=(l-rest[i])/l;
    p.addScaledVector(d,e*fa);q.addScaledVector(d,-e*fb);
   }
   // Bending stiffness: each free node is drawn a little towards the middle of its neighbours.
   for(let i=1;i<n-1;i++)if(!fixed[i]){mid.addVectors(nodes[i-1],nodes[i+1]).multiplyScalar(.5);nodes[i].lerp(mid,.2);}
  }
  if(ground&&(it%3===0||it>170))for(let i=0;i<n;i++)if(!fixed[i]){const g=floor(nodes[i]);if(nodes[i].y<g)nodes[i].y=g;}
 }
 // A cable turns in a curve, not at a point: round the turns at the route points (all but the two ends)
 // without lifting the line off what it lies on.
 for(let pass=0;pass<24;pass++){
  for(let i=1;i<n-1;i++){mid.addVectors(nodes[i-1],nodes[i+1]).multiplyScalar(.5);nodes[i].lerp(mid,.5);}
  if(ground)for(let i=1;i<n-1;i++){const g=floor(nodes[i]);if(nodes[i].y<g)nodes[i].y=g;}
 }
 return nodes;
}
export function createCable({radius=.006,color='#e4e6e9',pulse='#8fd8ff',sound='sparks',coil=null,slack=.12}={}){
 const root=new THREE.Group(),hot=new THREE.Color(pulse);
 const uniforms={uHead:{value:-1},uLen:{value:1},uTime:{value:0},uPulse:{value:hot}};
 const material=new THREE.MeshStandardMaterial({color,roughness:.5});
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying float vAlong;').replace('#include <uv_vertex>','#include <uv_vertex>\nvAlong=uv.x;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAlong;uniform float uHead,uLen,uTime;uniform vec3 uPulse;')
   .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   if(uHead>=0.){
    float d=(vAlong-uHead)*uLen;                                  // metres from the head, negative behind it
    float head=exp(-d*d/.00012);
    float crackle=.55+.45*sin(vAlong*uLen*260.-uTime*90.)*sin(vAlong*uLen*97.+uTime*53.);
    float trail=d<0.?exp(d/.07)*crackle:0.;
    totalEmissiveRadiance+=uPulse*(head*9.+trail*2.2);
   }`);
 };
 material.customProgramCacheKey=()=>'cable-pulse';
 const plugMat=mat(color,{rough:.45}),tipMat=mat('#b9bec4',{rough:.3,metal:.8});
 const plugs=[0,1].map(()=>{
  const g=new THREE.Group();root.add(g);
  const body=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),plugMat),relief=new THREE.Mesh(new THREE.CylinderGeometry(1,1,1,10),plugMat),tip=new THREE.Mesh(new THREE.BoxGeometry(1,1,1),tipMat);
  relief.rotation.x=Math.PI/2;for(const m of [body,relief,tip]){m.castShadow=true;m.receiveShadow=true;g.add(m);}
  g.visible=false;return {g,body,relief,tip};
 });
 // Sparks: short additive streaks, bright enough to bloom; a small light at the head lights what is around it.
 const sparkPos=new Float32Array(SPARKS*6),sparkCol=new Float32Array(SPARKS*6),sparkGeo=new THREE.BufferGeometry();
 sparkGeo.setAttribute('position',new THREE.BufferAttribute(sparkPos,3));sparkGeo.setAttribute('color',new THREE.BufferAttribute(sparkCol,3));
 const sparks=new THREE.LineSegments(sparkGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
 sparks.frustumCulled=false;sparks.userData.decal=true;root.add(sparks);
 const glow=new THREE.PointLight(pulse,0,.5,2);root.add(glow);
 let mesh=null,curve=null,key=null,ends=null;
 const placePlug=(plug,p,port)=>{
  if(!port||coil){plug.g.visible=false;return p.clone();}
  const [w,h]=port.size??[.012,.006],len=Math.max(.018,w*1.6),dir=new THREE.Vector3(...port.dir).normalize();
  plug.g.visible=true;plug.g.position.copy(p);plug.g.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),dir);
  plug.tip.scale.set(w*.8,h*.7,len*.35);plug.tip.position.set(0,0,-len*.12);
  plug.body.scale.set(w*1.25,h*1.35,len);plug.body.position.set(0,0,len*.55);
  const rr=Math.max(radius*1.5,Math.min(w,h)*.45);plug.relief.scale.set(rr,len*.5,rr);plug.relief.position.set(0,0,len*1.3);
  return p.clone().addScaledVector(dir,len*1.55);
 };
 const hotWhite=new THREE.Color('#fff6e0');
 return {root,sounds:{...(sound?{packet:sound,packetGain:.35}:{}),connect:'click'},update(state,t=0){
  if(state.from&&state.to){
   // Rebuild when an end moves or the support under the cable changes (a case set down, a lid opened).
   const under=state.ground?[.25,.5,.75].map(u=>state.ground(state.from[0]+(state.to[0]-state.from[0])*u,state.from[2]+(state.to[2]-state.from[2])*u,Math.max(state.from[1],state.to[1])+.02)):[];
   const k=[...state.from,...state.to,...(state.fromPort?.dir??[]),...(state.toPort?.dir??[]),...(state.via??[]).flat(),...under].map(v=>v.toFixed(3)).join(',');
   if(k!==key){
    key=k;
    const a=placePlug(plugs[0],new THREE.Vector3(...state.from),state.fromPort),b=placePlug(plugs[1],new THREE.Vector3(...state.to),state.toPort);
    // The cable leaves each plug straight along the port, then hangs and lies under its own weight
    // through the `via` points.
    const span=a.distanceTo(b),lead=Math.min(.03,span*.2);
    const da=state.fromPort?new THREE.Vector3(...state.fromPort.dir).normalize():b.clone().sub(a).normalize();
    const db=state.toPort?new THREE.Vector3(...state.toPort.dir).normalize():a.clone().sub(b).normalize();
    const hung=hangCable([a.clone().addScaledVector(da,lead),...(state.via??[]).map(p=>new THREE.Vector3(...p)),b.clone().addScaledVector(db,lead)],
     {ground:state.ground??null,radius,slack:state.slack??slack});
    const pts=[a,...hung,b];
    curve=new THREE.CatmullRomCurve3(pts,false,'centripetal');ends=[state.from,state.to].map(v=>new THREE.Vector3(...v));
    if(mesh){root.remove(mesh);mesh.geometry.dispose();}
    // A coiled cord: the wire winds round the hanging line, the winding easing in at both ends.
    const path=coil?helix(curve,coil):curve;
    mesh=new THREE.Mesh(new THREE.TubeGeometry(path,coil?path.points.length*2:Math.min(400,pts.length*2),radius,coil?4:6),material);mesh.castShadow=true;root.add(mesh);
    uniforms.uLen.value=curve.getLength();
   }
  }
  const head=state.packet,active=Boolean(curve)&&head!==undefined&&head>0&&head<1;
  uniforms.uHead.value=active?head:-1;uniforms.uTime.value=t;
  // Sparks: each slot is reborn every cycle at the head as it was at its birth time.
  let lit=0;
  for(let i=0;i<SPARKS;i++){
   const phase=hash(i)*SPARK_CYCLE,age=((t-phase)%SPARK_CYCLE+SPARK_CYCLE)%SPARK_CYCLE,born=t-age,cycle=Math.floor((t-phase)/SPARK_CYCLE);
   const seed=i*31+cycle*7.13,life=SPARK_CYCLE*(.35+.65*hash(seed));
   let at=null,burst=false;
   if(curve&&state.before&&age<life){
    const then=state.before(age)?.packet;
    if(then>0&&then<1)at=curve.getPointAt(then);
    else if(then>=1&&ends&&(state.before(age+.3)?.packet??1)<1){at=ends[1];burst=true;}   // arrival: out of the far plug
   }
   const o=i*6;
   if(!at){sparkPos.fill(0,o,o+6);sparkCol.fill(0,o,o+6);continue;}
   lit++;
   // Thrown out sideways and up, falling back; once down on the surface they skid and die out.
   const speed=(burst?.7:.35)*(.5+hash(seed+1)),theta=hash(seed+2)*Math.PI*2,up=burst?.6+hash(seed+3)*.6:.3+hash(seed+3)*.5;
   const v=new THREE.Vector3(Math.cos(theta),up,Math.sin(theta)).normalize().multiplyScalar(speed);
   const p=at.clone().addScaledVector(v,age);p.y-=4.9*age*age;
   const vel=new THREE.Vector3(v.x,v.y-9.8*age,v.z);
   if(p.y<at.y-.003){p.y=at.y-.003;vel.y=0;}
   const q=p.clone().addScaledVector(vel,-.03);
   sparkPos[o]=p.x;sparkPos[o+1]=p.y;sparkPos[o+2]=p.z;sparkPos[o+3]=q.x;sparkPos[o+4]=q.y;sparkPos[o+5]=q.z;
   const fade=1-age/life,c=hotWhite.clone().lerp(hot,Math.min(1,age/life*1.5)).multiplyScalar(6*fade);
   sparkCol[o]=c.r;sparkCol[o+1]=c.g;sparkCol[o+2]=c.b;sparkCol[o+3]=c.r*.3;sparkCol[o+4]=c.g*.3;sparkCol[o+5]=c.b*.3;
  }
  sparkGeo.attributes.position.needsUpdate=true;sparkGeo.attributes.color.needsUpdate=true;sparks.visible=lit>0;
  if(active){glow.position.copy(curve.getPointAt(head)).y+=.03;glow.intensity=.25+.12*Math.sin(t*61)*Math.sin(t*23);}else glow.intensity=0;
 }};
}

/** Helix of `coil.radius` and `coil.pitch` wound round `curve`, the radius growing from zero over the first and last 2 cm. */
function helix(curve,{radius:r=.007,pitch=.008}={}){
 const length=curve.getLength(),turns=length/pitch,n=Math.ceil(turns*10),frames=curve.computeFrenetFrames(n,false),pts=[];
 for(let i=0;i<=n;i++){
  const u=i/n,a=u*turns*Math.PI*2,k=Math.min(1,u*length/.02,(1-u)*length/.02);
  pts.push(curve.getPointAt(u).addScaledVector(frames.normals[i],Math.cos(a)*r*k).addScaledVector(frames.binormals[i],Math.sin(a)*r*k));
 }
 return new THREE.CatmullRomCurve3(pts);
}

/** Folding table for street booths and demos. Top surface at y = 0.74. */
export function createFoldingTable({width=1.6,depth=.7,color='#e9e6df'}={}){
 const root=new THREE.Group(),top=mat(color,{rough:.6}),leg=mat('#6c7176',{metal:.5,rough:.4});
 box(width,.04,depth,top,{parent:root,y:.72,line:L}).userData.support=true;
 for(const sx of [-1,1])for(const sz of [-1,1])cyl(.018,.018,.7,leg,{parent:root,x:sx*(width/2-.08),y:.35,z:sz*(depth/2-.06)});
 return {root,sockets:{top:[0,.74,0]}};
}
