import * as THREE from 'three';

/**
 * World-space surface materials for story locations and props.
 *
 * `surface(kind, options)` returns a cached MeshStandardMaterial (MeshPhysicalMaterial for car paint
 * and aluminium) whose shader is extended through `onBeforeCompile` with procedural, seeded patterns.
 * Static scenery computes patterns from the world position, so grain has the same size on every mesh
 * whatever its dimensions. Moving props pass `space:'object'` so patterns ride with the mesh; vertical
 * gradients (dust near the ground) still use world height, which does not change while driving.
 *
 * No image assets: the same options give the same pixels on every run and every seek.
 * Patterns are built for a 9:16 phone frame: large shapes (slabs, patches, grime band, worn edges)
 * carry the read on wide shots; fine grain is low contrast and fades out once it gets smaller than a pixel.
 *
 * Box edges are found from the geometry itself: for an unsegmented box the absolute vertex position is
 * the half extent at every vertex, so its interpolation gives the distance to the nearest edge. Rounded
 * boxes add their curved normals. This is only used by kinds or options that ask for edge wear.
 */

const COMMON=/* glsl */`
varying vec3 vSW;varying vec3 vSP;varying vec3 vSN;varying vec3 vSO;varying vec3 vSHalf;varying vec3 vSNO;varying vec3 vSOrigin;
uniform vec3 uBase;uniform vec3 uAlt;uniform float uSeed;uniform float uTint;uniform vec4 uA;uniform vec4 uB;
float sH2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float sH3(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);}
float sN(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(sH3(i),sH3(i+vec3(1,0,0)),f.x),mix(sH3(i+vec3(0,1,0)),sH3(i+vec3(1,1,0)),f.x),f.y),
  mix(mix(sH3(i+vec3(0,0,1)),sH3(i+vec3(1,0,1)),f.x),mix(sH3(i+vec3(0,1,1)),sH3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float sF(vec3 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*sN(p);p=p*2.03+17.1;a*=.5;}return s/.875;}
// Noise at frequency f, centred on zero, fading out when one cell is smaller than about a pixel.
float sGrain(vec3 p,float f){float fw=length(fwidth(p))*f;return (sN(p*f)-.5)*(1.-smoothstep(.35,1.,fw));}
// Box-filtered pulse train: lines of half width w around integers of x, averaged over the pixel.
float sPulseI(float x,float w){return floor(x+w)*2.*w+min(fract(x+w),2.*w);}
float sLine(float x,float w){float fw=max(fwidth(x),1e-4);return clamp((sPulseI(x+fw*.5,w)-sPulseI(x-fw*.5,w))/fw,0.,1.);}
float sLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Worn edges of box-like meshes, within w object units of an edge, broken up by noise.
float sEdge(float w){
 vec3 d=max(vSHalf-abs(vSO),0.);float lo=min(d.x,min(d.y,d.z)),hi=max(d.x,max(d.y,d.z)),mid=d.x+d.y+d.z-lo-hi;
 vec3 n=abs(normalize(vSNO));float curved=smoothstep(.97,.8,max(n.x,max(n.y,n.z)));
 float e=max(1.-smoothstep(0.,w,mid),curved);
 return clamp(e*(.55+.9*sN(vSO*45.+uSeed)),0.,1.);
}
`;

const VERTEX_DECL='varying vec3 vSW;varying vec3 vSP;varying vec3 vSN;varying vec3 vSO;varying vec3 vSHalf;varying vec3 vSNO;varying vec3 vSOrigin;';
const VERTEX_BODY=/* glsl */`
 vec4 sWp=vec4(transformed,1.);
 #ifdef USE_INSTANCING
  sWp=instanceMatrix*sWp;
 #endif
 sWp=modelMatrix*sWp;
 vSW=sWp.xyz;vSO=transformed;vSHalf=abs(transformed);vSNO=objectNormal;vSOrigin=(modelMatrix*vec4(0.,0.,0.,1.)).xyz;
 #ifdef S_OBJECT
  vSP=transformed;vSN=objectNormal;
 #else
  vSP=vSW;vSN=normalize(mat3(modelMatrix)*objectNormal);
 #endif
`;

