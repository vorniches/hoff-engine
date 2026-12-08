import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, flat, glow, panel, photoMat, prism, coronaSprite } from './look/blocks.js';

/**
 * Props of the Victorian mallee and the people driving through it (the `mildura` short), in the engine's
 * 2000-era look: photo-textured materials, few polygons, words only where they exist in the world.
 *
 * - `dust`: sand thrown up by a spinning wheel or the cloud behind a car on a dirt track.
 * - `roadSign`: a sign panel on posts, its face drawn by the story (`drawFace`).
 * - `phoneMast`: a lattice mobile phone tower with antenna panels and a blinking aviation lamp.
 * - `smartphone`: a phone of 2012 (glass front, aluminium band, home button), screen from `drawScreen`.
 * - `streetDirectory`: a thick paperback street directory.
 * - `roadMap`: a folding paper road map that unfolds (`open`).
 * - `waterBottle`: a plastic water bottle with a level (`fill`).
 * - `stars`: the night sky over the scrub.
 */
const PI=Math.PI;
const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};

/* ---------------- Dust ---------------- */

// A puff of dust as an old game drew it: a tiny blob in four hard steps, ragged at the edge.
let puffTexture=null;
function puff(){
 if(puffTexture)return puffTexture;
 const n=32,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5)/n-.5,dy=(y+.5)/n-.5,a=Math.atan2(dy,dx),edge=.42+.06*Math.sin(a*5+1)+.04*Math.sin(a*9);
  const d=Math.hypot(dx,dy)/edge,level=d<.45?1:d<.7?.7:d<.9?.42:d<1?.18:0,i=(y*n+x)*4;
  const tone=230-Math.floor(hash(x*31+y*17)*28);
  data[i]=tone;data[i+1]=tone;data[i+2]=tone;data[i+3]=Math.round(level*255);
 }
 puffTexture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
 puffTexture.magFilter=THREE.NearestFilter;puffTexture.minFilter=THREE.LinearFilter;puffTexture.needsUpdate=true;
 return puffTexture;
}

/**
 * Dust from a car on sand, a pure function of story time (a seek shows the same cloud as playback).
 * Puffs are born at the emitter in turn, fly with `velocity` (local m/s, plus `spread` at random), fall
 * with `gravity`, grow by `grow` m/s and fade over `life` seconds. Attach it to a car (behind a wheel
 * for a roost, at the tail for a trail); a trail's velocity points backwards at the car's speed, so the
 * cloud stays over the track the car has left. State `on` (0..1) scales the density.
 * Options: `count`, `life`, `size`, `grow`, `velocity`, `spread`, `gravity`, `color`, `opacity`.
 */
export function createDust({count=48,life=2.2,size=.5,grow=1.2,velocity=[-3,1.2,0],spread=[1.2,1,1.2],gravity=-.6,color='#c8906c',opacity=.75}={}){
 const root=new THREE.Group(),sprites=[];
 for(let i=0;i<count;i++){
  const m=new THREE.SpriteMaterial({map:puff(),color,transparent:true,opacity:0,depthWrite:false,fog:true});
  const s=new THREE.Sprite(m);s.visible=false;s.userData.decal=true;root.add(s);sprites.push(s);
 }
 return {root,sockets:{center:[0,0,0]},skipCheck:true,update(state,t=0){
  const on=Math.max(0,Math.min(1,state.on??0));
  sprites.forEach((s,i)=>{
   const phase=i/count*life,k=Math.floor((t-phase)/life),age=t-phase-k*life,f=age/life;
   if(on<=0||f<0){s.visible=false;return;}
   const seed=i*7919+k*104729,r=j=>hash(seed+j)*2-1;
   const vx=velocity[0]+r(1)*spread[0],vy=velocity[1]+Math.abs(r(2))*spread[1],vz=velocity[2]+r(3)*spread[2];
   // Air drag: the puff slows as it spreads.
   const drag=(1-Math.exp(-age*1.4))/1.4;
   s.position.set(vx*drag,Math.max(.05,vy*drag+.5*gravity*age*age),vz*drag);
   const sc=size*(.6+.4*hash(seed+4))+grow*age;s.scale.set(sc,sc,1);
   s.material.rotation=hash(seed+5)*PI*2;
   s.material.opacity=opacity*on*(f<.12?f/.12:1-(f-.12)/.88)*(.6+.4*hash(seed+6));
   s.visible=true;
  });
 }};
}

