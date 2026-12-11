import * as THREE from 'three';
import { block, flat, panel, photoMat, prism, coronaSprite } from './look/blocks.js';
import { canvasTexture } from './kit.js';
import { interior } from './physical.js';

/**
 * Props of a product keynote of 2007 and the work around it.
 *
 * - `iphone`: the original iPhone (2007, reference: CC0 photo of the back, see textures/SOURCES.md):
 *   61 × 115 × 11.6 mm, an aluminium back with the black antenna cap at the bottom, a chrome bezel, a black
 *   glass front with the 3.5-inch screen, the earpiece and the home button. It lies flat, screen up (+Y),
 *   its top (earpiece) towards -Z. `drawScreen(ctx, state, w, h)` paints the 320 × 480 screen (drawn at
 *   half resolution, hard pixels); state `screen` (name passed to drawScreen, 'off' is black) and `light`
 *   (0..1 backlight).
 * - `flask`: a slim stainless hip flask, 68 × 86 × 14 mm (CC0 photo): a curved body with rounded shoulders, a neck, a
 *   knurled screw cap on a hinge strap. Upright, the mouth up (+Y), the wide faces towards ±Z and flat (a slim
 *   flask). A container whose closure is the cap: `open` (world action) swings it off the
 *   neck on its strap.
 * - `floorTape`: a line of stage tape stuck to a floor along `points` ([[x, z], …] in the prop's frame),
 *   `width`, `color`, with short cross marks at `marks` (indices of points). Fixed scenery: it is already
 *   laid when the scene starts.
 * - `cellOnWheels`: a portable cell site (CC0 photo): an equipment shelter on a two-axle trailer, the
 *   drawbar towards +X, a generator on the drawbar, a telescoping lattice mast at the rear (-X) with a
 *   sector head of three panel antennas and a red beacon, four outriggers and three guy wires. State
 *   `raise` (0..1: the mast from nested to full height), `guys` (0..1: the guy wires tensioned),
 *   `beacon` (0..1).
 */
const PI=Math.PI;
function palmFrame(fingers,palm){
 const y=new THREE.Vector3(...fingers).negate(),z=new THREE.Vector3(...palm).negate();
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y,z),y,z));
}


/** A rounded rectangle outline in the XZ plane as a Shape in (x, -z). */
function roundRect(w,l,r,seg=3){
 const s=new THREE.Shape(),hw=w/2,hl=l/2;
 s.moveTo(-hw+r,-hl);s.lineTo(hw-r,-hl);s.quadraticCurveTo(hw,-hl,hw,-hl+r);s.lineTo(hw,hl-r);s.quadraticCurveTo(hw,hl,hw-r,hl);
 s.lineTo(-hw+r,hl);s.quadraticCurveTo(-hw,hl,-hw,hl-r);s.lineTo(-hw,-hl+r);s.quadraticCurveTo(-hw,-hl,-hw+r,-hl);
 return s;
}
/** Extrude a flat outline (Shape in x, -z) up along +Y from y0 to y1, with an optional chamfer. Three grows the
 * outline by the chamfer, so a chamfered outline is drawn that much smaller to keep its outer size. */
function slabY(shape,y0,y1,material,{bevel=0,seg=3}={}){
 const g=new THREE.ExtrudeGeometry(shape,{depth:y1-y0-2*bevel,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:seg});
 g.rotateX(-PI/2);g.translate(0,y0+bevel,0);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.castShadow=true;m.receiveShadow=true;return m;
}

// ---------------------------------------------------------------------------------------------- iPhone
const IP={W:.061,L:.115,T:.0116,R:.0085,chrome:.0013,screen:[.0494,.0741],screenZ:-.0012,home:.0465,ear:-.0465};

