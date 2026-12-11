import { interior } from './physical.js';
import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { block, flat, panel, photoMat, prism } from './look/blocks.js';
import { phoneBoxMaterials } from './locations/phone-shop.js';

/**
 * Desk and hand props of the late 2000s, in the engine's 2000-era look: a flat-panel monitor and a black
 * office keyboard cut from public-domain photos, a pile of €500 notes counted out one by one, a padded
 * mailing envelope, a SIM card and a USB card reader, a retail phone box.
 * Front faces +Z unless stated.
 */
const PI=Math.PI;
const plastic=color=>photoMat('plastic',{color,rough:.55});
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};
// The operator sits on the +Z side of a keyboard, facing -Z.
const PALM=new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,PI,0,'YXZ'));

/**
 * 19-inch 4:3 flat-panel monitor on a T-foot (bezel from a public-domain photo). `drawScreen(ctx, name,
 * w, h)` paints the picture; state `screen` picks it ('off' leaves the panel dark).
 */
export function createLcdMonitor({drawScreen=null,pixels=[512,384]}={}){
 const root=new THREE.Group(),W=.41,H=.36,D=.055,base=plastic('#2a2b2e'),silver=photoMat('metal-panels',{color:'#b8bcc0',metal:.6,rough:.35});
 block(.32,.025,.2,base,{parent:root,y:.0125});block(.08,.02,.1,base,{parent:root,y:.03,z:.02});
 const neck=block(.07,.2,.03,silver,{parent:root,y:.13,z:-.03});neck.rotation.x=-.08;
 const head=new THREE.Group();head.position.set(0,.36,-.01);head.rotation.x=-.05;root.add(head);
 block(W,H,D,[base,base,base,base,photoMat('lcd-monitor-front',{rough:.5}),base],{parent:head});
 const screen=canvasTexture(pixels[0],pixels[1],(ctx,name,w,h)=>{ctx.fillStyle='#101214';ctx.fillRect(0,0,w,h);if(name!=='off')drawScreen?.(ctx,name,w,h);},{pixel:2});screen.set('off');
 const glassMat=new THREE.MeshBasicMaterial({map:screen.texture,color:'#c8cbd0'});
 const sw=W*.86,sh=H*.88,display=panel(sw,sh,glassMat,{parent:head,y:H*.025,z:D/2+.001});
 return {root,screen,sockets:{display:[0,.36+H*.025,D/2],top:[0,.36+H/2,0]},
  update(state){screen.set(state.screen??'off');}};
}

/** Black office keyboard (top from a public-domain photo of a Dell L100), a low wedge. */
export function createOfficeKeyboard(){
 const root=new THREE.Group(),w=.46,d=.16,hF=.022,hB=.038;
 const g=new THREE.BoxGeometry(w,hF,d),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){const y=pos.getY(i),z=pos.getZ(i);pos.setY(i,y>0?(z<0?hB:hF):0);}
 g.computeVertexNormals();
 const fill=plastic('#1e1f22');
 block(1,1,1,[fill,fill,photoMat('office-keyboard',{rough:.6}),fill,fill,fill],{parent:root,geometry:g});
 const y=hF+(d/2)*(hB-hF)/d+.008;
 return {root,palmOrientations:{keysL:PALM,keysR:PALM},sockets:{base:[0,0,0],keysL:[.09,y,0],keysR:[-.09,y,0]}};
}

/** One physical note. Both printed faces use the same scene-lit paper. */
export function createBanknote(){
 const root=new THREE.Group(),face=photoMat('banknote-500',{rough:1,color:'#b8b2aa'});
 const edge=photoMat('paper',{rough:1,color:'#b8a0d0'});
 block(.16,.00025,.082,[edge,edge,face,face,edge,edge],{parent:root,y:.000125});
 return {root,sockets:{center:[0,.000125,0]}};
}
/** A stack with a fixed sheet count. Individual notes can also be stacked by the world. */
export function createCashPile({notes=50,seed=7}={}){
 const root=new THREE.Group(),r=rng(seed),W=.16,L=.082;
 const face=photoMat('banknote-500',{color:'#b8b2aa',rough:1});
 const edge=photoMat('paper',{color:'#b8a0d0',rough:.9});
 for(let i=0;i<notes;i++){
  block(W,.00025,L,[edge,edge,face,face,edge,edge],{geometry:new THREE.BoxGeometry(W,.00025,L),parent:root,x:(r()-.5)*.012,y:.0002+i*.00012,z:(r()-.5)*.01,ry:(r()-.5)*.14,shadow:i%8===0});
 }
 return {root,sockets:{top:[0,.000325+(notes-1)*.00012,0],center:[0,0,0]}};
}

