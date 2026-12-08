import * as THREE from 'three';
import { block, photoMat, prism } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { Vegetation, createMallee, createSaltbush, createSpinifex } from '../look/mallee.js';

/**
 * The Victorian mallee in north-west Victoria: flat red country under mallee scrub to the horizon.
 *
 * One builder, composed from features, so a story can put a highway, sand tracks and a salt lake in
 * separate sets (see the `mildura` short):
 *
 * - ground: compacted red dirt (photo texture) with patches of loose red sand, flat at y = 0 where
 *   people and cars move; low dunes stand away from the roads.
 * - `roads`: [{kind, points: [[x, z], …], width}]. `kind: 'highway'` is a sealed two-lane country
 *   highway (dark chip seal, white edge lines, a broken white centre line, red gravel shoulders);
 *   `'track'` a dirt track with two wheel ruts; `'sand'` the same track in loose red sand.
 * - `lake`: {x, z, rx, rz} a dry salt lake: a flat crust of pink-white salt with a sandy rim.
 * - `restArea`: {x, z, ry} a gravel pull-in beside the highway with a painted 44-gallon drum on a
 *   frame as the bin and a timber picnic table. Anchor `outback.bin` is the drum's mouth.
 * - scrub: mallee eucalypts, saltbush and spinifex scattered over the whole set, kept off the roads, the
 *   lake and `clear` circles [[x, z, r]]; full plants out to `near`, cheap ones to `radius`.
 *
 * Light presets `outback-noon`, `outback-morning`, `outback-sunset`, `outback-night`. Layout in the
 * returned `layout`. Surfaces are photo textures (scripts/outback-textures.py, SOURCES.md); no words.
 */
const PI=Math.PI;
const rand=seed=>{let s=(seed*2654435761+77)>>>0;return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};

const DEFAULTS={seed:1,roads:[],lake:null,restArea:null,clear:[],dunes:14,radius:900,near:220,density:1,light:'outback-noon',center:[0,0]};

/** A strip of `width` along a polyline at height y, UVs in metres / tile. `offset` shifts it sideways (+ = right of travel). */
function strip(points,width,material,{y=.01,offset=0,tile=4}={}){
 const pos=[],uv=[],idx=[];let run=0;
 const pts=points.map(p=>new THREE.Vector2(p[0],p[1]));
 // Densify, so long straight segments still follow the dash pattern and the UVs stay small.
 const dense=[];
 for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],n=Math.max(1,Math.ceil(a.distanceTo(b)/3));for(let k=0;k<n;k++)dense.push(a.clone().lerp(b,k/n));}
 dense.push(pts.at(-1));
 for(let i=0;i<dense.length;i++){
  const p=dense[i],prev=dense[Math.max(0,i-1)],next=dense[Math.min(dense.length-1,i+1)];
  const d=next.clone().sub(prev).normalize(),side=new THREE.Vector2(-d.y,d.x); // left of travel in x/z
  if(i)run+=p.distanceTo(dense[i-1]);
  const c=p.clone().addScaledVector(side,-offset);
  const l=c.clone().addScaledVector(side,width/2),r=c.clone().addScaledVector(side,-width/2);
  pos.push(l.x,y,l.y,r.x,y,r.y);uv.push(0,run/tile,width/tile,run/tile);
 }
 for(let i=0;i<dense.length-1;i++){
  const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.receiveShadow=true;return m;
}

/** Dashes of `len` every `period` metres along a polyline (the broken centre line). */
function dashes(points,material,{y=.022,width=.1,len=3,period=12}={}){
 const group=new THREE.Group();
 for(let i=0;i<points.length-1;i++){
  const a=new THREE.Vector2(...points[i]),b=new THREE.Vector2(...points[i+1]),L=a.distanceTo(b),d=b.clone().sub(a).normalize();
  for(let s=0;s<L-len;s+=period){
   const c=a.clone().addScaledVector(d,s+len/2);
   const m=new THREE.Mesh(new THREE.PlaneGeometry(width,len),material);m.rotation.x=-PI/2;m.rotation.z=Math.atan2(d.x,d.y);
   m.position.set(c.x,y,c.y);m.receiveShadow=true;group.add(m);
  }
 }
 return group;
}

