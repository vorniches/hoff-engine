import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { photoMat, flat, block, prism, gem, panel, glow, coronaSprite } from './look/blocks.js';
import { photoTexture } from './look/photo.js';

/**
 * Props of the 1980s home-computer era and of a simple online world, in the engine's 2000-era look:
 * flat-shaded low-polygon shapes, small photo textures, light as additive geometry.
 *
 * Every prop is a function of its state and story time. Front faces +Z unless stated.
 */
const PI=Math.PI;
const hash=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);};
const plastic=color=>photoMat('plastic',{color,rough:.6});
// The operator sits on the +Z side of a keyboard, facing -Z (the laptop's convention).
const PALM=new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,PI,0,'YXZ'));

/**
 * Box whose faces carry photo textures cut from a reference (scripts/device-textures.py), the way games
 * of around 2000 built devices: a few boxes, each face one photo. `faces` names the texture of each side
 * (px right, nx left, py top, ny bottom, pz front, nz back); a missing side gets `fill`.
 * `hBack` raises the top's back edge (a wedge such as a keyboard): `h` is then the front height.
 */
function deviceBox(w,h,d,faces,{fill=plastic('#c8bea6'),hBack=null,...place}={}){
 const g=new THREE.BoxGeometry(w,h,d);
 if(hBack!==null){const pos=g.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i),z=pos.getZ(i);pos.setY(i,y>0?(z<0?hBack:h)-h/2:-h/2);}g.computeVertexNormals();}
 const m=k=>faces[k]?photoMat(faces[k],{rough:.6}):fill;
 return block(1,1,1,[m('px'),m('nx'),m('py'),m('ny'),m('pz'),m('nz')],{...place,geometry:g,y:(place.y??0)+(hBack!==null?h/2:0)});
}

/**
 * An 8-bit home computer, the whole machine in a wedge keyboard. Faces from a public-domain photo of a
 * Commodore 64 (brand marks painted out). The keys are the photo; the hands' key sockets follow the slope.
 */
export function createHomeComputer(){
 const root=new THREE.Group(),w=.404,d=.216,hF=.032,hB=.068;
 deviceBox(w,hF,d,{px:'c64-side',nx:'c64-side',py:'c64-top',pz:'c64-front'},{parent:root,hBack:hB,fill:plastic('#cfc3a4')});
 const top=z=>hF+(d/2-z)*(hB-hF)/d;
 // Power light where the photo has it.
 const lz=-d/2+d*9/136;block(.008,.003,.008,flat('#ff3020',{emissive:'#ff3020',emissiveIntensity:2.5}),{parent:root,x:w*(225/256-.5),y:top(lz)+.001,z:lz,shadow:false});
 const y=top(.02)+.01;
 return {root,palmOrientations:{keysL:PALM,keysR:PALM},
  sockets:{base:[0,0,0],keysL:[.09,y,.02],keysR:[-.08,y,.02],top:[0,hB,-.06]},
  ports:{port:{p:[w*.35,.04,-d/2],dir:[0,0,-1],size:[.012,.006]}}};
}

/** A terminal keyboard: a low wedge with the top cut from a public-domain photo of an IBM PC keyboard. */
export function createKeyboard(){
 const root=new THREE.Group(),w=.5,d=.2,hF=.028,hB=.05;
 deviceBox(w,hF,d,{py:'ibm-keyboard'},{parent:root,hBack:hB,fill:plastic('#d2c9b4')});
 const y=hF+(d/2)*(hB-hF)/d+.008;
 return {root,palmOrientations:{keysL:PALM,keysR:PALM},sockets:{base:[0,0,0],keysL:[.09,y,.0],keysR:[-.09,y,.0]}};
}

// Screen styles: background, border and default text colour.
const STYLES={
 home:{bg:'#3e31a2',border:'#7c70da',text:'#a8a0ff',light:'#7a80ff',power:.35},
 green:{bg:'#04140a',border:'#04140a',text:'#39ff7a',light:'#40ff90',power:.03},
 amber:{bg:'#160c00',border:'#160c00',text:'#ffb000',light:'#ffa040',power:.35},
};
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const _sphere=new THREE.Sphere(),_frustum=new THREE.Frustum(),_m4=new THREE.Matrix4();