export function createIphone({drawScreen=null}={}){
 const {W,L,T,R}=IP,root=new THREE.Group(),body=new THREE.Group();root.add(body);
 // The back and the sides: the photo of the back laid over the whole shell from below, so the black cap
 // wraps round the bottom end as on the real phone.
 const shell=slabY(roundRect(W-.0036,L-.0036,R-.0018),0,T-IP.chrome,photoMat('iphone-back',{metal:.55,rough:.42}),{bevel:.0018});
 const pos=shell.geometry.attributes.position,uv=shell.geometry.attributes.uv;
 for(let i=0;i<pos.count;i++)uv.setXY(i,(W/2-pos.getX(i))/W,(L/2-pos.getZ(i))/L);
 body.add(shell);
 // Chrome bezel round the front, the glass inset in it.
 const chrome=photoMat('metal-panels',{color:'#d8dade',metal:.95,rough:.18});
 body.add(slabY(roundRect(W-.0008,L-.0008,R-.0004),T-IP.chrome,T,chrome));
 const glass=new THREE.Mesh(new THREE.ShapeGeometry(roundRect(W-.0034,L-.0034,R-.0017),3),flat('#0b0c0f',{rough:.12,metal:.35}));
 glass.rotation.x=-PI/2;glass.position.y=T+.0002;glass.receiveShadow=true;body.add(glass);
 // Earpiece slit and the home button with its rounded square.
 block(.0105,.0003,.0016,flat('#2a2c30',{rough:.6}),{parent:body,y:T+.0004,z:IP.ear,shadow:false});
 prism(.0056,.0056,.0005,flat('#141518',{rough:.35}),{parent:body,y:T+.0004,z:IP.home,sides:12});
 const icon=flat('#6a6c70',{rough:.5});
 for(const [dx,dz,w,d] of [[0,-.0019,.0036,.0005],[0,.0019,.0036,.0005],[-.0019,0,.0005,.0036],[.0019,0,.0005,.0036]])block(w,.0002,d,icon,{parent:body,x:dx,y:T+.0008,z:IP.home+dz,shadow:false});
 // Sleep button on the top edge (right as seen from the front), volume rocker and ring switch on the left.
 block(.0095,.0022,.0012,chrome,{parent:body,x:.017,y:T*.55,z:-L/2-.0003});
 block(.0012,.0022,.0125,chrome,{parent:body,x:-W/2-.0003,y:T*.55,z:-.029});
 block(.0012,.002,.0035,chrome,{parent:body,x:-W/2-.0003,y:T*.55,z:-.041});
 // The screen.
 const art=canvasTexture(320,480,(ctx,state,w,h)=>{
  if(state==='off'||!drawScreen){ctx.fillStyle='#030304';ctx.fillRect(0,0,w,h);return;}
  drawScreen(ctx,state,w,h);
 },{pixel:2});
 art.set('off');
 const screenMat=new THREE.MeshBasicMaterial({map:art.texture,color:'#000000',toneMapped:false});
 const scr=new THREE.Mesh(new THREE.PlaneGeometry(...IP.screen),screenMat);scr.rotation.x=-PI/2;scr.position.set(0,T+.0005,IP.screenZ);body.add(scr);
 const tapPalm=palmFrame([1,0,0],[0,-1,0]);
 return {root,
  // Device states: what the screen shows and its backlight. A fingertip presses the screen.
  states:['screen','light'],pressNormals:{screen:[0,1,0]},sounds:{press:'iphone-tap'},
  fingertipSockets:['tap','tapUp'],
  palmOrientations:{grip:palmFrame([1,0,0],[0,1,0]),backGrip:palmFrame([0,0,-1],[0,1,0]),tap:tapPalm,tapUp:tapPalm},
  gripCurl:{grip:[.42,.58],backGrip:[.28,.4],tap:[.1,.18],tapUp:[.1,.18]},
  // Two holds by the long edges, thumb on one, the fingers' pads on the other, the fingers pointing along
  // the phone: `base` round the lower end (fingers towards the earpiece), `head` round the upper end.
  grasps:{
   base:{thumb:[-W/2,T*.5,L/2-.03],finger:[W/2,T*.5,L/2-.024],forward:[0,0,-1]},
   head:{thumb:[W/2,T*.5,-L/2+.025],finger:[-W/2,T*.5,-L/2+.029],forward:[0,0,1]},
  },
  sockets:{
   center:[0,T/2,0],screen:[0,T+.0006,IP.screenZ],
   tap:[.008,T+.003,.013],tapUp:[.008,T+.042,.013],
   // Where a scripted hand holds it (`reach` to `phone.grip`, `attach … by:'grip'`): the lower half of the back.
   grip:[-.009,-.023,L*.18],
   // Fingers follow the long axis behind the case; the screen stays unobstructed.
   backGrip:[0,-.042,L*.36],
   // Earpiece contact point for phone poses.
   ear:[0,T,IP.ear],
  },
  update(state){
   const name=state.screen??'off';art.set(name);
   const light=name==='off'?0:(state.light??1);screenMat.color.setScalar(.82*light);
  }};
}

