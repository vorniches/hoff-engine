import * as THREE from 'three';
import { block, flat, panel, photoMat, prism } from './look/blocks.js';
import { canvasTexture } from './kit.js';

/**
 * Candy-bar mobile phone of the early 2000s (reference: Nokia 1100, 2003; CC0 photo, see
 * textures/SOURCES.md), in the engine's 2000-era look: a chamfered, flat-shaded body traced from the
 * photo, the front cut from the photo (brand painted out), a 96 × 65 monochrome LCD with hard pixels.
 *
 * The phone lies flat, screen up (+Y), its top (earpiece) towards -Z. The back cover and the battery
 * are separate props (`phoneCover`, `phoneBattery`) that sit on the phone's `cover` and `battery`
 * sockets by their `fit` socket; with both off, the type label in the battery bay shows.
 */
const PI=Math.PI;
// The photo: 1440 × 2560, the front panel cut from x 436–1086, y 316–2156 (scripts/device-textures.py).
// Outlines are traced in half-scale photo pixels around the phone's centre line (x 234, y 540).
const K=.000107,CX=234,CY=540;
const FACE_BOX={x0:68,x1:393,y0:58,y1:978};
// [photo y, half width] down the right side; the left side mirrors it.
const FACE=[[58,150],[68,162],[230,163],[262,171],[498,171],[530,162],[955,162],[975,150]];
const BODY=[[45,158],[52,176],[80,189],[260,199],[500,200],[545,194],[930,195],[1000,187],[1025,168],[1035,140]];
const LCD={x:128,y0:275,y1:492};
// Heights: the cover from y 0 to COVER, the front shell from there to TOP; the front panel on top.
const COVER=.0068,TOP=.0192,BEVEL=.0016;
const zOf=y=>(y-CY)*K;

/** Closed outline from a half-width profile, as a THREE.Shape in (x, -z), inset by `inset` metres. */
function outline(profile,inset=0){
 const pts=[...profile.map(([y,hw])=>[hw*K-inset,-zOf(y)]),...[...profile].reverse().map(([y,hw])=>[-(hw*K-inset),-zOf(y)])];
 // Pull the first and last rows in by the inset as well, so the bevel keeps the traced size.
 const top=-zOf(profile[0][0]),bottom=-zOf(profile.at(-1)[0]);
 return new THREE.Shape(pts.map(([x,y])=>new THREE.Vector2(x,y===top?y-inset:y===bottom?y+inset:y)));
}
/** A chamfered slab of the outline from y0 to y1 (flat-shaded, one bevel segment). */
function slab(profile,y0,y1,material,{bevelTop=true,bevelBottom=true}={}){
 const depth=y1-y0-(bevelTop?BEVEL:0)-(bevelBottom?BEVEL:0);
 const g=new THREE.ExtrudeGeometry(outline(profile,BEVEL),{depth,bevelEnabled:true,bevelThickness:BEVEL,bevelSize:BEVEL,bevelSegments:1,curveSegments:1});
 // ExtrudeGeometry bevels both ends; flatten the end that should stay square.
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){let z=pos.getZ(i);if(!bevelBottom&&z<0)z=0;if(!bevelTop&&z>depth)z=depth;pos.setZ(i,z);}
 g.rotateX(-PI/2);g.translate(0,y0+(bevelBottom?BEVEL:0),0);
 // Tile the plastic texture every 5 cm.
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*20,uv.getY(i)*20);
 g.computeVertexNormals();
 return new THREE.Mesh(g,material);
}
const shade=(m,c)=>{m.castShadow=true;m.receiveShadow=true;return m;};

/**
 * LCD: 96 × 81 hard pixels (the 96 × 65 panel with its icon rows), dark ink on a grey-green glass that
 * turns yellow-green with the backlight. Drawn with the canvas, then thresholded to two colours.
 */
