import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { photoTexture, tileUV, tileBoxUV } from './look/photo.js';
import { createStatusScreen } from './office-props.js';

/**
 * Machine core: an octagonal column of plated steel that rises out of a pit, with a column of light
 * behind its ribs, glowing rings that drift up around it, dust in its light and mist in the pit.
 * Built in the 2000-era look of the engine: few polygons, flat-shaded facets, small palettized photo
 * textures with hard texels, and additive light geometry (beams, halos, coronas) instead of lighting tricks.
 *
 * Origin: floor level on the core axis. The shaft runs `depth` down into the pit and `height` up to the
 * ceiling; `reach` is the pit rim radius, where the four bridges end. A console with a status display
 * stands at `console` ([x, z] from the axis, facing +Z; null for none); its data port takes a cable.
 *
 * State: `power` 0..1 (how hard the core works: light, flow speed, haze), `alarm` 0..1 (red light,
 * flicker, shaking rings), `flash` 0..1 (a request arriving), and `screen`/`since` for the console
 * display as in createStatusScreen. Everything is a function of state and story time.
 */
export function createCore({radius=.62,height=9,depth=6,reach=1.95,window:[y0,y1]=[.55,4.6],rings=3,console:consoleAt=[0,2.3],label='CORE',down=['503','DOWN'],rate=33,tokensPerCent=0}={}){
 const root=new THREE.Group(),random=rng(29),glows=[],lights=[];
 const teal=new THREE.Color('#4fe3ff'),red=new THREE.Color('#ff3020'),color=new THREE.Color();
 const plate=(name,tint,extra={})=>new THREE.MeshStandardMaterial({map:photoTexture(name),color:tint,roughness:.75,metalness:.25,flatShading:true,...extra});
 const panels=plate('metal-panels','#b4bec8'),grime=plate('metal-grime','#a4acb4'),rivets=plate('metal-rivets','#c8d0d8'),deck=plate('diamond-plate','#b0b8c0');
 const add=(geometry,material,{x=0,y=0,z=0,ry=0,parent=root}={})=>{const m=new THREE.Mesh(geometry,material);m.position.set(x,y,z);m.rotation.y=ry;m.castShadow=false;m.receiveShadow=true;parent.add(m);return m;};
 // Octagonal prism with UVs at 2 m per texture repeat.
 const prism=(rt,rb,h,material,y,{open=false,tile=2}={})=>{const g=new THREE.CylinderGeometry(rt,rb,h,8,1,open);tileUV(g,8*2*Math.max(rt,rb)*Math.sin(Math.PI/8)/tile,h/tile);return add(g,material,{y:y+h/2});};
 const glow=(material)=>{material.transparent=true;material.depthWrite=false;material.blending=THREE.AdditiveBlending;material.toneMapped=false;glows.push(material);return material;};

 // Shaft in the pit, with dim light strips running down into the dark.
 prism(radius+.08,radius+.08,depth,grime,-depth);
 const strip=glow(new THREE.MeshBasicMaterial({color:teal.clone().multiplyScalar(.6)}));
 for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/8;add(new THREE.BoxGeometry(.04,depth-.4,.02),strip,{x:Math.sin(a)*(radius+.15),y:-depth/2-.2,z:Math.cos(a)*(radius+.15),ry:a});}
 // Collar at floor level and four bridges to the rim.
 prism(radius+.38,radius+.38,.5,panels,-.05);
 prism(radius+.1,radius+.38,.18,panels,.45);
 const span=reach-(radius+.3);
 for(let k=0;k<4;k++){
  const a=Math.PI/4+k*Math.PI/2,d=radius+.3+span/2,g=tileBoxUV(new THREE.BoxGeometry(.6,.22,span),.6,.22,span,1.2);
  add(g,deck,{x:Math.sin(a)*d,y:-.11,z:Math.cos(a)*d,ry:a});
 }

 // The window: ribs at the octagon corners, the light column behind them, a dark spine inside.
 const winH=y1-y0;
 for(let k=0;k<8;k++){const a=k*Math.PI/4;add(tileBoxUV(new THREE.BoxGeometry(.07,winH,.1),.07,winH,.1,1.5),rivets,{x:Math.sin(a)*radius,y:y0+winH/2,z:Math.cos(a)*radius,ry:a});}
 for(const f of [1/3,2/3]){const ring=add(new THREE.TorusGeometry(radius+.03,.045,4,8),rivets,{y:y0+winH*f});ring.rotation.x=Math.PI/2;}
 prism(.17,.17,winH,plate('metal-panels','#39424c'),y0);
 const flows=[0,1].map(seed=>{
  const tex=streaks(seed),m=glow(new THREE.MeshBasicMaterial({map:tex.texture,color:teal,side:THREE.DoubleSide}));
  const g=new THREE.CylinderGeometry(radius*(seed?.8:.62),radius*(seed?.8:.62),winH,8,1,true);tileUV(g,seed?2:1,winH/(seed?1.4:2.2));
  add(g,m,{y:y0+winH/2});return {tex:tex.texture,m,speed:seed?.55:.3};
 });
 const shell=new THREE.MeshStandardMaterial({color:'#9fdcff',transparent:true,opacity:.1,roughness:.1,metalness:.6,depthWrite:false,flatShading:true});
 prism(radius-.02,radius-.02,winH,shell,y0,{open:true});
 // Haze around the column: one soft vertical beam that turns about the axis to face the camera, so it never
 // shows its edge.
 const beamM=glow(new THREE.MeshBasicMaterial({map:beam().texture,color:teal,side:THREE.DoubleSide,opacity:.2}));
 const haze=add(new THREE.PlaneGeometry(radius*5,winH+1.2),beamM,{y:y0+winH/2});haze.renderOrder=3;
 const _c=new THREE.Vector3(),_h=new THREE.Vector3();
 haze.onBeforeRender=(_r,_s,camera)=>{haze.getWorldPosition(_h);camera.getWorldPosition(_c);const p=haze.parent.rotation.y;haze.rotation.y=Math.atan2(_c.x-_h.x,_c.z-_h.z)-p;haze.updateMatrixWorld();};

 // Caps, upper shaft and the flange under the ceiling, with corona lamps and cables to the walls.
 prism(radius+.22,radius+.22,.35,panels,y1);
 prism(radius+.05,radius+.05,height-1-(y1+.35),grime,y1+.35);
 prism(radius+.6,radius+.6,.4,panels,height-1);
 prism(radius+.9,radius+.9,.6,rivets,height-.6);
 const corona=coronaTexture().texture;
 const lampM=glow(new THREE.SpriteMaterial({map:corona,color:teal}));
 for(let k=0;k<4;k++){const a=k*Math.PI/2+Math.PI/8,s=new THREE.Sprite(lampM);s.position.set(Math.sin(a)*(radius+.62),height-.8,Math.cos(a)*(radius+.62));s.scale.setScalar(.7);root.add(s);}
 const rubber=plate('metal-grime','#2b2f34');
 for(const [x,z] of [[-5.4,0],[5.4,0],[-3.6,-3.2],[3.6,-3.2],[0,-3.3],[-2.4,2.2],[2.4,2.2]]){
  const a=Math.atan2(x,z),from=new THREE.Vector3(Math.sin(a)*(radius+.05),height-1.6-random()*.8,Math.cos(a)*(radius+.05)),to=new THREE.Vector3(x,height-.2,z);
  const mid=from.clone().lerp(to,.5);mid.y-=1.4+random()*.9;
  add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(from,mid,to),12,.07+random()*.04,6),rubber);
 }

 // Rings drifting up the window, each with a flat halo.
 const ringM=glow(new THREE.MeshBasicMaterial({color:teal})),haloM=glow(new THREE.MeshBasicMaterial({map:haloTexture(radius+.12,radius+.8).texture,color:teal,side:THREE.DoubleSide,opacity:.55}));
 const ringList=[];
 for(let i=0;i<rings;i++){
  const g=new THREE.Group();root.add(g);
  const torus=new THREE.Mesh(new THREE.TorusGeometry(radius+.2,.05,4,8),ringM);torus.rotation.x=Math.PI/2;g.add(torus);
  const halo=new THREE.Mesh(new THREE.RingGeometry(radius+.12,radius+.8,8,1),haloM);halo.rotation.x=-Math.PI/2;halo.renderOrder=4;g.add(halo);
  ringList.push(g);
 }

 // Dust in the light, mist in the pit.
 const DUST=180,dust=[...Array(DUST)].map(()=>({a:random()*Math.PI*2,r:radius+.25+random()*1.8,v:.04+random()*.1,s:random(),w:(random()-.5)*.3}));
 const dustGeo=new THREE.BufferGeometry();dustGeo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(DUST*3),3));
 const dustM=glow(new THREE.PointsMaterial({map:corona,color:teal,size:.05,sizeAttenuation:true,opacity:.7}));
 const motes=new THREE.Points(dustGeo,dustM);motes.frustumCulled=false;root.add(motes);
 const mistM=glow(new THREE.MeshBasicMaterial({map:mist().texture,color:teal.clone().multiplyScalar(.5),side:THREE.DoubleSide}));
 const mists=[-.7,-2,-3.6].map((y,i)=>{const m=add(new THREE.PlaneGeometry(reach*2.3,reach*2.3),mistM,{y});m.rotation.x=-Math.PI/2;m.renderOrder=2;return {m,dir:i%2?-1:1,speed:.04+i*.02};});

 // Light: one inside the window, one down the pit.
 const inner=new THREE.PointLight(teal,20,14,1.3);inner.position.set(0,y0+winH*.55,0);root.add(inner);
 const pit=new THREE.PointLight(teal,8,8,1.5);pit.position.set(0,-2.5,0);root.add(pit);
 lights.push(inner,pit);

 // Console with the status display, facing +Z.
 let status=null,ports={},sockets={top:[0,height,0]},consoleLeds=[];
 if(consoleAt){
  const [cx,cz]=consoleAt,c=new THREE.Group();c.position.set(cx,0,cz);root.add(c);
  add(tileBoxUV(new THREE.BoxGeometry(.7,.95,.42),.7,.95,.42,1),panels,{y:.475,parent:c});
  add(tileBoxUV(new THREE.BoxGeometry(.8,.08,.5),.8,.08,.5,1),rivets,{y:.99,parent:c});
  const head=new THREE.Group();head.position.set(0,1.3,.02);head.rotation.x=-.22;c.add(head);
  add(tileBoxUV(new THREE.BoxGeometry(.78,.6,.14),.78,.6,.14,1),panels,{parent:head});
  status=createStatusScreen({width:.64,label,down,rate,tokensPerCent});status.mesh.position.set(0,0,.071);head.add(status.mesh);
  const amber=glow(new THREE.SpriteMaterial({map:corona,color:'#ffb340'})),green=glow(new THREE.SpriteMaterial({map:corona,color:'#39ff7a'}));
  for(let k=0;k<4;k++){const s=new THREE.Sprite(k%2?amber:green);s.position.set(-.27+k*.18,.88,.215);s.scale.setScalar(.09);c.add(s);consoleLeds.push(s);}
  const lamp=new THREE.PointLight('#ffb070',2,2.5,1.6);lamp.position.set(0,1.1,.6);c.add(lamp);
  const screenWorld=new THREE.Vector3(0,0,.071).applyEuler(head.rotation).add(head.position).add(c.position);
  sockets.display=screenWorld.toArray();
  ports={port:{p:[cx,.08,cz+.212],dir:[0,0,1],size:[.014,.007]}};
 }

 return {root,skipCheck:true,sockets,ports,screen:status?.screen,sounds:{screen:{down:{sound:'error-buzzer',gain:.45}}},
  update(state,t=0){
   const power=state.power??.35,alarm=state.alarm??0,flash=state.flash??0;
   // Alarm flicker: the light drops out in short, irregular steps.
   const step=Math.floor(t*14),flick=1-alarm*.65*(hash(step)>.55?1:0);
   const level=(.25+power*.75+flash*.8)*flick;
   color.copy(teal).lerp(red,alarm);
   for(const m of glows)if(m!==dustM&&!consoleLeds.some(s=>s.material===m))m.color.copy(color);
   strip.color.copy(color).multiplyScalar(.5*level);
   ringM.color.copy(color).multiplyScalar(1.4*level);
   haloM.opacity=.35*level;beamM.opacity=.32*level;lampM.color.copy(color).multiplyScalar(level);
   mistM.color.copy(color).multiplyScalar(.45*level);
   for(const f of flows){f.m.color.copy(color).multiplyScalar(1.5*level);f.tex.offset.y=-t*f.speed*(.4+power*1.6);}
   for(let i=0;i<ringList.length;i++){
    const u=(i/ringList.length+t*.07)%1;
    ringList[i].position.y=y0+.15+(winH-.3)*u+alarm*.035*Math.sin(t*53+i*2.1);
    ringList[i].rotation.z=alarm*.04*Math.sin(t*37+i);
   }
   inner.color.copy(color);pit.color.copy(color);
   inner.intensity=(6+30*power+40*flash)*flick;pit.intensity=(3+8*power)*flick;
   const pos=dustGeo.attributes.position;
   for(let i=0;i<DUST;i++){const d=dust[i],y=-3+((d.s+t*d.v*(.6+power))%1)*(y1+3.5),a=d.a+t*d.w;pos.setXYZ(i,Math.sin(a)*d.r,y,Math.cos(a)*d.r);}
   pos.needsUpdate=true;dustM.color.copy(color).multiplyScalar(.5+.5*level);
   for(const {m,dir,speed} of mists)m.rotation.z=dir*t*speed;
   if(status){status.update(state,t);consoleLeds.forEach((s,k)=>{s.visible=hash(Math.floor(t*(3+k))+k*7)>.35;});}
  }};
}

