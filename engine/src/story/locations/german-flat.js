import * as THREE from 'three';
import { photoMat, flat, block, prism, panel, coronaSprite } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A rented flat in a German town in the evening, in the engine's 2000-era look: laminate floor, woodchip
 * wallpaper, a window with net curtains onto a lit street, a pine dining table under a pendant lamp with
 * a laptop on it, a sofa against the side wall, a shelf unit, a radiator, a rug.
 *
 * Coordinates: floor y = 0, room x in [-2.0, 2.0], z in [-1.8, 1.8], ceiling at 2.5. The window is in the
 * back wall (z = -1.8). The table top (support 'flat.table') is centred at FLAT.table, FLAT.tableY high;
 * its chair (seat 'flat.chair') faces -Z, the window.
 */
export const FLAT={tableY:.74,table:[.3,-.95],chair:[.3,-.3]};
const X0=-2.0,X1=2.0,Z0=-1.8,Z1=1.8,CEIL=2.5,PI=Math.PI,PI2=PI/2;

export function createGermanFlat(){
 const scene=new THREE.Scene(),F=FLAT;
 const floor=photoMat('wood-floor',{color:'#c8a678',rough:.6}),paper=photoMat('woodchip',{color:'#ece4d0',rough:.95});
 const pine=photoMat('wood',{color:'#d0b8a0',rough:.7}),white=photoMat('plastic',{color:'#ecebe6',rough:.6});
 block(X1-X0,.1,Z1-Z0,floor,{parent:scene,y:-.05,tile:1.0,surface:'flat.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,photoMat('plaster',{color:'#f0ece2'}),{parent:scene,y:CEIL+.05,tile:1.2});
 for(const [w,x,z,ry] of [[Z1-Z0,X0,0,PI2],[Z1-Z0,X1,0,PI2],[X1-X0,0,Z1,0]])block(w,CEIL,.1,paper,{parent:scene,x:x+(ry?(x<0?-.05:.05):0),y:CEIL/2,z:z+(ry?0:.05),ry,tile:1});
 // Window: white uPVC frame, a tilt-and-turn sash, net curtains, the street at night.
 const wx=.3,ww=1.5,wh=1.35,sill=.85;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]])block(b-a,CEIL,.1,paper,{parent:scene,x:(a+b)/2,y:CEIL/2,z:Z0-.05,tile:1});
 block(ww,sill,.1,paper,{parent:scene,x:wx,y:sill/2,z:Z0-.05});block(ww,CEIL-sill-wh,.1,paper,{parent:scene,x:wx,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.05});
 panel(ww+2.4,wh+1.4,new THREE.MeshBasicMaterial({map:photoTexture('view-street-night')}),{parent:scene,x:wx,y:sill+wh/2,z:Z0-1.6});
 for(const dx of [-ww/2,0,ww/2])block(.07,wh,.08,white,{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0,shadow:false});
 for(const y of [sill,sill+wh])block(ww+.07,.07,.08,white,{parent:scene,x:wx,y,z:Z0,shadow:false});
 block(ww+.2,.03,.22,photoMat('plaster',{color:'#e8e4dc'}),{parent:scene,x:wx,y:sill-.01,z:Z0+.09});
 const net=new THREE.MeshStandardMaterial({map:photoTexture('cloth'),color:'#f4f2ea',transparent:true,opacity:.55,roughness:1,side:THREE.DoubleSide});
 for(let k=0;k<10;k++){const p=panel(ww/10+.02,wh*.95,net,{parent:scene,x:wx-ww/2+(k+.5)*ww/10,y:sill+wh*.52,z:Z0+.13});p.rotation.y=(k%2?.25:-.25);}
 // Radiator under the window.
 block(1.1,.5,.08,photoMat('metal-panels',{color:'#eeece4',metal:.2}),{parent:scene,x:wx,y:.42,z:Z0+.1,tile:.4});
 // Dining table with the pendant lamp over it, two chairs.
 const [tx,tz]=F.table;
 block(1.1,.04,.75,pine,{parent:scene,x:tx,y:F.tableY-.02,z:tz,tile:.7,surface:'flat.table'});
 for(const [ox,oz] of [[-.5,-.32],[.5,-.32],[-.5,.32],[.5,.32]])block(.05,F.tableY-.04,.05,pine,{parent:scene,x:tx+ox,y:(F.tableY-.04)/2,z:tz+oz});
 chair(scene,F.chair,PI,pine,'flat.chair.seat');chair(scene,[tx-.75,tz],PI2,pine,null);
 block(.008,CEIL-1.65,.008,flat('#e0e0e0'),{parent:scene,x:tx,y:1.65+(CEIL-1.65)/2,z:tz,shadow:false});
 prism(.04,.22,.13,photoMat('plastic',{color:'#e8dcc0',rough:.5}),{parent:scene,x:tx,y:1.62,z:tz,sides:12,open:true});
 coronaSprite('#ffe0b0',.3,{parent:scene,x:tx,y:1.56,z:tz,opacity:.5});
 const lamp=new THREE.SpotLight('#ffd8a8',4,4,1.1,.6,1.5);lamp.position.set(tx,1.6,tz);lamp.target.position.set(tx,0,tz);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);scene.add(lamp,lamp.target);
 const fill=new THREE.PointLight('#ffd0a0',1.2,6,1.4);fill.position.set(-.8,2.0,.8);scene.add(fill);
 // Sofa against the left wall, a rug, a shelf unit with books on the right wall.
 const sofa=new THREE.Group();sofa.position.set(X0+.48,0,.4);sofa.rotation.y=PI2;scene.add(sofa);
 const cloth=photoMat('cloth',{color:'#6a7a8a',rough:.95});
 block(1.9,.42,.85,cloth,{parent:sofa,y:.21,tile:.5});block(1.9,.45,.22,cloth,{parent:sofa,y:.62,z:-.32,tile:.5});
 for(const x of [-.86,.86])block(.2,.6,.85,cloth,{parent:sofa,x,y:.3,tile:.5});
 block(1.6,.008,1.1,photoMat('cloth',{color:'#8a4a3a',rough:1}),{parent:scene,x:-.4,y:.004,z:.6,tile:.6});
 const shelf=new THREE.Group();shelf.position.set(X1-.18,0,.3);shelf.rotation.y=-PI2;scene.add(shelf);
 for(const y of [.02,.45,.9,1.35,1.8])block(.8,.025,.32,pine,{parent:shelf,y,tile:.6});
 for(const x of [-.4,.4])block(.025,1.82,.32,pine,{parent:shelf,x,y:.91});
 const books=photoMat('book-spines',{rough:.8});
 for(const y of [.47,.92,1.37])block(.7,.24,.22,books,{parent:shelf,x:0,y:y+.13,tile:.45});
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'flat.chair':{p:F.chair,ry:PI,kind:'seat',support:'flat.chair.seat'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...FLAT}};
}

/** Pine dining chair. Faces +Z when ry = 0. */
function chair(scene,[x,z],ry,wood,surface){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 block(.42,.04,.42,wood,{parent:g,y:.45,tile:.5,surface:surface||false});
 for(const [lx,lz] of [[-.18,-.18],[.18,-.18],[-.18,.18],[.18,.18]])block(.04,.43,.04,wood,{parent:g,x:lx,y:.215,z:lz});
 for(const lx of [-.18,.18])block(.04,.48,.04,wood,{parent:g,x:lx,y:.71,z:-.19});
 block(.4,.16,.025,wood,{parent:g,y:.86,z:-.19});
 return g;
}