// ---------------------------------------------------------------------------------------------- flask
const FL={W:.068,H:.086,D:.014,bow:0,neck:.009,neckH:.006,cap:.0115,capH:.01};

export function createFlask({openSound='flask-cap'}={}){
 const {W,H,D,bow}=FL,root=new THREE.Group(),body=new THREE.Group();root.add(body);
 // Outline in XY: straight sides, rounded bottom corners, shoulders rising to the neck.
 // The outline is drawn inside by the chamfer, which the extrusion adds back outside: the narrow sides are
 // the pressed seam, a tight edge.
 const s=new THREE.Shape(),bv=.0015,hw=W/2-bv,r=.0075,y0=bv,y1=H-bv;
 s.moveTo(-hw+r,y0);s.lineTo(hw-r,y0);s.quadraticCurveTo(hw,y0,hw,y0+r);s.lineTo(hw,y1-.016);
 s.quadraticCurveTo(hw,y1-.004,hw-.02,y1);s.lineTo(-hw+.02,y1);s.quadraticCurveTo(-hw,y1-.004,-hw,y1-.016);s.lineTo(-hw,y0+r);s.quadraticCurveTo(-hw,y0,-hw+r,y0);
 const g=new THREE.ExtrudeGeometry(s,{depth:D-2*bv,bevelEnabled:true,bevelThickness:bv,bevelSize:bv,bevelSegments:1,curveSegments:3});
 g.translate(0,0,-(D-2*bv)/2);
 // Bow the body round a vertical axis (none by default: a flat slim flask, so the hand rests flush on it).
 const p=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,p.getZ(i)+bow*(1-(2*x/W)**2)-bow*.5);uv.setXY(i,x/W+.5,y/H);}
 g.computeVertexNormals();
 const steel=photoMat('flask-side',{metal:.85,rough:.32});
 const shell=new THREE.Mesh(g,steel);shell.castShadow=true;shell.receiveShadow=true;body.add(shell);
 const top=H+.003,cz=bow*.5;
 // Neck, the cap on it and the hinge strap from the cap to the shoulder.
 const polished=photoMat('metal-panels',{color:'#dcdee2',metal:.95,rough:.15});
 prism(FL.neck,FL.neck+.002,FL.neckH,polished,{parent:body,y:top-.004+FL.neckH/2,z:cz,sides:10});
 const capPivot=new THREE.Group();capPivot.position.set(-.018,top+.002,cz);body.add(capPivot);
 const cap=new THREE.Group();cap.position.set(.018,FL.neckH+FL.capH/2-.002,0);capPivot.add(cap);
 prism(FL.cap,FL.cap,FL.capH,photoMat('flask-cap',{metal:.9,rough:.3}),{parent:cap,sides:12});
 prism(FL.cap*.82,FL.cap,.0015,polished,{parent:cap,y:FL.capH/2+.0007,sides:12});
 const strap=block(.02,.0016,.006,polished,{parent:capPivot,x:.009,y:FL.neckH*.6,z:0});
 block(.004,.006,.009,polished,{parent:capPivot,y:.001});
 return {root,
  // The hinged cap closes the neck. The lidEdge socket marks the cap rim and mouth marks the neck.
  interior:interior([-W/2+.005,.005,-D/2+.004],[W/2-.005,H-.006,D/2-.004],[0,1,0],capPivot),
  sounds:{open:openSound},
  palmOrientations:{grip:palmFrame([-1,0,0],[0,0,1]),gripL:palmFrame([1,0,0],[0,0,1]),sideR:palmFrame([0,1,0],[-1,0,0]),sideL:palmFrame([0,1,0],[1,0,0]),wrapR:palmFrame([0,0,1],[-1,0,0]),wrapL:palmFrame([0,0,1],[1,0,0])},
  gripCurl:{grip:[.55,.72],gripL:[.55,.72],sideR:[.9,1.05],sideL:[.9,1.05],wrapR:[1.05,1.2],wrapL:[1.05,1.2]},
  elbowHints:{wrapR:[.25,-1,-.2],wrapL:[.25,-1,-.2],sideR:[.85,-1,.3],sideL:[.85,-1,.3]},
  grasps:{
   base:{thumb:[-W/2,.03,0],finger:[W/2,.03,0],forward:[0,1,0]},
   head:{thumb:[-W/2,.064,0],finger:[W/2,.064,0],forward:[0,-1,0]},
  },
  sockets:{
   center:[0,.05,0],
   // Where a scripted hand holds it: the lower body.
   grip:[.012,.035,-D/2-.022],gripL:[-.012,.035,-D/2-.022],
   // Upright fingers curl round the narrow edge; the wrist stays below the flask.
   sideR:[W/2+.017,.025,0],sideL:[-W/2-.017,.025,0],
   // A thumb-up grasp: fingers run across the flask's depth and curl around its edge.
   wrapR:[W/2+.022,.045,-.022],wrapL:[-W/2-.022,.045,-.022],   mouth:[0,top+FL.neckH,cz],
   lidEdge:[FL.cap,top+FL.neckH+FL.capH*.5,cz],
  },
  update(state){
   const open=state.open??0;
   // Unscrewed, the cap swings off the neck on its strap and hangs beside it.
   capPivot.rotation.z=open*2.3;cap.position.y=FL.neckH+FL.capH/2-.002+open*.004;
   strap.rotation.z=0;
  }};
}