/**
 * Pattern code per kind. Inputs: P pattern position, N pattern normal, W world position, uBase, uAlt,
 * uSeed, uTint, uA, uB, the material's `roughness`. Outputs: sCol (linear colour), sRough and sMetal
 * (negative keeps the material value).
 */
const CODE={
 // uA: wheel track centres |z| (x, y), track half width (z), patch share (w).
 asphalt:`
  vec3 c=uBase*(1.+sGrain(P,22.)*.07+(sF(P*.32+uSeed)-.5)*.16);
  vec2 g=P.xz/vec2(4.3,2.7),cell=floor(g),f=fract(g);float h=sH2(cell+uSeed);
  vec2 a=vec2(sH2(cell+3.1),sH2(cell+7.7))*.4,b=a+.3+vec2(sH2(cell+1.3),sH2(cell+5.9))*.55;
  float patchA=step(1.-uA.w,h)*step(a.x,f.x)*step(f.x,min(b.x,.97))*step(a.y,f.y)*step(f.y,min(b.y,.97));
  // Long utility trenches along the street.
  vec2 g2=vec2(P.x/14.+.37,P.z/1.3),c2=floor(g2),f2=fract(g2);
  float trench=step(.88,sH2(c2+uSeed*1.7))*step(.15,f2.y)*step(f2.y,.62)*step(.08,f2.x)*step(f2.x,.9);
  float pat=max(patchA,trench);
  c=mix(c,uBase*mix(vec3(.62,.61,.6),vec3(1.12,1.1,1.07),step(.8,sH2(cell+11.)))*(1.+sGrain(P,30.)*.05),pat*.9);
  float az=abs(P.z),tr=max(1.-smoothstep(uA.z*.25,uA.z,abs(az-uA.x)),1.-smoothstep(uA.z*.25,uA.z,abs(az-uA.y)));
  tr*=.55+.45*sN(P*vec3(.5,1.,2.5)+uSeed);
  sCol=c*(1.+tr*.22*(1.-pat*.6));sRough=.95-tr*.12;`,
 // uA: slab size x/z, slab origin x/|z|. uB: dark band |z| from/to, band darkening, seam half width (m).
 'concrete-slab':`
  float az=abs(P.z);vec2 g=vec2((P.x-uA.z)/uA.x,(az-uA.w)/uA.y),cell=floor(g);
  float seam=max(sLine(g.x,uB.w/uA.x),sLine(g.y,uB.w/uA.y));
  float h=sH2(cell+uSeed);
  vec3 c=uBase*(1.+(h-.5)*.13*uTint)*mix(vec3(1.),vec3(1.025,1.,.965),sH2(cell+9.1));
  c*=1.+sGrain(P,28.)*.12+sGrain(P,6.)*.1+(sF(P*.55+uSeed)-.5)*.12;
  c*=1.-smoothstep(.6,.8,sF(P*vec3(.7,1.,.7)+uSeed*3.))*.13;
  float band=step(uB.x,az)*step(az,uB.y);c*=1.-band*uB.z;
  sCol=c*(1.-seam*.38);sRough=.9;`,
 // uA: edge width (m), edge lightening.
 concrete:`
  vec3 c=uBase*(1.+sGrain(P,26.)*.12+sGrain(P,7.)*.08+(sF(P*1.6+uSeed)-.5)*.09+(sF(P*.25+uSeed)-.5)*.1);
  float e=uA.x>0.?sEdge(uA.x):0.;
  sCol=c*(1.+e*uA.y);sRough=.9-e*.12;`,
 // uA: bottom y, top y, board height (0 = plaster), sun fade. uB: grime band height, blotches, stucco grain.
 facade:`
  float t=clamp((W.y-uA.x)/max(uA.y-uA.x,.1),0.,1.);
  vec3 c=uBase;float l=sLum(c);vec3 faded=mix(c,vec3(l),.4)*1.14+.025;
  c=mix(c,faded,uA.w*(.3+.7*t));
  float bl=smoothstep(.56,.74,sF(P*vec3(.42,.85,.42)+uSeed*5.));c=mix(c,faded*1.06,bl*uB.y);
  float vert=1.-abs(N.y);
  if(uA.z>0.){float yb=(W.y-uA.x)/uA.z,fb=fract(yb),fw=fwidth(yb);
   float lap=mix(1.-fb,.5,clamp(fw*1.5,0.,1.));c*=1.-vert*(.07*lap+.2*sLine(yb,.035));}
  c*=1.+sGrain(P,38.)*uB.z+(sF(P*2.6+uSeed)-.5)*uB.z;
  float gh=W.y-uA.x,gb=1.-smoothstep(uB.x*.55,uB.x*(.9+.5*sN(P*vec3(1.6,0.,1.6)+uSeed)),gh);
  c=mix(c,vec3(sLum(c))*.6+vec3(.012,.01,.008),gb*.55*vert);
  sCol=c;sRough=.86;`,
 // uA: edge width (object units), worn edge darkening.
 'wood-paint':`
  vec3 c=uBase*(1.+sGrain(P,30.)*.05+(sF(P*vec3(.9,3.,.9)+uSeed)-.5)*.07);
  float e=uA.x>0.?sEdge(uA.x):0.;
  sCol=mix(c,c*.76,e*uA.y);sRough=.74;`,
 foliage:`
  float h=sH3(floor(vSOrigin*5.)+uSeed);
  vec3 c=uBase*mix(vec3(.8,.9,.84),vec3(1.14,1.08,.9),h);
  float fw=length(fwidth(P));
  float leaves=mix(sN(P*7.+uSeed)*.6+sN(P*17.)*.4,.5,smoothstep(.06,.18,fw));
  sCol=c*(.74+.5*smoothstep(.22,.82,leaves));sRough=.88;`,
 // uA: dust top height (world m), dust amount, edge wear width. uAlt: dust colour.
 'car-paint':`
  vec3 c=uBase*(1.+sGrain(P,40.)*.02);
  float dn=sF(P*vec3(1.8,5.,1.8)+uSeed);
  float dust=(1.-smoothstep(uA.x*.3,uA.x*(.75+.5*dn),W.y))*uA.y;
  dust+=uA.y*.25*smoothstep(.6,.95,N.y)*sF(P*3.+uSeed);
  dust=clamp(dust,0.,1.);
  sCol=mix(c,uAlt,dust);sRough=mix(roughness,.9,dust);`,
 // uA: edge wear width, edge lightening.
 rubber:`
  vec3 c=uBase*(1.+sGrain(P,50.)*.08);
  float e=uA.x>0.?sEdge(uA.x):0.;
  sCol=c*(1.+e*uA.y)+e*uA.y*.006;sRough=.92;`,
 'plastic-rough':`
  vec3 c=uBase*(1.+sGrain(P,70.)*.1+(sF(P*6.+uSeed)-.5)*.1);
  float e=uA.x>0.?sEdge(uA.x):0.;
  sCol=mix(c,c*1.8+vec3(.035,.036,.038),e*uA.y);sRough=.74+e*.08;`,
 'plastic-smooth':`
  sCol=uBase*(1.+sGrain(P,40.)*.02);`,
 aluminium:`
  float fw=length(fwidth(P));
  sCol=uBase*(1.+(sN(P*vec3(300.,6.,6.))-.5)*.05*(1.-smoothstep(.002,.006,fw)));`,
 // uA: interior amount (house windows: blinds and curtains seen through the pane; 0 for vehicles).
 glass:`
  vec3 c=uBase;
  if(uA.x>0.){
   vec2 q=vSO.xy/max(vSHalf.xy,vec2(1e-3));float hw=sH3(floor(vSOrigin*3.)+uSeed);
   float level=1.-(.2+1.1*fract(hw*7.13)),blind=step(.3,hw)*step(level,q.y);
   float slats=sLine(q.y*vSHalf.y/.035,.12);
   vec3 blindCol=mix(vec3(.62,.58,.5),vec3(.42,.46,.47),fract(hw*3.7))*(1.-slats*.3);
   float curtain=step(.7,fract(hw*11.3))*smoothstep(.45,.62,abs(q.x));
   vec3 curtainCol=mix(vec3(.42,.16,.13),vec3(.2,.29,.38),fract(hw*5.1));
   c=mix(c,blindCol*.55,blind*uA.x);c=mix(c,curtainCol*.6,curtain*uA.x);
  }
  sCol=c;sRough=roughness+.08*smoothstep(.55,.85,sF(P*1.5+uSeed));`,
 metal:`
  sCol=uBase*(1.+sGrain(P,30.)*.05);sRough=clamp(roughness+(sF(P*4.+uSeed)-.5)*.16,.05,1.);`,
 // Kraft board: an even matte colour with faint mottling and slightly crushed, darker edges. No grain lines:
 // directional fibre noise reads as wood.
 cardboard:`
  float e=sEdge(.012);
  sCol=uBase*(1.+(sF(P*4.+uSeed)-.5)*.07+sGrain(P,90.)*.03)*(1.-e*.1);sRough=.97;`,
 // uA: paint coverage. uAlt: colour underneath (the road).
 marking:`
  float er=sF(P*vec3(1.2,1.,5.)+uSeed)+sGrain(P,24.)*.5;
  float keep=smoothstep(.36,.6,er)*uA.x;
  sCol=mix(uAlt,uBase,keep);sRough=mix(.95,.7,keep);`,
 // uA: course height, brick length, mortar half width (m). uAlt: mortar colour.
 brick:`
  float row=floor(W.y/uA.x);vec2 g=vec2((P.x+P.z)/uA.y+row*.5,W.y/uA.x);
  float mortar=max(sLine(g.x,uA.z/uA.y),sLine(g.y,uA.z/uA.x));
  float h=sH2(floor(g)+uSeed);
  vec3 c=uBase*(1.+(h-.5)*.22*uTint)*(1.+sGrain(P,30.)*.08);
  c=mix(c,uBase*vec3(1.08,1.04,1.02),smoothstep(.55,.75,sF(P*.4+uSeed))*.3);
  sCol=mix(c,uAlt,mortar*.85);sRough=.92;`,
};

