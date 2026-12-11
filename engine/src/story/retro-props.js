import { interior } from './physical.js';
import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { photoMat, flat, block, prism, gem, panel, glow, coronaSprite, coronaTexture } from './look/blocks.js';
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
/** Hand orientation from where its axes point in the prop's frame: fingers (hand -Y) and palm (hand -Z). */
const handBasis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).negate(),z=new THREE.Vector3(...palm).negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};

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

/**
 * A terminal keyboard: a low wedge with the top cut from a public-domain photo. `model` 'ibm' is an
 * IBM PC keyboard, 'sparc' the Sun keyboard of a SPARCstation 1.
 */
const KEYBOARDS={ibm:{face:'ibm-keyboard',w:.5,d:.2,fill:'#d2c9b4'},sparc:{face:'sparc-keyboard',w:.46,d:.16,fill:'#d4d0c6'}};
export function createKeyboard({model='ibm'}={}){
 const K=KEYBOARDS[model]??KEYBOARDS.ibm,root=new THREE.Group(),w=K.w,d=K.d,hF=.028,hB=.05;
 deviceBox(w,hF,d,{py:K.face},{parent:root,hBack:hB,fill:plastic(K.fill)});
 const y=hF+(d/2)*(hB-hF)/d+.008;
 return {root,palmOrientations:{keysL:PALM,keysR:PALM},sockets:{base:[0,0,0],keysL:[.09,y,.0],keysR:[-.09,y,.0]},ports:{port:{p:[0,.018,-d/2],dir:[0,0,-1],size:[.006,.006]}}};
}

/** A photo-textured serial two-button mouse with its cable running toward the computer. */
export function createMouse({cable=true}={}){
 const root=new THREE.Group();
 deviceBox(.06,.018,.11,{py:'mouse-top'},{parent:root,hBack:.032,fill:plastic('#c6c1af')});
 const path=new THREE.CatmullRomCurve3([new THREE.Vector3(0,.01,-.055),new THREE.Vector3(0,.009,-.15),new THREE.Vector3(.08,.008,-.25),new THREE.Vector3(.08,.008,-.4)]);
 const wire=new THREE.Mesh(new THREE.TubeGeometry(path,16,.002,5,false),plastic('#716e62'));wire.userData.decal=true;if(cable)root.add(wire);
 return {root,sockets:{top:[0,.035,0]},ports:{port:{p:[0,.01,-.055],dir:[0,0,-1],size:[.005,.005]}}};
}

