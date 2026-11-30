import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { photoMat, flat, block, prism, panel } from './look/blocks.js';
import { photoTexture } from './look/photo.js';

/**
 * Cars of the early 2000s, built the way games of that time built them: a side profile extruded across
 * the width, tapered in plan at the bumpers, a greenhouse with tumblehome on top, wheel arches cut out,
 * and every face a planar projection of photos of the real car (scripts/vehicle-textures.py). The side
 * texture's alpha is a paint mask, so one set of photos serves every body colour.
 *
 * A model is data (MODELS): profile and plan in metres, measured on the rectified side photo, so the
 * geometry and its texture agree. Front faces +X, the car stands on y = 0, centred on its wheel base.
 */
const PI=Math.PI;

export const MODELS={
 // Toyota Camry 2002-2004 (XV30, US market): 4.8 m long, 1.8 m wide, 2.72 m wheel base.
 camry:{
  textures:'camry',
  // Region the side texture covers: x0, x1, y0, y1 (metres).
  side:[-2.36,2.36,.18,1.56],
  halfWidth:.895,
  axles:[1.36,-1.36],track:1.545,tyre:{r:.325,w:.205},arch:.43,
  // Lower body outline, clockwise from the rear bumper's bottom edge; the arches are cut in where the bottom line passes a wheel.
  body:[[-2.29,.47],[-2.33,.74],[-2.29,1.04],[-2.17,1.19],[-1.45,1.235],[-1.15,1.17],[.9,1.15],[1.83,1.2],[2.4,.98],[2.45,.93],[2.49,.74],[2.47,.46],[2.4,.23],[1.92,.22],
   'arch:0',[.62,.25],[-.62,.25],'arch:1',[-1.9,.38],[-2.08,.43]],
  // Greenhouse outline (side windows, windscreen, roof, rear window), its base sunk into the body.
  cabin:[[-1.5,1.12],[-1.45,1.235],[-.93,1.5],[-.3,1.535],[.47,1.495],[1.83,1.2],[1.86,1.12]],
  cabinWidth:[.85,.62],
  // Roof between the windscreen's top edge and the rear window's top edge (x).
  roof:[.47,-.93],
  // Plan taper: half-width factor along x at the nose and the tail.
  plan:[[-2.34,.84],[-2.22,.93],[-1.95,1],[1.9,1],[2.25,.94],[2.5,.78]],
  // Front texture covers y from the bumper's bottom to the bonnet edge.
  front:[.22,.98],
  plates:{front:[2.5,.47],rear:[-2.335,.86]},
  lamps:{rear:{y:[.88,1.12],z:[.38,.86]}},
 },
 // Honda Civic 2001-2003 sedan: 4.45 m long, 1.7 m wide, 2.62 m wheel base.
 civic:{
  textures:'civic',side:[-2.28,2.28,.16,1.58],halfWidth:.85,
  axles:[1.31,-1.31],track:1.48,tyre:{r:.3075,w:.185},arch:.4,
  body:[[-2.2,.38],[-2.25,.65],[-2.22,.92],[-2.12,1.03],[-1.55,1.05],[-1.3,1.0],[.8,.98],[1.6,1.05],[2.12,.9],[2.18,.86],[2.25,.66],[2.24,.42],[2.17,.2],[1.75,.2],
   'arch:0',[.55,.24],[-.55,.24],'arch:1',[-1.8,.3],[-2.05,.34]],
  cabin:[[-1.6,.95],[-1.55,1.05],[-.95,1.49],[-.3,1.53],[.4,1.47],[1.6,1.05],[1.63,.95]],
  cabinWidth:[.81,.6],roof:[.4,-.95],
  plan:[[-2.26,.84],[-2.15,.93],[-1.9,1],[1.75,1],[2.1,.94],[2.27,.78]],
  front:[.2,.9],plates:{front:[2.26,.45],rear:[-2.255,.86]},lamps:{rear:{y:[.82,1.0],z:[.42,.82]}},
 },
 // Honda Accord 2003-2004 sedan: 4.81 m long, 1.81 m wide, 2.74 m wheel base.
 accord:{
  textures:'accord',side:[-2.36,2.5,.16,1.58],halfWidth:.905,
  axles:[1.37,-1.37],track:1.55,tyre:{r:.325,w:.205},arch:.42,
  body:[[-2.25,.4],[-2.32,.7],[-2.28,.95],[-2.18,1.06],[-1.55,1.09],[-1.3,1.03],[.9,1.0],[1.78,1.08],[2.38,.92],[2.43,.88],[2.48,.68],[2.46,.42],[2.4,.22],[1.85,.2],
   'arch:0',[.6,.24],[-.6,.24],'arch:1',[-1.85,.34],[-2.05,.38]],
  cabin:[[-1.6,1.0],[-1.55,1.09],[-.95,1.48],[-.25,1.52],[.48,1.48],[1.78,1.08],[1.82,1.0]],
  cabinWidth:[.86,.63],roof:[.48,-.95],
  plan:[[-2.33,.84],[-2.2,.93],[-1.95,1],[1.9,1],[2.25,.94],[2.49,.78]],
  front:[.22,.92],plates:{front:[2.49,.45],rear:[-2.325,.85]},lamps:{rear:{y:[.78,1.04],z:[.45,.86]}},
 },
 // Ford Crown Victoria 2003-2007: 5.39 m long, 1.98 m wide, 2.92 m wheel base.
 crownvic:{
  textures:'crownvic',side:[-2.7,2.8,.16,1.58],halfWidth:.99,
  axles:[1.46,-1.46],track:1.62,tyre:{r:.3465,w:.225},arch:.46,
  body:[[-2.6,.3],[-2.66,.6],[-2.64,.95],[-2.55,1.03],[-1.55,1.06],[-1.3,1.04],[.8,1.03],[1.8,1.1],[2.68,.93],[2.73,.88],[2.78,.62],[2.76,.4],[2.7,.25],[1.95,.25],
   'arch:0',[.95,.28],[-.95,.28],'arch:1',[-1.95,.3],[-2.3,.3]],
  cabin:[[-1.6,1.0],[-1.55,1.06],[-1.0,1.48],[-.35,1.54],[.5,1.51],[1.8,1.1],[1.85,1.0]],
  cabinWidth:[.93,.7],roof:[.5,-1.0],
  plan:[[-2.67,.86],[-2.55,.94],[-2.3,1],[2.3,1],[2.6,.95],[2.79,.82]],
  front:[.25,.93],plates:{front:[2.79,.45],rear:[-2.67,.8]},lamps:{rear:{y:[.78,.98],z:[.5,.95]}},
 },
};

