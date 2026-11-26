import * as THREE from 'three';
import { layoutFor } from '../semantics.js';
import { constructionCount } from '../limits.js';
export function lampGenerator(p,{batch,scene,m,random,range,own,shared,layout=layoutFor('lamp',p),visual=null}) {
const b=(...args)=>batch.box(...args);
  const glowTexture=shared('lamp-glow-texture',()=>createGlowTexture(own,Boolean(visual)));
  const glowMaterial=shared('lamp-glow-material',()=>own(new THREE.SpriteMaterial({map:glowTexture,color:visual?.lighting.lampColor??'#ffffff',opacity:visual?visual.lighting.lampIntensity/14:1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:Boolean(visual)})));

  function lamp(x,z,h=3.8) {
    for(const part of layout.physical)b(m[part.role],x+part.position[0],part.position[1],z+part.position[2],...part.size);
    for(const side of [-1,1]){
      const glow=new THREE.Sprite(glowMaterial);glow.geometry=shared('lamp-sprite-geometry',()=>own(glow.geometry.clone()));glow.position.set(x+side*.45,h-.08,z);glow.scale.setScalar(1.6);scene.add(glow);
    }
    if(p.localLight) {
      const light=new THREE.PointLight('#d2e5ee',14,10,2);light.position.set(x,h-.15,z);scene.add(light);
    }
    const pool=new THREE.Mesh(own(new THREE.PlaneGeometry(visual?9:7,visual?9:7)),own(new THREE.MeshBasicMaterial({map:glowTexture,color:visual?.lighting.lampColor??'#ffffff',transparent:true,opacity:visual?Math.min(1,visual.lighting.lampIntensity/40):.14,depthWrite:false,blending:THREE.AdditiveBlending})));pool.rotation.x=-Math.PI/2;pool.position.set(x,.065,z);scene.add(pool);
  }
lamp(0,0,layout.height);
}


function createGlowTexture(own,linearWhite=false){
if(linearWhite){
 const size=96,data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const r=Math.hypot(x+0.5-size/2,y+0.5-size/2)/(size/2),i=(y*size+x)*4;data.set([255,255,255,Math.round(255*Math.max(0,1-r)**5)],i);}
 const texture=own(new THREE.DataTexture(data,size,size));texture.needsUpdate=true;return texture;
}
if(typeof document==='undefined')return makeDataGlow(own);
  const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=96;
  const ctx=glowCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,0,48,48,48);
  gradient.addColorStop(0,'#eaf8ffff');gradient.addColorStop(.08,'#d4eeffaa');gradient.addColorStop(.3,'#b9d9f01b');gradient.addColorStop(1,'#b0d7ee00');ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  return own(new THREE.CanvasTexture(glowCanvas));
}

function makeDataGlow(own){
 const texture=own(new THREE.DataTexture(new Uint8Array([234,248,255,255]),1,1));texture.needsUpdate=true;return texture;
}
