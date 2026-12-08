import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { photoTexture } from './photo.js';

/**
 * Plants of the Victorian mallee, built the way games around 2000 built vegetation: faceted trunks with a
 * photo texture and foliage as alpha-tested cards cut from photographed leaves (scripts/outback-textures.py).
 *
 * - `createMallee`: a mallee eucalypt. Three to seven thin stems rise from one woody knob at the ground,
 *   leaning out and bending once, smooth pale bark; each stem ends in a flat, open clump of pendant
 *   grey-green leaf cards, so the crowns join into a loose umbrella with sky between them. 3–7 m high.
 * - `createSaltbush`: a knee-high silver-grey mound (crossed cards).
 * - `createSpinifex`: a hummock of straw-coloured grass (crossed cards fanning out).
 *
 * Every builder adds its geometry to a `Vegetation` batch instead of the scene: a stretch of scrub is
 * thousands of plants, so the batch merges them into a few meshes per material (`batch.build(parent)`).
 * `far: true` builds a cheap version (one stem, two crossed cards) for the plants towards the horizon.
 * Deterministic per seed.
 */
const PI=Math.PI;
const rand=seed=>{let s=(seed*2654435761+12345)>>>0;return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};

const materials={};
function cardMaterial(name,color){
 const key=name+color;
 if(!materials[key]){
  const map=photoTexture(name);
  const m=new THREE.MeshStandardMaterial({map,color,roughness:.95,side:THREE.DoubleSide,alphaTest:.5,vertexColors:true});
  // Shadows follow the cut-out, not the card.
  m.userData.depth=new THREE.MeshDepthMaterial({map,alphaTest:.5,depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
  materials[key]=m;
 }
 return materials[key];
}
function barkMaterial(color){
 const key='bark'+color;
 materials[key]??=new THREE.MeshStandardMaterial({map:photoTexture('gum-bark'),color,roughness:.9,flatShading:true,vertexColors:true});
 return materials[key];
}

/** Geometry gathered per material and merged at the end. */
export class Vegetation{
 constructor(){this.parts=new Map();}
 add(material,geometry){
  if(!this.parts.has(material))this.parts.set(material,[]);
  // Merging needs the same attributes everywhere: give plain geometry a white colour.
  if(!geometry.attributes.color){const n=geometry.attributes.position.count;geometry.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));}
  this.parts.get(material).push(geometry.index?geometry.toNonIndexed():geometry);
 }
 /** Merge into meshes under `parent`; returns them. Large batches are split into chunks of `chunk` geometries. */
 build(parent,{label='vegetation',chunk=4000,shadow=true}={}){
  const meshes=[];
  for(const [material,list] of this.parts){
   for(let i=0;i<list.length;i+=chunk){
    const mesh=new THREE.Mesh(mergeGeometries(list.slice(i,i+chunk)),material);
    mesh.castShadow=shadow;mesh.receiveShadow=true;mesh.userData.label=label;
    // Foliage is dressing: contact checks ignore it, as they ignore leaf cards of street trees.
    mesh.userData.decal=true;
    if(material.userData.depth)mesh.customDepthMaterial=material.userData.depth;
    parent.add(mesh);meshes.push(mesh);
   }
  }
  this.parts.clear();
  return meshes;
 }
}

function tint(geometry,color){
 const n=geometry.attributes.position.count,c=new Float32Array(n*3);
 for(let i=0;i<n;i++){c[i*3]=color.r;c[i*3+1]=color.g;c[i*3+2]=color.b;}
 geometry.setAttribute('color',new THREE.BufferAttribute(c,3));return geometry;
}

/** A tapered five-sided stem from `a` to `b` (Vector3), UVs in metres of bark. */
function stem(a,b,r0,r1,sides=5){
 const dir=b.clone().sub(a),len=dir.length();
 const g=new THREE.CylinderGeometry(r1,r0,len,sides,1,true);
 const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*r0*6,uv.getY(i)*len*.9);
 g.translate(0,len/2,0);
 g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
 g.translate(a.x,a.y,a.z);
 return g;
}

/** A leaf card of `w` × `h` centred at `p`, turned `yaw` about the vertical and tipped `tilt` towards horizontal. */
function card(p,w,h,yaw,tilt=0,roll=0,centre=null){
 const g=new THREE.PlaneGeometry(w,h);
 g.rotateZ(roll);g.rotateX(-tilt);g.rotateY(yaw);g.translate(p.x,p.y,p.z);
 // Normals point out of the clump and up, so a crown shades as one volume and no card goes black from below.
 if(centre){
  const pos=g.attributes.position,nor=g.attributes.normal,v=new THREE.Vector3();
  for(let i=0;i<pos.count;i++){v.set(pos.getX(i)-centre.x,(pos.getY(i)-centre.y)*1.5+.6,pos.getZ(i)-centre.z).normalize();nor.setXYZ(i,v.x,v.y,v.z);}
 }
 return g;
}

/**
 * A mallee eucalypt at (x, z) on ground height `y`. Options: `height` (to the top of the crown), `stems`,
 * `spread` (how far the crowns reach out), `seed`, `far`, `dead` (bare stems, no crown).
 */