// Screen styles: background, border and default text colour.
const STYLES={
 home:{bg:'#3e31a2',border:'#7c70da',text:'#a8a0ff',light:'#7a80ff',power:.35},
 green:{bg:'#04140a',border:'#04140a',text:'#39ff7a',light:'#40ff90',power:.03},
 amber:{bg:'#160c00',border:'#160c00',text:'#ffb000',light:'#ffa040',power:.35},
 // A workstation console of the early 1990s: black text on a white screen.
 paper:{bg:'#ecebe4',border:'#ecebe4',text:'#16161a',light:'#e8eeff',power:.12},
 // A PC in DOS text mode: light grey on black.
 dos:{bg:'#060606',border:'#060606',text:'#c8c8c8',light:'#b8c0d0',power:.12},
 // A television showing a game: the picture's cool light washes the room.
 tv:{bg:'#05070a',border:'#05070a',text:'#d8dce0',light:'#9ab0d8',power:.55},
};
// Monitor housings cut from public-domain photos: size in metres, the faces, and where the tube sits
// on the front photo (centre and size as fractions of the face, measured on the photo).
const HOUSINGS={
 // `bezel` is the depth of the front box as a fraction of D; the tube's back follows it, `back` times smaller.
 apple:{W:.38,H:.31,D:.2,front:'monitor-front',side:'monitor-side',screen:{u:.4115,v:.435,w:.58656,h:1},bezel:1,back:.72,backD:.8,backY:.92,fill:'#cdbf9f'},
 sparc:{W:.46,H:.37,D:.42,front:'sparc-monitor-front',side:null,screen:{u:.5115,v:.541,w:.833,h:.753},bezel:.3,back:.66,backD:.7,backY:.95,fill:'#d6d3ca'},
 // A black 20-inch CRT television of the early 2000s (CC0 photo, the maker's names painted out).
 tv:{W:.56,H:.47,D:.46,front:'tv-front',side:null,screen:{u:.495,v:.436,w:.891,h:.723},bezel:.22,back:.78,backD:.78,backY:.92,fill:'#2c2f33'},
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
 * still shows whole lines. `style` picks the palette: 'home' (blue home computer), 'green' or 'amber' (terminals),
 * 'paper' (black on white, a 1990s workstation console). `housing` picks the case: 'apple' (Apple Monitor III)
 * 'sparc' (the big monitor of a Sun SPARCstation 1) or 'tv' (a black 20-inch television of the early 2000s, for a
 * console game on its `feed`).
 * `feedPalette` (up to 16 colours) and `feedGain` make the live picture match how the same place looks
 * when the story cuts inside it (the set's own light may differ from the monitor's room).
 * `state.reveal` 0..1 draws the live picture from the top down, like an image loading from disk.
 * Socket `display` is the centre of the glass, for close-ups and push-ins.
 */
export function createCrt({screens={},drawScreen=null,style='home',color=null,housing='apple',feed=[160,120],feedPalette=null,feedGain=1,size=1}={}){
 const root=new THREE.Group(),S=STYLES[style]??STYLES.home,C=HOUSINGS[housing]??HOUSINGS.apple;
 // Housing from a public-domain photo (marks painted out). The glass plane covers the photo's tube.
 const W=C.W*size,H=C.H*size,D=C.D*size,cy=H/2,fill=plastic(color??C.fill),sides=C.side?{px:C.side,nx:C.side,py:C.side}:{};
 const B=D*C.bezel,body=new THREE.Group();root.add(body);
 if(housing==='sparc'){
  // Low oval swivel foot and a broad tilt cradle, as on the photographic reference.
  const foot=prism(.132*size,.145*size,.026*size,fill,{parent:root,y:.013*size,z:-.11*size,sides:12});foot.scale.x=1.22;
  const cradle=prism(.085*size,.105*size,.038*size,fill,{parent:root,y:.044*size,z:-.13*size,sides:10});cradle.scale.x=1.15;
  body.position.y=.065*size;body.rotation.x=-Math.PI/60;
 }
 body.name='crt.housing';
 deviceBox(W,H,B,{pz:C.front,...sides},{parent:body,y:cy,z:-B/2,fill});
 // The tube's back: a smaller block behind the bezel.
 if(housing==='sparc'){
  // One continuous tapered shell joins the bezel to the narrower rear of the tube.
  const depth=D-B-.02*size,g=new THREE.BoxGeometry(W,H,depth),p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   const front=p.getZ(i)>0;
   p.setX(i,p.getX(i)*(front?.98:.64));p.setY(i,p.getY(i)*(front?.96:.70));
  }
  g.computeVertexNormals();block(1,1,1,fill,{parent:body,y:cy,z:-B-depth/2,geometry:g});
 }else deviceBox(W*C.back,H*C.back,D*C.backD,sides,{parent:body,y:cy*C.backY,z:-B-D*C.backD/2,fill});
 const SW=C.screen.w*W,SH=Math.min(SW*.75,C.screen.h*H),sx=(C.screen.u-.5)*W,sy=cy+(.5-C.screen.v)*H;
 const text=canvasTexture(drawScreen?640:320,drawScreen?480:240,(ctx,state,w,h)=>{
  const [name,typed,value]=String(state).split('|'),sc=screens[name];
  if(drawScreen){drawScreen(ctx,name,w,h);return;}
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
 },{pixel:drawScreen?1:2});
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
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(SW,SH),glass);screen.position.set(sx,sy,.003);body.add(screen);
 // The glass lights the room as a broad source: the light sits back inside the tube, so a face or chest
 // leaning close to the screen gets a soft wash instead of a hot spot. GLOW makes up for the distance.
 const GLOW=2.1,light=new THREE.PointLight(S.light,S.power*GLOW,2.6,1.6);light.position.set(sx,sy+.06*size,-.15*size);body.add(light);
 let target=null,current='',cam=null;
 body.updateMatrix();
 const socket=p=>new THREE.Vector3(...p).applyMatrix4(body.matrix).toArray();
 return {root,...(housing==='sparc'?{restOffset:0}:{}),sockets:{display:socket([sx,sy,.003]),top:socket([0,H,-D/2])},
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
   light.intensity=S.power*GLOW*power;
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
 * An optional `fanfold` path lists [y, z] points from the slot to the floor in printer coordinates.
 */
export function createDotPrinter({lines=[],color='#d2c8b2',length=.46,fanfold=null}={}){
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
  if(fanfold){
   ctx.fillStyle='#504c44';
   for(let dot=10;dot<h;dot+=16){
    ctx.fillRect(6,dot,4,4);ctx.fillRect(w-10,dot,4,4);
   }
  }
  for(const [text,style] of lines){
   if(style?.startsWith('bar:')){const f=Number(style.slice(4));ctx.fillStyle='#2e2e2e';for(let x=0;x<(w-56)*f;x+=4)ctx.fillRect(28+x,y-12,3,12);}
   else{ctx.fillStyle=style==='bold'?'#1e1e1e':'#3e3e3e';ctx.font=`${style==='bold'?'bold 15':'13'}px ui-monospace, monospace`;ctx.fillText(text,26,y);}
   y+=22;
  }
 },{pixel:1.5});print.set(1);print.texture.wrapT=THREE.ClampToEdgeWrapping;
 const ink=new THREE.Mesh(sheetG(),new THREE.MeshBasicMaterial({map:print.texture,transparent:true,depthWrite:false,side:THREE.DoubleSide}));ink.position.z=.001;
 const hinge=new THREE.Group();hinge.position.set(0,H+.004,-.1);hinge.rotation.x=-.18;hinge.add(sheet,ink);root.add(hinge);sheet.castShadow=true;
 const paper=print;
 const feed=fanfold?createFanfold(fanfold,sheet.material,ink.material):null;
 if(feed){hinge.visible=false;root.add(feed.root);}
 return {root,sockets:{paper:[0,H+.004+length*.5,-.1-length*.09],top:[0,H+.03,0]},update(state,t=0){
  const p=Math.max(.001,Math.min(1,state.printed??0));
  if(feed)feed.update(p);
  else{sheet.scale.y=p;ink.scale.y=p;paper.texture.repeat.set(1,p);paper.texture.offset.set(0,1-p);}
  head.position.x=(state.printing??0)>.5?Math.sin(t*14)*.14:-.14;
 }};
}

