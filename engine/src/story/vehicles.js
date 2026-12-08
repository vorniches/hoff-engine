import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { photoMat, flat, block, prism, panel, coronaSprite, coronaTexture, glow } from './look/blocks.js';
import { photoTexture } from './look/photo.js';

/**
 * Cars of the early 2000s, built the way games of that time built them: a side profile extruded across
 * the width, tapered in plan at the bumpers, a greenhouse with tumblehome on top, wheel arches cut out,
 * with continuous fascia strips wrapping the corners and photographic panels (scripts/vehicle-textures.py). The side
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
  side:[-2.36,2.52,.18,1.56],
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
  plates:{front:[2.5,.47],rear:[-2.335,.93]},
  // Rear texture covers y from the bumper's bottom to the boot lid's edge.
  rear:[.42,1.19],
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
  front:[.2,.9],plates:{front:[2.26,.45],rear:[-2.255,.76]},rear:[.34,1.04],lamps:{rear:{y:[.82,1.0],z:[.42,.82]}},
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
  front:[.25,.93],plates:{front:[2.79,.45],rear:[-2.67,.72]},rear:[.3,1.04],lamps:{rear:{y:[.78,.98],z:[.5,.95]}},
 },
 // USPS Grumman LLV (1987-1994): 4.4 m long, 1.8 m wide, 2.54 m wheel base, right-hand drive box van.
 // Isuzu NPR box truck (cab of 1995-2004): 7.8 m long, 2.3 m wide box, 4.17 m wheel base. The cab is
 // narrower than the box (plan), the windscreen starts at 1.86 m, a roll-up door closes the box.
 npr:{
  textures:'npr',side:[-4.45,3.35,.16,3.5],halfWidth:1.15,
  axles:[2.08,-2.08],track:1.75,tyre:{r:.386,w:.22},arch:.5,
  body:[[-4.35,.62],[-4.35,3.38],[-4.25,3.44],[1.2,3.44],[1.27,3.36],[1.3,2.26],[1.5,2.31],[2.62,2.33],[2.84,1.86],[3.12,1.0],[3.3,.78],[3.3,.47],[2.62,.45],
   'arch:0',[1.56,.5],[-1.56,.6],'arch:1',[-2.6,.62]],
  windscreen:1.86,bonnetSeam:2.95,tailSeam:-4.27,
  plan:[[-4.36,1],[1.24,1],[1.36,.76],[3.31,.73]],
  front:[.45,1.86],plates:{front:[3.31,.6],rear:[-4.36,.9]},lamps:{rear:{y:[.8,1.0],z:[.85,1.05]}},
  rollDoor:{w:2.0,h:2.5,y:2.05},
 },
 // Volvo 240 GL sedan (1986-1993 face): 4.79 m long, 1.71 m wide, 2.64 m wheel base, a box with a flat
 // bonnet, an upright windscreen and a square boot.
 volvo240:{
  textures:'volvo240',side:[-2.58,2.24,.2,1.46],halfWidth:.855,
  axles:[1.32,-1.32],track:1.42,tyre:{r:.3075,w:.185},arch:.41,
  body:[[-2.52,.3],[-2.58,.6],[-2.55,.97],[-2.45,1.0],[-1.78,1.0],[-1.65,.97],[.85,.95],[2.05,.84],[2.2,.8],[2.24,.56],[2.2,.3],[1.8,.26],
   'arch:0',[.85,.27],[-.85,.28],'arch:1',[-1.95,.3],[-2.3,.3]],
  cabin:[[-1.85,.92],[-1.78,1.0],[-1.3,1.41],[-.4,1.44],[-.02,1.42],[.85,.98],[.9,.92]],
  cabinWidth:[.8,.66],roof:[-.02,-1.3],
  plan:[[-2.58,.92],[-2.48,.98],[-2.3,1],[2.0,1],[2.16,.98],[2.24,.93]],
  front:[.28,.8],plates:{front:[2.24,.42],rear:[-2.585,.7]},rear:[.3,.98],lamps:{rear:{y:[.62,.9],z:[.42,.82]}},
 },
 // Toyota Land Cruiser 70 Troop Carrier (VDJ78R): 5.22 m long, 1.79 m wide, 1.94 m high, 2.98 m wheel
 // base, 7.50 R16 tyres. A tall box with a flat bonnet, a nearly upright windscreen and a flat roof; the
 // windscreen is in the body outline, like the vans.
 troopy:{
  textures:'troopy',side:[-2.82,2.5,.2,2.0],halfWidth:.895,
  axles:[1.49,-1.49],track:1.5,tyre:{r:.4,w:.235},arch:.5,
  body:[[-2.78,.5],[-2.78,1.9],[-2.72,1.95],[.98,1.95],[1.04,1.9],[1.2,1.48],[2.32,1.43],[2.42,1.38],[2.46,1.0],[2.49,.72],[2.47,.44],[2.02,.42],
   'arch:0',[.98,.47],[-.98,.47],'arch:1',[-2.3,.5]],
  windscreen:1.5,bonnetSeam:2.02,tailSeam:-2.7,
  plan:[[-2.79,1],[2.3,1],[2.5,.94]],
  front:[.44,1.43],plates:{front:[2.5,.68],rear:[-2.845,.8]},lamps:{rear:{y:[.85,1.2],z:[.7,.86]}},
  barnDoors:{w:1.5,h:1.3,y:1.22},
  rearDoor:true,
 },
 llv:{
  textures:'llv',side:[-2.15,2.72,.16,2.5],halfWidth:.9,
  axles:[1.27,-1.27],track:1.5,tyre:{r:.335,w:.2},arch:.44,
  body:[[-2.12,.45],[-2.12,2.36],[-2.04,2.44],[1.92,2.44],[2.32,1.56],[2.6,1.44],[2.68,1.25],[2.68,.42],[2.6,.3],[1.72,.3],
   'arch:0',[.83,.42],[-.83,.42],'arch:1',[-1.72,.45]],
  windscreen:1.5,bonnetSeam:2.32,tailSeam:-2.035,
  plan:[[-2.13,1],[2.3,1],[2.69,.9]],
  front:[.3,1.47],plates:{front:[2.69,.56],rear:[-2.13,.9]},lamps:{rear:{y:[1.0,1.25],z:[.62,.86]}},
 },
};

// Split the fender just ahead of the wheel opening. The fascia wraps around both
// corners from this seam; the headlight appears once on a continuous UV island.
function clipBody(profile,seam) {
 const clipped=[], intersections=[];
 for(let i=0;i<profile.length;i++){
  const a=profile[i],b=profile[(i+1)%profile.length];
  if(a[0]<=seam)clipped.push(a);
  if((a[0]<seam)!==(b[0]<seam)){
   const y=a[1]+(b[1]-a[1])*(seam-a[0])/(b[0]-a[0]);
   clipped.push([seam,y]);intersections.push(y);
  }
 }
 return {profile:clipped,seam,low:Math.min(...intersections),high:Math.max(...intersections)};
}

// Slice the rendered body and glass along their length. A single cabin box
// would fill the air above the sloping windscreen and the hood.
function vehicleContactBoxes(mesh){
 const g=mesh.geometry,positions=g.attributes.position;
 g.computeBoundingBox();
 const {min,max}=g.boundingBox,count=Math.ceil((max.x-min.x)/.16);
 const boxes=Array.from({length:count},()=>new THREE.Box3());
 const width=(max.x-min.x)/count;
 const station=x=>Math.min(count-1,Math.max(0,Math.floor((x-min.x)/width)));
 for(let i=0;i<positions.count;i+=3){
  const tri=[0,1,2].map(j=>new THREE.Vector3().fromBufferAttribute(positions,i+j));
  const xs=tri.map(v=>v.x);
  for(let n=station(Math.min(...xs));n<=station(Math.max(...xs));n++){
   const left=min.x+n*width,right=left+width,box=boxes[n];
   for(let j=0;j<3;j++){
    const a=tri[j],b=tri[(j+1)%3];
    if(a.x>=left&&a.x<=right)box.expandByPoint(a);
    for(const x of [left,right])if((a.x<x)!==(b.x<x))
     box.expandByPoint(a.clone().lerp(b,(x-a.x)/(b.x-a.x)));
   }
  }
 }
 mesh.userData.contactBoxes=boxes.filter(b=>!b.isEmpty());
}

function buildFascia(section,width,nose,bottom,top,front,paint,under,lamps=null){
 const {seam,low,high}=section;
 const groups=Array.from({length:4},()=>({positions:[],uvs:[]})),geometry=new THREE.BufferGeometry();
 function quad(a,b,c,d,material,uv){
  const {positions,uvs}=groups[material];
  for(const [index,v] of [[0,a],[1,b],[2,c],[0,a],[2,c],[3,d]]){
   positions.push(...v);uvs.push(...uv[index]);
  }
 }
 const strips=[[-1,0,0],[-.96,.28,.09],[-.84,.68,.19],[-.62,.92,.29],[0,1,.5],
  [.62,.92,.71],[.84,.68,.81],[.96,.28,.91],[1,0,1]];
 const lampBand=lamps?.y.map(y=>(y-bottom)/(top-bottom));
 const levels=[0,.18,.38,.61,.90,1,...(lampBand??[])].sort((a,b)=>a-b);
 function vertex([l,depth],v){
  const inset=v===0?.08:v===1?.045:v===.61?.023:0;
  const x=seam+depth*(nose-seam-inset);
  const y=low+(high-low)*v+depth*((bottom-low)*(1-v)+(top-high)*v);
  return [x,y,width*l];
 }
 const surfaceUV=points=>points.map(([x,,z])=>[x/1.2,z/1.2]);
 for(let i=1;i<strips.length;i++){
  const a=strips[i-1],b=strips[i];
  for(let j=1;j<levels.length;j++){
   const v=levels[j-1],w=levels[j];
   const z=Math.abs((a[0]+b[0])/2)*width;
   const lamp=lamps&&z>=lamps.z[0]&&z<=lamps.z[1]&&v>=lampBand[0]&&w<=lampBand[1];
   quad(vertex(a,v),vertex(a,w),vertex(b,w),vertex(b,v),lamp?3:0,
    [[1-a[2],v],[1-a[2],w],[1-b[2],w],[1-b[2],v]]);
  }
  for(const v of [0,1]){
   const left=vertex(a,v),right=vertex(b,v);
   const innerLeft=[seam,v?high:low,left[2]],innerRight=[seam,v?high:low,right[2]];
   const points=v?[innerLeft,innerRight,right,left]:[left,right,innerRight,innerLeft];
   quad(...points,v?1:2,surfaceUV(points));
  }
 }
 const positions=[],uvs=[];
 for(const [material,group] of groups.entries()){
  if(!group.positions.length)continue;
  geometry.addGroup(positions.length/3,group.positions.length/3,material);
  positions.push(...group.positions);uvs.push(...group.uvs);
 }
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));geometry.computeVertexNormals();
 const materials=[front,paint,under];
 if(lamps)materials.push(photoMat('plastic',{color:'#9b2024',rough:.32}));
 const mesh=new THREE.Mesh(geometry,materials);mesh.castShadow=true;mesh.receiveShadow=true;
 return mesh;
}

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
function assign(g,classify,count,sideNormal=null){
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
   // Side faces get a normal per vertex from the plan taper (sideNormal), not from their long triangles:
   // flat across the doors, turning towards the nose and the tail where the plan narrows.
   const side=i===0,nz=Math.sign(tri[0].z+tri[1].z+tri[2].z)||1;
   for(const v of tri){P.push(v.x,v.y,v.z);U.push(...uv(v));if(side)N.push(...(sideNormal?sideNormal(v,nz):[0,0,nz]));else N.push(n.x,n.y,n.z);}
  }
  if(list.length)out.addGroup(start,list.length*3,i);start+=list.length*3;
 });
 out.setAttribute('position',new THREE.Float32BufferAttribute(P,3));
 out.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 out.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));return out;
}

/** Plate text canvas: a California plate of the 2010s (white, red script state name, blue characters). */
function plateTexture(text,style='california'){
 const t=canvasTexture(256,128,(ctx,_,w,h)=>{
  ctx.fillStyle='#f3f1ea';ctx.fillRect(0,0,w,h);
  // Victoria of the 2000s: navy characters on white, the state slogan along the foot.
  if(style==='victoria'){
   ctx.strokeStyle='#1c2a6b';ctx.lineWidth=5;ctx.strokeRect(4,4,w-8,h-8);
   ctx.fillStyle='#1c2a6b';ctx.textAlign='center';ctx.font='bold 70px "Arial Narrow", Arial, sans-serif';ctx.fillText(text,w/2,84);
   ctx.font='bold 15px Arial, sans-serif';ctx.fillText('VICTORIA - THE PLACE TO BE',w/2,114);
   return;
  }
  ctx.strokeStyle='#8c8f96';ctx.lineWidth=6;ctx.strokeRect(3,3,w-6,h-6);
  ctx.fillStyle='#b3242a';ctx.font='italic bold 26px Georgia, serif';ctx.textAlign='center';ctx.fillText('California',w/2,34);
  ctx.fillStyle='#1c2a6b';ctx.font='bold 72px "Arial Narrow", Arial, sans-serif';ctx.fillText(text,w/2,108);
 },{pixel:2});
 t.set(text);return t.texture;
}