function lcd(draw){
 const W=96,H=81,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const ctx=canvas.getContext('2d',{willReadFrequently:true});
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestFilter;texture.generateMipmaps=false;
 let key=null;
 return {texture,set(screen,light,info){
  const k=`${screen}|${light>.5}|${info.code}|${info.clock}`;if(k===key)return;key=k;
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.fillStyle='#000';ctx.textBaseline='alphabetic';
  if(screen!=='off')draw(ctx,screen,info,W,H);
  const img=ctx.getImageData(0,0,W,H),d=img.data;
  const bg=screen==='off'?[86,94,84]:light>.5?[150,186,92]:[138,150,128],ink=[26,36,28];
  for(let i=0;i<d.length;i+=4){const on=d[i]<140;const c=on?ink:bg;d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];d[i+3]=255;}
  ctx.putImageData(img,0,0);texture.needsUpdate=true;
 }};
}
/** Screens of the phone: idle, an incoming text, the bank's code, a firmware upload, blank. */
function drawLcd(ctx,screen,{code,clock},W,H){
 const bars=(x,n,left)=>{for(let i=0;i<n;i++){const h=3+i*2;ctx.fillRect(left?x:x-6,H-14-i*9-h+3,left?6-i:6-i,3);}};
 const text=(s,x,y,size,{bold=true,align='left'}={})=>{ctx.font=`${bold?'bold ':''}${size}px Arial, sans-serif`;ctx.textAlign=align;ctx.fillText(s,x,y);};
 if(screen==='idle'||screen==='sms'){
  // Signal strength down the left, battery down the right, the clock, the soft key.
  for(let i=0;i<4;i++)ctx.fillRect(2,58-i*12,2+i,8);ctx.fillRect(2,66,1,6);
  for(let i=0;i<4;i++)ctx.fillRect(W-4-i,58-i*12,2+i,8);ctx.fillRect(W-6,66,4,6);
  text(clock,W-10,12,11,{align:'right'});
  if(screen==='sms'){
   // An envelope and "1 message".
   ctx.lineWidth=2;ctx.strokeRect(30,24,36,22);ctx.beginPath();ctx.moveTo(30,24);ctx.lineTo(48,38);ctx.lineTo(66,24);ctx.stroke();
   text('1 Nachricht',W/2,62,11,{align:'center'});text('Lesen',W/2,77,11,{align:'center'});
  }else text('Menü',W/2,77,12,{align:'center'});
 }else if(screen==='code'){
  // The bank's text: the one-time code for the transfer.
  text('Ihre mTAN:',4,16,12);
  text(code,W/2,46,24,{align:'center'});
  text('Überweisung',4,64,10,{bold:false});text('Zurück',W/2,78,11,{align:'center'});
 }else if(screen==='flash'){
  text('TEST MODE',W/2,24,12,{align:'center'});
  ctx.strokeRect(8,40,W-16,10);
 }
}

