import * as THREE from 'three';
import { block, prism, panel, photoMat, flat } from '../look/blocks.js';
import { canvasTexture } from '../kit.js';

/**
 * An elevated urban interstate on the edge of a downtown in high summer: Interstate 64 on its viaduct
 * west of downtown St. Louis, the road the `jeep-hack` short is set on.
 *
 * - The deck runs along X. East-bound traffic (+X) drives on +Z, west-bound on -Z; two lanes each way,
 *   no shoulder: the lanes run from the median barrier to the outer barrier. A concrete slab on
 *   girders and hammerhead piers stands 9 m over the city.
 * - The deck is level up to x = `rise.from`, then climbs `rise.height` metres to x = `rise.to` (a long
 *   overpass going uphill); `deckY(x)` gives its height, for cars driven up it.
 * - Jersey barriers in concrete on both edges and in the median; light poles with two arms on the
 *   median barrier every `poles` metres; overhead sign gantries (`gantries`) with green guide signs:
 *   the only words in the set are on them.
 * - Below: a grid of streets, brick warehouses and parking lots; ahead (+X) the downtown towers and the
 *   Gateway Arch at the river, kept readable through the haze of the `interstate-summer` preset.
 * - Option `lot`: an empty parking lot at ground level instead of the viaduct, for a shopping-centre
 *   car park (the same city blocks round it, no deck): asphalt, painted bays, light poles, kerbs.
 *
 * Anchors: none. Supports: `interstate.deck` (the roadway), `interstate.ground` (the city floor).
 * Layout in `INTERSTATE`. Photo textures only (driveway concrete, road aggregate, brick, glass curtain).
 */
const PI=Math.PI;
export const INTERSTATE=Object.freeze({
 x:[-860,660],ground:-9,
 rise:{from:150,to:560,height:12},
 lanes:{east:[2.6,6.3],west:[-2.6,-6.3]},
 barrier:8.55,slab:9.2,
 poles:64,
 gantries:[{x:70,east:['shield:64:40|Downtown','Jefferson Av|1/2 MILE'],west:['shield:64:40|WEST|Kingshighway']},{x:430,east:['EXIT|Memorial Dr|Downtown','shield:64:40|EAST|Illinois']}],
 // Downtown and the Arch stand beyond the crest, built small and near (forced perspective, a factor
 // `skyline.k`): the camera sees 900 m, the real towers are about 2 km away and the Arch 3 km.
 skyline:{x:700,k:.42},arch:{x:830,z:-8,k:.28},
});

/** Height of the deck top at x: level, then a smooth climb over the rise. */
export function deckY(x){
 const {from,to,height}=INTERSTATE.rise,u=Math.min(1,Math.max(0,(x-from)/(to-from)));
 return height*u*u*(3-2*u);
}

const rand=seed=>{let s=(seed*2654435761+77)>>>0;return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};

/**
 * Loft a cross-section along X: `profile` is [[z, y, material], …] in the deck's frame, each point's
 * material painting the segment that starts at it; stations every `step` metres follow `deckY`.
 * Normals point to the left of travel along the profile (towards +Y for a profile going +Z).
 */
function loft(profile,materials,{x0,x1,step=8,lift=0,tile=2}){
 const xs=[];for(let x=x0;x<x1;x+=step)xs.push(x);xs.push(x1);
 const groups=materials.map(()=>({p:[],uv:[]}));
 let run=0;
 for(let i=0;i<profile.length-1;i++){
  const [za,ya,m]=profile[i],[zb,yb]=profile[i+1],len=Math.hypot(zb-za,yb-ya);
  const G=groups[m];
  for(let k=0;k<xs.length-1;k++){
   const xa=xs[k],xb=xs[k+1],ha=deckY(xa)+lift,hb=deckY(xb)+lift;
   const A=[xa,ha+ya,za],B=[xa,ha+yb,zb],C=[xb,hb+yb,zb],D=[xb,hb+ya,za];
   const ua=run/tile,ub=(run+len)/tile,va=xa/tile,vb=xb/tile;
   // A, B along the profile at xa; C, D at xb. (A, B, D) has its normal to the left of A→B.
   G.p.push(...A,...B,...D,...B,...C,...D);
   G.uv.push(ua,va,ub,va,ua,vb,ub,va,ub,vb,ua,vb);
  }
  run+=len;
 }
 const g=new THREE.BufferGeometry(),P=[],U=[];
 groups.forEach((G,i)=>{if(!G.p.length)return;g.addGroup(P.length/3,G.p.length/3,i);P.push(...G.p);U.push(...G.uv);});
 g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
 g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,materials);mesh.receiveShadow=true;mesh.castShadow=true;return mesh;
}