function hash(n){const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s);}

// Small procedural light textures. They hold soft light shapes, not surface detail.
function streaks(seed){
 return canvasTexture(32,64,(ctx,_,w,h)=>{
  const r=rng(41+seed);ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  for(let x=0;x<w;x++){const v=.25+r()*.6;ctx.fillStyle=`rgba(255,255,255,${v})`;ctx.fillRect(x,0,1,h);}
  for(let k=0;k<5;k++){const y=r()*h,g=ctx.createLinearGradient(0,y-6,0,y+6);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.9)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,y-6,w,12);}
 },{pixel:2,levels:8});
}
function beam(){
 const t=canvasTexture(64,64,(ctx,_,w,h)=>{
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){const v=Math.min(1,Math.min(y,h-1-y)/(h*.18));const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,`rgba(255,255,255,${v})`);g.addColorStop(1,'rgba(0,0,0,1)');ctx.fillStyle=g;ctx.fillRect(0,y,w,1);}
 });t.set(1);return t;
}
function haloTexture(inner,outer){
 const t=canvasTexture(64,64,(ctx,_,w,h)=>{
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  const k=inner/outer,g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0,'#000');g.addColorStop(k,'#000');g.addColorStop(Math.min(1,k+.06),'#fff');g.addColorStop(1,'#000');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });t.set(1);return t;
}
function coronaTexture(){
 const t=canvasTexture(32,32,(ctx,_,w,h)=>{
  const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.6)');g.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });t.set(1);return t;
}
function mist(){
 const t=canvasTexture(64,64,(ctx,_,w,h)=>{
  const r=rng(77);ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  for(let k=0;k<26;k++){const x=w/2+(r()-.5)*w*.7,y=h/2+(r()-.5)*h*.7,s=6+r()*14,g=ctx.createRadialGradient(x,y,0,x,y,s);g.addColorStop(0,`rgba(255,255,255,${.12+r()*.18})`);g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-s,y-s,s*2,s*2);}
  // Fade to nothing at the edges, so the square never shows.
  const e=ctx.createRadialGradient(w/2,h/2,w*.2,w/2,h/2,w/2);e.addColorStop(0,'rgba(0,0,0,0)');e.addColorStop(1,'rgba(0,0,0,1)');ctx.fillStyle=e;ctx.fillRect(0,0,w,h);
 },{pixel:2});t.set(1);return t;
}