/** Distance from (x, z) to a polyline. */
function distanceTo(points,x,z){
 let best=Infinity;
 for(let i=0;i<points.length-1;i++){
  const [ax,az]=points[i],[bx,bz]=points[i+1],dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz;
  const t=l?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l)):0;
  best=Math.min(best,Math.hypot(x-ax-t*dx,z-az-t*dz));
 }
 return best;
}

/** An irregular flat patch (a lake crust, a drift of loose sand) as a fan of `n` points round (x, z). */
function patch(x,z,rx,rz,material,{y=.006,n=28,seed=1,wobble=.18,tile=6}={}){
 const r=rand(seed),pos=[x,y,z],uv=[x/tile,z/tile],idx=[];
 const k=[r()*PI*2,r()*PI*2,r()*PI*2];
 for(let i=0;i<=n;i++){
  const a=i/n*PI*2,w=1+wobble*(Math.sin(a*2+k[0])*.5+Math.sin(a*3+k[1])*.3+Math.sin(a*5+k[2])*.2);
  const px=x+Math.cos(a)*rx*w,pz=z+Math.sin(a)*rz*w;pos.push(px,y,pz);uv.push(px/tile,pz/tile);
  if(i)idx.push(0,i+1,i);
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.receiveShadow=true;return m;
}

/** A low dune: a stretched, faceted mound of red sand. */
function dune(x,z,length,width,height,ry,material,seed){
 const r=rand(seed),g=new THREE.SphereGeometry(1,10,5,0,PI*2,0,PI/2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){const y=p.getY(i);if(y>.05)p.setY(i,y*(.85+r()*.3));}
 g.scale(length/2,height,width/2);g.rotateY(ry);g.translate(x,-.05,z);g.computeVertexNormals();
 const uv=g.attributes.uv,pp=g.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pp.getX(i)/5,pp.getZ(i)/5);
 const m=new THREE.Mesh(g,material);m.castShadow=m.receiveShadow=true;return m;
}

/** The rest area's bin: a painted 44-gallon drum standing in a welded frame. Returns the mouth point. */
function drumBin(parent,x,z,ry){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;parent.add(g);
 const paint=photoMat('metal-grime',{color:'#3f6a4a',rough:.7,metal:.3}),steel=photoMat('metal-grime',{color:'#5a5852',metal:.5,rough:.6});
 const drum=prism(.29,.29,.88,paint,{parent:g,y:.5,sides:10,tile:.5,open:true});drum.material.side=THREE.DoubleSide;
 // Rolling hoops round the drum, the dark inside showing over the open top.
 for(const y of [.32,.68])prism(.3,.3,.03,paint,{parent:g,y,sides:10});
 prism(.285,.285,.01,photoMat('metal-grime',{color:'#1c1a18'}),{parent:g,y:.2,sides:10});
 for(const s of [-1,1])for(const t of [-1,1])block(.04,.55,.04,steel,{parent:g,x:s*.3,y:.275,z:t*.3});
 for(const s of [-1,1]){block(.64,.04,.04,steel,{parent:g,y:.52,z:s*.3});block(.04,.04,.64,steel,{parent:g,x:s*.3,y:.52});}
 return new THREE.Vector3(x,.94,z);
}

/** A timber picnic table with fixed benches, as at every country rest area. */
function picnicTable(parent,x,z,ry){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;parent.add(g);
 const wood=photoMat('wood',{color:'#8a6a4a'}),post=photoMat('wood',{color:'#6a5038'});
 block(1.8,.05,.8,wood,{parent:g,y:.76,tile:.6});
 for(const s of [-1,1]){block(1.8,.05,.28,wood,{parent:g,y:.45,z:s*.66,tile:.6});
  for(const t of [-1,1]){block(.08,.76,.08,post,{parent:g,x:t*.7,y:.38,z:s*.18});block(.08,.45,.08,post,{parent:g,x:t*.7,y:.22,z:s*.66});}}
 for(const t of [-1,1])block(.08,.06,1.5,post,{parent:g,x:t*.7,y:.4});
}