/* ---------------- Road signs ---------------- */

/**
 * A road sign: a flat aluminium panel facing +Z on one or two galvanised posts, `height` from the ground
 * to the panel's lower edge. `drawFace(ctx, w, h)` draws the face (the words and arrows on the sign);
 * the back is bare metal. Options `width`, `panelHeight`, `posts`.
 */
export function createRoadSign({drawFace,width=1.6,panelHeight=1.0,height=1.2,posts=null}={}){
 const root=new THREE.Group(),steel=photoMat('metal-grime',{color:'#a8aaa6',metal:.6,rough:.5});
 const art=canvasTexture(512,Math.round(512*panelHeight/width),(ctx,_,w,h)=>{ctx.fillStyle='#1d6a3a';ctx.fillRect(0,0,w,h);drawFace?.(ctx,w,h);},{pixel:2});art.set('face');
 const face=new THREE.MeshStandardMaterial({map:art.texture,roughness:.55,flatShading:true});
 const back=photoMat('metal-panels',{color:'#b8bab6',metal:.4,rough:.6});
 const y=height+panelHeight/2;
 block(width,panelHeight,.02,[back,back,back,back,face,back],{geometry:new THREE.BoxGeometry(width,panelHeight,.02),parent:root,y});
 const n=posts??(width>1.1?2:1),xs=n===1?[0]:[-width*.32,width*.32];
 for(const x of xs)prism(.035,.035,height+panelHeight*.85,steel,{parent:root,x,y:(height+panelHeight*.85)/2,z:-.04,sides:6});
 return {root,sockets:{face:[0,y,.02],top:[0,height+panelHeight,0]}};
}

/* ---------------- Phone mast ---------------- */

/**
 * A mobile phone tower of the country: a three-legged galvanised lattice tapering to the top, cross
 * braces in each face, a head frame with white antenna panels and a dish, and an aviation lamp that
 * blinks red on story time (`lamp` 1). Option `height`.
 */
export function createPhoneMast({height=40}={}){
 const root=new THREE.Group(),steel=photoMat('metal-grime',{color:'#b4b6b4',metal:.6,rough:.5});
 const legs=[0,1,2].map(k=>k/3*PI*2+PI/6),base=2.6,top=.7;
 const at=(k,y)=>{const r=base+(top-base)*y/height;return new THREE.Vector3(Math.cos(legs[k])*r,y,Math.sin(legs[k])*r);};
 const bar=(a,b,w=.06)=>{const d=b.clone().sub(a),m=new THREE.Mesh(new THREE.BoxGeometry(w,d.length(),w),steel);
  m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());m.castShadow=true;root.add(m);};
 for(let k=0;k<3;k++)bar(at(k,0),at(k,height),.12);
 const step=3;
 for(let y=0;y<height-.1;y+=step)for(let k=0;k<3;k++){const j=(k+1)%3;bar(at(k,y),at(j,y+step),.04);bar(at(j,y),at(k,y+step),.04);bar(at(k,y+step),at(j,y+step),.05);}
 // Head frame: antenna panels on three faces, a dish below them.
 const white=photoMat('plastic',{color:'#e8e6de',rough:.5});
 for(let k=0;k<3;k++){const a=legs[k]+PI/3;for(const off of [-.35,.35]){
  const p=block(.28,1.4,.1,white,{parent:root,x:Math.cos(a)*1.0-Math.sin(a)*off,y:height-1.4,z:Math.sin(a)*1.0+Math.cos(a)*off});p.rotation.y=-a+PI/2;}}
 const dish=prism(.45,.3,.2,white,{parent:root,x:1.0,y:height-4.5,z:0,sides:10});dish.rotation.z=PI/2;
 bar(new THREE.Vector3(0,height,0),new THREE.Vector3(0,height+2.2,0),.05);
 const lamp=coronaSprite('#ff2a1a',1.2,{parent:root,y:height+2.3,opacity:.95});
 const bulb=block(.14,.14,.14,glow(new THREE.MeshBasicMaterial({color:'#ff3a2a'})),{parent:root,y:height+2.3,shadow:false});
 return {root,sockets:{top:[0,height+2.3,0]},update(state,t=0){const on=(state.lamp??1)>0&&(t*.7)%1<.45;lamp.visible=on;bulb.material.color.set(on?'#ff3a2a':'#5a1a14');}};
}