export function createCandyPhone({color='#2f3747',code='482916',clock='20:41'}={}){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const shell=photoMat('plastic',{color,rough:.5});
 // Front shell: from the top of the cover to the front panel; the battery bay under it (back side).
 body.add(shade(slab(BODY,COVER,TOP,shell,{bevelBottom:false})));
 // Front panel: the photo, on the face outline, a hair above the shell.
 const fg=new THREE.ShapeGeometry(outline(FACE),1);fg.rotateX(-PI/2);
 const pos=fg.attributes.position,uv=fg.attributes.uv;
 // Sample a little inside the traced edge: the photo's coloured rim bleeds into the outermost texels.
 for(let i=0;i<pos.count;i++){const px=CX+2+pos.getX(i)/K*.93,py=CY+(pos.getZ(i)/K)*.985-4;uv.setXY(i,(px-FACE_BOX.x0)/(FACE_BOX.x1-FACE_BOX.x0),1-(py-FACE_BOX.y0)/(FACE_BOX.y1-FACE_BOX.y0));}
 const face=new THREE.Mesh(fg,photoMat('candy-phone-face',{rough:.45}));face.position.y=TOP+.0003;face.receiveShadow=true;body.add(face);
 // The LCD over the photo's screen, a little further up.
 const screen=lcd(drawLcd);
 const lcdMat=new THREE.MeshStandardMaterial({map:screen.texture,emissive:'#b8e070',emissiveMap:screen.texture,emissiveIntensity:0,roughness:.85});
 const lz=zOf((LCD.y0+LCD.y1)/2),lh=(LCD.y1-LCD.y0)*K,lw=LCD.x*2*K;
 const display=new THREE.Mesh(new THREE.PlaneGeometry(lw,lh),lcdMat);display.rotation.x=-PI/2;display.position.set(0,TOP+.0006,lz);body.add(display);
 // Battery bay: a darker floor on the back of the shell with the type label in it.
 const bay=flat('#3a3c40',{rough:.7});
 const bayZ=[zOf(150),zOf(640)];
 block(.034,.0004,bayZ[1]-bayZ[0],bay,{parent:body,y:COVER-.0002,z:(bayZ[0]+bayZ[1])/2});
 // The type label, printed small; the line that matters is bold across its width.
 const labelArt=document.createElement('canvas');labelArt.width=96;labelArt.height=144;
 {const c=labelArt.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,96,144);c.fillStyle='#000';c.textAlign='left';
  const line=(s,y,size,bold)=>{c.font=`${bold?'bold ':''}${size}px Arial, sans-serif`;c.fillText(s,5,y);};
  line('Type: RH-18',17,13,true);line('IMEI 350876/00/',36,10);line('416271/3',48,10);
  for(let x=6;x<90;x+=2+((x*7)%5===0?1:0))c.fillRect(x,56,1+((x*13)%3===0?1:0),18);
  c.font='bold 15px Arial, sans-serif';c.fillText('Made in',5,98);c.fillText('Germany',5,116);
  line('CE 0168',136,11);
  // Three tones, hard texels, like every texture of the look.
  const img=c.getImageData(0,0,96,144),d=img.data;
  for(let i=0;i<d.length;i+=4){const v=d[i];const tone=v<110?[24,24,26]:v<200?[128,126,120]:[236,233,224];d[i]=tone[0];d[i+1]=tone[1];d[i+2]=tone[2];}c.putImageData(img,0,0);}
 const labelTex=new THREE.CanvasTexture(labelArt);labelTex.colorSpace=THREE.SRGBColorSpace;labelTex.magFilter=THREE.NearestFilter;labelTex.minFilter=THREE.NearestFilter;labelTex.generateMipmaps=false;
 const label=panel(.024,.036,new THREE.MeshStandardMaterial({map:labelTex,color:'#b8b6b0',roughness:.9}),{parent:body,y:COVER-.0005,z:zOf(400),rx:PI/2});
 label.rotation.z=0; // reads the right way up when the phone lies face down, its top away from the viewer
 // Earpiece slots and microphone hole are in the photo; the flashlight LED sits in the top edge.
 block(.004,.002,.0012,flat('#e8ecee',{rough:.2}),{parent:body,y:TOP-.004,z:zOf(45)-.0004,shadow:false});
 const sockets={
  // A hand under the phone holds it (palm up, fingers towards the top); the thumb works the keys.
  grip:[.039,.037,zOf(600)],screen:[0,TOP+.001,lz],keys:[0,TOP+.003,zOf(800)],ear:[0,TOP+.002,zOf(110)],
  cover:[0,0,0],battery:[0,0,0],label:[0,COVER-.002,zOf(400)],back:[0,-.001,zOf(500)],
  // From the top edge (held between finger and thumb, end on).
  top:[0,TOP/2,zOf(45)-.003],pull:[0,TOP/2,zOf(1035)+.044],
 };
 const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};
 // Pinch across opposite faces at either end; both hands can hold the handset at once.
 const grips={
  base:{thumb:[-195*K,TOP-BEVEL,zOf(910)],finger:[191*K,TOP-BEVEL,zOf(970)],forward:[0,0,-1]},
  head:{thumb:[176*K,TOP-BEVEL,zOf(52)],finger:[-189*K,TOP-BEVEL,zOf(80)],forward:[0,0,1]},
 };
 return {root,sockets,mounts:{cover:{kind:'phoneCover'},battery:{kind:'phoneBattery',coveredBy:'cover'}},grasps:grips,surfaceTouch:'keys',pullGrip:'pull',fingertipSockets:['keys'],
  // The flashing cable's plug goes into the bottom edge, by the charger socket.
  ports:{flash:{p:[0,TOP*.45,zOf(1035)+.001],dir:[0,0,1],size:[.006,.003]}},
  palmOrientations:{pull:basis([0,0,-1],[0,-1,0]),grip:basis([0,0,-1],[-1,0,0]),back:basis([0,0,-1],[0,-1,0]),keys:basis([0,0,-1],[0,-1,0])},
  gripCurl:{pull:[.6,.7],grip:[.9,1.0],back:[.9,1.0],keys:[.2,.3]},
  update(state,t=0){
   const b=state.buzz??0;
   // Vibration: a fast small shake of the whole phone.
   body.position.set(b?Math.sin(t*173)*.0009*b:0,0,b?Math.sin(t*151+1)*.0012*b:0);
   body.rotation.y=b?Math.sin(t*139)*.02*b:0;
   const light=state.light??0;
   screen.set(state.screen??'idle',light,{code:state.code??code,clock:state.clock??clock});
   lcdMat.emissiveIntensity=.06+light*.16;
  }};
}