export function createOutback(options={}){
 const o={...DEFAULTS,...options},scene=new THREE.Scene(),r=rand(o.seed),[cx,cz]=o.center;
 const dirt=photoMat('outback-dirt',{rough:1}),sand=photoMat('outback-sand',{rough:1}),looseSand=photoMat('outback-sand',{color:'#d6b8a4',rough:1}).clone();
 // Drifts lie on the ground disc: offset in depth so they hold from the air.
 looseSand.polygonOffset=true;looseSand.polygonOffsetFactor=-1;looseSand.polygonOffsetUnits=-4;
 // Ground: one large disc of red dirt, its UVs in metres (a 4 m tile).
 const ground=new THREE.Mesh(new THREE.CircleGeometry(o.radius+400,64),dirt);
 ground.rotation.x=-PI/2;ground.position.set(cx,0,cz);ground.receiveShadow=true;ground.userData.surface='outback.ground';
 {const uv=ground.geometry.attributes.uv,p=ground.geometry.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,p.getX(i)/4,p.getY(i)/4);}
 scene.add(ground);
 // Drifts of loose sand break up the tiling of the dirt.
 for(let i=0;i<70;i++){
  const a=r()*PI*2,d=Math.sqrt(r())*o.near*1.6;
  scene.add(patch(cx+Math.cos(a)*d,cz+Math.sin(a)*d,4+r()*14,3+r()*8,looseSand,{seed:i+3,y:.003+i*.00002,tile:5}));
 }
 const avoid=[];   // [kind, data, margin]
 // ---- Roads.
 const asphalt=photoMat('road-aggregate',{color:'#6a6660',rough:1}),white=photoMat('paper',{color:'#f0ece0',rough:.8});
 const shoulder=photoMat('outback-dirt',{color:'#c4a898',rough:1}),rut=photoMat('outback-dirt',{color:'#8a6a5a',rough:1});
 for(const road of o.roads){
  const pts=road.points;
  if(road.kind==='highway'){
   const w=road.width??7.0;
   scene.add(strip(pts,w+3.4,shoulder,{y:.008,tile:4}));
   const seal=strip(pts,w,asphalt,{y:.016,tile:3});seal.userData.surface='outback.road';scene.add(seal);
   for(const s of [-1,1])scene.add(strip(pts,.12,white,{y:.02,offset:s*(w/2-.25),tile:1}));
   scene.add(dashes(pts,white,{y:.021}));
   avoid.push([pts,w/2+5]);
  }else{
   const w=road.width??3.2,mat=road.kind==='sand'?sand:dirt;
   scene.add(strip(pts,w+1.2,looseSand,{y:.009,tile:5}));
   const bed=strip(pts,w,mat,{y:.012,tile:3});bed.userData.surface='outback.track';scene.add(bed);
   for(const s of [-1,1])scene.add(strip(pts,.42,road.kind==='sand'?photoMat('outback-sand',{color:'#c49a86',rough:1}):rut,{y:.014,offset:s*.8,tile:2}));
   avoid.push([pts,w/2+(road.verge??1.8)]);
  }
 }
 // ---- Salt lake.
 if(o.lake){
  const {x,z,rx,rz}=o.lake;
  // The layers are pulled towards the camera in depth as well as lifted: the lake is seen from the air,
  // where a few centimetres are below the depth buffer's resolution and flicker.
  const layer=(shared,k)=>{const m=shared.clone();m.polygonOffset=true;m.polygonOffsetFactor=-k;m.polygonOffsetUnits=-k*4;return m;};
  scene.add(patch(x,z,rx+18,rz+14,layer(photoMat('outback-sand',{color:'#d6b8a4',rough:1}),2),{seed:91,y:.03,tile:5}));
  const crust=patch(x,z,rx,rz,layer(photoMat('salt-crust',{rough:.95}),4),{seed:92,y:.06,tile:7,wobble:.12});crust.userData.surface='outback.lake';scene.add(crust);
  // Darker damp salt towards the middle.
  scene.add(patch(x+rx*.1,z,rx*.55,rz*.5,layer(photoMat('salt-crust',{color:'#e4cfd0',rough:.9}),6),{seed:93,y:.09,tile:7,wobble:.2}));
  avoid.push(['lake',o.lake,8]);
 }
 // ---- Rest area.
 const anchors={};let bin=null;
 if(o.restArea){
  const {x,z,ry=0}=o.restArea;
  scene.add(patch(x,z,16,7,photoMat('outback-dirt',{color:'#d8c2b2',rough:1}),{seed:7,y:.012,tile:3,wobble:.08}));
  const c=Math.cos(ry),s=Math.sin(ry),local=(lx,lz)=>[x+lx*c+lz*s,z-lx*s+lz*c];
  const [bx,bz]=local(3.2,-3.4);bin=drumBin(scene,bx,bz,ry);
  const [tx,tz]=local(-3,-4.2);picnicTable(scene,tx,tz,ry);
  anchors['outback.bin']={p:[bx,bz],y:bin.y,kind:'spot'};
  avoid.push(['circle',[x,z,18],0]);
 }
 for(const c of o.clear)avoid.push(['circle',c,0]);
 const blocked=(x,z,extra=0)=>avoid.some(([kind,data,margin])=>{
  if(kind==='lake'){const dx=(x-data.x)/(data.rx+margin+extra),dz=(z-data.z)/(data.rz+margin+extra);return dx*dx+dz*dz<1;}
  if(kind==='circle')return Math.hypot(x-data[0],z-data[1])<data[2]+extra;
  return distanceTo(kind,x,z)<data+extra;
 });
 // ---- Dunes, away from roads and the lake.
 for(let i=0,tries=0;i<o.dunes&&tries<400;tries++){
  const a=r()*PI*2,d=40+Math.sqrt(r())*o.near*1.8,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d,len=20+r()*40;
  if(blocked(x,z,len*.55))continue;
  scene.add(dune(x,z,len,8+r()*10,1+r()*2.2,r()*PI,sand,i+11));i++;
 }
 // ---- Scrub.
 const veg=new Vegetation(),far=new Vegetation();
 const area=PI*o.near*o.near,count=Math.floor(area/70*o.density);
 for(let i=0;i<count;i++){
  const a=r()*PI*2,d=Math.sqrt(r())*o.near,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  if(blocked(x,z))continue;
  createMallee(veg,{x,z,height:3.2+r()*3.6,seed:i+1,dead:r()<.03});
 }
 const under=Math.floor(area/45*o.density);
 for(let i=0;i<under;i++){
  const a=r()*PI*2,d=Math.sqrt(r())*o.near,x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  if(blocked(x,z,-.6))continue;
  if(r()<.55)createSpinifex(veg,{x,z,size:.7+r()*.6,seed:i+5});else createSaltbush(veg,{x,z,size:.6+r()*.7,seed:i+9});
 }
 // Towards the horizon: cheap plants in a ring, thinning out with distance.
 const ring=PI*(o.radius*o.radius-o.near*o.near),farCount=Math.floor(ring/110*o.density);
 for(let i=0;i<farCount;i++){
  const a=r()*PI*2,d=Math.sqrt(o.near*o.near+r()*(o.radius*o.radius-o.near*o.near)),x=cx+Math.cos(a)*d,z=cz+Math.sin(a)*d;
  if(blocked(x,z))continue;
  createMallee(far,{x,z,height:4+r()*2.5,seed:i+7001,far:true});
 }
 veg.build(scene);far.build(scene,{shadow:false});
 const layout={...o,bin:bin&&[bin.x,bin.y,bin.z]};
 return {scene,light:o.light,shadowMap:4096,anchors,layout};
}