/** A wad of €500 notes held in a hand (counting from it): a short stack with a band of rubber. */
export function createCashWad({notes=40}={}){
 const root=new THREE.Group(),W=.16,L=.082,h=notes*.00012;
 const face=photoMat('banknote-500',{color:'#b8b2aa',rough:1}),edge=photoMat('paper',{color:'#b8a0d0',rough:.9});
 block(W,h,L,[edge,edge,face,face,edge,edge],{geometry:new THREE.BoxGeometry(W,h,L),parent:root,y:h/2});
 block(.012,h+.002,L+.002,flat('#8a3a2a',{rough:.8}),{parent:root,x:-.05,y:h/2});
 return {root,fingertipSockets:['center'],topPinch:'center',sockets:{grip:[0,-.019,0],center:[0,h+.002,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,1,0])},gripCurl:{grip:[.7,.8]}};
}

/**
 * A padded mailing envelope (kraft paper over bubble lining) lying flat, its open end towards +Z, a white
 * address label on top. `item` is where what it holds sits; state `pull` 0..1 moves it out of the mouth.
 */
export function createPaddedEnvelope({width=.17,length=.26,thickness=.028}={}){
 const root=new THREE.Group(),sockets={};
 const kraft=photoMat('cardboard',{color:'#d8b888',rough:.95});
 const wall=Math.min(.0015,thickness/8,width/8,length/8);
 for(const y of [wall/2,thickness-wall/2])
  block(width,wall,length,kraft,{parent:root,y,tile:.2});
 for(const x of [-(width-wall)/2,(width-wall)/2])
  block(wall,thickness-2*wall,length,kraft,{parent:root,x,y:thickness/2,tile:.2});
 block(width-2*wall,thickness-2*wall,wall,kraft,{parent:root,y:thickness/2,z:-(length-wall)/2,tile:.2});
 const label=canvasTexture(128,80,(ctx,_,w,h)=>{ctx.fillStyle='#f4f2ea';ctx.fillRect(0,0,w,h);ctx.fillStyle='#4a4a4e';for(let k=0;k<4;k++)ctx.fillRect(10,14+k*16,[86,70,96,52][k],5);},{pixel:2});label.set(1);
 panel(.09,.056,new THREE.MeshStandardMaterial({map:label.texture,color:'#b6b2a9',roughness:1}),{parent:root,y:thickness+.0006,z:-.03,rx:-PI/2});
 // Folded-over mouth with its peeled strip.
 block(width,.002,.02,photoMat('cardboard',{color:'#c8a878'}),{parent:root,y:thickness+.001,z:length/2-.01});
 return {root,sockets,sounds:{withdraw:'padded-envelope'},pocket:{width:width-2*wall,height:thickness-2*wall,depth:length-wall,floor:wall,mouth:length/2},outlet:'item',fingertipSockets:['grip','pin'],
  palmOrientations:{grip:basis([0,0,1],[0,-1,0]),pin:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.5,.6],pin:[.4,.5]},
  update(state){const p=THREE.MathUtils.clamp(state.pull??0,0,1);sockets.item=[0,wall+.001,length/2-.068+p*.14];sockets.grip=[0,thickness+.002,-length/2+.04];sockets.pin=[width*.41,thickness+.002,length/2-.07];sockets.mouth=[0,thickness/2,length/2];sockets.center=[0,0,0];}};
}