// ---------------------------------------------------------------------------------------------- tape
export function createFloorTape({points=[[0,0],[1,0]],width=.05,color='#d6a42c',marks=[]}={}){
 const root=new THREE.Group();
 // Resample the path every 4 cm, so the strip follows its bends.
 const path=[];let total=0;
 for(let i=0;i<points.length-1;i++){const [x0,z0]=points[i],[x1,z1]=points[i+1],len=Math.hypot(x1-x0,z1-z0),n=Math.max(1,Math.ceil(len/.04));
  for(let k=(i?1:0);k<=n;k++){const f=k/n;path.push({x:x0+(x1-x0)*f,z:z0+(z1-z0)*f,s:total+len*f});}total+=len;}
 const positions=[],uvs=[],index=[],hw=width/2,y=.0008;
 path.forEach((q,i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
  let dx=b.x-a.x,dz=b.z-a.z;const n=Math.hypot(dx,dz)||1;dx/=n;dz/=n;
  positions.push(q.x-dz*hw,y,q.z+dx*hw,q.x+dz*hw,y,q.z-dx*hw);uvs.push(0,q.s/width/4,1,q.s/width/4);
  if(i){const v=(i-1)*2;index.push(v,v+2,v+1,v+1,v+2,v+3);}});
 // (Wound so the strip faces up.)
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 g.setIndex(index);g.computeVertexNormals();
 const tapeMat=photoMat('cloth',{color,rough:.75});
 const strip=new THREE.Mesh(g,tapeMat);strip.receiveShadow=true;root.add(strip);
 // Cross marks at the stations, laid with the line.
 marks.forEach(i=>{const [x,z]=points[i];
  const m=block(width,.0016,width*5,tapeMat,{parent:root,x,y:.0006,z,shadow:false});
  const [nx,nz]=points[Math.min(points.length-1,i+1)],[px,pz]=points[Math.max(0,i-1)];m.rotation.y=Math.atan2(nx-px,nz-pz)+PI/2;});
 return {root,length:total,sockets:{start:[points[0][0],.004,points[0][1]],end:[points.at(-1)[0],.004,points.at(-1)[1]]}};
}

// ---------------------------------------------------------------------------------------------- cell on wheels
const COW={L:4.2,Wd:2.3,shelterH:2.3,deck:.72,mastX:-2.35,section:3.6,sections:4};

