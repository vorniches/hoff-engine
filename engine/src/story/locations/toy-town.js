import * as THREE from 'three';
import { rng } from '../kit.js';
import { photoMat, flat, block, prism, gable, coronaSprite, glow } from '../look/blocks.js';

/**
 * A small town of an early online world: chunky pastel houses with tiled roofs along one paved street,
 * a canal with a bridge, a square with a fountain, lamps, trees and low hills around. The 2000-era look
 * with saturated colours, so it reads as a game world next to the "real" sets.
 *
 * Coordinates: ground y = 0 (the street is 2 cm higher). The street runs along X from x = -21 to 21,
 * z in [-2.5, 2.5]. Two plazas widen it to the north (z down to -6.5) at TOWN.west and TOWN.east, where
 * stories put their kiosks facing +Z. The canal crosses at x = TOWN.canal (3 m wide) under a bridge.
 * The square with the fountain lies south of the street around TOWN.square.
 */
export const TOWN={west:[-14,-4.6],east:[14,-4.6],canal:-6,square:[4,7],street:2.5};
const PI=Math.PI;

export function createToyTown(){
 const scene=new THREE.Scene(),random=rng(23);
 const grass=photoMat('grass',{color:'#9ad070',rough:.95}),paving=photoMat('paving',{color:'#e0d8c8',rough:.9}),stone=photoMat('bricks',{color:'#c8b8a0',rough:.85});
 const C=TOWN.canal,CW=1.5;
 // Ground on both sides of the canal; the canal bed and water between.
 block(C-CW+40,.2,90,grass,{parent:scene,x:(-40+C-CW)/2,y:-.1,z:0,tile:2,surface:'town.ground'});
 block(40-(C+CW),.2,90,grass,{parent:scene,x:(40+C+CW)/2,y:-.1,z:0,tile:2,surface:'town.ground'});
 block(CW*2,.1,90,flat('#3a4a30',{rough:1}),{parent:scene,x:C,y:-.65,z:0});
 const water=new THREE.Mesh(new THREE.PlaneGeometry(CW*2,90),new THREE.MeshStandardMaterial({color:'#3060c0',emissive:'#1030a0',emissiveIntensity:.5,roughness:.15,metalness:.3,flatShading:true}));
 water.rotation.x=-PI/2;water.position.set(C,-.35,0);scene.add(water);
 for(const sx of [-1,1])block(.3,.6,90,stone,{parent:scene,x:C+sx*(CW+.15),y:-.3,z:0,tile:1});
 // Street and plazas.
 block(C-CW+21,.04,TOWN.street*2,paving,{parent:scene,x:(-21+C-CW)/2,y:.02,tile:1.5,surface:'town.street'});
 block(21-(C+CW),.04,TOWN.street*2,paving,{parent:scene,x:(21+C+CW)/2,y:.02,tile:1.5,surface:'town.street'});
 for(const [x] of [TOWN.west,TOWN.east])block(9,.04,4.2,paving,{parent:scene,x,y:.021,z:-4.6,tile:1.5,surface:'town.plaza'});
 // Bridge: a deck over the canal with low walls.
 block(CW*2+.6,.3,TOWN.street*2,stone,{parent:scene,x:C,y:-.13,tile:1,surface:'town.bridge'});
 for(const sz of [-1,1])block(CW*2+.6,.55,.25,stone,{parent:scene,x:C,y:.27,z:sz*(TOWN.street+.12),tile:1});
 // The square with a fountain.
 const [sqx,sqz]=TOWN.square;
 block(10,.04,8,paving,{parent:scene,x:sqx,y:.021,z:sqz,tile:1.5,surface:'town.square'});
 prism(1.7,1.8,.5,stone,{parent:scene,x:sqx,y:.25,z:sqz,sides:8});
 prism(1.5,1.5,.05,new THREE.MeshStandardMaterial({color:'#4080e0',emissive:'#2050c0',emissiveIntensity:.6,roughness:.1,flatShading:true}),{parent:scene,x:sqx,y:.46,z:sqz,sides:8});
 prism(.25,.35,1.2,stone,{parent:scene,x:sqx,y:.9,z:sqz,sides:8});
 prism(.7,.5,.2,stone,{parent:scene,x:sqx,y:1.55,z:sqz,sides:8});
 coronaSprite('#80c0ff',1.6,{parent:scene,x:sqx,y:1.8,z:sqz,opacity:.5});

 // Houses: two rows, the north one behind the plazas, the south one past the square.
 const walls=['#ff8a70','#70b8ff','#ffd840','#80e060','#e080ff','#ffa840','#50e0c0'];
 const roofs=['#c04030','#4060c0','#a03a8a','#3a8a5a','#c07020'];
 const lit=flat('#ffe090',{emissive:'#ffc860',emissiveIntensity:1.4}),door=photoMat('wood',{color:'#7a4a2a'});
 const house=(x,z,face)=>{
  const w=3.4+random()*2,h=2.8+random()*1.4,d=3.6+random()*1.2,g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=face;scene.add(g);
  const wallM=photoMat('plaster',{color:walls[Math.floor(random()*walls.length)],rough:.9});
  block(w,h,d,wallM,{parent:g,y:h/2,tile:1.5});
  gable(w,d,1.2+random()*.8,photoMat('roof-tiles',{color:roofs[Math.floor(random()*roofs.length)],rough:.85}),{parent:g,y:h,tile:1.2});
  block(.9,1.7,.08,door,{parent:g,x:(random()-.5)*w*.4,y:.85,z:d/2+.02,tile:.8});
  for(const side of [-1,1]){const wx=side*w*.3;block(.7,.7,.06,lit,{parent:g,x:wx,y:h*.62,z:d/2+.02,shadow:false});block(.86,.08,.12,flat('#ffffff'),{parent:g,x:wx,y:h*.62-.4,z:d/2+.04});}
  if(random()<.6)block(.5,1,.5,stone,{parent:g,x:w*.25,y:h+.9,z:-d*.15});   // chimney
 };
 for(let x=-24;x<=24;x+=5.6){if(Math.abs(x-C)<3)continue;house(x+random()*.6,x>TOWN.west[0]-5&&x<TOWN.west[0]+5||x>TOWN.east[0]-5&&x<TOWN.east[0]+5?-9.6:-6.4,0);}
 for(let x=-24;x<=24;x+=5.8){if(Math.abs(x-C)<3)continue;if(x>sqx-8&&x<sqx+8){house(x,sqz+6.5,PI);continue;}house(x+random()*.6,5.6,PI);}

 // Lamps along the street; a few carry real lights.
 const pole=flat('#2a2a36',{rough:.5,metal:.6}),bulb=flat('#fff0c0',{emissive:'#ffd880',emissiveIntensity:2});
 let k=0;
 for(let x=-20;x<=20;x+=6.5){
  for(const sz of [-1,1]){
   const z=sz*(TOWN.street+.4)+(sz<0?0:0),px=x+(sz>0?3.2:0);if(Math.abs(px-C)<2.2)continue;
   prism(.06,.08,3.2,pole,{parent:scene,x:px,y:1.6,z,sides:6});
   block(.32,.32,.32,bulb,{parent:scene,x:px,y:3.35,z,shadow:false});
   coronaSprite('#ffd890',1.4,{parent:scene,x:px,y:3.35,z});
   if(k++%2===0){const l=new THREE.PointLight('#ffc870',6,9,1.6);l.position.set(px,3.2,z);scene.add(l);}
  }
 }
 // Trees and hills.
 const leaf=photoMat('grass',{color:'#5aa040',rough:.9}),trunk=photoMat('wood',{color:'#7a5030'});
 const tree=(x,z,s=1)=>{prism(.12*s,.16*s,1.2*s,trunk,{parent:scene,x,y:.6*s,z,sides:5});prism(0,1.1*s,2.4*s,leaf,{parent:scene,x,y:2.3*s,z,sides:6,tile:1});prism(0,.8*s,1.6*s,leaf,{parent:scene,x,y:3.3*s,z,sides:6,tile:1});};
 for(let i=0;i<26;i++){const x=(random()-.5)*56,z=random()<.5?-12-random()*12:10+random()*12;if(Math.abs(x-C)<2.5)continue;tree(x,z,.8+random()*.6);}
 for(const [x,z] of [[-10,4],[9,4.2],[-18,-3.4],[18,3.8]])tree(x,z,.9);
 const hill=photoMat('grass',{color:'#6ab050',rough:1});
 for(let i=0;i<14;i++){const a=i/14*PI*2,r=55+random()*15;prism(0,12+random()*10,8+random()*10,hill,{parent:scene,x:Math.cos(a)*r,y:4,z:Math.sin(a)*r,sides:7,tile:6});}

 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 return {scene,light:'game-night',ambience:{beds:[],extras:[]},anchors:{},layout:{...TOWN}};
}