/** Material with a photo texture whose alpha marks paint: paint texels are tinted with `paint`, the rest show as photographed. */
const paintCache=new Map();
function paintMat(name,paint,{rough=.6,metal=0,flat=true}={}){
 const key=[name,paint,rough,metal,flat].join('|');
 if(paintCache.has(key))return paintCache.get(key);
 const m=new THREE.MeshStandardMaterial({map:photoTexture(name),roughness:rough,metalness:metal,flatShading:flat});
 const tint=new THREE.Color(paint);
 m.onBeforeCompile=shader=>{
  shader.uniforms.paint={value:tint};
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 paint;')
   .replace('#include <map_fragment>',`vec4 texel=texture2D(map,vMapUv);diffuseColor.rgb*=mix(texel.rgb,texel.rgb*paint,texel.a);`);
 };
 m.customProgramCacheKey=()=>'car-paint';
 paintCache.set(key,m);return m;
}

const clamp01=v=>Math.min(.995,Math.max(.005,v));
const lerpTable=(table,x)=>{
 if(x<=table[0][0])return table[0][1];
 for(let i=1;i<table.length;i++)if(x<=table[i][0]){const [a,fa]=table[i-1],[b,fb]=table[i];return fa+(fb-fa)*(x-a)/(b-a);}
 return table[table.length-1][1];
};