export function createCellOnWheels(){
 const {L,Wd,shelterH,deck}=COW,root=new THREE.Group();
 const steel=photoMat('metal-panels',{color:'#4a4c50',metal:.5,rough:.6}),galv=photoMat('metal-panels',{color:'#a8aaa8',metal:.7,rough:.45});
 const rubber=photoMat('rubber-cup',{color:'#2a2a2c',rough:.95}),wall=photoMat('cow-shelter',{rough:.8});
 // Chassis, drawbar with its coupling and jack wheel, two axles of wheels.
 block(L+.3,.16,Wd-.2,steel,{parent:root,y:deck-.08,tile:.5});
 block(1.5,.12,.12,steel,{parent:root,x:L/2+.8,y:deck-.12,rz:.03});
 block(.2,.1,.16,steel,{parent:root,x:L/2+1.55,y:deck-.18});
 prism(.03,.03,.55,steel,{parent:root,x:L/2+1.1,y:deck-.38,sides:6});
 prism(.07,.07,.05,rubber,{parent:root,x:L/2+1.1,y:.07,sides:8}).rotation.x=PI/2;
 for(const x of [-.45,.45])for(const z of [-1,1]){
  const w=prism(.34,.34,.22,rubber,{parent:root,x,y:.34,z:z*(Wd/2-.05),sides:10});w.rotation.x=PI/2;
  prism(.2,.2,.23,galv,{parent:root,x,y:.34,z:z*(Wd/2-.05),sides:8}).rotation.x=PI/2;
  block(.9,.06,.3,steel,{parent:root,x:0,y:.68,z:z*(Wd/2-.05)});
 }
 // The shelter: the photographed wall on every side, a flat roof, a door on the +Z side.
 const sh=new THREE.Mesh(new THREE.BoxGeometry(L-1.2,shelterH,Wd),[wall,wall,steel,steel,wall,wall]);
 sh.position.set(.5,deck+shelterH/2,0);sh.castShadow=sh.receiveShadow=true;root.add(sh);
 block(L-1.1,.06,Wd+.1,galv,{parent:root,x:.5,y:deck+shelterH+.03});
 block(.04,shelterH-.3,.9,steel,{parent:root,x:1.2,y:deck+shelterH/2-.1,z:Wd/2+.02}).rotation.y=PI/2;
 // Air conditioner on the front wall, generator on the drawbar.
 block(.25,.6,.8,photoMat('metal-grime',{color:'#c8c8c0'}),{parent:root,x:.5+(L-1.2)/2+.13,y:deck+1.4});
 block(.9,.7,1.1,photoMat('metal-panels',{color:'#d8d4c8',metal:.3,rough:.6}),{parent:root,x:L/2+.55,y:deck+.35,tile:.5});
 prism(.03,.03,.35,steel,{parent:root,x:L/2+.8,y:deck+.85,z:.3,sides:6});
 // Outriggers: arms out to jack pads at the four corners.
 for(const [x,z] of [[-L/2-.1,-1],[-L/2-.1,1],[L/2-.2,-1],[L/2-.2,1]]){
  block(.1,.1,1.0,steel,{parent:root,x,y:deck-.1,z:z*(Wd/2+.4)});
  prism(.035,.035,deck-.12,galv,{parent:root,x,y:(deck-.12)/2,z:z*(Wd/2+.85),sides:6});
  block(.3,.03,.3,steel,{parent:root,x,y:.015,z:z*(Wd/2+.85)});
 }
 // The mast: nested lattice sections (three legs, zigzag braces), each a little thinner than the one
 // below; the sector head and the beacon ride on the top section.
 const mastBase=new THREE.Group();mastBase.position.set(COW.mastX+.4,deck,0);root.add(mastBase);
 block(.7,.25,.7,steel,{parent:mastBase,y:.12});
 const sections=[];
 for(let k=0;k<COW.sections;k++){
  const g=new THREE.Group(),r=.32-k*.045,h=COW.section;(k?sections[k-1]:mastBase).add(g);
  const legs=[0,1,2].map(i=>[Math.cos(i*2*PI/3+PI/6)*r,Math.sin(i*2*PI/3+PI/6)*r]);
  for(const [x,z] of legs)block(.035,h,.035,galv,{parent:g,x,y:h/2,z});
  for(let i=0;i<3;i++){const [x0,z0]=legs[i],[x1,z1]=legs[(i+1)%3],len=Math.hypot(x1-x0,z1-z0),a=Math.atan2(z1-z0,x1-x0);
   for(let b=0;b<6;b++){const y0=b*h/6,dy=h/6,d=Math.hypot(len,dy);
    const brace=block(.018,d,.018,galv,{parent:g,x:(x0+x1)/2,y:y0+dy/2,z:(z0+z1)/2,shadow:false});
    brace.rotation.set(0,-a,(b%2?1:-1)*Math.atan2(len,dy),'YXZ');}}
  sections.push(g);
 }
 const head=new THREE.Group();sections.at(-1).add(head);head.position.y=COW.section;
 const panelMat=photoMat('cow-antenna',{rough:.7});
 for(let i=0;i<3;i++){const a=i*2*PI/3,g=new THREE.Group();g.rotation.y=a;head.add(g);
  block(.07,.06,.3,galv,{parent:g,x:.15,y:-.4});block(.07,.06,.3,galv,{parent:g,x:.15,y:.4});
  const p=new THREE.Mesh(new THREE.BoxGeometry(.08,1.3,.3),[panelMat,panelMat,galv,galv,panelMat,panelMat]);p.position.set(.32,0,0);p.castShadow=true;g.add(p);}
 prism(.05,.05,.25,galv,{parent:head,y:.75,sides:6});
 const beaconMat=new THREE.MeshBasicMaterial({color:'#ff3020',toneMapped:false});
 prism(.04,.04,.08,beaconMat,{parent:head,y:.92,sides:6});
 const halo=coronaSprite('#ff3020',.9,{parent:head,y:.92,opacity:0});
 // Guy wires from the head down to anchors in the ground.
 const wireMat=photoMat('metal-panels',{color:'#6a6c6e',metal:.6});
 const anchors=[[-6.5,0],[1.2,5.8],[1.2,-5.8]].map(([x,z])=>new THREE.Vector3(COW.mastX+.4+x,.02,z));
 const wires=anchors.map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,1,4),wireMat);root.add(m);return m;});
 for(const a of anchors)block(.25,.08,.25,steel,{parent:root,x:a.x,y:.04,z:a.z});
 const up=new THREE.Vector3(0,1,0),top=new THREE.Vector3();
 block(.22,.3,.1,steel,{parent:root,x:1.75,y:deck+1.2,z:Wd/2+.05});
 block(.05,.05,.02,photoMat('plastic',{color:'#2a8a3a'}),{parent:root,x:1.75,y:deck+1.25,z:Wd/2+.11});
 return {root,sockets:{switch:[1.75,deck+1.25,Wd/2+.12],door:[1.2,deck,Wd/2+.4],base:[COW.mastX+.4,deck,0],top:[COW.mastX+.4,deck+COW.section+.8,0]},
  // Device states: the mast motor (`raise`), the guy winches (`guys`), the beacon. A hand presses the
  // control box on the shelter wall by the door (`switch`).
  states:['raise','guys','beacon'],pressNormals:{switch:[0,0,1]},sounds:{press:'iphone-tap'},
  update(state,t=0){
   const raise=Math.max(0,Math.min(1,state.raise??0));
   // Each section slides out of the one below in turn, the top one first.
   const n=COW.sections-1;
   for(let k=1;k<=n;k++){const f=Math.max(0,Math.min(1,raise*n-(n-k)));sections[k].position.y=.25+f*(COW.section-.35);}
   sections[0].position.y=.25;
   head.updateMatrixWorld(true);root.updateMatrixWorld(true);
   top.set(0,-.3,0);head.localToWorld(top);root.worldToLocal(top);
   const guys=state.guys??0;
   wires.forEach((w,i)=>{const a=anchors[i];w.visible=guys>0;if(!w.visible)return;
    const mid=a.clone().lerp(top,.5),dir=top.clone().sub(a),len=dir.length();
    // Slack wires hang a little low until they are tensioned.
    w.position.copy(mid).add(new THREE.Vector3(0,-(1-guys)*.6,0));w.scale.set(1,len,1);w.quaternion.setFromUnitVectors(up,dir.normalize());});
   const b=(state.beacon??0)*(Math.sin(t*PI*2*.75)>0?1:.15);
   beaconMat.color.setRGB(.25+.75*b,.08+.12*b,.05);halo.material.opacity=.85*b;
  }};
}