/** Removable California plate, facing +Z with an unprinted metal back. */
export function createLicensePlate({text='NULL'}={}){
 const root=new THREE.Group(),face=new THREE.Group();root.add(face);
 const metal=photoMat('metal-panels',{color:'#c4c6c3',rough:.5});
 block(.305,.152,.003,metal,{parent:face,tile:.21});
 const print=panel(.303,.150,new THREE.MeshStandardMaterial({map:plateTexture(text),roughness:.6}),{parent:face,z:.0017});
 for(const x of [-.11,.11])prism(.005,.005,.003,metal,{parent:face,x,y:.055,z:.0027,rx:PI/2,sides:7});
 const dirt=new THREE.MeshBasicMaterial({map:photoTexture('metal-grime'),transparent:true,depthWrite:false,color:'#645648'});
 const smear=new THREE.Mesh(new THREE.CircleGeometry(1,14),dirt);
 smear.scale.set(.055,.016,1);smear.rotation.z=.16;smear.position.set(-.04,-.013,.0022);face.add(smear);
 return {root,sockets:{grip:[-.141,-.017,.042],outerGrip:[.139,-.006,.065],center:[0,0,0]},update(state){
  face.rotation.z=state.tilt??0;print.visible=state.print!==0;
  dirt.opacity=.58*(state.smudge??0);smear.visible=dirt.opacity>0;
 }};
}