/** Outline points with each 'arch:i' marker replaced by a half octagon-ish arc over axle i. */
function outline(model){
 const pts=[];
 for(const p of model.body){
  if(typeof p!=='string'){pts.push(p);continue;}
  const x=model.axles[+p.split(':')[1]],r=model.arch,y=model.tyre.r-.03,n=7;
  for(let i=0;i<=n;i++){const a=i/n*PI;pts.push([x+Math.cos(a)*r,Math.max(.2,y+Math.sin(a)*r)]);}
 }
 return pts;
}

/** Extrude an outline (x, y) across z in [-w, w]; returns a non-indexed geometry. */
function extrude(points,w){
 const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x,y)));
 const g=new THREE.ExtrudeGeometry(shape,{depth:2*w,bevelEnabled:false,curveSegments:1});
 g.translate(0,0,-w);
 if(!g.index)return g;const flat=g.toNonIndexed();flat.groups=g.groups.map(gr=>({...gr}));return flat;
}

/**
 * Split a geometry's triangles into material groups by `classify(normal, centre)`, which returns
 * [group, u, v] functions for UVs per vertex. Returns the geometry with groups and fresh UVs.
 */
function assign(g,classify,count){
 const pos=g.attributes.position,n=pos.count/3,a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
 // ExtrudeGeometry puts the two caps (here the body sides) in group 0 and the walls in group 1.
 const cap=new Uint8Array(n);for(const gr of g.groups)if(gr.materialIndex===0)for(let t=gr.start/3;t<(gr.start+gr.count)/3;t++)cap[t]=1;
 const buckets=Array.from({length:count},()=>[]);
 for(let t=0;t<n;t++){
  a.fromBufferAttribute(pos,t*3);b.fromBufferAttribute(pos,t*3+1);c.fromBufferAttribute(pos,t*3+2);
  const normal=new THREE.Vector3().subVectors(c,b).cross(new THREE.Vector3().subVectors(a,b)).normalize();
  const [group,uv]=classify(normal,[a.clone(),b.clone(),c.clone()],cap[t]===1);
  buckets[group].push([[a.clone(),b.clone(),c.clone()],uv]);
 }
 const P=[],U=[],N=[],out=new THREE.BufferGeometry();let start=0;
 const e1=new THREE.Vector3(),e2=new THREE.Vector3();
 buckets.forEach((list,i)=>{
  for(const [tri,uv] of list){
   const n=e1.subVectors(tri[2],tri[1]).cross(e2.subVectors(tri[0],tri[1])).normalize();
   // Side faces keep a square-on normal: the taper bends their long triangles, the light should not show it.
   const side=i===0,nz=Math.sign(tri[0].z+tri[1].z+tri[2].z)||1;
   for(const v of tri){P.push(v.x,v.y,v.z);U.push(...uv(v));if(side)N.push(0,0,nz);else N.push(n.x,n.y,n.z);}
  }
  if(list.length)out.addGroup(start,list.length*3,i);start+=list.length*3;
 });
 out.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 out.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 out.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return out;
}

/** Plate text canvas: a California plate of the 2010s (white, red script state name, blue characters). */
function plateTexture(text){
 const t=canvasTexture(256,128,(ctx,_,w,h)=>{
  ctx.fillStyle='#f3f1ea';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#8c8f96';ctx.lineWidth=6;ctx.strokeRect(3,3,w-6,h-6);
  ctx.fillStyle='#b3242a';ctx.font='italic bold 26px Georgia, serif';ctx.textAlign='center';ctx.fillText('California',w/2,34);
  ctx.fillStyle='#1c2a6b';ctx.font='bold 72px "Arial Narrow", Arial, sans-serif';ctx.fillText(text,w/2,108);
 },{pixel:2});
 t.set(text);return t.texture;
}

