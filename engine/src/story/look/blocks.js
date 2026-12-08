import * as THREE from 'three';
import { canvasTexture } from '../kit.js';
import { photoTexture, tileUV, tileBoxUV } from './photo.js';

/**
 * Building blocks of the 2000-era look (docs/story-art-direction.md): flat-shaded, low-polygon meshes
 * with small palettized photo textures at a fixed world scale, and additive light geometry.
 *
 * `tile` is the size in metres of one texture repeat. Materials are cached, so sets and props that ask
 * for the same texture and tint share one material.
 */
const cache=new Map();

/** Flat-shaded material with a photo texture (`name`, or null for plain colour) tinted by `color`. */
export function photoMat(name,{color='#ffffff',rough=.85,metal=0,side=THREE.FrontSide,emissive=null,emissiveIntensity=1,transparent=false,opacity=1}={}){
 const key=[name,color,rough,metal,side,emissive,emissiveIntensity,transparent,opacity].join('|');
 if(!cache.has(key))cache.set(key,new THREE.MeshStandardMaterial({map:name?photoTexture(name):null,color,roughness:rough,metalness:metal,flatShading:true,side,
  emissive:emissive??'#000000',emissiveIntensity:emissive?emissiveIntensity:0,transparent,opacity}));
 return cache.get(key);
}
/** Plain flat-shaded colour. */
export const flat=(color,options={})=>photoMat(null,{color,...options});

function finish(mesh,{x=0,y=0,z=0,rx=0,ry=0,rz=0,parent=null,shadow=true,surface=false}){
 mesh.position.set(x,y,z);mesh.rotation.set(rx,ry,rz);mesh.castShadow=shadow;mesh.receiveShadow=true;
 if(surface)mesh.userData.surface=surface;parent?.add(mesh);return mesh;
}
/**
 * Box centred at (x, y, z); every face gets the same texel size. `material` may be an array of six
 * (px, nx, py, ny, pz, nz). A ready `geometry` replaces the box and keeps its own UVs.
 */
export function block(w,h,d,material,{tile=1,geometry=null,...place}={}){
 return finish(new THREE.Mesh(geometry??tileBoxUV(new THREE.BoxGeometry(w,h,d),w,h,d,tile),material),place);
}
/** Prism (`sides` faces, default 8) centred at (x, y, z); rTop/rBottom are corner radii. */
export function prism(rTop,rBottom,h,material,{sides=8,tile=1,open=false,...place}={}){
 const r=Math.max(rTop,rBottom),g=new THREE.CylinderGeometry(rTop,rBottom,h,sides,1,open);
 tileUV(g,sides*2*r*Math.sin(Math.PI/sides)/tile,h/tile);
 return finish(new THREE.Mesh(g,material),place);
}
/** Faceted ball: an icosahedron with `detail` subdivisions. */
export function gem(r,material,{detail=1,...place}={}){
 return finish(new THREE.Mesh(new THREE.IcosahedronGeometry(r,detail),material),place);
}
/** Plane facing +Z, w × h metres. The texture covers it once (signs, screens, posters), or repeats every `tile` metres. */
export function panel(w,h,material,{tile=null,...place}={}){
 const g=new THREE.PlaneGeometry(w,h);if(tile)tileUV(g,w/tile,h/tile);
 return finish(new THREE.Mesh(g,material),{shadow:false,...place});
}
/** Gable roof: a triangular prism `w` wide (along X), `d` deep, `h` high, ridge along X, base at y. */
export function gable(w,d,h,material,{tile=1,overhang=.25,...place}={}){
 const W=w+overhang*2,D=d+overhang*2,shape=new THREE.Shape([new THREE.Vector2(-D/2,0),new THREE.Vector2(D/2,0),new THREE.Vector2(0,h)]);
 const g=new THREE.ExtrudeGeometry(shape,{depth:W,bevelEnabled:false});g.translate(0,0,-W/2);g.rotateY(Math.PI/2);
 // Planar UVs from world-size coordinates, so the tiles keep their size on both slopes.
 const pos=g.attributes.position,uv=g.attributes.uv;
 for(let i=0;i<pos.count;i++){const px=pos.getX(i),py=pos.getY(i),pz=pos.getZ(i);uv.setXY(i,px/tile,(Math.hypot(pz,py))/tile);}
 g.computeVertexNormals();
 return finish(new THREE.Mesh(g,material),place);
}

/** Make a material additive light geometry: no depth write, no tone mapping. */
export function glow(material){
 material.transparent=true;material.depthWrite=false;material.blending=THREE.AdditiveBlending;material.toneMapped=false;return material;
}
let corona=null;
/** Soft round light texture for coronas and halos. */
export function coronaTexture(){
 if(corona)return corona;
 // The radial gradient computed directly (white, alpha 1 → .55 at a quarter → 0 at the rim), so a car
 // with lamps can also be built where there is no canvas (the unit tests run in Node).
 const n=32,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const r=Math.hypot(x+.5-n/2,y+.5-n/2)/(n/2),a=r<.25?1-r/.25*.45:r<1?.55*(1-(r-.25)/.75):0,i=(y*n+x)*4;
  data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(a*255);
 }
 corona=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);corona.colorSpace=THREE.SRGBColorSpace;
 corona.magFilter=THREE.LinearFilter;corona.minFilter=THREE.LinearFilter;corona.needsUpdate=true;
 return corona;
}
/** Corona sprite: a lamp's glow as additive geometry. */
export function coronaSprite(color,size,{x=0,y=0,z=0,parent=null,opacity=1}={}){
 const s=new THREE.Sprite(glow(new THREE.SpriteMaterial({map:coronaTexture(),color,opacity})));
 s.position.set(x,y,z);s.scale.setScalar(size);parent?.add(s);return s;
}
let beam=null;
/** Light shaft texture: bright at the top, fading down and to the sides. */
export function beamTexture(){
 if(beam)return beam;
 const t=canvasTexture(32,64,(ctx,_,w,h)=>{
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,h);
  for(let y=0;y<h;y++){const v=(1-y/h)**1.3;const g=ctx.createLinearGradient(0,0,w,0);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.5,`rgba(255,255,255,${v})`);g.addColorStop(1,'rgba(0,0,0,1)');ctx.fillStyle=g;ctx.fillRect(0,y,w,1);}
 });t.set(1);return beam=t.texture;
}