const KINDS={
 asphalt:{code:'asphalt',color:'#575450',rough:.95,a:[1.4,3.0,.45,.35]},
 'concrete-slab':{code:'concrete-slab',color:'#c9c3b8',rough:.9,a:[1.6,1.5,0,5],b:[4.7,5,.1,.008]},
 concrete:{code:'concrete',color:'#c4bfb5',rough:.9,a:[0,.2]},
 'paint-siding':{code:'facade',color:'#7fb3c9',rough:.86,a:[0,10,.2,.55],b:[.55,.35,.035]},
 plaster:{code:'facade',color:'#e0c9a6',rough:.88,a:[0,10,0,.45],b:[.6,.4,.07]},
 'wood-paint':{code:'wood-paint',color:'#f2efe8',rough:.74,a:[0,.5]},
 foliage:{code:'foliage',color:'#5f8f3e',rough:.88},
 'car-paint':{code:'car-paint',color:'#c0392b',rough:.42,metal:.25,physical:true,clearcoat:.7,clearcoatRoughness:.18,a:[.75,.45,0],alt:'#9c8f7b'},
 rubber:{code:'rubber',color:'#1b1c1e',rough:.92,a:[0,.6]},
 'plastic-rough':{code:'plastic-rough',color:'#1d2024',rough:.74,a:[.018,.8]},
 'plastic-smooth':{code:'plastic-smooth',color:'#d8dadc',rough:.3},
 aluminium:{code:'aluminium',color:'#c5c9ce',rough:.32,metal:.9,physical:true},
 glass:{code:'glass',color:'#2b3640',rough:.05,metal:.35,a:[0]},
 metal:{code:'metal',color:'#9aa0a6',rough:.4,metal:.75},
 cardboard:{code:'cardboard',color:'#a98559',rough:.95},
 marking:{code:'marking',color:'#e8c14e',rough:.7,a:[.9],alt:'#575450'},
 brick:{code:'brick',color:'#a8604a',rough:.92,a:[.076,.215,.006],alt:'#c9bfb0'},
};
export const SURFACE_KINDS=Object.freeze(Object.keys(KINDS));