/** Back cover of the candy-bar phone: sits on the phone's `cover` socket by `fit`; `grip` at its bottom end. */
export function createPhoneCover({color='#2f3747'}={}){
 const root=new THREE.Group();
 root.add(shade(slab(BODY,0,COVER,photoMat('plastic',{color,rough:.5}),{bevelTop:false})));
 return {root,topPinch:'grip',fingertipSockets:['grip'],gripCurl:{grip:[.6,.6]},sockets:{fit:[0,0,0],grip:[0,COVER*.5,zOf(1035)],center:[0,0,0]}};
}

/** Battery of the candy-bar phone (BL-5C size): sits on the phone's `battery` socket by `fit`. */
export function createPhoneBattery(){
 const root=new THREE.Group(),w=.034,l=.0535,h=.0056,z=zOf(395);
 block(w,h,l,photoMat('plastic',{color:'#3e4a5c',rough:.45}),{parent:root,y:COVER-.0004-h/2,z});
 // Contacts at its top end and a printed side.
 block(.008,.0012,.002,flat('#c8a84a',{metal:.6,rough:.3}),{parent:root,x:-.008,y:COVER-.0012,z:z-l/2-.0004,shadow:false});
 const art=document.createElement('canvas');art.width=96;art.height=144;
 {const c=art.getContext('2d');c.fillStyle='#3e4a5c';c.fillRect(0,0,96,144);c.fillStyle='#e8ecf0';c.textAlign='center';
  c.font='bold 16px Arial, sans-serif';c.fillText('BL-5C',48,40);c.font='11px Arial, sans-serif';c.fillText('Li-ion',48,70);c.fillText('3.7V 850mAh',48,88);
  c.fillRect(12,110,72,2);}
 const tex=new THREE.CanvasTexture(art);tex.colorSpace=THREE.SRGBColorSpace;
 const p=panel(w*.9,l*.9,new THREE.MeshStandardMaterial({map:tex,roughness:.6}),{parent:root,y:COVER-.0004-h-.0002,z,rx:PI/2});p.rotation.z=PI;
 return {root,topPinch:'grip',fingertipSockets:['grip'],gripCurl:{grip:[.6,.6]},sockets:{fit:[0,0,0],grip:[0,COVER-h,z+l/2],center:[0,COVER-h/2,z]}};
}

/**
 * Hard-drive pocket media player of 2006 (reference: the first Zune, 30 GB; public-domain photo by
 * KyleRog, see textures/SOURCES.md): 61.5 × 112.5 × 14.6 mm, a chamfered slab in three layers (front
 * and back in the body colour, a band of the `rim` colour round the edge, as on the brown model), a
 * 3-inch QVGA screen in a black glass field, a round pad (a brushed ring round a dark centre button)
 * with a back key on its left and a play key on its right, the dock connector in the bottom edge and
 * the headphone jack in the top edge. Lies flat, screen up (+Y), its top towards -Z.
 *
 * The screen is drawn at 120 × 160 hard pixels: `off`, `boot` (a mark and a loading bar filled to
 * `progress`), `play` (a now-playing page: cover art, `title`, `artist`, the time bar at `progress`),
 * `charge` (a battery filling). `light` (0..1) is the backlight: a dying battery dims it.
 */
