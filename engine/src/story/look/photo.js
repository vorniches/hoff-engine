import * as THREE from 'three';

/**
 * Photo textures for the 2000-era look: small palettized images (128 px, a few dozen colours), tiled
 * at a fixed world scale and magnified without smoothing, so surfaces show the hard texels and banding
 * of an 8-bit texture of that time.
 *
 * `photoTexture(name)` returns one shared texture per image in `textures/` and starts loading it in the
 * browser; `photoTexturesReady()` resolves when every requested image is in. Geometry carries the
 * world scale in its UVs (see `tileUV` and `tileBoxUV`), so one texture serves meshes of any size.
 * Sources and licences of the images: textures/SOURCES.md.
 */
const cache=new Map(),pending=new Set();

export function photoTexture(name){
 if(cache.has(name))return cache.get(name);
 const texture=new THREE.Texture();texture.name=name;texture.colorSpace=THREE.SRGBColorSpace;
 texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
 texture.magFilter=THREE.NearestFilter;texture.minFilter=THREE.NearestMipmapLinearFilter;
 cache.set(name,texture);
 if(typeof document!=='undefined'){
  const url=new URL(`../textures/${name}.png`,import.meta.url);
  const job=new THREE.ImageLoader().loadAsync(url.href).then(image=>{texture.image=image;texture.needsUpdate=true;}).catch(error=>{throw new Error(`Photo texture ${name} failed to load from ${url.href}`,{cause:error});}).finally(()=>pending.delete(job));
  pending.add(job);
 }
 return texture;
}

/** Resolves when every photo texture requested so far has loaded. */
export function photoTexturesReady(){return Promise.all([...pending]);}

/** Scale the UVs of a geometry: `u` and `v` texture repeats across it. */
export function tileUV(geometry,u,v=u){
 const uv=geometry.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*u,uv.getY(i)*v);
 uv.needsUpdate=true;return geometry;
}

/** UVs of an unsegmented BoxGeometry in metres divided by `tile`: every face gets the same texel size. */
export function tileBoxUV(geometry,w,h,d,tile=2){
 const uv=geometry.attributes.uv,faces=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];
 for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*faces[f][0]/tile,uv.getY(i)*faces[f][1]/tile);}
 uv.needsUpdate=true;return geometry;
}