/** Painted lines on the deck: [[x0, x1, z, width], …] as one mesh just above the asphalt. */
function paint(list,material){
 const P=[];
 for(const [x0,x1,z,w] of list){
  const n=Math.max(1,Math.ceil((x1-x0)/8));
  for(let k=0;k<n;k++){
   const a=x0+(x1-x0)*k/n,b=x0+(x1-x0)*(k+1)/n,ya=deckY(a)+.012,yb=deckY(b)+.012;
   P.push(a,ya,z+w/2, b,yb,z+w/2, a,ya,z-w/2, b,yb,z+w/2, b,yb,z-w/2, a,ya,z-w/2);
  }
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.computeVertexNormals();
 const m=new THREE.Mesh(g,material);m.receiveShadow=true;return m;
}

/* ---------------- Guide signs ---------------- */

/** An Interstate shield: red crown, blue field, white rim, the route number. */
function shield(ctx,cx,cy,s,route){
 const path=()=>{ctx.beginPath();ctx.moveTo(cx-s*.5,cy-s*.42);ctx.quadraticCurveTo(cx-s*.25,cy-s*.52,cx,cy-s*.44);ctx.quadraticCurveTo(cx+s*.25,cy-s*.52,cx+s*.5,cy-s*.42);
  ctx.bezierCurveTo(cx+s*.56,cy+s*.05,cx+s*.3,cy+s*.38,cx,cy+s*.52);ctx.bezierCurveTo(cx-s*.3,cy+s*.38,cx-s*.56,cy+s*.05,cx-s*.5,cy-s*.42);ctx.closePath();};
 ctx.fillStyle='#f4f4f0';path();ctx.fill();
 ctx.save();ctx.translate(cx,cy);ctx.scale(.88,.88);ctx.translate(-cx,-cy);path();ctx.clip();
 ctx.fillStyle='#1c3f94';ctx.fillRect(cx-s,cy-s,2*s,2*s);ctx.fillStyle='#c4202a';ctx.fillRect(cx-s,cy-s,2*s,s*.78);
 ctx.restore();
 ctx.fillStyle='#f4f4f0';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.font=`bold ${s*.11}px Arial, sans-serif`;ctx.fillText('INTERSTATE',cx,cy-s*.3);
 ctx.font=`bold ${s*.46}px "Arial Narrow", Arial, sans-serif`;ctx.fillText(route,cx,cy+s*.12);
}

/**
 * A green guide sign: lines separated by '|'. A line 'shield:64:40' draws Interstate shields;
 * 'EXIT' becomes the yellow exit tab on top; '1/2 MILE' is set smaller.
 */
function drawGuide(ctx,spec,w,h){
 ctx.fillStyle='#0f6b3e';ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#f2f2ee';ctx.lineWidth=h*.025;const r=h*.06;
 ctx.beginPath();ctx.roundRect(h*.035,h*.035,w-h*.07,h-h*.07,r);ctx.stroke();
 let lines=spec.split('|');
 const exit=lines[0]==='EXIT';if(exit)lines=lines.slice(1);
 const top=exit?h*.2:h*.08;
 if(exit){ctx.fillStyle='#f2c418';ctx.fillRect(w*.62,h*.06,w*.32,h*.12);ctx.fillStyle='#111';ctx.font=`bold ${h*.09}px Arial, sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('EXIT',w*.78,h*.122);}
 const rows=lines.length,rowH=(h-top-h*.08)/rows;
 lines.forEach((line,i)=>{
  const cy=top+rowH*(i+.5);
  if(line.startsWith('shield:')){const routes=line.split(':').slice(1),s=Math.min(rowH*1.0,w/(routes.length+.6));routes.forEach((n,j)=>shield(ctx,w/2+(j-(routes.length-1)/2)*s*1.12,cy,s,n));return;}
  const small=/MILE|EAST|WEST/.test(line);
  ctx.fillStyle='#f2f2ee';ctx.textAlign='center';ctx.textBaseline='middle';
  let size=rowH*(small?.48:.62);ctx.font=`${small?'bold ':''}${size}px "Arial Narrow", Arial, sans-serif`;
  const fit=ctx.measureText(line).width;if(fit>w*.86){size*=w*.86/fit;ctx.font=`${small?'bold ':''}${size}px "Arial Narrow", Arial, sans-serif`;}
  ctx.fillText(line,w/2,cy);
 });
}

function guideSign(parent,spec,{x,y,z,width=3.5,height=2.5,face=-1}){
 const art=canvasTexture(420,300,(ctx,s,w,h)=>drawGuide(ctx,s,w,h),{pixel:1});art.set(spec);
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=face<0?-PI/2:PI/2;parent.add(g);
 panel(width,height,new THREE.MeshStandardMaterial({map:art.texture,roughness:.55}),{parent:g,z:.03});
 block(width,height,.05,photoMat('metal-panels',{color:'#9a9ea2',rough:.6}),{parent:g,z:-.0,shadow:true});
 return g;
}

/* ---------------- Builder ---------------- */

export function createInterstate({lot=false,seed=4}={}){
 const scene=new THREE.Scene(),I=INTERSTATE,[x0,x1]=I.x,G=I.ground;
 const concrete=photoMat('driveway-concrete',{color:'#c9c5bc',rough:.95}),asphalt=photoMat('road-aggregate',{color:'#6a6a6c',rough:.95});
 const darkConcrete=photoMat('driveway-concrete',{color:'#8e8a83',rough:1}),steel=photoMat('metal-panels',{color:'#a8acb0',metal:.5,rough:.45});
 const white=flat('#e8e8e2',{rough:.7}),yellow=flat('#e0b020',{rough:.7});
 const random=rand(seed);

 // City floor: grass verges and lots, streets under the viaduct, blocks of brick warehouses.
 const groundY=lot?0:G;
 block(5200,.2,3600,photoMat('grass',{color:'#8c9466',rough:1}),{parent:scene,x:900,y:groundY-.1,tile:3,surface:'interstate.ground',shadow:false});
 const street=(x,z,len,along)=>block(along==='x'?len:12,.06,along==='x'?12:len,asphalt,{parent:scene,x,y:groundY+.03,z,tile:3,shadow:false});
 for(const sx of [-560,-330,-120,40,260,520,800])street(sx,0,1400,'z');
 for(const sz of [-120,120,-330,330])street(900,sz,4200,'x');
 // Warehouses and low offices between the streets, keeping clear of the viaduct (|z| < 18).
 const brick=photoMat('brick-bay',{rough:.95}),plaster=photoMat('painted-plaster',{color:'#c9bca8',rough:.95}),roof=flat('#4a4a4c',{rough:1});
 const blocks=[];
 for(let bx=-880;bx<720;bx+=46+random()*30){
  for(const s of [-1,1]){
   if(random()<.25)continue;
   const w=24+random()*30,d=22+random()*40,h=7+random()*16,z=s*(30+d/2+random()*70);
   blocks.push([bx,z,w,d,h]);
  }
 }
 if(lot){
  // The lot: asphalt, white bays, kerbs, tall light poles; shops along its far side.
  block(150,.06,110,asphalt,{parent:scene,y:.03,tile:3,surface:'interstate.lot'});
  const bays=[];for(let r=-2;r<=2;r++)for(let k=-12;k<=12;k++)bays.push([k*5.2,r*22-5.5,.12,5.6],[k*5.2,r*22+5.5,.12,5.6]);
  const bayMesh=new THREE.Group();
  for(const [bx,bz,w,d] of bays){const m=block(w,.01,d,white,{parent:bayMesh,x:bx,y:.065,z:bz,shadow:false});m.receiveShadow=true;}
  scene.add(bayMesh);
  for(let k=-2;k<=2;k++)for(const px of [-45,0,45]){
   prism(.12,.16,11,steel,{parent:scene,x:px,y:5.5,z:k*22,sides:8});
   for(const s of [-1,1])block(.7,.2,.4,steel,{parent:scene,x:px+s*.5,y:11,z:k*22});
  }
  for(const s of [-1,1])block(150,.15,.3,concrete,{parent:scene,y:.08,z:s*55});
  // A long low row of shops on the far side.
  block(180,7,22,plaster,{parent:scene,y:3.5,z:-78,tile:3});block(182,.6,24,roof,{parent:scene,y:7.3,z:-78});
  for(const b of blocks)if(Math.abs(b[0])<150&&Math.abs(b[1])<130)b[4]=0;
 }
 for(const [bx,z,w,d,h] of blocks){
  if(!h)continue;
  const mat=random()<.65?brick:plaster;
  block(w,h,d,mat,{parent:scene,x:bx,y:groundY+h/2,z,tile:mat===brick?4:3});
  block(w+.4,.5,d+.4,roof,{parent:scene,x:bx,y:groundY+h+.25,z,shadow:false});
 }

 if(!lot){
  // The deck: one cross-section lofted along the road (barriers, asphalt, fascia, underside).
  const B=I.barrier,S=I.slab;
  const profile=[
   [-S,-1.3,0],[-S,.81,0],[-B-.235,.81,0],[-B-.18,.33,0],[-B,.075,0],[-B,0,1],
   [-.3,0,0],[-.3,.075,0],[-.12,.33,0],[-.075,.81,0],[.075,.81,0],[.12,.33,0],[.3,.075,0],[.3,0,1],
   [B,0,0],[B,.075,0],[B+.18,.33,0],[B+.235,.81,0],[S,.81,0],[S,-1.3,0],[-S,-1.3,0],
  ];
  const deck=loft(profile,[concrete,asphalt],{x0,x1});scene.add(deck);
  // Supports for cars and people: a box under the level part, sloped boxes up the rise (one support
  // mesh for the whole deck would have its top at the crest).
  const hidden=new THREE.MeshBasicMaterial({visible:false});
  const level=block(I.rise.from-x0,.2,2*B,hidden,{parent:scene,x:(x0+I.rise.from)/2,y:-.1,shadow:false,surface:'interstate.deck'});level.receiveShadow=false;
  for(let a=I.rise.from;a<x1;a+=20){
   const b=Math.min(x1,a+20),ya=deckY(a),yb=deckY(b),len=Math.hypot(b-a,yb-ya);
   const seg=block(len,.2,2*B,hidden,{parent:scene,x:(a+b)/2,y:(ya+yb)/2-.1,rz:Math.atan2(yb-ya,b-a),shadow:false,surface:'interstate.deck'});
   seg.userData.slope=true;
  }
  // Girders under the slab and hammerhead piers to the ground.
  for(const gz of [-7.2,-3.6,0,3.6,7.2])scene.add(loft([[gz-.3,-1.3,0],[gz-.3,-2.4,0],[gz+.3,-2.4,0],[gz+.3,-1.3,0]],[darkConcrete],{x0,x1,step:16}));
  for(let px=x0+20;px<x1;px+=38){
   const top=deckY(px)-2.4,h=top-G;
   block(2.0,h-1.1,2.2,darkConcrete,{parent:scene,x:px,y:G+(h-1.1)/2,tile:2});
   block(2.2,1.1,17.2,darkConcrete,{parent:scene,x:px,y:top-.55,tile:2});
  }
  // Lane lines: yellow along the median, white along the outer barriers, broken white between lanes.
  const lines=[];
  for(const s of [-1,1]){
   lines.push([x0,x1,s*.75,.15,'y'],[x0,x1,s*(B-.3),.15,'w']);
   for(let x=x0;x<x1;x+=12)lines.push([x,x+3,s*4.45,.12,'w']);
  }
  scene.add(paint(lines.filter(l=>l[4]==='w'),white),paint(lines.filter(l=>l[4]==='y'),yellow));
  // Light poles on the median barrier, an arm and a head over each carriageway.
  const head=flat('#2a2c30',{rough:.5}),lens=flat('#f4f0e0',{rough:.3});
  for(let px=x0+30;px<x1;px+=I.poles){
   const y=deckY(px)+.81;
   prism(.1,.16,12,steel,{parent:scene,x:px,y:y+6,sides:8});
   for(const s of [-1,1]){
    const arm=block(.1,.1,3.2,steel,{parent:scene,x:px,y:y+11.8,z:s*1.55});arm.rotation.x=s*-.08;
    block(.75,.18,.36,head,{parent:scene,x:px,y:y+11.9,z:s*3.15});
    block(.6,.02,.28,lens,{parent:scene,x:px,y:y+11.8,z:s*3.15,shadow:false});
   }
  }
  // Overhead sign gantries spanning both carriageways, posts on the outer barriers.
  for(const gnt of I.gantries){
   const y=deckY(gnt.x),beamY=y+6.9;
   for(const s of [-1,1])prism(.2,.22,7.6,steel,{parent:scene,x:gnt.x,y:y+.81+3.4,z:s*(B+.12),sides:10});
   for(const dy of [-.45,.45])block(.18,.18,2*B+.6,steel,{parent:scene,x:gnt.x,y:beamY+dy});
   for(let k=-9;k<=9;k++)block(.06,.9,.06,steel,{parent:scene,x:gnt.x,y:beamY,z:k*.95,shadow:false});
   gnt.east?.forEach((spec,i,list)=>guideSign(scene,spec,{x:gnt.x-.3,y:beamY-1.1,z:list.length===1?4.45:(i?6.35:2.55),face:-1}));
   gnt.west?.forEach((spec,i,list)=>guideSign(scene,spec,{x:gnt.x+.3,y:beamY-1.1,z:list.length===1?-4.45:-(i?6.35:2.55),face:1}));
  }
 }

 // Downtown ahead (+X): towers in brick, stone and glass, two with pyramid and hip roofs. Listed at
 // their real distance and size and pulled in by `skyline.k` towards the road's start.
 const K=I.skyline.k;
 const glass=photoMat('glass-curtain',{color:'#c4ccd6',rough:.3,metal:.3}),stone=photoMat('painted-plaster',{color:'#b8b0a2',rough:.9});
 const towers=[[1900,-120,46,40,181,'pyramid',stone],[2020,40,50,44,179,'hip',stone],[1780,120,40,36,120,null,glass],[2140,-170,36,36,140,null,glass],
  [1700,-60,44,30,90,null,brick],[1960,200,38,34,104,null,glass],[2240,140,40,40,96,null,stone],[1850,-300,40,36,75,null,brick],[2100,-240,34,30,118,null,glass],
  [1640,260,60,40,60,null,brick],[2320,-140,50,40,70,null,brick],[1580,-200,50,40,48,null,plaster]];
 for(let [tx,tz,w,d,h,top,mat] of towers){
  tx=I.skyline.x+(tx-1900)*K;tz*=K;w*=K;d*=K;h*=K;
  block(w,h,d,mat,{parent:scene,x:tx,y:G+h/2,z:tz,tile:(mat===glass?10:4)*K,shadow:false});
  if(top==='pyramid')prism(0,Math.hypot(w,d)/2*.98,26*K,flat('#5d7a70',{rough:.6}),{parent:scene,x:tx,y:G+h+13*K,z:tz,sides:4,ry:PI/4,shadow:false});
  if(top==='hip')prism(Math.min(w,d)*.18,Math.hypot(w,d)/2*.98,18*K,flat('#6a6e74',{rough:.6}),{parent:scene,x:tx,y:G+h+9*K,z:tz,sides:4,ry:PI/4,shadow:false});
 }
 const arch=gatewayArch(0,0,0);arch.scale.setScalar(I.arch.k);arch.position.set(I.arch.x,G,I.arch.z);scene.add(arch);
 return {scene,light:'interstate-summer',shadowMap:4096,ambience:{beds:[],extras:[]},anchors:{},layout:{...INTERSTATE}};
}

/**
 * The Gateway Arch: a weighted catenary 192 m high and wide (centroid y = 211.49 − 20.96 cosh(0.0329 x)
 * in metres, from the NPS equation in feet), an equilateral triangle in section tapering from 16.5 m at
 * the legs to 5.2 m at the top, in stainless steel. Its plane is across the road (along Z), so it is
 * seen face-on from the west.
 */
function gatewayArch(x,ground,z){
 const N=64,P=[],idx=[],steelSkin=new THREE.MeshStandardMaterial({color:'#cfd3d8',metalness:.85,roughness:.28});
 const L=91.2;
 const curve=s=>[s,211.49-20.96*Math.cosh(.03292*s)];
 for(let i=0;i<=N;i++){
  const s=-L+2*L*i/N,[cz,cy]=curve(s),[nz,ny]=curve(s+.01),t=new THREE.Vector2(nz-cz,ny-cy).normalize();
  const side=16.5-(16.5-5.2)*(cy/192),r=side/Math.sqrt(3);
  // The triangle: one vertex towards the inside of the curve, the opposite face outside; across X.
  const nrm=new THREE.Vector2(-t.y,t.x);
  for(let k=0;k<3;k++){
   const a=PI/2+k*2*PI/3,u=Math.cos(a)*r,v=Math.sin(a)*r;
   P.push(x+u,ground+cy+nrm.y*v,z+cz+nrm.x*v);
  }
 }
 for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=i*3+k,b=i*3+(k+1)%3,c=a+3,d=b+3;idx.push(a,c,b,b,c,d);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(idx);g.computeVertexNormals();
 const m=new THREE.Mesh(g,steelSkin);m.material.side=THREE.DoubleSide;return m;
}