/* ---------------- Smartphone of 2012 ---------------- */

/**
 * A smartphone of 2012 (the size of an iPhone 5: 124 × 59 × 7.6 mm): black glass front with a
 * four-inch screen, an aluminium band round the edge, a round home button, the earpiece slot. Lies flat,
 * screen up, top towards -Z. `drawScreen(ctx, name, w, h)` draws the screen; state `screen` ('off' for
 * dark). Sockets: `grip` (a hand holding it from the +X side, fingers to the top), `screen`, `ear` (for
 * `earR`/`earL` with `orient`), `tap` (a fingertip on the screen), `tapUp` (the same fingertip lifted off it).
 */
export function createSmartphone({drawScreen=null}={}){
 const root=new THREE.Group(),W=.0586,L=.1238,T=.0076;
 const band=photoMat('metal-panels',{color:'#9aa0a6',metal:.8,rough:.3}),glass=photoMat('plastic',{color:'#141518',rough:.12,metal:.2});
 const back=photoMat('metal-panels',{color:'#3a3c40',metal:.6,rough:.4});
 block(W,T*.7,L,band,{parent:root,y:T*.35});
 block(W-.002,T*.32,L-.002,back,{parent:root,y:T*.16});
 block(W-.0015,.0008,L-.0015,glass,{parent:root,y:T*.7+.0004});
 // Home button and earpiece.
 prism(.0055,.0055,.0005,photoMat('plastic',{color:'#1c1d20',rough:.3}),{parent:root,y:T*.7+.0009,z:L/2-.0085,sides:12});
 prism(.0047,.0047,.0006,photoMat('metal-panels',{color:'#5a5e64',metal:.7,rough:.4}),{parent:root,y:T*.7+.0009,z:L/2-.0085,sides:12});
 block(.011,.0004,.0016,flat('#2a2c30',{rough:.6}),{parent:root,y:T*.7+.0009,z:-L/2+.0105,shadow:false});
 const art=canvasTexture(320,568,(ctx,state,w,h)=>{ctx.fillStyle='#050506';ctx.fillRect(0,0,w,h);if(state!=='off')drawScreen?.(ctx,state,w,h);},{pixel:1});art.set('off');
 const screen=new THREE.MeshStandardMaterial({map:art.texture,emissive:'#ffffff',emissiveMap:art.texture,emissiveIntensity:.85,roughness:.15});
 const SW=.0517,SL=.0904;
 panel(SW,SL,screen,{parent:root,y:T*.7+.0009,rx:-PI/2});
 const top=T*.7+.001;
 return {root,sockets:{grip:[W/2,T*.5,.01],screen:[0,top,0],tap:[.012,top+.004,.02],tapUp:[.012,top+.045,.02],ear:[0,top,-L/2+.012],center:[0,T/2,0]},
  fingertipSockets:['tap','tapUp'],
  palmOrientations:{grip:basis([0,0,-1],[-1,0,0]),tap:basis([0,0,-1],[0,-1,0]),tapUp:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.9,1.0],tap:[.2,.3],tapUp:[.2,.3]},
  // `glow`: the screen's own light (0..1); in full sun a story turns it down so the glass does not burn out.
  update(state){art.set(state.screen??'off');screen.emissiveIntensity=state.glow??.85;}};
}