const cache=new Map();
const vec4=(v=[],d=[])=>new THREE.Vector4(...[0,1,2,3].map(i=>v[i]??d[i]??0));

/**
 * Cached material of a surface kind.
 * Options: color, alt (secondary colour: dust, mortar, the road under a marking), seed, tint (per-cell
 * variation strength), space ('world' | 'object'), rough, metal, side, flat, emissive, emissiveIntensity,
 * and per-kind parameters `a` and `b` (see CODE) or their named forms:
 *  facades: bottom, top (world y of the building's base and top), boards, fade, grime, blotches;
 *  concrete, wood-paint, rubber, plastic-rough: edge (wear width), edgeAmount;
 *  car-paint: dust (top height), dustAmount, clearcoat;
 *  concrete-slab: slab [x,z], origin [x,|z|], band [from,to], bandShade, seam;
 *  asphalt: tracks [|z|,|z|], trackWidth, patches;
 *  glass: interior (blinds and curtains behind house windows, 0..1).
 */
export function surface(kind,options={}){
 const def=KINDS[kind];if(!def)throw new Error(`Unknown surface kind "${kind}"`);
 const key=kind+'|'+JSON.stringify(options,Object.keys(options).sort());
 if(cache.has(key))return cache.get(key);
 const o=options,a=[...(def.a??[])],b=[...(def.b??[])];
 const set=(arr,i,v)=>{if(v!==undefined)arr[i]=v;};
 if(def.code==='facade'){set(a,0,o.bottom);set(a,1,o.top);set(a,2,o.boards);set(a,3,o.fade);set(b,0,o.grime);set(b,1,o.blotches);}
 if(['concrete','wood-paint','rubber','plastic-rough'].includes(def.code)){set(a,0,o.edge);set(a,1,o.edgeAmount);}
 if(def.code==='car-paint'){set(a,0,o.dust);set(a,1,o.dustAmount);}
 if(def.code==='concrete-slab'){if(o.slab){a[0]=o.slab[0];a[1]=o.slab[1];}if(o.origin){a[2]=o.origin[0];a[3]=o.origin[1];}if(o.band){b[0]=o.band[0];b[1]=o.band[1];}set(b,2,o.bandShade);set(b,3,o.seam);}
 if(def.code==='asphalt'){if(o.tracks){a[0]=o.tracks[0];a[1]=o.tracks[1];}set(a,2,o.trackWidth);set(a,3,o.patches);}
 if(def.code==='marking')set(a,0,o.coverage);
 if(def.code==='glass')set(a,0,o.interior);
 if(o.a)o.a.forEach((v,i)=>a[i]=v);if(o.b)o.b.forEach((v,i)=>b[i]=v);
 const params={color:'#ffffff',roughness:o.rough??def.rough,metalness:o.metal??def.metal??0,side:o.side??THREE.FrontSide};
 if(o.flat)params.flatShading=true;
 if(o.emissive){params.emissive=o.emissive;params.emissiveIntensity=o.emissiveIntensity??1;}
 if(o.transparent){params.transparent=true;params.opacity=o.opacity??1;params.depthWrite=false;}
 const physical=def.physical||o.clearcoat!==undefined;
 if(physical){params.clearcoat=o.clearcoat??def.clearcoat??0;params.clearcoatRoughness=def.clearcoatRoughness??.2;}
 const material=physical?new THREE.MeshPhysicalMaterial(params):new THREE.MeshStandardMaterial(params);
 const space=o.space??'world';
 material.name=`surface:${kind}`;
 if(space==='object')material.defines={S_OBJECT:''};
 const uniforms={
  uBase:{value:new THREE.Color(o.color??def.color)},uAlt:{value:new THREE.Color(o.alt??def.alt??'#808080')},
  uSeed:{value:((o.seed??0)*12.9898)%97.31},uTint:{value:o.tint??1},uA:{value:vec4(a)},uB:{value:vec4(b)},
 };
 material.userData.surface={kind,space,uniforms};
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,uniforms);
  shader.vertexShader=inject(shader.vertexShader,'#include <common>','#include <common>\n'+VERTEX_DECL);
  shader.vertexShader=inject(shader.vertexShader,'#include <fog_vertex>','#include <fog_vertex>\n'+VERTEX_BODY);
  shader.fragmentShader=inject(shader.fragmentShader,'#include <common>','#include <common>\n'+COMMON);
  shader.fragmentShader=inject(shader.fragmentShader,'#include <color_fragment>',`#include <color_fragment>
   vec3 P=vSP,N=normalize(vSN),W=vSW;vec3 sCol=uBase;float sRough=-1.,sMetal=-1.;
   {${CODE[def.code]}}
   diffuseColor.rgb*=sCol;`);
  shader.fragmentShader=inject(shader.fragmentShader,'#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(sRough>=0.)roughnessFactor=sRough;');
  shader.fragmentShader=inject(shader.fragmentShader,'#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(sMetal>=0.)metalnessFactor=sMetal;');
 };
 material.customProgramCacheKey=()=>`surface:${def.code}:${space}`;
 cache.set(key,material);
 return material;
}