/** A mini SIM card: white plastic with gold contacts, 25 × 15 mm. `grip` for finger and thumb. */
export function createSimCard({color='#f0f0ec'}={}){
 const root=new THREE.Group();
 block(.025,.0008,.015,plastic(color),{parent:root,y:.0004});
 block(.009,.0002,.008,flat('#c8a440',{metal:.7,rough:.3}),{parent:root,x:-.005,y:.0009});
 return {root,sockets:{grip:[0,.001,0],center:[0,0,0]},palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.9,1.0]}};
}

/**
 * USB card reader for SIM cards: a small black stick with a slot on top and a light; the cable plugs
 * into its `usb` port. State `busy` blinks the light; `card` 0..1 shows a card sitting in the slot.
 */
export function createSimReader(){
 const root=new THREE.Group(),body=plastic('#202226');
 block(.06,.014,.032,body,{parent:root,y:.007});
 const slot=flat('#0a0a0a');
 block(.03,.001,.02,slot,{parent:root,x:.008,y:.017});
 for(const x of [-.006,.022])block(.002,.003,.02,slot,{parent:root,x,y:.0155});
 const card=block(.025,.0008,.015,plastic('#f0f0ec'),{parent:root,x:.008,y:.0152});
 const led=block(.004,.002,.004,flat('#402010',{emissive:'#ff5020',emissiveIntensity:0}),{parent:root,x:-.022,y:.0145,shadow:false});
 return {root,interior:interior([-.005,.014,-.01],[.021,.0165,.01],[0,0,1]),sockets:{slot:[.008,.016,0],top:[0,.016,0]},
  ports:{usb:{p:[-.031,.007,0],dir:[-1,0,0],size:[.012,.005]}},
  update(state,t=0){card.visible=(state.card??0)>.5;const b=state.busy??0;led.material=b&&Math.sin(t*25)>0?flat('#ff5020',{emissive:'#ff5020',emissiveIntensity:2.5}):flat('#402010');}};
}

/** A retail phone box (printed card), 0.1 × 0.2 × 0.06 m, standing upright, front +Z. */
export function createPhoneBox({print=null,size=[.1,.2,.06]}={}){
 const root=new THREE.Group(),[W,H,D]=size;
 const card=phoneBoxMaterials(print),wall=.0015;
 for(const x of [-1,1])block(wall,H,D,card,{parent:root,x:x*(W-wall)/2,y:H/2});
 // The front carries the whole print; the back is plain card.
 block(W-2*wall,H,wall,card,{parent:root,y:H/2,z:(D-wall)/2});
 block(W-2*wall,H,wall,card[0],{parent:root,y:H/2,z:-(D-wall)/2});
 block(W,wall,D,card,{parent:root,y:wall/2});
 const lid=new THREE.Group();lid.position.set(0,H,-D/2);root.add(lid);
 block(W,wall,D,card,{parent:lid,y:wall/2,z:D/2});
 return {root,lid,interior:interior([-W/2+wall,wall,-D/2+wall],[W/2-wall,H,D/2-wall],[0,1,0],lid),update(state){lid.rotation.x=-(state.open??0)*Math.PI*.65;},sockets:{grip:[0,H/2,-D/2],gripR:[W/2,H/2,0],gripL:[-W/2,H/2,0],center:[0,H/2,0],top:[0,H,0]},
  palmOrientations:{gripR:basis([0,1,0],[-1,0,0]),gripL:basis([0,1,0],[1,0,0])},gripCurl:{gripR:[.9,1],gripL:[.9,1]}};
}

/**
 * DVD keep case of a PC game of the 2010s: a dark plastic shell with the printed cover sleeve under its
 * clear front, a spine and a page edge. `drawCover(ctx, w, h)` prints the sleeve (artwork that exists in
 * the world). Lies flat, the cover up (+Y), its top edge towards -Z.
 */