export function createMallee(batch,{x=0,z=0,y=0,height=5,stems=null,spread=null,seed=1,far=false,dead=false}={}){
 const r=rand(seed),bark=barkMaterial('#ffffff'),leaves=cardMaterial('mallee-leaves','#ffffff');
 const leafTone=new THREE.Color().setHSL(.17+r()*.05,.1+r()*.08,.78+r()*.14);
 const barkTone=new THREE.Color().setHSL(.07+r()*.04,.1+r()*.1,.5+r()*.18);
 if(far){
  const top=new THREE.Vector3(x,y+height*.55,z);
  batch.add(bark,tint(stem(new THREE.Vector3(x,y,z),top,.07,.04,4),barkTone));
  const w=height*(.9+r()*.5),h=height*.55,a=r()*PI;
  const c=new THREE.Vector3(x,y+height*.6,z);
  for(let k=0;k<3;k++)batch.add(leaves,tint(card(new THREE.Vector3(x,y+height*.72,z),w,h,a+k*PI/3,0,0,c),leafTone));
  return;
 }
 const n=stems??(3+Math.floor(r()*5)),reach=spread??height*(.32+r()*.18);
 // The lignotuber: a low woody knob the stems rise from.
 const knob=new THREE.DodecahedronGeometry(.14+r()*.06,0);knob.scale(1.5,.5,1.3);knob.translate(x,y+.02,z);
 batch.add(bark,tint(knob,barkTone.clone().lerp(new THREE.Color('#5a4032'),.6)));
 for(let s=0;s<n;s++){
  const a=s/n*PI*2+r()*.8,lean=.12+r()*.28,h=height*(.62+r()*.25);
  const base=new THREE.Vector3(x+Math.cos(a)*.12,y+.05,z+Math.sin(a)*.12);
  // One bend half way up: the lower stem leans out more, the upper one straightens towards the light.
  const mid=new THREE.Vector3(base.x+Math.cos(a)*h*lean*.75,y+h*.5,base.z+Math.sin(a)*h*lean*.75);
  const out=reach*(.55+r()*.45);
  const tip=new THREE.Vector3(x+Math.cos(a)*out,y+h,z+Math.sin(a)*out);
  const r0=.05+r()*.04;
  // Old bark is darker and redder low down; the upper stems are pale and smooth.
  batch.add(bark,tint(stem(base,mid,r0,r0*.75),barkTone.clone().lerp(new THREE.Color('#7a5a48'),.35)));
  batch.add(bark,tint(stem(mid,tip,r0*.75,r0*.35),barkTone));
  if(dead)continue;
  // A short side branch off the upper stem.
  const side=a+(r()-.5)*1.6,twig=new THREE.Vector3(tip.x+Math.cos(side)*reach*.35,tip.y-.2+r()*.4,tip.z+Math.sin(side)*reach*.35);
  batch.add(bark,tint(stem(mid.clone().lerp(tip,.6),twig,r0*.4,r0*.2,4),barkTone));
  // The clump: flat and open, wider than tall, hanging a little below the stem tips.
  const clumps=[tip,twig];
  for(const c of clumps){
   const size=height*(.24+r()*.12);
   const tone=leafTone.clone().offsetHSL((r()-.5)*.02,0,(r()-.5)*.08);
   for(let k=0;k<5;k++){
    const p=new THREE.Vector3(c.x+(r()-.5)*size*.7,c.y-size*.18+(r()-.5)*size*.25,c.z+(r()-.5)*size*.7);
    batch.add(leaves,tint(card(p,size*(1+r()*.4),size*(.7+r()*.3),r()*PI,k>=3?.55+r()*.3:(r()-.5)*.5,(r()-.5)*.4,c),tone));
   }
  }
 }
}

/** A saltbush mound at (x, z): knee-high silver-grey crossed cards. */
export function createSaltbush(batch,{x=0,z=0,y=0,size=1,seed=1}={}){
 const r=rand(seed),m=cardMaterial('saltbush-leaves','#ffffff');
 const w=(.9+r()*.6)*size,h=w*.62,a=r()*PI,tone=new THREE.Color().setHSL(.18+r()*.05,.06+r()*.06,.62+r()*.1);
 for(let k=0;k<3;k++)batch.add(m,tint(card(new THREE.Vector3(x,y+h/2-.03,z),w,h,a+k*PI/3,0,0,new THREE.Vector3(x,y,z)),tone));
}

/** A hummock of spinifex at (x, z): straw-coloured blades fanning out of the sand. */
export function createSpinifex(batch,{x=0,z=0,y=0,size=1,seed=1}={}){
 const r=rand(seed),m=cardMaterial('spinifex-blades','#ffffff');
 const w=(.8+r()*.7)*size,h=w*.7,a=r()*PI,tone=new THREE.Color().setHSL(.12+r()*.03,.18+r()*.1,.42+r()*.1);
 for(let k=0;k<3;k++)batch.add(m,tint(card(new THREE.Vector3(x,y+h/2-.02,z),w,h,a+k*PI/3,0,0,new THREE.Vector3(x,y,z)),tone));
}