function inject(source,anchor,replacement){
 if(!source.includes(anchor))throw new Error(`surface material: shader anchor "${anchor}" not found`);
 return source.replace(anchor,replacement);
}

/** Number of distinct surface materials created so far (for tests and diagnostics). */
export function surfaceCacheSize(){return cache.size;}

let streakTexture=null;
/**
 * Alpha map (read from the green channel) for grime streaks under window sills: a few vertical runs that fade downward.
 * Built from a seeded generator into a DataTexture, so it needs no DOM.
 */
export function streakAlpha(){
 if(streakTexture)return streakTexture;
 const w=64,h=64,data=new Uint8Array(w*h*4);let s=91;const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
 const runs=Array.from({length:9},()=>({x:r()*w,width:1.5+r()*4,len:.35+r()*.65,strength:.45+r()*.55}));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const v=y/(h-1); // 1 at the top (under the sill), 0 at the bottom
  let a=Math.max(0,(v-.75)/.25)*.5; // a soft dark band right under the sill
  for(const run of runs){const d=Math.abs(x-run.x)/run.width;if(d<1){const fall=Math.max(0,(v-(1-run.len))/run.len);a=Math.max(a,(1-d*d)*fall**1.4*run.strength);}}
  const edge=Math.min(1,x/6,(w-1-x)/6);
  const i=(y*w+x)*4,alpha=Math.round(255*Math.min(1,a*edge));data[i]=data[i+1]=data[i+2]=alpha;data[i+3]=255;
 }
 streakTexture=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);
 streakTexture.magFilter=THREE.LinearFilter;streakTexture.minFilter=THREE.LinearMipmapLinearFilter;streakTexture.generateMipmaps=true;streakTexture.needsUpdate=true;
 return streakTexture;
}