export function createGameCase({drawCover=null,color='#1a1c22'}={}){
 const root=new THREE.Group(),W=.135,L=.19,T=.014;
 const shell=photoMat('plastic',{color,rough:.45});
 const art=canvasTexture(256,360,(ctx,_,w,h)=>{ctx.fillStyle='#202024';ctx.fillRect(0,0,w,h);drawCover?.(ctx,w,h);},{pixel:1});art.set('cover');
 art.texture.magFilter=THREE.NearestFilter;
 const cover=new THREE.MeshStandardMaterial({map:art.texture,roughness:.35});
 block(W,T,L,[shell,shell,cover,shell,shell,shell],{geometry:new THREE.BoxGeometry(W,T,L),parent:root,y:T/2});
 // The page edge of the sleeve wraps round the spine (-X).
 block(.002,T-.003,L-.004,photoMat('paper',{color:'#d8d4cc'}),{parent:root,x:-W/2-.0005,y:T/2});
 return {root,sockets:{grip:[W/2-.02,T/2,0],center:[0,T,0],top:[0,T,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.85,.95]}};
}

/* ---------------- Delivery pizza ---------------- */

// A large (14-inch) pie: radius 17 cm, a 1.4 cm thick crust. Its top is a CC0 photo of a pepperoni and
// mushroom delivery pizza (texture `pizza-top`), cut in eight wedges.
const PIE_R=.17,PIE_T=.014,WEDGES=8;
const pieTop=()=>photoMat('pizza-top',{rough:.7});
const pieCrust=()=>photoMat('cardboard',{color:'#d08a44',rough:.9});
/**
 * One wedge of the pie, its tip at the origin, centred on the direction `a` (radians from +Z towards +X),
 * `PI / 4` wide. The top carries the photo with the same mapping for every wedge, so the wedges join into
 * the whole pie; the sides and the underside are crust.
 */
function wedgeGeometry(a,segments=3){
 const half=PI/WEDGES,pts=[];
 for(let k=0;k<=segments;k++){const b=a-half+2*half*k/segments;pts.push([Math.sin(b)*PIE_R,Math.cos(b)*PIE_R]);}
 const pos=[],uv=[],top=[],rest=[];
 const tri=(list,...vs)=>{for(const [x,y,z] of vs){pos.push(x,y,z);uv.push(.5+x/(2*PIE_R),.5-z/(2*PIE_R));}list.push(pos.length/3-3);};
 for(let k=0;k<segments;k++){
  const [x0,z0]=pts[k],[x1,z1]=pts[k+1];
  tri(top,[0,PIE_T,0],[x0,PIE_T,z0],[x1,PIE_T,z1]);
  tri(rest,[0,0,0],[x1,0,z1],[x0,0,z0]);
  // The rim of the crust stands a few millimetres above the topping.
  tri(rest,[x0,0,z0],[x1,0,z1],[x1,PIE_T+.004,z1]);tri(rest,[x0,0,z0],[x1,PIE_T+.004,z1],[x0,PIE_T+.004,z0]);
 }
 // The cut faces on both sides.
 for(const [x,z,flip] of [[...pts[0],true],[...pts[segments],false]]){
  if(flip){tri(rest,[0,0,0],[x,0,z],[x,PIE_T,z]);tri(rest,[0,0,0],[x,PIE_T,z],[0,PIE_T,0]);}
  else{tri(rest,[0,0,0],[x,PIE_T,z],[x,0,z]);tri(rest,[0,0,0],[0,PIE_T,0],[x,PIE_T,z]);}
 }
 // Reorder: the top triangles first (group 0, the photo), the rest after (group 1, crust).
 const order=[...top,...rest],P=[],U=[];
 for(const i of order){P.push(...pos.slice(i*3,i*3+9));U.push(...uv.slice(i*2,i*2+6));}
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 g.addGroup(0,top.length*3,0);g.addGroup(top.length*3,rest.length*3,1);g.computeVertexNormals();
 return g;
}