const MP={w:.0615,l:.1125,t:.0146,corner:.0075};
function playerOutline(inset=0){
 const w=MP.w/2-inset,l=MP.l/2-inset,c=MP.corner,pts=[];
 // Rounded corners of three straight segments each, so the facets stay visible.
 [[w-c,l-c],[-(w-c),l-c],[-(w-c),-(l-c)],[w-c,-(l-c)]].forEach(([cx,cy],k)=>{
  for(let i=0;i<=3;i++){const a=k*PI/2+i*PI/6;pts.push(new THREE.Vector2(cx+Math.cos(a)*c,cy+Math.sin(a)*c));}
 });
 return new THREE.Shape(pts);
}
function playerSlab(y0,y1,material,{bevel=.0012,inset=0,top=true,bottom=true}={}){
 const depth=Math.max(.0002,y1-y0-(top?bevel:0)-(bottom?bevel:0));
 const g=new THREE.ExtrudeGeometry(playerOutline(inset+bevel),{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:1,curveSegments:1});
 const pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){let z=pos.getZ(i);if(!bottom&&z<0)z=0;if(!top&&z>depth)z=depth;pos.setZ(i,z);}
 g.rotateX(-PI/2);g.translate(0,y0+(bottom?bevel:0),0);
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*20,uv.getY(i)*20);
 g.computeVertexNormals();
 return shade(new THREE.Mesh(g,material));
}
/** The player's screen pages, drawn into a 120 × 160 canvas. */
function drawPlayer(ctx,{screen,progress,title,artist},W,H){
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);
 const text=(s,x,y,size,color,{bold=false,align='left'}={})=>{ctx.font=`${bold?'bold ':''}${size}px Arial, sans-serif`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(s,x,y);};
 if(screen==='boot'){
  // A mark of overlapping warm petals over the bar; the bar fills to `progress` and stays there.
  const cx=W/2,cy=H*.40;
  for(let i=0;i<6;i++){const a=i*PI/3;ctx.fillStyle=['#ff7a1a','#ff4f6a','#e83a9a','#ff9a2a','#ff5a40','#f0408a'][i];
   ctx.beginPath();ctx.ellipse(cx+Math.cos(a)*7,cy+Math.sin(a)*7,9,5,a,0,PI*2);ctx.fill();}
  ctx.fillStyle='#000';ctx.beginPath();ctx.arc(cx,cy,4,0,PI*2);ctx.fill();
  const bw=72,bx=(W-bw)/2,by=H*.66;
  ctx.fillStyle='#3a3a3a';ctx.fillRect(bx,by,bw,5);
  ctx.fillStyle='#f2f2f2';ctx.fillRect(bx+1,by+1,Math.round((bw-2)*Math.max(0,Math.min(1,progress))),3);
 }else if(screen==='play'){
  // Status line, cover art, the track, the time bar.
  text('now playing',6,12,9,'#b0b0b0');ctx.fillStyle='#e8e8e8';ctx.fillRect(W-18,5,11,6);ctx.fillRect(W-7,7,2,2);
  const ax=18,ay=20,as=84,g=ctx.createLinearGradient(ax,ay,ax+as,ay+as);g.addColorStop(0,'#1a2a6a');g.addColorStop(1,'#08102a');
  ctx.fillStyle=g;ctx.fillRect(ax,ay,as,as);
  // A sky of small stars and a big clock face at midnight on the cover.
  ctx.fillStyle='#ffe9a0';for(let i=0;i<18;i++){const x=ax+4+((i*37)%(as-8)),y=ay+4+((i*53)%(as/2));ctx.fillRect(x,y,i%4?1:2,i%4?1:2);}
  ctx.strokeStyle='#f0d070';ctx.lineWidth=3;ctx.beginPath();ctx.arc(ax+as/2,ay+as*.64,20,0,PI*2);ctx.stroke();
  ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(ax+as/2,ay+as*.64);ctx.lineTo(ax+as/2,ay+as*.64-15);ctx.stroke();
  text(title,W/2,H-34,11,'#ffffff',{bold:true,align:'center'});text(artist,W/2,H-21,9,'#b8b8b8',{align:'center'});
  ctx.fillStyle='#3a3a3a';ctx.fillRect(10,H-12,W-20,3);ctx.fillStyle='#ff6a20';ctx.fillRect(10,H-12,Math.round((W-20)*progress),3);
 }else if(screen==='charge'){
  const bx=W/2-22,by=H/2-12;ctx.strokeStyle='#e8e8e8';ctx.lineWidth=3;ctx.strokeRect(bx,by,40,24);ctx.fillStyle='#e8e8e8';ctx.fillRect(bx+40,by+7,5,10);
  ctx.fillStyle='#7ad04a';ctx.fillRect(bx+4,by+4,Math.round(32*Math.max(.05,progress)),16);
 }
}
export function createMediaPlayer({color='#4e3a2c',rim='#6f8f3a',title='Auld Lang Syne',artist='Traditional'}={}){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const {w,l,t}=MP;
 const shell=photoMat('plastic',{color,rough:.38}),band=photoMat('plastic',{color:rim,rough:.4});
 const BACK=t*.36,FRONT=t*.66;
 body.add(playerSlab(0,BACK,shell,{top:false}));
 body.add(playerSlab(BACK,FRONT,band,{bevel:.0004,inset:-.0003,top:false,bottom:false}));
 body.add(playerSlab(FRONT,t,shell,{bottom:false}));
 // Black glass field with the screen in it.
 const sz=-l/2+.0075+.0325;
 const glass=photoMat('plastic',{color:'#0c0c0e',rough:.15});
 block(.051,.0003,.069,glass,{parent:body,y:t+.00015,z:sz,shadow:false});
 const art=canvasTexture(120,160,(ctx,s,W,H)=>drawPlayer(ctx,s,W,H));
 art.texture.magFilter=THREE.NearestFilter;art.texture.minFilter=THREE.NearestFilter;art.texture.generateMipmaps=false;
 const lcdMat=new THREE.MeshStandardMaterial({color:'#000000',emissive:'#ffffff',emissiveMap:art.texture,emissiveIntensity:0,roughness:.2});
 const display=new THREE.Mesh(new THREE.PlaneGeometry(.0462,.0616),lcdMat);display.rotation.x=-PI/2;display.position.set(0,t+.00035,sz);body.add(display);
 // The pad: a faceted brushed ring round a dark centre button; the two keys either side.
 const pz=l/2-.0285,metal=photoMat('metal-grime',{color:'#c8c8c4',metal:.55,rough:.35}),dark=photoMat('plastic',{color:'#1a1a1c',rough:.3});
 prism(.0158,.0162,.0007,metal,{parent:body,sides:16,y:t+.0002,z:pz,shadow:false,tile:.02});
 prism(.0104,.0104,.0009,dark,{parent:body,sides:16,y:t+.0004,z:pz,shadow:false,tile:.02});
 prism(.0088,.0092,.0011,photoMat('plastic',{color:'#2a2a2c',rough:.25}),{parent:body,sides:12,y:t+.0006,z:pz,shadow:false,tile:.02});
 for(const sx of [-1,1])prism(.0044,.0046,.0008,photoMat('plastic',{color:'#5a4434',rough:.3}),{parent:body,sides:10,x:sx*.0235,y:t+.0002,z:pz+.0035,shadow:false,tile:.02});
 // A back arrow and a play/pause sign printed on the keys.
 const icons=flat('#d8d0c4',{rough:.6});
 block(.0028,.0002,.0005,icons,{parent:body,x:-.0235,y:t+.0007,z:pz+.0035,shadow:false});
 block(.0005,.0002,.0026,icons,{parent:body,x:.0228,y:t+.0007,z:pz+.0035,shadow:false});block(.0005,.0002,.0026,icons,{parent:body,x:.0242,y:t+.0007,z:pz+.0035,shadow:false});
 // Dock connector in the bottom edge, headphone jack and hold switch in the top edge.
 block(.026,.0034,.0008,dark,{parent:body,y:t*.5,z:l/2+.0001,shadow:false});
 prism(.0019,.0019,.0008,flat('#050505'),{parent:body,sides:8,x:.016,y:t*.5,z:-l/2-.0001,rx:PI/2,shadow:false});
 block(.007,.0024,.001,photoMat('plastic',{color:'#c8c0b0',rough:.4}),{parent:body,x:-.014,y:t*.5,z:-l/2-.0002,shadow:false});
 const sockets={
  // A hand under the player holds it (palm up, fingers towards the top); the thumb works the pad.
  grip:[.036,.037,.026],screen:[0,t+.001,sz],pad:[0,t+.002,pz],center:[0,t/2,0],top:[0,t/2,-l/2-.002],back:[0,-.001,.01],
 };
 const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};
 const grips={
  base:{thumb:[-w/2,t*.55,l/2-.02],finger:[w/2,t*.55,l/2-.014],forward:[0,0,-1]},
  head:{thumb:[w/2,t*.55,-l/2+.012],finger:[-w/2,t*.55,-l/2+.016],forward:[0,0,1]},
 };
 let drawn=null;
 return {root,sockets,grasps:grips,surfaceTouch:'pad',fingertipSockets:['pad'],
  ports:{dock:{p:[0,t*.5,l/2+.001],dir:[0,0,1],size:[.026,.0034]}},
  palmOrientations:{grip:basis([0,0,-1],[-1,0,0]),back:basis([0,0,-1],[0,-1,0]),pad:basis([0,0,-1],[0,-1,0])},
  gripCurl:{grip:[.9,1.0],back:[.9,1.0],pad:[.2,.3]},
  update(state){
   const screen=state.screen??'off',light=screen==='off'?0:(state.light??1);
   const progress=Math.round((state.progress??0)*200)/200,key=`${screen}|${progress}|${state.title??title}|${state.artist??artist}`;
   if(key!==drawn){drawn=key;art.set({screen,progress,title:state.title??title,artist:state.artist??artist});}
   lcdMat.emissiveIntensity=.08+light*.95;
  }};
}