/** Removable California plate, facing +Z with an unprinted metal back. */
export function createLicensePlate({text='NULL'}={}){
 const root=new THREE.Group(),face=new THREE.Group();root.add(face);
 const metal=photoMat('metal-panels',{color:'#b8b9b6',rough:.53,metal:.34});
 block(.305,.152,.003,metal,{parent:face,tile:.21});
 const print=panel(.303,.150,new THREE.MeshStandardMaterial({map:plateTexture(text),roughness:.6}),{parent:face,z:.0017});
 for(const x of [-.11,.11])prism(.005,.005,.003,metal,{parent:face,x,y:.055,z:.0027,rx:PI/2,sides:7});
 return {root,skipCheck:true,sockets:{grip:[-.141,-.017,.042],center:[0,0,0]},update(state){face.rotation.z=state.tilt??0;print.visible=state.print!==0;}};
}

/**
 * A car of `model` in `color`. Options: `plate` (text of both plates, null for none: an empty plate
 * holder), `sounds` (the prop's sound description; default a sedan passing). State: `distance` (metres driven; turns the wheels). Sockets: `plateFront`,
 * `plateRear`, `roof`, `hood` (centre of the bonnet), `hoodL`, `hoodR` (its left and right edge).
 */
export function createCar({model='camry',color='#e8e6df',plate=null,frontPlate=true,sounds={pass:'sedan-pass'}}={}){
 const M=MODELS[model],root=new THREE.Group(),T=M.textures,[x0,x1,y0,y1]=M.side;
 const paint=paintMat(`${T}-side`,color,{flat:false}),front=paintMat(`${T}-front`,color),top=photoMat(`${T}-paint`,{color,rough:.75});
 const glass=photoMat(`${T}-glass`,{color:'#7d8790',rough:.2,metal:.2}),dark=flat('#141416',{rough:.9}),rubber=photoMat('plastic',{color:'#2a2a2c',rough:.85});
 const W=M.halfWidth,[f0,f1]=M.front;
 const sideUV=v=>[(v.x-x0)/(x1-x0),(v.y-y0)/(y1-y0)];
 const taper=g=>{const pos=g.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)*lerpTable(M.plan,pos.getX(i)));};

 // Lower body.
 const lower=extrude(outline(M),W);taper(lower);
 const xFront=Math.max(...M.body.filter(p=>typeof p!=='string').map(p=>p[0]));
 const frontHalf=W*lerpTable(M.plan,xFront-.05);
 const body=assign(lower,(n,_,isCap)=>{
  if(isCap)return [0,sideUV];                                              // sides
  if(n.x>.45&&n.y<.75)return [1,v=>[clamp01(.5-v.z/(2*frontHalf)),(v.y-f0)/(f1-f0)]]; // nose
  if(n.y>.5)return [2,v=>[v.x/1.2,v.z/1.2]];                              // bonnet, boot lid
  if(n.x<-.45)return [3,v=>[v.z,v.y]];                                     // tail
  return [4,v=>[0,0]];                                                     // underside, arch linings
 },5);
 const bodyMesh=new THREE.Mesh(body,[paint,front,top,top,dark]);bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;root.add(bodyMesh);

 // Greenhouse: tumblehome narrows it from the belt to the roof.
 const cabin=extrude(M.cabin,1),[wb,wr]=M.cabinWidth,yb=M.cabin[1][1],yr=Math.max(...M.cabin.map(p=>p[1]));
 {const pos=cabin.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i),k=Math.min(1,Math.max(0,(y-yb)/(yr-yb)));pos.setZ(i,pos.getZ(i)*(wb+(wr-wb)*k));}}
 const cab=assign(cabin,(n,c,isCap)=>{
  if(isCap)return [0,sideUV];
  const cx=(c[0].x+c[1].x+c[2].x)/3;
  if(cx>M.roof[0]&&n.x>0)return [2,v=>[.5-v.z/(2*wb),(v.y-yb)/(yr-yb)]];
  if(cx<M.roof[1]&&n.x<0)return [2,v=>[.5+v.z/(2*wb),(v.y-yb)/(yr-yb)]];
  return [1,v=>[v.x/1.2,v.z/1.2]];
 },3);
 const cabMesh=new THREE.Mesh(cab,[paint,top,glass]);cabMesh.castShadow=true;cabMesh.receiveShadow=true;root.add(cabMesh);

 // Arch linings: dark boxes inside each arch, so the cut does not show through the car.
 for(const x of M.axles)block(M.arch*2-.02,M.arch*.95,2*W-.36,dark,{parent:root,x,y:M.tyre.r+M.arch*.45,shadow:false});
 block(3.4,.04,2*W-.3,dark,{parent:root,y:.24,shadow:false});

 // Tail: lamp clusters as red blocks over the paint until a reference photo of the rear is in.
 const L=M.lamps.rear,xt=Math.min(...M.body.filter(p=>typeof p!=='string').map(p=>p[0]));
 const lamp=photoMat('plastic',{color:'#a31c1c',rough:.25,emissive:'#3a0000',emissiveIntensity:.6});
 for(const s of [-1,1])block(.05,L.y[1]-L.y[0],L.z[1]-L.z[0],lamp,{parent:root,x:xt+.03,y:(L.y[0]+L.y[1])/2,z:s*(L.z[0]+L.z[1])/2*lerpTable(M.plan,xt),shadow:false});

 // Wheels: tyre tread in rubber, both faces the wheel photo.
 const wheels=[],{r,w}=M.tyre,wheelFace=photoMat(`${T}-wheel`,{rough:.6});
 for(const x of M.axles)for(const s of [-1,1]){
  const g=new THREE.CylinderGeometry(r,r,w,14,1);g.rotateX(PI/2);
  const wheel=new THREE.Mesh(g,[rubber,wheelFace,wheelFace]);wheel.castShadow=true;
  wheel.position.set(x,r,s*(M.track/2));if(s<0)wheel.rotation.y=PI;root.add(wheel);wheels.push(wheel);
 }

 // Plates: a holder on each end; with text, a California plate in it.
 const plateMat=plate?new THREE.MeshStandardMaterial({map:plateTexture(plate),roughness:.6,flatShading:true}):flat('#2b2c2e',{rough:.7});
 // Bonnet: its centre and both edges (where a hand rests from beside the car), at the outline's top.
 const rim=M.body.filter(p=>typeof p!=='string'),topAt=x=>{let y=0;for(let i=1;i<rim.length;i++){const [a,ya]=rim[i-1],[b,yb]=rim[i];if((x-a)*(x-b)<=0&&a!==b)y=Math.max(y,ya+(yb-ya)*(x-a)/(b-a));}return y;};
 const xh=M.axles[0]+.45,yh=topAt(xh),zh=W*lerpTable(M.plan,xh)*.82;
 const sockets={roof:[0,yr,0],hood:[xh,yh,0],hoodL:[xh,yh,zh],hoodR:[xh,yh,-zh]};
 for(const [end,[px,py]] of Object.entries(M.plates)){
  const dir=Math.sign(px);
  panel(.305,.152,end==='front'&&!frontPlate?flat('#2b2c2e',{rough:.7}):plateMat,{parent:root,x:px+dir*.006,y:py,ry:dir>0?PI/2:-PI/2});
  sockets[end==='front'?'plateFront':'plateRear']=[px+dir*.01,py,0];
 }
 sockets.wiper=[M.axles[0]-.23,yb+.24,.69];
 return {root,sounds,sockets,update(state){const d=state.distance??0;for(const wh of wheels)wh.rotation.z=(wh.rotation.y?1:-1)*d/r;}};
}