/**
 * A car of `model` in `color`. Options: `plate` (text of both plates, null for none: an empty plate
 * holder), `sounds` (the prop's sound description; default a sedan passing). State: `distance` (metres driven; turns the wheels), `wheelSpin` (extra metres the front tyres turn on the spot, a car bogged in sand). Sockets: `plateFront`,
 * `plateRear`, `roof`, `hood` (centre of the bonnet), `hoodL`, `hoodR` (its left and right edge).
 */
export function createCar({model='camry',color='#e8e6df',plate=null,plateStyle='california',frontPlate=true,lights=false,cargo=false,contactShadow=false,roofRig=false,topper=null,lightbar=false,livery=null,sounds={pass:'sedan-pass'}}={}){
 const M=MODELS[model],root=new THREE.Group(),T=M.textures,[x0,x1,y0,y1]=M.side;
 const paint=paintMat(`${T}-side`,color,{flat:false}),front=paintMat(`${T}-front`,color),top=photoMat(`${T}-paint`,{color,rough:.75});
 const rear=M.rear?paintMat(`${T}-rear`,color):top;
 const glass=photoMat(`${T}-glass`,{color:'#7d8790',rough:.2,metal:.2}),dark=flat('#141416',{rough:.9}),rubber=photoMat('plastic',{color:'#2a2a2c',rough:.85});
 const W=M.halfWidth,[f0,f1]=M.front;
 const sideUV=v=>[(v.x-x0)/(x1-x0),(v.y-y0)/(y1-y0)];
 const taper=g=>{const pos=g.attributes.position;for(let i=0;i<pos.count;i++)pos.setZ(i,pos.getZ(i)*lerpTable(M.plan,pos.getX(i)));};
 const sideNormal=(v,s)=>{const d=(lerpTable(M.plan,v.x+.02)-lerpTable(M.plan,v.x-.02))/.04,n=new THREE.Vector3(-W*d,0,s).normalize();return [n.x,n.y,n.z];};

 // Lower body.
 const seam=M.bonnetSeam??(M.axles[0]+M.arch+.015);
 const section=clipBody(outline(M),seam);
 const reversed=section.profile.map(([x,y])=>[-x,y]);
 const tail=clipBody(reversed,-(M.tailSeam??(M.axles[1]-M.arch-.02)));
 const lower=extrude(tail.profile.map(([x,y])=>[-x,y]),W);taper(lower);
 const xFront=Math.max(...M.body.filter(p=>typeof p!=='string').map(p=>p[0]));
 const frontHalf=W*lerpTable(M.plan,xFront-.05);
 const xBack=Math.min(...M.body.filter(p=>typeof p!=='string').map(p=>p[0])),backHalf=W*lerpTable(M.plan,xBack+.05);
 const body=assign(lower,(n,_,isCap)=>{
  if(isCap)return [0,v=>sideUV({x:Math.max(-tail.seam+.06,Math.min(v.x,section.seam-(M.windscreen?0:.14))),y:v.y})];
  const cy=(_[0].y+_[1].y+_[2].y)/3;
  if(M.windscreen&&n.x>.3&&cy>M.windscreen)return [5,v=>[.5-v.z/(2*frontHalf),(v.y-M.windscreen)/(Math.max(...M.body.filter(p=>typeof p!=='string').map(p=>p[1]))-M.windscreen)]]; // windscreen (no separate cabin)
  if(n.x>.45&&n.y<.75)return [1,v=>[clamp01(.5-v.z/(2*frontHalf)),(v.y-f0)/(f1-f0)]]; // nose
  if(n.y>.5)return [2,v=>[v.x/1.2,v.z/1.2]];                              // bonnet, boot lid
  if(n.x<-.45)return M.rear?[3,v=>[clamp01(.5+v.z/(2*backHalf)),(v.y-M.rear[0])/(M.rear[1]-M.rear[0])]]:[3,v=>[v.z,v.y]]; // tail
  return [4,v=>[0,0]];                                                     // underside, arch linings
 },6,sideNormal);
 // An opening removes the rear closing triangles, while the sides and roof stay intact.
 if(cargo&&M.rollDoor){
  const pos=body.attributes.position,keep=[];
  for(let i=0;i<pos.count;i+=3){
   const rearFace=[0,1,2].every(j=>pos.getX(i+j)<-4.1);
   if(!rearFace)keep.push(i,i+1,i+2);
  }
  const groups=body.groups.map(g=>({...g}));body.clearGroups();
  let offset=0;
  for(const g of groups){const count=keep.filter(i=>i>=g.start&&i<g.start+g.count).length;if(count)body.addGroup(offset,count,g.materialIndex);offset+=count;}
  body.setIndex(keep);
 }
 const bodyMesh=new THREE.Mesh(body,[paint,front,top,rear,dark,glass]);
 bodyMesh.castShadow=true;bodyMesh.receiveShadow=true;
 const fascia=buildFascia(section,W*lerpTable(M.plan,seam),M.plates.front[0]-.009,f0,f1,front,top,dark);
 const [tailBottom,tailTop]=M.rear??[tail.low,tail.high];
 const trunk=buildFascia(tail,W*lerpTable(M.plan,-tail.seam),-M.plates.rear[0]-.009,tailBottom,tailTop,rear,top,dark,M.rear?null:M.lamps.rear);
 trunk.rotation.y=PI;
 for(const mesh of [bodyMesh,fascia,...(cargo&&M.rollDoor?[]:[trunk])]){root.add(mesh);vehicleContactBoxes(mesh);}
 if(cargo&&M.rollDoor){
  // Cargo space is hollow. The sedan's solid cross-sections would fill the opening.
  const box=(a,b)=>new THREE.Box3(new THREE.Vector3(...a),new THREE.Vector3(...b));
  bodyMesh.userData.contactBoxes=[box([-4.35,.58,-W],[1.2,3.44,-W+.08]),box([-4.35,.58,W-.08],[1.2,3.44,W]),box([-4.35,3.34,-W],[1.2,3.44,W]),box([1.2,.45,-W],[3.3,2.4,W])];
 }

 // Greenhouse: tumblehome narrows it from the belt to the roof. A van's cab is in its body outline (no `cabin`).
 const yr=M.cabin?Math.max(...M.cabin.map(p=>p[1])):Math.max(...M.body.filter(p=>typeof p!=='string').map(p=>p[1]));
 const yb=M.cabin?M.cabin[1][1]:(M.windscreen??1);
 if(M.cabin){
 const cabin=extrude(M.cabin,1),[wb,wr]=M.cabinWidth;
 {const pos=cabin.attributes.position;for(let i=0;i<pos.count;i++){const y=pos.getY(i),k=Math.min(1,Math.max(0,(y-yb)/(yr-yb)));pos.setZ(i,pos.getZ(i)*(wb+(wr-wb)*k));}}
 const cab=assign(cabin,(n,c,isCap)=>{
  if(isCap)return [0,sideUV];
  const cx=(c[0].x+c[1].x+c[2].x)/3;
  if(cx>M.roof[0]&&n.x>0)return [2,v=>[.5-v.z/(2*wb),(v.y-yb)/(yr-yb)]];
  if(cx<M.roof[1]&&n.x<0)return [2,v=>[.5+v.z/(2*wb),(v.y-yb)/(yr-yb)]];
  return [1,v=>[v.x/1.2,v.z/1.2]];
 },3);
 const cabMesh=new THREE.Mesh(cab,[paint,top,glass]);cabMesh.castShadow=true;cabMesh.receiveShadow=true;root.add(cabMesh);vehicleContactBoxes(cabMesh);
 }

 // Arch linings: dark boxes inside each arch, so the cut does not show through the car.
 for(const x of M.axles)block(M.arch*2-.02,M.arch*.95,2*W-.36,dark,{parent:root,x,y:M.tyre.r+M.arch*.45,shadow:false});
 block(3.4,.04,2*W-.3,dark,{parent:root,y:.24,shadow:false});

 let cargoDoor=null,cargoRamp=null;
 // Roll-up door, handle and rear step on the mail truck.
 if(M.windscreen){
  const xt=M.plates.rear[0],door=M.rollDoor??{w:1.22,h:1.72,y:1.43};
  const doorParent=cargo&&M.rollDoor?(cargoDoor=new THREE.Group()):root;if(cargoDoor)root.add(cargoDoor);
  const doorPaint=photoMat(`${T}-paint`,{color,rough:.7});
  if(M.barnDoors){
   // Two side-hinged rear doors, each with a window in its upper half, a seam between them, a handle.
   const d=M.barnDoors,half=d.w/2;
   for(const s of [-1,1]){
    const z=s*(half/2+.006);
    block(.04,d.h,half-.012,doorPaint,{parent:root,x:xt-.02,y:d.y,z});
    panel(half-.16,d.h*.36,glass,{parent:root,x:xt-.042,y:d.y+d.h*.22,z,ry:-PI/2});
   }
   block(.045,d.h,.012,dark,{parent:root,x:xt-.022,y:d.y});
   block(.05,.04,.16,dark,{parent:root,x:xt-.05,y:d.y-.08,z:.12});
   block(.16,.08,1.6,rubber,{parent:root,x:xt-.05,y:.46});
  }else{
  block(.035,door.h,door.w,dark,{parent:doorParent,x:xt-.013,y:door.y});
  block(.043,door.h-.04,door.w-.04,doorPaint,{parent:doorParent,x:xt-.025,y:door.y});
  block(.055,.045,.20,dark,{parent:doorParent,x:xt-.054,y:.85});
  block(.18,.105,1.52,rubber,{parent:root,x:xt-.056,y:.36});
  }
 }

 if(cargo&&M.rollDoor){
  const lining=photoMat('wood',{color:'#9b8568',rough:1});
  const cargoFloor=block(5.1,.08,2.1,lining,{parent:root,x:-1.7,y:.66});cargoFloor.userData.support=true;
  for(const z of [-1.08,1.08])block(5.1,2.55,.05,lining,{parent:root,x:-1.7,y:1.98,z});
  block(.06,2.55,2.15,lining,{parent:root,x:.85,y:1.98});
  cargoRamp=block(2.5,.04,1.15,photoMat('metal-panels',{color:'#777c80',rough:1}),{parent:root,x:-5.4,y:.33,rz:Math.atan2(.7,2.4),surface:'cargo.ramp'});cargoRamp.userData.slope=true;cargoRamp.userData.support=true;
  // The toe of the metal ramp rests flush on the yard rather than entering its slab.
  cargoRamp.updateMatrix();const inverse=cargoRamp.matrix.clone().invert(),vertices=cargoRamp.geometry.attributes.position,point=new THREE.Vector3();
  for(let i=0;i<vertices.count;i++){point.fromBufferAttribute(vertices,i).applyMatrix4(cargoRamp.matrix);point.y=Math.max(0,point.y);point.applyMatrix4(inverse);vertices.setXYZ(i,point.x,point.y,point.z);}
  cargoRamp.geometry.computeVertexNormals();
 }
 if(contactShadow){
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(4.5,2.05),new THREE.MeshBasicMaterial({color:'#11151c',transparent:true,opacity:.32,depthWrite:false}));
  shadow.rotation.x=-PI/2;shadow.position.y=.006;shadow.userData.decal=true;root.add(shadow);
 }
 // Wheels: tyre tread in rubber, both faces the wheel photo.
 const wheels=[],{r,w}=M.tyre,wheelFace=photoMat(`${T}-wheel`,{rough:.6});
 for(const x of M.axles)for(const s of [-1,1]){
  const g=new THREE.CylinderGeometry(r,r,w,14,1);g.rotateX(PI/2);
  const wheel=new THREE.Mesh(g,[rubber,wheelFace,wheelFace]);wheel.castShadow=true;
  wheel.position.set(x,r,s*(M.track/2));if(s<0)wheel.rotation.y=PI;root.add(wheel);wheels.push(wheel);
 }

 // Plates: a holder on each end; with text, a California plate in it.
 const plateMat=plate?new THREE.MeshStandardMaterial({map:plateTexture(plate,plateStyle),roughness:.6,flatShading:true}):flat('#2b2c2e',{rough:.7});
 // Bonnet: its centre and both edges (where a hand rests from beside the car), at the outline's top.
 const rim=M.body.filter(p=>typeof p!=='string'),topAt=x=>{let y=0;for(let i=1;i<rim.length;i++){const [a,ya]=rim[i-1],[b,yb]=rim[i];if((x-a)*(x-b)<=0&&a!==b)y=Math.max(y,ya+(yb-ya)*(x-a)/(b-a));}return y;};
 const xh=M.axles[0]+.45,yh=topAt(xh),zh=W*lerpTable(M.plan,xh)*.82;
 const sockets={...(cargo&&M.rollDoor?{cargo:[M.plates.rear[0]+.56,.7,0]}:{}),roof:[0,yr,0],hood:[xh,yh,0],hoodL:[xh,yh,zh],hoodR:[xh,yh,-zh]};
 for(const [end,[px,py]] of Object.entries(M.plates)){
  if(cargo&&M.rollDoor&&end==='rear')continue;
  const dir=Math.sign(px);
  panel(.305,.152,end==='front'&&!frontPlate?flat('#2b2c2e',{rough:.7}):plateMat,{parent:root,x:px+dir*.006,y:py,ry:dir>0?PI/2:-PI/2});
  sockets[end==='front'?'plateFront':'plateRear']=[px+dir*.01,py,0];
 }
 // Wiper: on the scuttle at the windscreen's base, towards the driver's side.
 const base=M.cabin?M.cabin[M.cabin.length-2]:[M.axles[0],M.windscreen??1];
 sockets.wiper=[base[0]-.10,base[1]+.115,W*.86];
 const point=new THREE.Vector3();
 // Lights on (`lights`): headlamps and tail lamps as additive geometry, a corona over each lamp and a
 // short beam on the road ahead, placed from the body's own extent.
 if(lights){
  const box=new THREE.Box3().setFromObject(root),half=(box.max.z-box.min.z)/2-.28;
  const lampY=M.front?(M.front[0]+M.front[1])*.5*.62+.18:.7;
  for(const z of [-half,half]){
   coronaSprite('#fff4dc',1.1,{parent:root,x:box.max.x+.05,y:lampY,z,opacity:.95});
   block(.03,.12,.26,glow(new THREE.MeshBasicMaterial({color:'#fffaf0'})),{parent:root,x:box.max.x+.01,y:lampY,z,shadow:false});
   coronaSprite('#ff2a1a',.55,{parent:root,x:box.min.x-.05,y:lampY+.12,z,opacity:.9});
   block(.03,.1,.3,glow(new THREE.MeshBasicMaterial({color:'#ff3020'})),{parent:root,x:box.min.x-.01,y:lampY+.12,z,shadow:false});
  }
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(9,3.2),glow(new THREE.MeshBasicMaterial({map:coronaTexture(),color:'#fff0d0',opacity:.22})));
  beam.rotation.x=-PI/2;beam.position.set(box.max.x+4.2,.03,0);beam.renderOrder=2;root.add(beam);
 }
 // Roof rig (`roofRig`): the camera car of a street dataset. Two aluminium bars on feet across the roof,
 // a dark pod on them with a stereo pair of lenses looking ahead, a GPS puck behind.
 if(roofRig&&M.cabin){
  const top=Math.max(...M.cabin.map(p=>p[1])),[rf,rb]=M.roof??[.4,-.9],half=(M.cabinWidth?.[1]??.6)+.04;
  const alu=photoMat('metal-panels',{color:'#b8bcc0',metal:.6,rough:.35}),pod=photoMat('plastic',{color:'#26272a',rough:.55});
  const lens=photoMat('camera-lens',{rough:.3});
  for(const x of [rf-.12,rb+.12]){
   block(.05,.035,half*2+.08,alu,{parent:root,x,y:top+.075,shadow:true});
   for(const z of [-half,half])block(.07,.06,.05,pod,{parent:root,x,y:top+.03,z});
  }
  const px=rf-.12;
  block(.3,.2,.8,pod,{parent:root,x:px,y:top+.19});
  for(const z of [-.26,.26]){
   const housing=block(.14,.13,.13,pod,{parent:root,x:px+.2,y:top+.2,z});housing.userData.part='camera';
   prism(.05,.05,.04,lens,{parent:root,x:px+.28,y:top+.2,z,rz:PI/2,sides:10});
   prism(.032,.032,.012,flat('#0c1216',{rough:.12,metal:.6}),{parent:root,x:px+.305,y:top+.2,z,rz:PI/2,sides:10});
  }
  // A short mast with the scanner on top behind the pod.
  prism(.025,.025,.22,alu,{parent:root,x:px-.05,y:top+.4,sides:6});
  prism(.11,.11,.12,pod,{parent:root,x:px-.05,y:top+.56,sides:10});
  prism(.06,.07,.03,photoMat('plastic',{color:'#e6e2d8',rough:.5}),{parent:root,x:rb+.12,y:top+.11,sides:10});
 }
 // Topper (`topper: 'PIZZA'`): the lit roof sign of a delivery car, a wedge-shaped plastic box on a
 // magnetic foot, the word on both sides (facing ±Z, where the street reads it). It glows from inside
 // (state `topper` 0..1, default 1): an emissive face, no bloom.
 let topperFaces=null;
 if(topper&&M.cabin){
  const top=Math.max(...M.cabin.map(p=>p[1])),[rf,rb]=M.roof??[.4,-.9],x=(rf+rb)/2,w=.66,h=.26,d=.2;
  const shell=photoMat('plastic',{color:'#e8e2d6',rough:.5});
  block(.34,.02,.16,photoMat('plastic',{color:'#1c1c1e',rough:.6}),{parent:root,x,y:top+.01});
  // The wedge: the sides lean in towards the ridge.
  const g=new THREE.BufferGeometry(),hw=w/2,hd=d/2,t=.025;
  const P=[[-hw,0,-hd],[hw,0,-hd],[hw,0,hd],[-hw,0,hd],[-hw+.06,h,-t],[hw-.06,h,-t],[hw-.06,h,t],[-hw+.06,h,t]];
  const F=[[0,1,5,4],[2,3,7,6],[1,2,6,5],[3,0,4,7],[4,5,6,7],[3,2,1,0]],pos=[],uv=[];
  for(const [a,b,c,e] of F){for(const i of [a,b,c,a,c,e])pos.push(...P[i]);uv.push(0,0,1,0,1,1,0,0,1,1,0,1);}
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
  const body=new THREE.Mesh(g,shell);body.position.set(x,top+.02,0);body.castShadow=true;root.add(body);
  const art=canvasTexture(256,96,(ctx,on,cw,ch)=>{
   ctx.fillStyle=on?'#fff6e0':'#d8d2c4';ctx.fillRect(0,0,cw,ch);
   ctx.fillStyle='#b8261e';ctx.font=`bold ${ch*.62}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(topper,cw/2,ch*.56);
  },{pixel:2});art.set(1);
  const face=new THREE.MeshStandardMaterial({map:art.texture,emissive:'#ffffff',emissiveMap:art.texture,emissiveIntensity:.25,roughness:.5});
  topperFaces={art,face};
  const lean=Math.atan2(hd-t,h);
  for(const s of [-1,1]){
   const pnl=new THREE.Mesh(new THREE.PlaneGeometry(w-.12,h*.78),face);
   pnl.position.set(x,top+.02+h*.48,s*((hd+t)/2+.006));pnl.rotation.set(-s*lean,s>0?0:PI,0,'YXZ');root.add(pnl);
  }
 }
 // Hazard lights: amber flashers at the four corners as additive geometry, on with state `hazard` 1,
 // blinking at 1.4 Hz on story time.
 const flashers=[];{
  const box=new THREE.Box3().setFromObject(root),half=(box.max.z-box.min.z)/2-.12,y=M.front?M.front[0]+(M.front[1]-M.front[0])*.62:.75;
  for(const [x,yy] of [[box.max.x+.03,y],[box.min.x-.03,M.lamps?.rear?(M.lamps.rear.y[0]+M.lamps.rear.y[1])/2:y]])for(const z of [-half,half]){
   const s=coronaSprite('#ffa020',.5,{parent:root,x,y:yy,z,opacity:0});s.visible=false;flashers.push(s);}
 }
 // Police light bar (`lightbar`): a low bar across the roof, a red and a blue half under clear lenses on a
 // black base. With state `siren` 1 the halves flash in turn (story time), each with a corona and a
 // light on the ground round the car, all additive geometry.
 const bar=[];
 if(lightbar){
  const top=M.cabin?Math.max(...M.cabin.map(p=>p[1])):Math.max(...M.body.filter(p=>typeof p!=='string').map(p=>p[1]));
  const x=M.cabin?(M.roof?.[0]??.4)-.25:(M.windscreen?Math.max(...M.body.filter(p=>typeof p!=='string'&&p[1]>=top-.06).map(p=>p[0]))-.6:0);
  const base=photoMat('plastic',{color:'#1e1f22',rough:.6});
  block(.3,.05,1.3,base,{parent:root,x,y:top+.04});
  for(const z of [-.5,.5])block(.06,.04,.06,base,{parent:root,x,y:top+.01,z});
  for(const [z,color,dim] of [[-.3,'#ff2a1a','#6a1a16'],[.3,'#2a5aff','#1a2a6a']]){
   const lens=block(.24,.11,.56,photoMat('plastic',{color:dim,rough:.25}),{parent:root,x,y:top+.12,z});
   const lit=block(.25,.115,.57,glow(new THREE.MeshBasicMaterial({color,transparent:true,opacity:.95})),{parent:root,x,y:top+.12,z,shadow:false});
   const halo=coronaSprite(color,.8,{parent:root,x,y:top+.14,z:z*1.1,opacity:.85});
   const wash=new THREE.Mesh(new THREE.PlaneGeometry(7,5),glow(new THREE.MeshBasicMaterial({map:coronaTexture(),color,opacity:.2})));
   wash.rotation.x=-PI/2;wash.position.set(0,.04,z*4);wash.renderOrder=2;
   // Light on the ground, not a body: contact checks skip it.
   wash.userData.decal=true;root.add(wash);
   bar.push({lens,parts:[lit,halo,wash]});
  }
 }
 // Livery (`livery: 'police'`): the blue and white chequered band of Australian police cars along both
 // sides at the belt, a white panel with the word on the front doors. Drawn: words and markings that
 // exist in the world.
 if(livery){
  const rim=M.body.filter(p=>typeof p!=='string'),xa=Math.min(...rim.map(p=>p[0]))+.08,xb=(M.bonnetSeam??M.axles[0]+M.arch)+.15;
  const y=livery.y??(M.windscreen??1.1)-.42,h=livery.height??.27,len=xb-xa;
  const art=canvasTexture(1024,Math.round(1024*h/len),(ctx,_,w,hh)=>{
   const rows=3,sq=hh/rows;
   for(let c=0;c*sq<w;c++)for(let r=0;r<rows;r++){ctx.fillStyle=(c+r)%2?'#f2f2ee':'#1b2f8a';ctx.fillRect(c*sq,r*sq,Math.ceil(sq),Math.ceil(sq));}
   if(livery.text){
    const bw=hh*4.2,bx=w*(livery.textAt??.68)-bw/2;
    ctx.fillStyle='#f2f2ee';ctx.fillRect(bx,0,bw,hh);
    ctx.fillStyle='#1b2f8a';ctx.font=`bold ${hh*.62}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(livery.text,bx+bw/2,hh*.54);
   }
  },{pixel:2});art.set(1);
  const band=new THREE.MeshStandardMaterial({map:art.texture,roughness:.55,flatShading:true});
  for(const s of [-1,1]){
   const m=new THREE.Mesh(new THREE.PlaneGeometry(len,h),band);
   m.position.set((xa+xb)/2,y,s*(W+.006));if(s<0)m.rotation.y=PI;
   m.receiveShadow=true;root.add(m);
  }
 }
 return {root,sounds,sockets,vehicle:true,wheels,restOffset:0,barriers:cargoDoor?[{mesh:cargoDoor.children[0]}]:[],update(state,t=0){
  if(cargoDoor){const open=Math.max(0,Math.min(1,state.cargoOpen??0));cargoDoor.scale.y=Math.max(.001,1-open);cargoDoor.position.y=3.3*open;cargoDoor.visible=open<.99;cargoRamp.visible=open>.99;}
  const blink=(state.hazard??0)>0&&(t*1.4)%1<.5;for(const f of flashers){f.visible=blink;f.material.opacity=blink?.95:0;}
  // Light bar: red and blue in turn, two quick flashes each, 2 cycles a second.
  bar.forEach(({parts},i)=>{const on=(state.siren??0)>0&&Math.floor(t*8)%4===i*2+(Math.floor(t*16)%2);for(const p of parts)p.visible=on;});
  if(topperFaces)topperFaces.face.emissiveIntensity=.2+.7*(state.topper??1);
  for(const wheel of wheels){
   // A bogged car spins its driven (front) wheels without moving: `wheelSpin` adds to their travel.
   const spin=wheel.position.x>0?(state.wheelSpin??0):0;
   wheel.rotation.z=(wheel.rotation.y?1:-1)*((state.distance??0)+spin)/r;
   wheel.position.y=r;
   if(!state.followRoad)continue;
   wheel.updateWorldMatrix(true,false);
   const vertices=wheel.geometry.attributes.position;
   let correction=-Infinity;
   // The tyre can straddle the raised driveway and the street at the same time.
   for(let i=0;i<vertices.count;i++){
    point.fromBufferAttribute(vertices,i).applyMatrix4(wheel.matrixWorld);
    if(point.y>root.position.y+.16)continue;
    correction=Math.max(correction,state.ground(point.x,point.z,root.position.y+.16)-point.y);
   }
   if(Number.isFinite(correction))wheel.position.y+=correction;
  }
 }};
}