/**
 * Delivery pizza box for a large pie (0.38 m square, 4.5 cm deep): white clay-coated board outside, raw
 * kraft inside (cardboard photo texture), a lid hinged along the back edge with a front tuck flap, a red
 * print on the lid (words as they exist on such a box, no brand). Inside, the pie cut in eight wedges;
 * wedge 0 points to the front (+Z), the one a person opening the box reaches first. Options: `pie`
 * (false: an empty box), `print` (false: a plain lid). State: `open` 0..1 (the lid swings up and back),
 * `taken` (how many wedges, from wedge 0 on, have been taken out, or a list of wedge indices; wedge i
 * points at `i * PI / 4` from +Z towards +X, and a `pizzaSlice` attached by `tip` to `pie` with rotation
 * [0, i * PI / 4, 0] sits exactly in its place until a hand lifts it). Carried flat in front with both hands on its side
 * edges (`gripL`, `gripR`); boxes stack by `base` on `top`.
 */
export function createPizzaBox({pie=true,print=true}={}){
 const root=new THREE.Group(),W=.38,H=.045,T=.004;
 const out=photoMat('cardboard',{color:'#ece6d8',rough:.95}),inner=photoMat('cardboard',{color:'#b8946a',rough:.95});
 block(W,T,W,[out,out,inner,out,out,out],{geometry:new THREE.BoxGeometry(W,T,W),parent:root,y:T/2});
 for(const s of [-1,1]){
  block(T,H,W,inner,{parent:root,x:s*(W-T)/2,y:H/2});
  block(W,H,T,inner,{parent:root,y:H/2,z:s*(W-T)/2});
 }
 // The lid: hinged at the top of the back wall, its tuck flap hanging over the front wall.
 const lid=new THREE.Group();lid.position.set(0,H,-W/2);root.add(lid);
 const printMat=print?(()=>{
  const art=canvasTexture(128,128,(ctx,_,w,h)=>{
   ctx.fillStyle='#ece6d8';ctx.fillRect(0,0,w,h);
   ctx.strokeStyle='#b02a22';ctx.lineWidth=w*.05;ctx.beginPath();ctx.arc(w/2,h/2,w*.34,0,PI*2);ctx.stroke();
   ctx.fillStyle='#b02a22';ctx.font=`bold ${w*.13}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillText('HOT',w/2,h*.4);ctx.fillText('PIZZA',w/2,h*.58);
   ctx.fillStyle='#2e6a3a';ctx.fillRect(w*.08,h*.9,w*.84,h*.035);
  },{pixel:2});art.set(1);
  return new THREE.MeshStandardMaterial({map:art.texture,roughness:.9,flatShading:true});
 })():out;
 block(W+.004,T,W+.004,[out,out,printMat,inner,out,out],{geometry:new THREE.BoxGeometry(W+.004,T,W+.004),parent:lid,y:T/2,z:W/2});
 block(W+.004,H-.006,T,out,{parent:lid,y:-(H-.006)/2+T,z:W+.004});
 for(const s of [-1,1])block(T,H*.55,W*.9,out,{parent:lid,x:s*(W/2+.004),y:-H*.27+T,z:W/2});
 // The pie on the floor of the box.
 const wedges=[];
 if(pie){
  const mats=[pieTop(),pieCrust()];
  for(let i=0;i<WEDGES;i++){
   const m=new THREE.Mesh(wedgeGeometry(i*2*PI/WEDGES),mats);m.position.y=T;m.castShadow=true;m.receiveShadow=true;root.add(m);wedges.push(m);
  }
 }
 const sockets={gripL:[-W/2-.012,H*.5,0],gripR:[W/2+.012,H*.5,0],center:[0,H/2,0],base:[0,0,0],top:[0,H+T,0],
  lidEdge:[0,H+T,W/2],lidNear:[0,H+.08,W/2+.06],pie:[0,T,0]};
 return {root,lid,sockets,
  interior:interior([-W/2+T,T,-W/2+T],[W/2-T,H,W/2-T],[0,1,0],lid),
  palmOrientations:{gripR:basis([0,0,1],[-1,0,0]),gripL:basis([0,0,1],[1,0,0]),lidEdge:basis([0,0,-1],[0,-1,0])},
  gripCurl:{gripR:[.75,.9],gripL:[.75,.9],lidEdge:[.3,.4]},
  sounds:{land:'box-table',open:'box-open'},
  update(state){
   const a=-Math.min(1,Math.max(0,state.open??0))*1.95;lid.rotation.x=a;
   // The front edge of the lid, where a hand lifts it, moves with the lid.
   const c=Math.cos(a),s=Math.sin(a),z=W+.004;
   sockets.lidEdge[1]=H+T*c-z*s;sockets.lidEdge[2]=-W/2+T*s+z*c;
   const taken=state.taken??0,gone=Array.isArray(taken)?new Set(taken):null;
   wedges.forEach((w,i)=>{w.visible=gone?!gone.has(i):i>=Math.round(taken);});
  }};
}

/**
 * One wedge of the delivery pie, taken out of a `pizzaBox`: attached by `tip` to the box's `pie` socket
 * with rotation [0, i * PI / 4, 0] it fits wedge i exactly. Held by the crust end (`grip`: fingers on
 * top, pointing at the tip, thumb under it); to eat, `bite` (near the tip) goes to the actor's `mouth` with `orient`, the crust
 * pointing away from the face. State `bitten` 0..1 shortens the wedge from its tip.
 */
export function createPizzaSlice(){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const m=new THREE.Mesh(wedgeGeometry(0),[pieTop(),pieCrust()]);m.castShadow=true;body.add(m);
 return {root,sockets:{tip:[0,0,0],bite:[0,PIE_T/2,PIE_R*.14],grip:[0,PIE_T/2,PIE_R*.86],center:[0,PIE_T/2,PIE_R*.5],top:[0,PIE_T,PIE_R*.5]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.45,.55]},
  update(state){
   // A bite takes the tip away: the wedge is clipped from the tip by scaling it from the crust end.
   const b=Math.min(.6,Math.max(0,state.bitten??0));
   body.scale.set(1,1,1-b);body.position.z=PIE_R*b;
  }};
}

/* ---------------- Souvenir coin ---------------- */

/**
 * A souvenir crypto coin as sold for desks and photos: a gold-plated disc 40 mm across and 3 mm thick
 * with a reeded edge. Each face carries a raised symbol, a raised ring, circuit traces between them and
 * an optional legend on the rim. Options: `radius`, `thick`, `symbol` (the glyph in the middle), `legend`
 * (rim text), `color` (the plating). Lies flat on `base`; to stand it on its edge, attach it by `edge`
 * with rotation [PI / 2, 0, 0] (the face then looks along +Z).
 */
export function createCoin({radius=.02,thick=.003,symbol='₿',legend='',color='#e2ad3c'}={}){
 const root=new THREE.Group();
 const shade=k=>`#${new THREE.Color(color).multiplyScalar(k).getHexString()}`;
 const face=canvasTexture(512,512,(ctx,_,w,h)=>{
  const g=ctx.createRadialGradient(w*.36,h*.32,w*.04,w/2,h/2,w*.55);
  g.addColorStop(0,shade(1.3));g.addColorStop(.55,color);g.addColorStop(1,shade(.6));
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
  // Relief: every raised mark is drawn dark down-right, light up-left, then in the plating colour.
  const relief=(draw,depth=1)=>{for(const [dx,dy,c] of [[w*.008*depth,w*.008*depth,shade(.32)],[-w*.005*depth,-w*.005*depth,shade(1.7)],[0,0,shade(1.15)]]){ctx.save();ctx.translate(dx,dy);ctx.strokeStyle=c;ctx.fillStyle=c;draw();ctx.restore();}};
  const inner=legend?w*.34:w*.4;
  relief(()=>{ctx.lineWidth=w*.03;ctx.beginPath();ctx.arc(w/2,h/2,w*.475,0,PI*2);ctx.stroke();});
  relief(()=>{ctx.lineWidth=w*.016;ctx.beginPath();ctx.arc(w/2,h/2,inner,0,PI*2);ctx.stroke();});
  // Circuit traces between the symbol and the ring: short runs with a bend and a pad at the end.
  const r=rng(7);
  relief(()=>{ctx.lineWidth=w*.009;
   for(let i=0;i<16;i++){
    const a=(i+r()*.4)/16*PI*2,r0=w*.24,r1=inner-w*.035-r()*w*.05,bend=(r()-.5)*.35;
    const pt=(ang,rad)=>[w/2+Math.cos(ang)*rad,h/2+Math.sin(ang)*rad];
    const [x0,y0]=pt(a,r0),[xm,ym]=pt(a+bend,(r0+r1)/2),[x1,y1]=pt(a+bend,r1);
    ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(xm,ym);ctx.lineTo(x1,y1);ctx.stroke();
    ctx.beginPath();ctx.arc(x1,y1,w*.013,0,PI*2);ctx.fill();
   }
  });
  if(legend)relief(()=>{
   ctx.font=`bold ${w*.08}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
   const chars=[...legend],span=Math.min(PI*.95,chars.length*.2);
   chars.forEach((ch,i)=>{const a=-PI/2-span/2+span*(i+.5)/chars.length;ctx.save();ctx.translate(w/2+Math.cos(a)*w*.408,h/2+Math.sin(a)*w*.408);ctx.rotate(a+PI/2);ctx.fillText(ch,0,0);ctx.restore();});
  });
  relief(()=>{ctx.font=`bold ${w*.4}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.save();ctx.translate(w/2,h/2+w*.015);ctx.rotate(.24);ctx.fillText(symbol,0,0);ctx.restore();},1.8);
 });face.set(1);
 const edge=canvasTexture(256,8,(ctx,_,w,h)=>{for(let x=0;x<w;x+=4){ctx.fillStyle=shade(1.25);ctx.fillRect(x,0,2,h);ctx.fillStyle=shade(.6);ctx.fillRect(x+2,0,2,h);}});edge.set(1);
 const faceMat=new THREE.MeshStandardMaterial({map:face.texture,roughness:.32,metalness:.55,emissive:color,emissiveIntensity:.12});
 const edgeMat=new THREE.MeshStandardMaterial({map:edge.texture,roughness:.35,metalness:.6,emissive:color,emissiveIntensity:.08});
 // The cap UVs put the top of the picture at +X; turned so it is at -Z, which stands up on the edge.
 const m=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,thick,48).rotateY(PI/2),[edgeMat,faceMat,faceMat]);
 m.position.y=thick/2;m.castShadow=true;m.receiveShadow=true;root.add(m);
 return {root,sockets:{base:[0,0,0],top:[0,thick,0],center:[0,thick/2,0],edge:[0,thick/2,radius],grip:[0,thick/2,-radius]},
  palmOrientations:{grip:basis([0,0,1],[0,-1,0])},gripCurl:{grip:[.5,.6]}};
}

/**
 * A USB flash drive as mailed with Chrysler's 2015 recall letter: a black plastic body 45 × 18 mm with a
 * bare metal type-A plug at +X. `grip` is where finger and thumb hold it, `plug` the tip of the plug (what
 * goes against a port's opening), `center` its middle. Attach it by `plug` to a port facing -X with no
 * rotation and it sits pushed in.
 */
export function createUsbStick({color='#16171a'}={}){
 const root=new THREE.Group(),L=.045,H=.008,D=.018,P=.012;
 block(L,H,D,plastic(color),{parent:root,y:H/2});
 // The plug: a steel shell with its tongue and two square holes on top.
 const steel=photoMat('metal-panels',{color:'#c8ccd2',metal:.8,rough:.3});
 block(P,.0045,.012,steel,{parent:root,x:L/2+P/2,y:H/2});
 for(const z of [-.0028,.0028])block(.0025,.0003,.0022,flat('#202226'),{parent:root,x:L/2+P*.62,y:H/2+.0024,z});
 // A key-ring loop at the back.
 block(.004,H*.6,.008,plastic(color),{parent:root,x:-L/2-.002,y:H/2});
 return {root,sockets:{grip:[-.008,H+.001,0],plug:[L/2+P,H/2,0],center:[0,H/2,0]},
  palmOrientations:{grip:basis([1,0,0],[0,-1,0])},gripCurl:{grip:[.85,.95]}};
}
