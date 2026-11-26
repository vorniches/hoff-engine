import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Shared construction helpers for story locations, actors and props. */
const materialCache=new Map();
export function mat(color,{rough=.85,metal=0,emissive=null,emissiveIntensity=1,flat=false,side=THREE.FrontSide}={}){
 const key=[color,rough,metal,emissive,emissiveIntensity,flat,side].join('|');
 if(!materialCache.has(key))materialCache.set(key,new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal,emissive:emissive??'#000000',emissiveIntensity:emissive?emissiveIntensity:0,flatShading:flat,side}));
 return materialCache.get(key);
}
const outlineMaterial=new THREE.MeshBasicMaterial({color:'#1b1d22',side:THREE.BackSide});
/** Inverted-hull outline gives actors and props a drawn, schematic edge. */
export function outline(mesh,width=.025){
 const shell=new THREE.Mesh(mesh.geometry,outlineMaterial);
 mesh.geometry.computeBoundingSphere();
 const r=Math.max(mesh.geometry.boundingSphere.radius,.05);shell.scale.setScalar(1+width/r);
 shell.castShadow=false;shell.receiveShadow=false;shell.userData.outline=true;mesh.add(shell);return mesh;
}
/** `surface` marks the box top as a support for actors and props (true or a support name). */
export function box(w,h,d,material,{x=0,y=0,z=0,parent=null,shadow=true,line=0,surface=false}={}){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);if(surface)mesh.userData.surface=surface;
 mesh.castShadow=shadow;mesh.receiveShadow=true;if(line)outline(mesh,line);parent?.add(mesh);return mesh;
}
/** Box with rounded edges; `r` is the edge radius. */
export function rbox(w,h,d,material,{r=.02,seg=3,x=0,y=0,z=0,parent=null,shadow=true,line=0,surface=false}={}){
 const mesh=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2,h/2,d/2)),material);mesh.position.set(x,y,z);if(surface)mesh.userData.surface=surface;
 mesh.castShadow=shadow;mesh.receiveShadow=true;if(line)outline(mesh,line);parent?.add(mesh);return mesh;
}
export function cyl(rt,rb,h,material,{x=0,y=0,z=0,parent=null,seg=12,shadow=true,line=0}={}){
 const mesh=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg),material);mesh.position.set(x,y,z);
 mesh.castShadow=shadow;mesh.receiveShadow=true;if(line)outline(mesh,line);parent?.add(mesh);return mesh;
}
export function sphere(r,material,{x=0,y=0,z=0,parent=null,shadow=true,line=0,seg=16}={}){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,seg,Math.round(seg*.75)),material);mesh.position.set(x,y,z);
 mesh.castShadow=shadow;mesh.receiveShadow=true;if(line)outline(mesh,line);parent?.add(mesh);return mesh;
}
export function capsule(r,len,material,{parent=null,line=0}={}){
 const mesh=new THREE.Mesh(new THREE.CapsuleGeometry(r,len,6,12),material);mesh.castShadow=true;mesh.receiveShadow=true;if(line)outline(mesh,line);parent?.add(mesh);return mesh;
}
/**
 * Canvas-backed texture with a redraw callback, used for signs, screens and billboards.
 * `draw(ctx, state, width, height)` always works in full-size coordinates.
 * Screens pass `pixel` (> 1): the canvas is that many times smaller, colours are snapped to
 * `levels` steps per channel and the texture is magnified without smoothing, so the picture reads
 * as a low-resolution display with hard pixels instead of crisp vector text.
 */
export function canvasTexture(width,height,draw,{pixel=1,levels=0}={}){
 const cw=Math.max(1,Math.round(width/pixel)),ch=Math.max(1,Math.round(height/pixel));
 const canvas=document.createElement('canvas');canvas.width=cw;canvas.height=ch;
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
 if(pixel>1){texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestMipmapLinearFilter;}
 const ctx=canvas.getContext('2d',{willReadFrequently:levels>0});
 const api={canvas,texture,ctx,state:undefined,set(state){
  if(state===api.state)return;api.state=state;
  ctx.setTransform(cw/width,0,0,ch/height,0,0);draw(ctx,state,width,height);ctx.setTransform(1,0,0,1,0,0);
  if(levels>0)posterize(ctx,cw,ch,levels);
  texture.needsUpdate=true;
 }};
 return api;
}
function posterize(ctx,w,h,levels){
 const image=ctx.getImageData(0,0,w,h),d=image.data,step=255/(levels-1);
 for(let i=0;i<d.length;i+=4)for(let c=0;c<3;c++)d[i+c]=Math.round(Math.round(d[i+c]/step)*step);
 ctx.putImageData(image,0,0);
}
/** Deterministic pseudo-random generator for stable layouts. */
export function rng(seed){let s=seed>>>0;return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
export const ease={
 linear:t=>t,
 inOut:t=>t<.5?2*t*t:1-(-2*t+2)**2/2,
 out:t=>1-(1-t)**3,
 in:t=>t*t*t,
};
export const clamp01=t=>Math.min(1,Math.max(0,t));
