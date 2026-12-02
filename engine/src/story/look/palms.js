import * as THREE from 'three';
import { photoTexture } from './photo.js';

/**
 * Washingtonia fan palm, the street palm of Los Angeles, built the way games around 2000 built trees:
 * a faceted trunk with a photo texture, an open cone for the skirt of dead fronds, and the crown as a
 * dozen alpha-tested leaf cards on short stalks, each folded once so the outer half droops. Textures
 * are cut from public-domain photos by `scripts/palm-textures.py` (trunk boots, skirt, one fan leaf).
 *
 * `height` is to the top of the trunk; the crown adds about a metre and a half. `dry` (0..1) is how
 * much of the skirt hangs down the trunk (street palms are often trimmed). Deterministic per `seed`.
 */
const mats={};
function cardMaterial(name,color){
 const key=name+color;
 if(!mats[key]){
  const map=photoTexture(name);
  mats[key]=new THREE.MeshStandardMaterial({map,color,roughness:.9,flatShading:true,side:THREE.DoubleSide,alphaTest:.5});
  // Shadows follow the cut-out, not the card.
  mats[key+':depth']=new THREE.MeshDepthMaterial({map,alphaTest:.5,depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide});
 }
 return [mats[key],mats[key+':depth']];
}
function trunkMaterial(color){
 const key='trunk'+color;
 mats[key]??=new THREE.MeshStandardMaterial({map:photoTexture('palm-trunk'),color,roughness:.95,flatShading:true});
 return mats[key];
}
const rand=seed=>{let s=(seed*2654435761)>>>0;return ()=>((s=(s*1664525+1013904223)>>>0)/4294967296);};

/** A leaf card: `width` across the fan, `length` from stalk to tip, folded at `fold` of its length by `bend` radians. */
function leafGeometry(width,length,fold=.45,bend=.6){
 const g=new THREE.PlaneGeometry(width,length,1,2);
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const v=p.getY(i)/length+.5; // 0 at the stalk, 1 at the tip
  let y=v*length,z=0;
  if(v>fold){const r=(v-fold)*length;y=fold*length+Math.cos(bend)*r;z=-Math.sin(bend)*r;}
  p.setXYZ(i,p.getX(i),y,z);
 }
 g.computeVertexNormals();return g;
}

export function createFanPalm(parent,{x=0,z=0,height=13,seed=1,dry=.5,lean=.04}={}){
 const r=rand(seed),g=new THREE.Group();g.position.set(x,0,z);parent.add(g);
 const tilt=[(r()-.5)*2*lean,(r()-.5)*2*lean];
 const body=new THREE.Group();body.rotation.set(tilt[0],0,tilt[1]);g.add(body);
 // Trunk: seven faces, a little wider at the foot; the boot texture repeats twice around, every 2.6 m up.
 const trunkGeo=new THREE.CylinderGeometry(.17,.24,height,7,1,true);
 const uv=trunkGeo.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2,uv.getY(i)*height/2.6);
 const trunk=new THREE.Mesh(trunkGeo,trunkMaterial('#e0d0bc'));trunk.position.y=height/2;trunk.castShadow=true;trunk.receiveShadow=true;body.add(trunk);
 // Skirt of dead fronds under the crown.
 const skirtLength=1.3+dry*2.6;
 const [skirtMat,skirtDepth]=cardMaterial('palm-skirt','#9c8a6c');
 const skirtGeo=new THREE.CylinderGeometry(.3,.52,skirtLength,9,1,true);
 const su=skirtGeo.attributes.uv;for(let i=0;i<su.count;i++)su.setX(i,su.getX(i)*3);
 const skirt=new THREE.Mesh(skirtGeo,skirtMat);skirt.customDepthMaterial=skirtDepth;skirt.position.y=height-skirtLength/2+.05;skirt.castShadow=true;body.add(skirt);
 // Crown: fronds on stalks, the young ones pointing up, the old ones hanging out and down.
 const [leafMat,leafDepth]=cardMaterial('palm-frond','#d8e0c8');
 const stalkMat=trunkMaterial('#8a7a5a');
 const crown=new THREE.Group();crown.position.y=height+.1;body.add(crown);
 const count=16+Math.floor(r()*5);
 for(let i=0;i<count;i++){
  const k=i/count,yaw=i*2.399+r()*.4;
  // Elevation of the stalk: from nearly vertical (young) to below horizontal (old).
  const elev=1.3-k*2.2+(r()-.5)*.25,stalk=.55+r()*.35,width=1.5+r()*.4,len=.95+r()*.2;
  const arm=new THREE.Group();arm.rotation.y=yaw;crown.add(arm);
  const tip=new THREE.Group();tip.rotation.x=-(Math.PI/2-elev);arm.add(tip); // +Y of `tip` points along the stalk
  const s=new THREE.Mesh(new THREE.BoxGeometry(.05,stalk,.03),stalkMat);s.position.y=stalk/2;tip.add(s);
  const leaf=new THREE.Mesh(leafGeometry(width,len,.45,.35+k*.7),leafMat);
  leaf.customDepthMaterial=leafDepth;leaf.castShadow=true;
  // The fan faces up and out; roll it a little so neighbours do not line up.
  leaf.position.y=stalk-.05;leaf.rotation.set(-.35,0,(r()-.5)*.5);tip.add(leaf);
 }
 // Dead fronds hang straight down over the top of the skirt, brown, folded against it.
 const [deadMat,deadDepth]=cardMaterial('palm-frond','#a07e52');
 for(let i=0;i<6;i++){
  const arm=new THREE.Group();arm.rotation.y=i*1.05+r()*.5;crown.add(arm);
  const leaf=new THREE.Mesh(leafGeometry(1.2+r()*.3,1.0,.3,.25),deadMat);leaf.customDepthMaterial=deadDepth;leaf.castShadow=true;
  leaf.position.set(0,-.1,.38);leaf.rotation.set(Math.PI-.18-r()*.15,0,(r()-.5)*.4);arm.add(leaf);
 }
 return g;
}