function createFanfold(path,paper,ink){
 const root=new THREE.Group(),positions=[],uv=[],indices=[];
 const points=[[.104,-.1],...path];
 let distance=0;
 // Subdivide along the feed so the leading edge advances at the same rate on each fold.
 const row=(y,z)=>{
  const index=positions.length/3;
  positions.push(-.15,y,z,.15,y,z);
  uv.push(0,distance/.28,1,distance/.28);
  if(index)indices.push(index-2,index-1,index,index,index-1,index+1);
 };
 row(...points[0]);
 for(let i=1;i<points.length;i++){
  const [y0,z0]=points[i-1],[y1,z1]=points[i];
  const span=Math.hypot(y1-y0,z1-z0),steps=Math.max(1,Math.ceil(span/.012));
  for(let j=1;j<=steps;j++){
   distance+=span/steps;
   row(y0+(y1-y0)*j/steps,z0+(z1-z0)*j/steps);
  }
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const surface=new THREE.Mesh(geometry,paper);surface.castShadow=true;surface.receiveShadow=true;root.add(surface);
 const printed=new THREE.Mesh(geometry,ink);printed.material.polygonOffset=true;printed.material.polygonOffsetFactor=-2;
 printed.material.map.wrapT=THREE.RepeatWrapping;root.add(printed);
 return {root,update(p){
  const length=distance*p;
  let visible=0;
  while(visible<indices.length && uv[(visible/6+1)*4+1]*.28<=length+.0001)visible+=6;
  geometry.setDrawRange(0,visible);
  ink.map.offset.y=-length/.28;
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
 return {root,sockets:{front:[0,0,D/2+.55],tray:[0,.3,D/2+.05],display:[0,.62,D/2+.022],hopper:[0,1.3,D/2+.05],case:[0,1.38,D/2+.26]},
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
 return {root,sockets:{center:[0,.12,0],gripL:[-.2,.1,0],gripR:[.2,.1,0]}};
}

/** A glowing crystal ball on a little stand. `size` scales it (1: a 0.24 m ball). */
export function createCrystalBall({size=1}={}){
 const root=new THREE.Group();root.scale.setScalar(size);
 prism(.07,.09,.05,flat('#c8a040',{rough:.3,metal:.7}),{parent:root,sides:8,y:.025});
 const ball=gem(.12,new THREE.MeshStandardMaterial({color:'#c8a8ff',emissive:'#8040ff',emissiveIntensity:1.2,roughness:.1,metalness:.1,flatShading:true,transparent:true,opacity:.85}),{parent:root,y:.17});
 const core=gem(.05,glow(new THREE.MeshBasicMaterial({color:'#e0c0ff'})),{parent:root,y:.17,detail:0});
 coronaSprite('#a060ff',.5,{parent:root,y:.17,opacity:.7});
 return {root,sockets:{center:[0,.15,0],gripL:[-.13,.17,0],gripR:[.13,.17,0]},update(_,t=0){core.rotation.set(t*1.3,t*.9,0);ball.rotation.y=t*.3;}};
}

/** Wooden treasure chest; `state.open` 0..1 lifts the lid and lets the gold inside glow. */
export function createChest({color='#b07a40'}={}){
 const root=new THREE.Group(),wood=photoMat('wood',{color,rough:.8}),band=flat('#3a3a40',{rough:.4,metal:.7});
 const W=.7,H=.36,D=.44;
 const wall=.018;
 block(W,wall,D,wood,{parent:root,y:wall/2,tile:.5});
 for(const x of [-1,1])block(wall,H,D,wood,{parent:root,x:x*(W-wall)/2,y:H/2,tile:.5});
 for(const z of [-1,1]){
  block(W-2*wall,H,wall,wood,{parent:root,y:H/2,z:z*(D-wall)/2,tile:.5});
  for(const x of [-W*.35,W*.35])block(.05,H+.01,.008,band,{parent:root,x,y:H/2,z:z*D/2});
 }
 const gold=gem(.2,flat('#ffcc30',{rough:.3,metal:.8,emissive:'#a07000',emissiveIntensity:.9}),{parent:root,y:H-.06,detail:1});gold.scale.set(1.5,.35,.9);
 const shine=coronaSprite('#ffd040',1.1,{parent:root,y:H+.15,opacity:0});
 const hinge=new THREE.Group();hinge.position.set(0,H,-D/2);root.add(hinge);
 const lidG=new THREE.CylinderGeometry(D/2,D/2,W,6,1,false,0,PI);lidG.rotateZ(PI/2);lidG.rotateX(PI/2);
 const lid=new THREE.Mesh(lidG,wood);lid.position.set(0,0,D/2);lid.castShadow=true;hinge.add(lid);
 for(const x of [-W*.35,W*.35]){const b=new THREE.Mesh(new THREE.CylinderGeometry(D/2+.01,D/2+.01,.05,6,1,false,0,PI),band);b.geometry.rotateZ(PI/2);b.geometry.rotateX(PI/2);b.position.set(x,0,D/2);hinge.add(b);}
 return {root,interior:interior([-W/2+wall,wall,-D/2+wall],[W/2-wall,H,D/2-wall],[0,1,0],hinge),sockets:{center:[0,H/2,0],lidEdge:[0,H+.05,D/2],gripL:[-W/2,H*.6,0],gripR:[W/2,H*.6,0]},update(state){
  const o=state.open??0;hinge.rotation.x=-o*1.9;shine.material.opacity=o*.9;
 }};
}

/** Telephone wall socket; its port takes a cable (a modem's phone line). Mount it with an explicit [x, y, z]. */
export function createWallJack({color='#e8e2d4'}={}){
 const root=new THREE.Group();
 block(.08,.12,.02,plastic(color),{parent:root,y:.06});
 block(.02,.016,.006,photoMat('rubber-cup',{rough:.9}),{parent:root,y:.05,z:.012,shadow:false});
 return {root,sockets:{center:[0,.06,.01]},ports:{port:{p:[0,.05,.012],dir:[0,0,1],size:[.012,.008]}}};
}

/**
 * 5.25-inch floppy disk drive with a disk half inserted; its red light is on while `state.busy` is 1.
 * Faces from a public-domain photo of a Commodore 1541 (marks painted out).
 */
export function createDiskDrive(){
 const root=new THREE.Group(),W=.246,H=.074,D=.368;
 const slotY=H*(1-30/64),slotLow=slotY-.003,slotHigh=slotY+.003;
 const faces={py:'drive-top',pz:'drive-front',px:'drive-side',nx:'drive-side'},fill=plastic('#cfc6b0');
 deviceBox(W,slotLow,D,faces,{parent:root,y:slotLow/2,fill});
 deviceBox(W,H-slotHigh,D,faces,{parent:root,y:(H+slotHigh)/2,fill});
 for(const [a,b] of [[-W/2,-.08],[.06,W/2]])block(b-a,.006,D,fill,{parent:root,x:(a+b)/2,y:slotY});
 block(.14,.006,D-.14,fill,{parent:root,x:-.01,y:slotY,z:-.07});
 const disk=block(.13,.003,.07,plastic('#2a2a2c'),{parent:root,x:-.01,y:H*(1-30/64),z:D/2+.03});
 block(.04,.0035,.03,photoMat('paper'),{parent:disk,x:.03,z:.012});
 const on=flat('#ff3020',{emissive:'#ff3020',emissiveIntensity:3}),off=flat('#3a1410');
 const lx=W*(20/128-.5),ly=H*(1-47/64);
 const led=block(.008,.004,.003,off,{parent:root,x:lx,y:ly,z:D/2+.002,shadow:false});
 const glowS=coronaSprite('#ff4020',.07,{parent:root,x:lx,y:ly,z:D/2+.01,opacity:0});
 return {root,interior:interior([-.08,H*(1-30/64)-.002,D/2-.14],[.06,H*(1-30/64)+.002,D/2],[0,0,1]),sockets:{top:[0,H,0],slot:[0,H*(1-30/64),D/2]},update(state){const b=(state.busy??0)>.5;led.material=b?on:off;glowS.material.opacity=b?.9:0;}};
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
 const geometry=new THREE.PlaneGeometry(1,1);geometry.translate(0,.5,0);
 const sprite=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({map:tex.texture,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
 sprite.scale.set(width,H,1);root.add(sprite);
 return {root,sockets:{tail:[0,0,0]},update(state){
  tex.set(state.text??'');const s=Math.max(.001,state.show??0);sprite.scale.set(width*s,H*s,1);sprite.visible=(state.show??0)>.01;
 }};
}

/**
 * Coffee mug, held by its handle: glazed ceramic (a plaster photo texture, tinted), coffee inside. The
 * handle is on +X; a hand takes it from that side with the fingers through it. Socket `rim` is the
 * centre of the rim, `lip` its edge on the -Z side, which goes to the drinker's mouth.
 */
export function createMug({color='#e8e2d4'}={}){
 const root=new THREE.Group(),m=photoMat('painted-plaster',{color,rough:.35});
 prism(.042,.038,.1,m,{parent:root,sides:8,y:.05,tile:.1,open:true});
 prism(.038,.038,.006,m,{parent:root,sides:8,y:.003});
 block(.012,.06,.04,m,{parent:root,x:.05,y:.05,tile:.1});
 prism(.036,.032,.094,photoMat('painted-plaster',{color,rough:.4,side:THREE.BackSide}),{parent:root,sides:8,y:.053,tile:.1,open:true});
 return {root,interior:interior([-.024,.006,-.024],[.024,.1,.024],[0,1,0]),sockets:{handle:[.062,.05,0],center:[0,.05,0],rim:[0,.1,0],lip:[0,.1,-.04]},
  palmOrientations:{handle:handBasis([-1,0,0],[0,0,1])},gripCurl:{handle:[1.25,1.15]},elbowHints:{handle:[-.4,.9,-.3]}};
}

/**
 * Push-button desk phone after the Western Electric 2500 (public-domain photo): one moulded body that
 * slopes from a low front up to the cradle at the back, the keypad (cut from the photo) inset in the
 * slope, two cradle horns on top. Faces +Z (the keypad towards the caller). The handset rests across the
 * horns with its cups on the body (socket `cradle` takes the handset's `grip`); the coiled cord leaves
 * the left side (port `port`).
 */
const PHONE={W:.19,top:.092,horn:.126,cradleZ:-.045};
export function createDeskPhone({color='#d8c2ae'}={}){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const fill=photoMat('plastic',{color,rough:.45}),dark=photoMat('plastic',{color:new THREE.Color(color).multiplyScalar(.72),rough:.5});
 const {W,top,horn,cradleZ}=PHONE;
 // Side profile (z forward, y up), extruded across the width with a small bevel for the moulded edges.
 const profile=[[.105,0],[.105,.03],[.005,.074],[-.03,.088],[-.085,top],[-.103,.082],[-.112,.055],[-.112,0]];
 const shape=new THREE.Shape(profile.map(([z,y])=>new THREE.Vector2(-z,y)));
 const g=new THREE.ExtrudeGeometry(shape,{depth:W-.012,bevelEnabled:true,bevelThickness:.006,bevelSize:.005,bevelSegments:1,curveSegments:1});
 g.rotateY(PI/2);g.translate(-(W-.012)/2,0,0);g.computeVertexNormals();
 block(1,1,1,fill,{parent:body,geometry:g});
 // Keypad in the slope: the photo of the buttons on a slightly darker bezel.
 const slope=Math.atan2(.074-.03,.105-.005),kz=.056,ky=.03+(.105-kz)*Math.tan(slope)+.0075,rx=slope-PI/2;
 panel(.112,.09,dark,{parent:body,x:0,y:ky,z:kz,rx});
 panel(.096,.078,photoMat('desk-phone-keys',{rough:.5}),{parent:body,x:0,y:ky+.0008*Math.cos(slope),z:kz+.0008*Math.sin(slope),rx});
 // Cradle: two horns the handle rests on, the switch plungers between them.
 for(const x of [-.05,.05]){
  block(.024,horn-top+.006,.034,fill,{parent:body,x,y:(horn+top-.006)/2,z:cradleZ});
  block(.028,.006,.038,fill,{parent:body,x,y:horn-.003,z:cradleZ});
 }
 for(const x of [-.022,.022])block(.012,.012,.012,dark,{parent:body,x,y:top+.004,z:cradleZ});
 // Rubber feet.
 for(const [x,z] of [[-.075,.085],[.075,.085],[-.075,-.09],[.075,-.09]])block(.015,.004,.015,flat('#2a2622'),{parent:body,x,y:.002,z});
 const n=new THREE.Vector3(0,Math.cos(slope),Math.sin(slope)),key=d=>[0,ky+n.y*d,kz+n.z*d];
 return {root,sockets:{cradle:[0,top+HANDSET.grip,cradleZ],keys:key(.022),keysUp:key(.05),top:[0,top,cradleZ]},
  // Dialling: the hand comes over the keypad from the front, palm down.
  palmOrientations:{keys:PALM,keysUp:PALM},gripCurl:{keys:[.25,.35],keysUp:[.25,.35]},
  ports:{port:{p:[-W/2-.004,.025,.05],dir:[-1,0,0],size:[.006,.006]}},
  update(state,t=0){
   const r=state.ring??0;
   // A bell rattles the whole case: a fast, small, irregular shake.
   body.position.set(r?Math.sin(t*97)*.0012*r:0,0,r?Math.sin(t*131+1)*.0008*r:0);
   body.rotation.z=r?Math.sin(t*113)*.012*r:0;
  }};
}

/**
 * Telephone handset of the same phone: two cups joined by a handle with swollen ends. Lies along X with
 * the cups facing down; the origin is between the cup faces. Sockets: `grip` (on top of the handle, for
 * a hand), `over` (a hand's width above it), `ear` and `mouth` (the cup faces); port `port` (the coiled
 * cord, out of the mouthpiece end).
 */
const HANDSET={cup:.078,grip:.064};
export function createHandset({color='#d8c2ae'}={}){
 const root=new THREE.Group(),fill=photoMat('plastic',{color,rough:.45}),{cup}=HANDSET;
 // Cups: the earpiece a little wider than the mouthpiece, both flaring towards the face.
 prism(.021,.026,.03,fill,{parent:root,x:cup,y:.015,sides:10});
 prism(.019,.024,.03,fill,{parent:root,x:-cup,y:.015,sides:10});
 // Handle: a slimmer middle between swollen ends that sit on the cups.
 block(.1,.02,.03,fill,{parent:root,y:.046});
 for(const x of [-1,1]){
  block(.052,.026,.04,fill,{parent:root,x:x*(cup-.004),y:.041});
  block(.03,.022,.034,fill,{parent:root,x:x*.05,y:.043,rz:x*.18});
 }
 // The hand closes over the back of the handle (its +Y side), fingers across it, palm towards the cups.
 const hold=handBasis([0,0,-1],[0,-1,0]);
 return {root,sockets:{grip:[0,HANDSET.grip,0],over:[0,.19,0],ear:[cup,0,0],mouth:[-cup,0,0]},
  palmOrientations:{grip:hold,over:hold},gripCurl:{grip:[1.2,1.3],over:[.4,.5]},elbowHints:{grip:[-.4,.9,-.3],over:[-.4,.9,-.3]},
  ports:{port:{p:[-cup-.026,.03,0],dir:[-1,-.4,0],size:[.005,.005]}}};
}

/**
 * Desktop workstation case of the early 1990s (a Sun SPARCstation 1 "pizza box"): a flat beige box, its
 * front face cut from a public-domain photo. The monitor stands on it (socket `top`).
 */
export function createWorkstation(){
 const root=new THREE.Group(),W=.41,H=.075,D=.41;
 deviceBox(W,H,D,{pz:'sparc-box-front'},{parent:root,y:H/2,fill:plastic('#d6d3ca')});
 // Power light.
 block(.008,.004,.002,flat('#40ff60',{emissive:'#40ff60',emissiveIntensity:2}),{parent:root,x:.16,y:H*.55,z:D/2+.001,shadow:false});
 return {root,sockets:{top:[0,H,0],base:[0,0,0]},ports:{port:{p:[.12,.04,-D/2],dir:[0,0,-1],size:[.012,.006]}}};
}

/**
 * A spray of liquid (a spit take), thrown forward (+Z) from the origin. What reads as liquid rather than
 * pellets: a fan of many fine droplets and a few heavier blobs, each drawn as a streak stretched along its
 * velocity; air drag that stops the fine ones fast while the heavy ones carry on and fall; a mist cloud that
 * swells and fades; two or three choking pulses, the first the strongest; and drops that land on a support
 * (the desk, the floor) leave flat splats that stay. `state.at` is the story time of the burst; everything
 * is a pure function of story time, so seeking shows the same spray.
 * Options: `color` (the liquid), `count` (droplets), `speed` (m/s of the first pulse), `life` (seconds a
 * droplet flies at most), `pulses` (spit strengths), `stain` (seconds a splat stays, Infinity = for good).
 */
export function createSpray({color='#7a4c2a',count=240,speed=1.8,life=.9,pulses=[1,.55,.3],stain=Infinity}={}){
 const root=new THREE.Group();
 // Wet and glossy: a little self-light keeps the drops readable against a dark background, as a highlight would.
 const liquid=new THREE.MeshStandardMaterial({color,emissive:new THREE.Color(color).multiplyScalar(.35),roughness:.08,metalness:0,transparent:true,opacity:.72,depthWrite:false});
 // A wet stain is darker than the liquid in flight and glossy.
 const stainMat=new THREE.MeshStandardMaterial({color:new THREE.Color(color).multiplyScalar(.32),roughness:.45,transparent:true,opacity:.8,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const blobs=Math.max(3,Math.round(count/40)),total=count+blobs;
 const drops=[...Array(total)].map((_,i)=>{
  const heavy=i>=count,p=heavy?0:Math.min(pulses.length-1,Math.floor(hash(i*4.7)**1.6*pulses.length));
  const k=pulses[p]??1,h=hash(i*3.1);
  // Mostly fine spray, the blobs are the mouthful. Sizes are read at shot distance: a true 1 mm drop is
  // under a pixel in a 1080-wide frame a metre away, so the fine spray starts at a few millimetres.
  const r=heavy?.0055+h*.003:.0012+h**3*.0042;
  // A flat fan: wide sideways, narrow up and down, slightly downward.
  const a=(hash(i*1.7)-.5)*(heavy?.6:1.4),b=(hash(i*2.3)-.6)*(heavy?.35:.8);
  const v=speed*k*(heavy?.55+h*.25:.5+hash(i*5.9)*.8);
  return {r,drag:heavy?.6:2.5+.004/r,v:new THREE.Vector3(Math.sin(a)*v,Math.sin(b)*v,Math.cos(a)*Math.cos(b)*v),
   delay:p*.15+hash(i*7.3)*.05,o:new THREE.Vector3((hash(i*8.1)-.5)*.02,(hash(i*9.3)-.5)*.008,0)};
 });
 // One elongated drop, its long axis along +Z, scaled per instance.
 const dropGeo=new THREE.IcosahedronGeometry(1,1);
 const flying=new THREE.InstancedMesh(dropGeo,liquid,total);flying.frustumCulled=false;flying.castShadow=false;root.add(flying);
 const splatGeo=new THREE.CircleGeometry(1,14).rotateX(-Math.PI/2);
 const splats=new THREE.InstancedMesh(splatGeo,stainMat,total);splats.frustumCulled=false;root.add(splats);
 // The mist: soft puffs in front of the mouth that swell and thin out.
 const mistMat=()=>new THREE.SpriteMaterial({map:coronaTexture(),color:new THREE.Color(color).lerp(new THREE.Color('#d8c4ae'),.45),transparent:true,depthWrite:false,opacity:0});
 const mist=[...Array(6)].map((_,i)=>{const s=new THREE.Sprite(mistMat());root.add(s);
  return {s,p:Math.min(pulses.length-1,i%pulses.length),dir:new THREE.Vector3((hash(i*3.7)-.5)*.5,(hash(i*5.1)-.6)*.25,1).normalize(),speed:.5+hash(i*6.3)*.4};});
 const g=new THREE.Vector3(0,-9.8,0),down=new THREE.Vector3(),q=new THREE.Quaternion(),inv=new THREE.Matrix4();
 const pos=new THREE.Vector3(),vel=new THREE.Vector3(),w=new THREE.Vector3(),m=new THREE.Matrix4(),rot=new THREE.Quaternion(),scl=new THREE.Vector3(),Z=new THREE.Vector3(0,0,1);
 const HIDE=new THREE.Matrix4().makeScale(0,0,0);
 // Drag on the throw, plain gravity on the fall (the drops are small and slow; this is enough to read).
 const at=(d,dt,out)=>{const e=Math.exp(-d.drag*dt);return out.copy(d.o).addScaledVector(d.v,(1-e)/d.drag).addScaledVector(down,.5*dt*dt);};
 const velAt=(d,dt,out)=>out.copy(d.v).multiplyScalar(Math.exp(-d.drag*dt)).addScaledVector(down,dt);
 return {root,sockets:{center:[0,0,0]},update(state,t=0){
  const dt0=t-(state.at??-99);
  root.updateMatrixWorld(true);root.getWorldQuaternion(q);inv.copy(root.matrixWorld).invert();
  // Gravity is in world space; the throw in the prop's own frame.
  down.copy(g).applyQuaternion(q.clone().invert());
  const origin=root.localToWorld(new THREE.Vector3());
  const ground=(x,z)=>state.ground?state.ground(x,z,origin.y):-Infinity;
  drops.forEach((d,i)=>{
   const dt=dt0-d.delay;
   if(!(dt>0)){flying.setMatrixAt(i,HIDE);splats.setMatrixAt(i,HIDE);return;}
   // Landed? Find when the drop first goes below the support under it.
   let land=null;
   const below=s=>{root.localToWorld(at(d,s,w));return w.y<=ground(w.x,w.z)+.001;};
   if(below(Math.min(dt,life))){let lo=0,hi=Math.min(dt,life);for(let n=0;n<14;n++){const mid=(lo+hi)/2;if(below(mid))hi=mid;else lo=mid;}land=hi;}
   if(land!==null){
    flying.setMatrixAt(i,HIDE);
    if(dt-land>stain){splats.setMatrixAt(i,HIDE);return;}
    root.localToWorld(at(d,land,w));w.y=ground(w.x,w.z)+.0006;
    // A splat spreads to a few times the drop's size, a little more for a fast drop, stretched along its run.
    velAt(d,land,vel);const spread=d.r*(1.5+Math.min(.8,vel.length()*.25))*Math.min(1,(dt-land)/.06+.3);
    m.compose(w,new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),hash(i*2.9)*Math.PI),scl.set(spread*1.25,1,spread));
    splats.setMatrixAt(i,m.premultiply(inv));return;
   }
   splats.setMatrixAt(i,HIDE);
   if(dt>=life){flying.setMatrixAt(i,HIDE);return;}
   at(d,dt,pos);velAt(d,dt,vel);
   // A streak: long along the velocity, longer the faster it goes; thins out at the end of its life.
   const sp=vel.length(),fade=1-Math.max(0,(dt-life*.75)/(life*.25));
   rot.setFromUnitVectors(Z,vel.clone().normalize());
   flying.setMatrixAt(i,m.compose(pos,rot,scl.set(d.r*fade,d.r*fade,d.r*(1+Math.min(1.6,sp*.6))*fade)));
  });
  flying.instanceMatrix.needsUpdate=true;splats.instanceMatrix.needsUpdate=true;
  for(const c of mist){
   const dt=dt0-c.p*.15,k=pulses[c.p]??1;
   if(!(dt>0)||dt>.9){c.s.visible=false;continue;}
   c.s.visible=true;const grow=1-Math.exp(-dt*6);
   c.s.position.copy(c.dir).multiplyScalar(c.speed*k*.35*grow);
   c.s.scale.setScalar((.04+.14*grow)*(.6+.4*k));
   c.s.material.opacity=.2*k*Math.min(1,dt/.04)*(1-dt/.9)**1.5;
  }
 }};
}