/* ---------------- Street directory ---------------- */

/**
 * A thick paperback street directory of a city (A4-ish, 3.5 cm): a printed cover from `drawCover(ctx,
 * w, h)`, the page block in paper texture, a glued spine. Lies flat, cover up, spine on -X.
 */
export function createStreetDirectory({drawCover=null}={}){
 const root=new THREE.Group(),W=.235,L=.3,T=.035;
 const art=canvasTexture(256,328,(ctx,_,w,h)=>{ctx.fillStyle='#e8c22a';ctx.fillRect(0,0,w,h);drawCover?.(ctx,w,h);},{pixel:1});art.set('cover');
 art.texture.magFilter=THREE.NearestFilter;
 const cover=new THREE.MeshStandardMaterial({map:art.texture,roughness:.6}),pages=photoMat('paper',{color:'#e6e0d0'}),board=photoMat('cardboard',{color:'#d8b42a'});
 block(W,.0015,L,[board,board,cover,board,board,board],{geometry:new THREE.BoxGeometry(W,.0015,L),parent:root,y:T-.00075});
 block(W,.0015,L,board,{parent:root,y:.00075});
 block(W-.004,T-.003,L-.006,pages,{parent:root,x:.002,y:T/2,tile:.1});
 block(.004,T,L,board,{parent:root,x:-W/2+.002,y:T/2});
 return {root,sockets:{grip:[W/2-.03,T/2,0],center:[0,T,0],top:[0,T,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.85,.95]}};
}

/* ---------------- Folding road map ---------------- */

/**
 * A folding paper road map: four panels in an accordion. Folded (`open` 0) it is a packet of one panel;
 * open (1) the four lie side by side along +X. The printed side comes from `drawMap(ctx, w, h)` across
 * the whole sheet; the packet shows the first panel (draw the cover there). Option `panel` [w, l].
 * Sockets `grip` (the packet), `gripL`/`gripR` (the outer edges when open).
 */
export function createRoadMap({drawMap=null,panel:size=[.125,.25]}={}){
 const root=new THREE.Group(),[pw,pl]=size,N=4;
 const art=canvasTexture(1024,Math.round(1024*pl/(pw*N)),(ctx,_,w,h)=>{ctx.fillStyle='#f0ece0';ctx.fillRect(0,0,w,h);drawMap?.(ctx,w,h);},{pixel:1});art.set('map');
 const back=photoMat('paper',{color:'#e8e2d4'});
 const hinges=[];
 let parent=root;
 for(let i=0;i<N;i++){
  const hinge=new THREE.Group();parent.add(hinge);
  if(i)hinge.position.x=pw;
  // Each panel shows its quarter of the printed sheet.
  const geo=new THREE.BoxGeometry(pw,.0006,pl),uv=geo.attributes.uv;
  for(let k=8;k<12;k++)uv.setX(k,(i+uv.getX(k))/N);
  const face=new THREE.MeshStandardMaterial({map:art.texture,roughness:.9});
  const sheet=new THREE.Mesh(geo,[back,back,face,back,back,back]);
  sheet.position.set(pw/2,.0003,0);sheet.castShadow=true;sheet.receiveShadow=true;hinge.add(sheet);
  hinges.push(hinge);parent=hinge;
 }
 return {root,sockets:{grip:[pw*.85,.002,0],gripL:[.01,.002,0],gripR:[pw*N-.01,.002,0],center:[pw*N/2,.002,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0]),gripL:basis([0,0,-1],[0,-1,0]),gripR:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.8,.9],gripL:[.7,.8],gripR:[.7,.8]},
  update(state){
   const open=Math.max(0,Math.min(1,state.open??0));
   // Accordion: each hinge folds back and forth by up to 180°; a small lift keeps the layers apart.
   hinges.forEach((h,i)=>{if(!i)return;const sign=i%2?1:-1;h.rotation.z=sign*(1-open)*(PI-.02);h.position.y=(1-open)*.0007;});
  }};
}

