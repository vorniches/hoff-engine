import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { surface } from './materials.js';
import { rng } from '../kit.js';

/**
 * Deciduous street tree: a trunk that forks into limbs, a dark inner crown volume, and leaf cards
 * scattered over it. Cards carry a procedural leaf-cluster texture cut out by alpha, so the crown has a
 * ragged outline with sky showing through instead of a set of smooth balls. Card normals point away
 * from the crown centre, so the crown shades as one volume: lit side, shaded side, darker underside.
 *
 * The inner crown is an icosahedron (the contact model tests it as a sphere). The cards are dressing and
 * are flagged `userData.decal`, so contact checks ignore them.
 */
let leafTexture=null;
export function leafClusterTexture(){
 if(leafTexture)return leafTexture;
 const n=128,data=new Uint8Array(n*n*4),random=rng(4242);
 const greens=[[78,112,52],[92,128,58],[64,96,44],[104,138,66],[72,104,46]];
 // Each leaf: a rotated pointed ellipse with a lighter midrib.
 for(let k=0;k<70;k++){
  const cx=12+random()*(n-24),cy=12+random()*(n-24),len=7+random()*7,wid=len*(.38+random()*.12),a=random()*Math.PI;
  const [r,g,b]=greens[Math.floor(random()*greens.length)],shade=.8+random()*.35,ca=Math.cos(a),sa=Math.sin(a);
  const R=Math.ceil(len)+1;
  for(let y=Math.max(0,Math.floor(cy-R));y<Math.min(n,cy+R);y++)for(let x=Math.max(0,Math.floor(cx-R));x<Math.min(n,cx+R);x++){
   const dx=x-cx,dy=y-cy,u=(dx*ca+dy*sa)/len,v=(-dx*sa+dy*ca)/wid;
   const edge=1-Math.abs(u);if(edge<=0)continue;
   if(v*v>edge*edge*(1.6-.6*edge))continue;          // pointed tips
   const rib=Math.abs(v)<.12?1.12:1,i=(y*n+x)*4,l=shade*rib*(.9+.2*(1-Math.abs(v)));
   data[i]=Math.min(255,r*l);data[i+1]=Math.min(255,g*l);data[i+2]=Math.min(255,b*l);data[i+3]=255;
  }
 }
 // Fade cluster edges so cards do not show square corners.
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=Math.hypot(x-n/2,y-n/2)/(n/2);if(d>.92)data[(y*n+x)*4+3]=0;}
 leafTexture=new THREE.DataTexture(data,n,n,THREE.RGBAFormat);
 leafTexture.colorSpace=THREE.SRGBColorSpace;leafTexture.magFilter=THREE.LinearFilter;leafTexture.minFilter=THREE.LinearMipmapLinearFilter;
 leafTexture.generateMipmaps=true;leafTexture.needsUpdate=true;
 return leafTexture;
}

let cardMaterial=null;
function leafMaterial(){
 return cardMaterial??=new THREE.MeshStandardMaterial({map:leafClusterTexture(),alphaTest:.5,side:THREE.DoubleSide,roughness:.85,vertexColors:true});
}

/**
 * Add a tree to `parent`. `base` is the ground point; `crown` is the crown centre; `size` its radii.
 * Options: seed, trunkHeight (height of the fork above the base).
 */
export function createStreetTree(parent,{base,crown,size=[1.5,1,1.1],seed=1,trunkHeight=2.7}){
 const random=rng(seed*977+31),group=new THREE.Group();group.userData.label='vegetation';parent.add(group);
 const bark=surface('concrete',{color:'#5a4a3c',seed:14}),inside=surface('foliage',{color:'#3f6530',seed:seed%7});
 const fork=new THREE.Vector3(base.x,base.y+trunkHeight,base.z);
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.09,.13,trunkHeight,10),bark);trunk.position.set(base.x,base.y+trunkHeight/2,base.z);
 trunk.castShadow=trunk.receiveShadow=true;group.add(trunk);
 const c=new THREE.Vector3(...crown),[rx,ry,rz]=size;
 for(let l=0;l<4;l++){
  const a=l/4*Math.PI*2+random(),tip=new THREE.Vector3(c.x+Math.cos(a)*rx*.55,c.y-ry*.1+random()*ry*.4,c.z+Math.sin(a)*rz*.5);
  const dir=tip.clone().sub(fork),len=dir.length(),limb=new THREE.Mesh(new THREE.CylinderGeometry(.035,.065,len,7),bark);
  limb.position.copy(fork).addScaledVector(dir,.5);limb.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());
  limb.castShadow=limb.receiveShadow=true;group.add(limb);
 }
 // Inner volume: dark, slightly lumpy, smaller than the card shell so it reads as depth between leaves.
 const core=new THREE.Mesh(new THREE.IcosahedronGeometry(1,2),inside);core.position.copy(c);core.scale.set(rx*.72,ry*.72,rz*.72);
 core.castShadow=core.receiveShadow=true;group.add(core);
 // Leaf cards over an ellipsoid shell, denser on top.
 const cards=[],color=new THREE.Color(),count=70+Math.floor(random()*20);
 for(let i=0;i<count;i++){
  const u=random()*Math.PI*2,v=Math.acos(1-2*Math.pow(random(),.8)),r=.7+random()*.35;
  const n=new THREE.Vector3(Math.cos(u)*Math.sin(v),Math.cos(v),Math.sin(u)*Math.sin(v));
  const p=new THREE.Vector3(n.x*rx*r,n.y*ry*r,n.z*rz*r).add(c);
  const s=.55+random()*.45,q=new THREE.PlaneGeometry(s,s);
  // Face roughly outward, with a random twist so cards cross each other.
  const m=new THREE.Matrix4().lookAt(p,c,new THREE.Vector3(0,1,0));
  q.applyMatrix4(new THREE.Matrix4().makeRotationZ(random()*Math.PI*2)).applyMatrix4(new THREE.Matrix4().makeRotationX((random()-.5)*1.2)).applyMatrix4(m.setPosition(p));
  const pos=q.attributes.position,nor=q.attributes.normal,col=new Float32Array(pos.count*3);
  const tint=.85+random()*.3,warm=random()*.08;color.setRGB(tint+warm,tint,tint-warm);
  for(let k=0;k<pos.count;k++){
   const out=new THREE.Vector3(pos.getX(k)-c.x,(pos.getY(k)-c.y)*1.4,pos.getZ(k)-c.z).normalize();
   nor.setXYZ(k,out.x,out.y,out.z);col[k*3]=color.r;col[k*3+1]=color.g;col[k*3+2]=color.b;
  }
  q.setAttribute('color',new THREE.BufferAttribute(col,3));cards.push(q);
 }
 const leaves=new THREE.Mesh(mergeGeometries(cards),leafMaterial());
 leaves.castShadow=leaves.receiveShadow=true;leaves.userData.decal=true;group.add(leaves);
 return group;
}
