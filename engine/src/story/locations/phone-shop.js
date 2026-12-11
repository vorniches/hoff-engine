import * as THREE from 'three';
import { photoMat, flat, block, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { canvasTexture } from '../kit.js';

/**
 * A small mobile phone shop of the early 2000s, in the engine's 2000-era look: a light tiled floor, white
 * walls with a coloured band, a wall of slatted shelves stacked to the ceiling with phone boxes behind
 * the counter, a glass-topped counter with handsets under the glass, and a shop window onto a sunny
 * street.
 *
 * Coordinates: floor y = 0, room x in [-2.4, 2.4], z in [-2.0, 2.0], ceiling at 2.8. The box wall is the
 * back wall (z = -2.0). The counter top (support 'shop.counter') runs along X at SHOP.counterZ,
 * SHOP.counterY high. 'shop.seller' stands behind it facing +Z; 'shop.customer' in front facing -Z, and
 * 'shop.queue1', 'shop.queue2' behind the customer.
 */
export const SHOP={counterY:1.0,counterZ:-.85,shelfZ:-1.85};
const X0=-2.4,X1=2.4,Z0=-2.0,Z1=2.0,CEIL=2.8,PI=Math.PI,PI2=PI/2;

/**
 * A printed retail phone box: white and blue card with a small label, 0.2 × 0.1 × 0.06 m. With `print`
 * ({drawFront(ctx, w, h), side, top}) the front is the story's own print (a toy's box) and the card is
 * tinted `side` and `top`.
 */
const prints=new Map();
export function phoneBoxMaterials(print=null){
 if(print){
  if(!prints.has(print)){
   const art=canvasTexture(96,128,(ctx,_,w,h)=>print.drawFront(ctx,w,h),{pixel:1});art.set('front');art.texture.magFilter=THREE.NearestFilter;
   const side=photoMat('cardboard',{color:print.side??'#e8eef4',rough:.8}),top=photoMat('cardboard',{color:print.top??print.side??'#e8eef4',rough:.8});
   prints.set(print,[side,side,top,side,new THREE.MeshStandardMaterial({map:art.texture,roughness:.6}),side]);
  }
  return prints.get(print);
 }
 const side=photoMat('cardboard',{color:'#e8eef4',rough:.8}),front=photoMat('phone-box',{rough:.6}),top=photoMat('cardboard',{color:'#3a64a8',rough:.8});
 return [side,side,top,side,front,side];
}

/**
 * Option `stock` ({print, size: [w, h, d], fill: 0..1, seed}) dresses the box wall with another product
 * (a toy shop at Christmas): boxes of that size and print, `fill` the share of shelf places still stocked.
 */
export function createPhoneShop({stock=null}={}){
 const scene=new THREE.Scene(),S=SHOP;
 const tiles=photoMat('floor-tiles',{color:'#d8d6ce',rough:.5}),wallM=photoMat('painted-plaster',{color:'#f2f0ea',rough:.9});
 const band=photoMat('painted-plaster',{color:'#2f5aa0',rough:.8}),birch=photoMat('wood',{color:'#dccab8',rough:.7}),chrome=flat('#c8ccd0',{metal:.8,rough:.3});
 block(X1-X0,.1,Z1-Z0,tiles,{parent:scene,y:-.05,tile:.6,surface:'shop.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,photoMat('ceiling-tiles',{color:'#f4f2ec'}),{parent:scene,y:CEIL+.05,tile:1.2});
 const lightM=photoMat('ceiling-tiles',{color:'#ffffff',emissive:'#fffaf0',emissiveIntensity:1.2});
 for(const x of [-1.4,0,1.4])for(const z of [-1.1,.6])block(.6,.02,.6,lightM,{parent:scene,x,y:CEIL-.005,z,shadow:false});
 const room=new THREE.PointLight('#fff6ea',3.2,9,1.2);room.position.set(0,2.5,-.3);scene.add(room);
 for(const [w,x,z,ry] of [[Z1-Z0,X0,0,PI2],[Z1-Z0,X1,0,PI2],[X1-X0,0,Z0,0]]){
  const sx=x+(ry?(x<0?-.05:.05):0),sz=z+(ry?0:-.05);
  block(w,CEIL,.1,wallM,{parent:scene,x:sx,y:CEIL/2,z:sz,ry,tile:1.2});
  block(w,.22,.02,band,{parent:scene,x:sx+(ry?(x<0?.06:-.06):0),y:2.45,z:sz+(ry?0:.06),ry});
 }
 // Front (z = Z1): the shop window and the glass door onto the street.
 const glassM=new THREE.MeshStandardMaterial({color:'#a8c0d0',transparent:true,opacity:.18,roughness:.05,metalness:.2});
 panel(X1-X0,CEIL,glassM,{parent:scene,y:CEIL/2,z:Z1,ry:PI});
 panel(9,4.2,new THREE.MeshBasicMaterial({map:photoTexture('view-street-day')}),{parent:scene,y:1.6,z:Z1+2.2,ry:PI});
 for(const x of [X0,-1.2,0,1.2,X1])block(.06,CEIL,.08,chrome,{parent:scene,x,y:CEIL/2,z:Z1});
 block(X1-X0,.08,.08,chrome,{parent:scene,y:CEIL-.04,z:Z1});block(X1-X0,.3,.1,flat('#b8bcc0'),{parent:scene,y:.15,z:Z1});
 const sun=new THREE.SpotLight('#fff0d8',10,8,.8,.7,1.2);sun.position.set(.5,3.2,Z1+1.5);sun.target.position.set(0,0,0);scene.add(sun,sun.target);
 // The box wall: slatted panels, shelves stacked with phone boxes to the ceiling.
 block(X1-X0-.4,CEIL-.3,.04,photoMat('wood',{color:'#e8e4dc',rough:.7}),{parent:scene,y:(CEIL-.3)/2+.15,z:Z0+.03,tile:.8});
 const box=phoneBoxMaterials(stock?.print);
 const [bw,bh,bd]=stock?.size??[.1,.2,.06],rows=stock?Math.min(6,Math.floor((CEIL-.75)/(bh+.06))):6,pitch=stock?bh+.06:.33;
 let k=(stock?.seed??7)*7919;const r=()=>((k=(k*9301+49297)%233280)/233280);
 for(let row=0;row<rows;row++){
  const y=.6+row*pitch;
  block(X1-X0-.5,.02,.3,birch,{parent:scene,y,z:S.shelfZ+.05,tile:.6});
  for(let c=0;c<40;c++){
   const x=X0+.4+bw/2+c*(bw+.035)+(row%2)*.05;if(x>X1-.4)break;
   for(let s=0;s<Math.max(1,Math.floor(.24/bd));s++){
    if(stock&&r()>(stock.fill??1))continue;
    block(bw,bh,bd,box,{parent:scene,x,y:y+.01+bh/2,z:S.shelfZ+.15-bd/2-s*(bd+.01),ry:stock?(r()-.5)*.08:0});
   }
  }
 }
 // The counter: birch front, a glass top over a display tray of handsets (the shop's printed price cards).
 const cz=S.counterZ;
 block(3.2,S.counterY-.06,.6,birch,{parent:scene,y:(S.counterY-.06)/2,z:cz,tile:.7});
 block(3.2,.08,.02,band,{parent:scene,y:S.counterY-.3,z:cz+.31});
 block(3.24,.02,.64,new THREE.MeshStandardMaterial({color:'#c8e0e8',transparent:true,opacity:.35,roughness:.05}),{parent:scene,y:S.counterY-.01,z:cz,surface:'shop.counter'});
 block(3.1,.02,.5,photoMat('cloth',{color:'#203050',rough:1}),{parent:scene,y:S.counterY-.1,z:cz});
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={
  'shop.seller':{p:[0,cz-.55],ry:0,kind:'spot',work:{kind:'serve',socket:'gripR',view:{eye:[1.35,1.56,1.26],focus:[0,1.18,.62],fov:48}}},
  'shop.customer':{p:[0,cz+.62],ry:PI,kind:'spot'},
  'shop.queue1':{p:[.15,cz+1.35],ry:PI,kind:'spot'},
  'shop.queue2':{p:[-.1,cz+2.05],ry:PI,kind:'spot'},
 };
 return {scene,light:'midday',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...SHOP}};
}