/**
 * CRT monitor. `screens` maps names to {lines:[[text, colour?]…], size?, big?, align?}: text screens typed out by
 * `state.typed` (characters, newlines included); `{value}` in a line or in `big` is replaced by
 * `state.value`, formatted with thousands separators, so counters can run. Screen 'feed' shows a live
 * picture of the world seen from `state.feedP` towards `state.feedL` (`state.feedFov`, default 45, or
 * `state.feedOrtho` for an orthographic view that many metres high),
 * rendered at `feed` pixels: an old monitor showing a game. 'off' is a dark tube.
 * `align: 'center'` centres every line, so a vertical close-up that crops the sides of the 4:3 glass
 * still shows whole lines. `style` picks the palette: 'home' (blue home computer), 'green' or 'amber' (terminals).
 * `feedPalette` (up to 16 colours) and `feedGain` make the live picture match how the same place looks
 * when the story cuts inside it (the set's own light may differ from the monitor's room).
 * `state.reveal` 0..1 draws the live picture from the top down, like an image loading from disk.
 * Socket `display` is the centre of the glass, for close-ups and push-ins.
 */
export function createCrt({screens={},style='home',color='#cdbf9f',feed=[160,120],feedPalette=null,feedGain=1,size=1}={}){
 const root=new THREE.Group(),S=STYLES[style]??STYLES.home;
 // Housing from a public-domain photo of an Apple Monitor III (marks painted out): the tube sits left of
 // centre, the controls on the right. The glass plane covers the photo's tube.
 const W=.38*size,H=.31*size,D=.2*size,cy=H/2;
 deviceBox(W,H,D,{pz:'monitor-front',px:'monitor-side',nx:'monitor-side',py:'monitor-side'},{parent:root,y:cy,z:-D/2,fill:plastic(color)});
 deviceBox(W*.72,H*.72,D*.8,{px:'monitor-side',nx:'monitor-side',py:'monitor-side'},{parent:root,y:cy*.92,z:-D-D*.4,fill:plastic(color)});
 const SW=.611*W*.96,SH=SW*.75,sx=-.0885*W,sy=cy+.065*H;
 const text=canvasTexture(320,240,(ctx,state,w,h)=>{
  const [name,typed,value]=String(state).split('|'),sc=screens[name];
  ctx.fillStyle=S.border;ctx.fillRect(0,0,w,h);const m=style==='home'?22:6;ctx.fillStyle=S.bg;ctx.fillRect(m,m,w-m*2,h-m*2);
  if(!sc)return;
  const size=sc.size??18,lh=size*1.35,v=fmt(Number(value)||0);ctx.font=`bold ${size}px ui-monospace, monospace`;ctx.textBaseline='alphabetic';
  let left=typed===''?Infinity:Number(typed),y=m+size+6,end=m+8,endY=y;
  const centre=sc.align==='center';
  for(const [line,c] of sc.lines){
   if(left<=0)break;const full=line.replace('{value}',v),shown=full.slice(0,left);left-=full.length+1;
   const x=centre?(w-ctx.measureText(full).width)/2:m+8;
   ctx.fillStyle=c??S.text;ctx.fillText(shown,x,y);end=x+ctx.measureText(shown).width;endY=y;y+=lh;
  }
  if(sc.big){ctx.font=`bold ${sc.bigSize??40}px ui-monospace, monospace`;ctx.fillStyle=sc.bigColor??'#ffffff';ctx.textAlign='center';ctx.fillText(sc.big.replace('{value}',v),w/2,h*.68);ctx.textAlign='left';}
  if(typed!==''&&Math.floor(Number(value??0))>=0){ctx.fillStyle=S.text;ctx.fillRect(end+2,endY-size*.8,size*.55,size*.9);}
 },{pixel:2});
 text.set('');
 const pal=(feedPalette??[]).slice(0,16),rgb={r:0,g:0,b:0};
 const uniforms={map:{value:text.texture},feed:{value:0},power:{value:1},flicker:{value:0},lines:{value:feed[1]},gain:{value:feedGain},reveal:{value:1},bg:{value:new THREE.Color(S.bg)},
  pal:{value:[...Array(16)].map((_,i)=>{const v=new THREE.Vector3();if(pal[i]){new THREE.Color(pal[i]).getRGB(rgb,THREE.SRGBColorSpace);v.set(rgb.r,rgb.g,rgb.b);}return v;})},palN:{value:pal.length}};
 const glass=new THREE.ShaderMaterial({uniforms,toneMapped:false,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D map;uniform float feed,power,flicker,lines,gain,palN,reveal;uniform vec3 pal[16],bg;varying vec2 vUv;
   void main(){
    vec3 c=texture2D(map,vUv).rgb;
    // The live feed is linear HDR: compress it, then snap it to the palette (in sRGB) or to a few levels.
    if(feed>.5){
     c=1.-exp(-c*1.6*gain);
     if(palN>0.){vec3 s=pow(c,vec3(1./2.2)),best=pal[0];float d=1e9;for(int i=0;i<16;i++){if(float(i)>=palN)break;vec3 e=s-pal[i];float k=dot(e*vec3(.3,.59,.11),e);if(k<d){d=k;best=pal[i];}}c=pow(best,vec3(2.2));}
     else c=floor(c*6.+.5)/6.;
     // A picture loading from disk is drawn from the top down, in whole rows of the feed.
     if(floor(vUv.y*lines)<floor((1.-reveal)*lines))c=bg;
    }
    float scan=.78+.22*step(.5,fract(vUv.y*lines));
    vec2 d=vUv-.5;float edge=1.-dot(d,d)*1.1;
    c*=scan*edge*power*(1.-flicker);
    gl_FragColor=vec4(c*1.25,1.);
    #include <colorspace_fragment>
   }`});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),glass);screen.position.set(sx,sy,.003);root.add(screen);
 const light=new THREE.PointLight(S.light,S.power,2.2,1.6);light.position.set(sx,sy+.12*size,.55*size);root.add(light);
 let target=null,current='',cam=null;
 return {root,skipCheck:true,sockets:{display:[sx,sy,.003],top:[0,H,-D/2]},
  renderFeed(renderer,scene,fit,{view=null,lightsAt=null}={}){
   if(current!=='feed'||!cam)return;
   // Nothing to draw while the glass is out of the frame: the last picture stays on it.
   if(view){screen.updateWorldMatrix(true,false);_sphere.copy(screen.geometry.boundingSphere??(screen.geometry.computeBoundingSphere(),screen.geometry.boundingSphere)).applyMatrix4(screen.matrixWorld);
    _frustum.setFromProjectionMatrix(_m4.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));if(!_frustum.intersectsSphere(_sphere))return;}
   lightsAt?.(cam.position);
   target??=new THREE.WebGLRenderTarget(feed[0],feed[1],{type:THREE.HalfFloatType,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter,depthBuffer:true});
   uniforms.map.value=target.texture;
   fit?.(cam,cam.userData.distance);
   screen.visible=false;const before=renderer.getRenderTarget();
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(before);
   screen.visible=true;
  },
  update(state,t=0){
   current=state.screen??'off';
   const power=current==='off'?0:(state.power??1);uniforms.power.value=power;
   uniforms.flicker.value=hash(Math.floor(t*30))*.04;
   light.intensity=S.power*power;
   if(current==='feed'){
    uniforms.feed.value=1;uniforms.reveal.value=state.reveal??1;
    // `feedOrtho` (frame height in metres) gives a flat orthographic view, like a 2D game screen.
    const h=(state.feedOrtho??0)/2;
    if(h>0){if(!cam?.isOrthographicCamera)cam=new THREE.OrthographicCamera(-h*4/3,h*4/3,h,-h,.05,600);Object.assign(cam,{left:-h*4/3,right:h*4/3,top:h,bottom:-h});}
    else if(!cam?.isPerspectiveCamera)cam=new THREE.PerspectiveCamera(45,4/3,.1,600);
    const p=state.feedP??[0,10,10],l=state.feedL??[0,0,0];
    cam.position.set(...p);cam.lookAt(...l);if(cam.isPerspectiveCamera)cam.fov=state.feedFov??45;cam.updateProjectionMatrix();cam.updateMatrixWorld();
    cam.userData.distance=Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]);
    if(target)uniforms.map.value=target.texture;
   }else{
    uniforms.feed.value=0;uniforms.map.value=text.texture;
    text.set(`${current}|${state.typed===undefined?'':Math.floor(state.typed)}|${state.value??0}`);
   }
  }};
}

/**
 * Acoustic modem: a phone handset resting in two rubber cups; two lights on its label blink while
 * `state.online` is 1. Faces from a public-domain photo of an acoustic coupler.
 */
export function createModem(){
 const root=new THREE.Group(),W=.26,H=.045,D=.13,dark=plastic('#2a2826');
 deviceBox(W,H,D,{py:'modem-top',pz:'modem-front'},{parent:root,y:H/2,fill:dark});
 const rubber=photoMat('rubber-cup',{rough:.9});
 for(const x of [-.065,.062])prism(.036,.04,.03,rubber,{parent:root,x,y:H+.015,z:-.006,sides:8,tile:.08});
 // Handset across the cups: the grip from the photo, earpieces in the same rubber-black.
 deviceBox(.2,.026,.042,{py:'handset',pz:'handset',nz:'handset'},{parent:root,y:H+.045,z:-.006,fill:plastic('#d8cbb0')});
 for(const x of [-.065,.062])prism(.037,.037,.03,rubber,{parent:root,x,y:H+.035,z:-.006,sides:8,tile:.08});
 const on=flat('#ff4020',{emissive:'#ff4020',emissiveIntensity:2.5}),off=flat('#3a1a14');
 const leds=[[.024,-.004],[.024,.012]].map(([x,z])=>block(.005,.002,.005,off,{parent:root,x,y:H+.001,z,shadow:false}));
 return {root,sockets:{top:[0,H+.06,0]},ports:{port:{p:[.08,.02,-D/2],dir:[0,0,-1],size:[.012,.008]}},update(state,t=0){
  const online=state.online??0;
  leds.forEach((m,i)=>{m.material=online>.5&&(i===0||hash(Math.floor(t*7)+i*13)>.4)?on:off;});
 }};
}

/**
 * Dot-matrix printer feeding paper out of the back. `lines` ([[text, style?]…], style 'bold'
 * or 'bar:<fraction>' for a printed bar) are the report on the paper. `state.printed` 0..1 is how much
 * of it has come out (the first lines appear at the top as the sheet rises); the print head shuttles
 * while `state.printing` is 1. Socket `paper` is the middle of the full sheet.
 */
export function createDotPrinter({lines=[],color='#d2c8b2',length=.46}={}){
 // Body from a public-domain photo of a Star LC-10; the sheet is real paper with the report printed on it.
 const root=new THREE.Group(),W=.4,H=.1,D=.29,side=plastic('#d6cfbd');
 deviceBox(W,H,D,{py:'printer-top',pz:'printer-front'},{parent:root,y:H/2,fill:side});
 const rubber=photoMat('rubber-cup',{rough:.9});
 const knob=prism(.03,.03,.03,side,{parent:root,sides:8,x:W/2+.015,y:H*.75,z:-.02});knob.rotation.z=PI/2;
 const head=block(.05,.03,.035,photoMat('metal-panels',{color:'#5a5650',rough:.5}),{parent:root,y:H+.012,z:-.03});
 block(.36,.01,.03,rubber,{parent:root,y:H+.002,z:-.1});                              // paper slot
 const sheetG=()=>{const g=new THREE.PlaneGeometry(.3,length);g.translate(0,length/2,0);return g;};
 const sheet=new THREE.Mesh(sheetG(),new THREE.MeshStandardMaterial({map:photoTexture('paper'),roughness:.9,side:THREE.DoubleSide,flatShading:true}));
 const print=canvasTexture(256,368,(ctx,_,w,h)=>{
  ctx.clearRect(0,0,w,h);let y=26;
  for(const [text,style] of lines){
   if(style?.startsWith('bar:')){const f=Number(style.slice(4));ctx.fillStyle='#2e2e2e';for(let x=0;x<(w-56)*f;x+=4)ctx.fillRect(28+x,y-12,3,12);}
   else{ctx.fillStyle=style==='bold'?'#1e1e1e':'#3e3e3e';ctx.font=`${style==='bold'?'bold 15':'13'}px ui-monospace, monospace`;ctx.fillText(text,26,y);}
   y+=22;
  }
 },{pixel:1.5});print.set(1);print.texture.wrapT=THREE.ClampToEdgeWrapping;
 const ink=new THREE.Mesh(sheetG(),new THREE.MeshBasicMaterial({map:print.texture,transparent:true,depthWrite:false,side:THREE.DoubleSide}));ink.position.z=.001;
 const hinge=new THREE.Group();hinge.position.set(0,H+.004,-.1);hinge.rotation.x=-.18;hinge.add(sheet,ink);root.add(hinge);sheet.castShadow=true;
 const paper=print;
 return {root,skipCheck:true,sockets:{paper:[0,H+.004+length*.5,-.1-length*.09],top:[0,H+.03,0]},update(state,t=0){
  const p=Math.max(.001,Math.min(1,state.printed??0));
  sheet.scale.y=p;ink.scale.y=p;paper.texture.repeat.set(1,p);paper.texture.offset.set(0,1-p);
  head.position.x=(state.printing??0)>.5?Math.sin(t*14)*.14:-.14;
 }};
}

/**
 * Vending kiosk of an online world. `style` 'vend' sells the items behind its glass ('doll' or 'ball' by
 * `state.item`), 'pawn' buys them back (three gold balls over it, a hopper in front). The LED display
 * shows `state.price`; `state.roll` 1 spins its digits. `state.payAt` (story time) throws a shower of
 * tokens out of the tray for a moment; `state.pile` 0..1 grows a heap of tokens in front of it;
 * `state.flash` 0..1 lights the front up.
 * Sockets: `front` (where a customer stands, on the ground), `tray`, `display`.
 */
export function createKiosk({style='vend',color='#c0402a',trim='#f0d040'}={}){
 const root=new THREE.Group(),shell=photoMat('metal-panels',{color,rough:.55,metal:.3}),trimM=photoMat('metal-panels',{color:trim,rough:.5,metal:.4}),dark=flat('#101014',{rough:.8});
 const W=1.0,H=1.95,D=.7;
 block(W,H,D,shell,{parent:root,y:H/2,tile:.6});
 block(W+.06,.1,D+.06,trimM,{parent:root,y:H+.05,tile:.6});
 block(W+.06,.12,D+.06,trimM,{parent:root,y:.06,tile:.6});
 // Sign box on top with an emblem.
 const sign=canvasTexture(128,64,(ctx,_,w,h)=>{
  ctx.fillStyle='#14121c';ctx.fillRect(0,0,w,h);
  if(style==='pawn'){ctx.fillStyle='#ffd040';for(const [x,y] of [[w/2-22,h/2-8],[w/2+22,h/2-8],[w/2,h/2+14]]){ctx.beginPath();ctx.arc(x,y,12,0,PI*2);ctx.fill();}}
  else{ctx.fillStyle='#ffd040';ctx.beginPath();for(let k=0;k<10;k++){const r=k%2?11:26,a=-PI/2+k*PI/5;ctx.lineTo(w/2+Math.cos(a)*r,h/2+Math.sin(a)*r);}ctx.fill();}
 },{pixel:2});sign.set(1);
 block(W*.9,.38,D*.6,shell,{parent:root,y:H+.29,z:-.05,tile:.6});
 panel(W*.82,.3,new THREE.MeshBasicMaterial({map:sign.texture,toneMapped:false}),{parent:root,y:H+.29,z:-.05+D*.3+.002});
 if(style==='pawn'){
  const gold=flat('#ffc830',{rough:.3,metal:.7,emissive:'#7a5000',emissiveIntensity:.6});
  block(.04,.5,.04,trimM,{parent:root,y:H+.73,z:.1});block(.7,.04,.04,trimM,{parent:root,y:H+.96,z:.1});
  for(const [x,y] of [[-.28,H+.8],[.28,H+.8],[0,H+.62]])gem(.1,gold,{parent:root,x,y,z:.1});
 }
 // Glass front with lit shelves (vend), or a hopper mouth (pawn).
 const items={doll:new THREE.Group(),ball:new THREE.Group()};
 if(style==='vend'){
  // The case: a lit back panel, a frame round it, shelves with the goods, glass in front.
  const C=.26,zc=D/2+C/2;
  block(W*.8,.92,.01,flat('#8a8070',{emissive:'#fff0d0',emissiveIntensity:.08}),{parent:root,y:1.38,z:D/2+.006,shadow:false});
  for(const sx of [-1,1])block(.06,1.0,C,trimM,{parent:root,x:sx*(W*.4+.03),y:1.38,z:zc,tile:.6});
  for(const y of [.86,1.9])block(W*.86,.06,C,trimM,{parent:root,y,z:zc,tile:.6});
  const inside=new THREE.PointLight('#fff0c0',.45,1.2,1.6);inside.position.set(0,1.5,D/2+.2);root.add(inside);
  for(let s=0;s<3;s++){
   const y=.95+s*.3;block(W*.78,.02,C-.02,flat('#c8c8d0',{rough:.4,metal:.5}),{parent:root,y,z:zc});
   for(let k=0;k<4;k++){
    const x=-.27+k*.18;
    const d=createDoll({dress:['#e04070','#40a0e0','#f0c020','#60c060'][(k+s)%4]});d.root.scale.setScalar(.62);d.root.position.set(x,y+.01,zc);items.doll.add(d.root);
    const b=createCrystalBall({size:.6});b.root.position.set(x,y+.01,zc);items.ball.add(b.root);
   }
  }
  root.add(items.doll,items.ball);
  panel(W*.8,.98,new THREE.MeshBasicMaterial({color:'#a8c8ff',transparent:true,opacity:.1,depthWrite:false}),{parent:root,y:1.38,z:D/2+C});
 }else{
  block(W*.6,.32,.06,dark,{parent:root,y:1.3,z:D/2});
  block(W*.7,.06,.2,trimM,{parent:root,y:1.48,z:D/2+.08});
 }
 // LED price display.
 const led=canvasTexture(200,60,(ctx,state,w,h)=>{
  ctx.fillStyle='#1a0404';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#ff3a20';ctx.font='bold 46px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(state),w/2,h/2+2);
 },{pixel:3});led.set('');
 const ledM=new THREE.MeshBasicMaterial({map:led.texture,toneMapped:false});
 panel(.84,.25,ledM,{parent:root,y:.62,z:D/2+.022});
 block(.92,.33,.02,trimM,{parent:root,y:.62,z:D/2+.01});
 // Front light: the kiosk lights its own customers and stays readable at night.
 const front=new THREE.PointLight(style==='pawn'?'#ffd8a0':'#fff0d8',4,4.5,1.6);front.position.set(0,2.3,D/2+1.1);root.add(front);
 // Tray.
 block(.5,.16,.08,dark,{parent:root,y:.3,z:D/2+.0});
 block(.56,.04,.16,trimM,{parent:root,y:.2,z:D/2+.06});
 // Heap of tokens in front of the tray.
 const heap=gem(.3,flat('#ffcc30',{rough:.3,metal:.8,emissive:'#906800',emissiveIntensity:.9}),{parent:root,y:0,z:D/2+.5,detail:1});
 const heapGlow=coronaSprite('#ffd040',1,{parent:root,y:.2,z:D/2+.5,opacity:0});
 const halo=coronaSprite('#ffd860',1.6,{parent:root,y:1.1,z:D/2+.3,opacity:0});
 for(const x of [-W/2-.01,W/2+.01])coronaSprite(style==='pawn'?'#ffc040':'#ff6040',.35,{parent:root,x,y:H,z:D/2});
 // Tokens for payouts.
 const N=22,coinG=new THREE.CylinderGeometry(.045,.045,.012,8),coinM=flat('#ffcc30',{rough:.3,metal:.8,emissive:'#806000',emissiveIntensity:.8});
 const coins=new THREE.InstancedMesh(coinG,coinM,N),o=new THREE.Object3D();coins.frustumCulled=false;coins.castShadow=true;root.add(coins);
 const seeds=[...Array(N)].map((_,i)=>({a:(hash(i*3.1)-.5)*1.9,v:1.2+hash(i*5.7)*1.6,up:2.2+hash(i*7.3)*1.6,spin:hash(i)*20}));
 return {root,skipCheck:true,sockets:{front:[0,0,D/2+.55],tray:[0,.3,D/2+.05],display:[0,.62,D/2+.022],hopper:[0,1.3,D/2+.05],case:[0,1.38,D/2+.26]},
  update(state,t=0){
   const item=state.item??'doll';items.doll.visible=item==='doll';items.ball.visible=item==='ball';
   led.set(state.roll>.5?String(Math.floor(hash(Math.floor(t*18))*900+100)):String(state.price??''));
   halo.material.opacity=(state.flash??0)*.9;
   const pile=state.pile??0;heap.visible=pile>.01;heap.scale.set(.4+pile*2.2,.25+pile*1.1,.4+pile*1.4);heap.position.z=D/2+.35+pile*.35;
   heapGlow.material.opacity=Math.min(1,pile*1.5)*.6;heapGlow.scale.setScalar(.6+pile*2.2);heapGlow.position.z=heap.position.z;
   const since=t-(state.payAt??-99);
   for(let i=0;i<N;i++){
    const s=seeds[i];let tau=since-i*.025;
    if(tau<0||since>2.2){o.position.set(0,-50,0);}
    else{
     const vx=Math.sin(s.a)*s.v,vz=Math.cos(s.a)*s.v+.6,tland=(s.up+Math.sqrt(s.up*s.up+2*9.8*.22))/9.8;tau=Math.min(tau,tland);
     o.position.set(vx*tau,.22+.08+s.up*tau-4.9*tau*tau,D/2+.12+vz*tau);
     o.rotation.set(s.spin*tau,0,s.spin*tau*.6);
    }
    o.updateMatrix();coins.setMatrixAt(i,o.matrix);
   }
   coins.instanceMatrix.needsUpdate=true;
  }};
}

/** A small toy doll, about 0.3 m tall. */
export function createDoll({dress='#e04070',hair='#6a3a1a',skin='#f0c8a0'}={}){
 const root=new THREE.Group(),dressM=flat(dress,{rough:.7}),skinM=flat(skin,{rough:.7}),hairM=flat(hair,{rough:.8});
 prism(.03,.075,.15,dressM,{parent:root,sides:6,y:.075});
 block(.06,.06,.045,dressM,{parent:root,y:.18});
 gem(.045,skinM,{parent:root,y:.25,detail:0});
 prism(.05,.045,.03,hairM,{parent:root,sides:6,y:.285});
 for(const x of [-.045,.045])block(.02,.07,.02,skinM,{parent:root,x,y:.17,rz:x>0?-.3:.3});
 return {root,sockets:{center:[0,.15,0],grip:[0,.17,0]}};
}

/** An armful of dolls, carried in front of the chest (`center` on the actor's `carry` socket). */
export function createDollBundle({count=6,seed=1}={}){
 const root=new THREE.Group(),r=rng(seed),colors=['#e04070','#40a0e0','#f0c020','#60c060','#a060e0','#f08030'];
 for(let i=0;i<count;i++){
  const d=createDoll({dress:colors[(i+seed)%colors.length]});
  d.root.position.set((i%3-1)*.12+(r()-.5)*.03,Math.floor(i/3)*.1,(r()-.5)*.08);d.root.rotation.set((r()-.5)*.6,(r()-.5)*1.2,(r()-.5)*.8);root.add(d.root);
 }
 return {root,skipCheck:true,sockets:{center:[0,.12,0],gripL:[-.2,.1,0],gripR:[.2,.1,0]}};
}

/** A glowing crystal ball on a little stand. `size` scales it (1: a 0.24 m ball). */
export function createCrystalBall({size=1}={}){
 const root=new THREE.Group();root.scale.setScalar(size);
 prism(.07,.09,.05,flat('#c8a040',{rough:.3,metal:.7}),{parent:root,sides:8,y:.025});
 const ball=gem(.12,new THREE.MeshStandardMaterial({color:'#c8a8ff',emissive:'#8040ff',emissiveIntensity:1.2,roughness:.1,metalness:.1,flatShading:true,transparent:true,opacity:.85}),{parent:root,y:.17});
 const core=gem(.05,glow(new THREE.MeshBasicMaterial({color:'#e0c0ff'})),{parent:root,y:.17,detail:0});
 coronaSprite('#a060ff',.5,{parent:root,y:.17,opacity:.7});
 return {root,skipCheck:true,sockets:{center:[0,.15,0],gripL:[-.13,.17,0],gripR:[.13,.17,0]},update(_,t=0){core.rotation.set(t*1.3,t*.9,0);ball.rotation.y=t*.3;}};
}

/** Wooden treasure chest; `state.open` 0..1 lifts the lid and lets the gold inside glow. */
export function createChest({color='#b07a40'}={}){
 const root=new THREE.Group(),wood=photoMat('wood',{color,rough:.8}),band=flat('#3a3a40',{rough:.4,metal:.7});
 const W=.7,H=.36,D=.44;
 block(W,H,D,wood,{parent:root,y:H/2,tile:.5});
 for(const x of [-W*.35,W*.35])block(.05,H+.01,D+.01,band,{parent:root,x,y:H/2});
 const gold=gem(.2,flat('#ffcc30',{rough:.3,metal:.8,emissive:'#a07000',emissiveIntensity:.9}),{parent:root,y:H-.06,detail:1});gold.scale.set(1.5,.35,.9);
 const shine=coronaSprite('#ffd040',1.1,{parent:root,y:H+.15,opacity:0});
 const hinge=new THREE.Group();hinge.position.set(0,H,-D/2);root.add(hinge);
 const lidG=new THREE.CylinderGeometry(D/2,D/2,W,6,1,false,0,PI);lidG.rotateZ(PI/2);lidG.rotateX(PI/2);
 const lid=new THREE.Mesh(lidG,wood);lid.position.set(0,0,D/2);lid.castShadow=true;hinge.add(lid);
 for(const x of [-W*.35,W*.35]){const b=new THREE.Mesh(new THREE.CylinderGeometry(D/2+.01,D/2+.01,.05,6,1,false,0,PI),band);b.geometry.rotateZ(PI/2);b.geometry.rotateX(PI/2);b.position.set(x,0,D/2);hinge.add(b);}
 return {root,skipCheck:true,sockets:{center:[0,H/2,0],lidEdge:[0,H+.05,D/2],gripL:[-W/2,H*.6,0],gripR:[W/2,H*.6,0]},update(state){
  const o=state.open??0;hinge.rotation.x=-o*1.9;shine.material.opacity=o*.9;
 }};
}

/** Telephone wall socket; its port takes a cable (a modem's phone line). Mount it with an explicit [x, y, z]. */
export function createWallJack({color='#e8e2d4'}={}){
 const root=new THREE.Group();
 block(.08,.12,.02,plastic(color),{parent:root,y:.06});
 block(.02,.016,.006,photoMat('rubber-cup',{rough:.9}),{parent:root,y:.05,z:.012,shadow:false});
 return {root,skipCheck:true,sockets:{center:[0,.06,.01]},ports:{port:{p:[0,.05,.012],dir:[0,0,1],size:[.012,.008]}}};
}

/**
 * 5.25-inch floppy disk drive with a disk half inserted; its red light is on while `state.busy` is 1.
 * Faces from a public-domain photo of a Commodore 1541 (marks painted out).
 */
export function createDiskDrive(){
 const root=new THREE.Group(),W=.246,H=.074,D=.368;
 deviceBox(W,H,D,{py:'drive-top',pz:'drive-front',px:'drive-side',nx:'drive-side'},{parent:root,y:H/2,fill:plastic('#cfc6b0')});
 const disk=block(.13,.003,.07,plastic('#2a2a2c'),{parent:root,x:-.01,y:H*(1-30/64),z:D/2+.03});
 block(.04,.0035,.03,photoMat('paper'),{parent:disk,x:.03,z:.012});
 const on=flat('#ff3020',{emissive:'#ff3020',emissiveIntensity:3}),off=flat('#3a1410');
 const lx=W*(20/128-.5),ly=H*(1-47/64);
 const led=block(.008,.004,.003,off,{parent:root,x:lx,y:ly,z:D/2+.002,shadow:false});
 const glowS=coronaSprite('#ff4020',.07,{parent:root,x:lx,y:ly,z:D/2+.01,opacity:0});
 return {root,sockets:{top:[0,H,0],slot:[0,H*(1-30/64),D/2]},update(state){const b=(state.busy??0)>.5;led.material=b?on:off;glowS.material.opacity=b?.9:0;}};
}

/**
 * Comic word balloon of a game avatar: `state.text` in a white bubble with a tail, popping in as
 * `state.show` goes 0 → 1. A sprite, so it always faces the camera. Attach it above an actor with
 * `{do:'attach', to:actor, offset:[0, 2.1, 0], by:'tail'}`.
 */
export function createBalloon({width=.9}={}){
 const root=new THREE.Group(),H=width*.5;
 const tex=canvasTexture(192,96,(ctx,text,w,h)=>{
  ctx.clearRect(0,0,w,h);if(!text)return;
  ctx.fillStyle='#ffffff';ctx.strokeStyle='#000000';ctx.lineWidth=4;
  ctx.beginPath();ctx.roundRect(6,6,w-12,h-30,14);ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(w*.42,h-26);ctx.lineTo(w*.5,h-4);ctx.lineTo(w*.58,h-26);ctx.closePath();ctx.fill();
  ctx.beginPath();ctx.moveTo(w*.42,h-25);ctx.lineTo(w*.5,h-4);ctx.lineTo(w*.58,h-25);ctx.stroke();
  ctx.fillStyle='#000000';ctx.font='bold 34px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,w/2,(h-24)/2+3);
 },{pixel:2});tex.set('');
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:tex.texture,transparent:true,depthWrite:false}));
 sprite.center.set(.5,0);sprite.scale.set(width,H,1);root.add(sprite);
 return {root,skipCheck:true,sockets:{tail:[0,0,0]},update(state){
  tex.set(state.text??'');const s=Math.max(.001,state.show??0);sprite.scale.set(width*s,H*s,1);sprite.visible=(state.show??0)>.01;
 }};
}

/** Coffee mug, held by its handle: glazed ceramic (a plaster photo texture, tinted), coffee inside. */
export function createMug({color='#e8e2d4'}={}){
 const root=new THREE.Group(),m=photoMat('painted-plaster',{color,rough:.35});
 prism(.042,.038,.1,m,{parent:root,sides:8,y:.05,tile:.1});
 block(.012,.06,.04,m,{parent:root,x:.05,y:.05,tile:.1});
 prism(.036,.036,.004,photoMat('wood',{color:'#3a2414',rough:.2}),{parent:root,sides:8,y:.096,tile:.1});
 return {root,sockets:{handle:[.055,.05,0],center:[0,.05,0]}};
}