/* ---------------- Water bottle ---------------- */

/**
 * A 600 ml plastic water bottle (6.6 cm across, 22 cm high) with a blue cap and a label band; the water
 * inside drops with `fill` (0..1). Sockets: `grip` (a hand round the middle, from +X), `mouth`.
 */
export function createWaterBottle(){
 const root=new THREE.Group(),R=.033,H=.2;
 const shell=new THREE.MeshStandardMaterial({color:'#dfe8ee',roughness:.15,metalness:0,transparent:true,opacity:.35,flatShading:true});
 const body=prism(R,R,H*.78,shell,{parent:root,y:H*.39,sides:10});body.castShadow=false;
 prism(R*.45,R,H*.14,shell,{parent:root,y:H*.85,sides:10});
 prism(.0145,.0145,.02,photoMat('plastic',{color:'#2a5ab8',rough:.4}),{parent:root,y:H*.93+.012,sides:10});
 prism(R+.0008,R+.0008,.06,photoMat('paper',{color:'#3a7ad8'}),{parent:root,y:H*.45,sides:10});
 const water=prism(R*.93,R*.93,1,new THREE.MeshStandardMaterial({color:'#9ec4d8',roughness:.1,transparent:true,opacity:.45,flatShading:true}),{parent:root,y:.5,sides:10});
 return {root,sockets:{grip:[R+.002,H*.45,0],mouth:[0,H*.95+.02,0],center:[0,H/2,0]},
  palmOrientations:{grip:basis([0,1,0],[-1,0,0])},gripCurl:{grip:[1.0,1.1]},
  update(state){const f=Math.max(0,Math.min(1,state.fill??1)),h=Math.max(.002,f*H*.76);water.scale.y=h;water.position.y=.004+h/2;water.visible=f>.01;}};
}

/* ---------------- Night sky ---------------- */

/**
 * Stars over open country: a few thousand points on a dome round the prop, the Milky Way as a denser
 * band, additive, unaffected by fog. State `on` (0..1). `radius` stays inside the camera's far plane (900 m).
 */
export function createStars({count=2600,radius=600,seed=3}={}){
 const pos=[],col=[];
 for(let i=0;i<count;i++){
  const u=hash(seed+i*3),v=hash(seed+i*3+1);
  // A third of the stars crowd a tilted band: the Milky Way.
  const a=u*PI*2;let e=Math.asin(v*.98+.02);
  if(i%3===0)e=Math.abs((hash(seed+i*3+2)-.5)*.35+Math.sin(a)*.5)+.05;
  pos.push(Math.cos(e)*Math.cos(a)*radius,Math.sin(e)*radius,Math.cos(e)*Math.sin(a)*radius);
  const b=.35+.65*Math.pow(hash(seed+i*7),3);col.push(b,b,b*1.05);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 // Not tone mapped: the night grade would push them under the sky.
 const m=new THREE.PointsMaterial({size:3,sizeAttenuation:false,vertexColors:true,transparent:true,opacity:1,depthWrite:false,fog:false,toneMapped:false,blending:THREE.AdditiveBlending});
 const points=new THREE.Points(g,m);points.frustumCulled=false;points.renderOrder=-1;
 const root=new THREE.Group();root.add(points);
 return {root,skipCheck:true,sockets:{center:[0,0,0]},update(state){const on=state.on??1;points.visible=on>0;m.opacity=on;}};
}
