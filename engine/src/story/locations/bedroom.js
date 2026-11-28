import * as THREE from 'three';
import { canvasTexture, rng } from '../kit.js';
import { photoMat, flat, block, prism, panel, coronaSprite, glow } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A teenager's bedroom in the mid-1980s, built in the engine's 2000-era look: wood floor, wood
 * paneling to waist height with wallpaper above, a desk against the back wall, a bed, a window onto
 * a suburban street at night.
 *
 * Coordinates: floor y = 0, room x in [-1.9, 1.9], z in [-1.6, 1.8], ceiling at 2.45.
 * The desk top (support 'bedroom.desk') spans x [-.75, .75] at z ≈ -1.25, height DESK.y; the chair
 * (anchor and support 'bedroom.chair') stands in front of it facing -Z. The window is in the left
 * wall (x = -1.9) around z = -.2. Stories put the computer, monitor and modem on the desk.
 */
export const BEDROOM={deskY:.74,deskZ:-1.25,chair:[0,-.55],window:{x:-1.9,z:-.2}};
const X0=-1.9,X1=1.9,Z0=-1.6,Z1=1.8,CEIL=2.45;

export function createBedroom(){
 const scene=new THREE.Scene(),random=rng(7);
 const floorM=photoMat('wood-floor',{color:'#c8a080',rough:.8}),paper=photoMat('wallpaper',{color:'#d8c088',rough:.9}),paneling=photoMat('wood-paneling',{color:'#c89870',rough:.8});
 const ceilM=photoMat('plaster',{color:'#d8d2c4',rough:.95}),wood=photoMat('wood',{color:'#a87850',rough:.75}),trim=photoMat('wood',{color:'#6a4a30',rough:.7});
 // Shell: floor, ceiling and walls cast shadows, so the moon comes in only through the window.
 block(X1-X0,.1,Z1-Z0,floorM,{parent:scene,y:-.05,z:(Z0+Z1)/2,tile:1.2,surface:'bedroom.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceilM,{parent:scene,y:CEIL+.05,z:(Z0+Z1)/2,tile:1.5});
 const wall=(w,h,x,y,z,ry,m,tile)=>block(w,h,.1,m,{parent:scene,x,y,z,ry,tile});
 // Back and right walls: paneling below, wallpaper above, a rail between.
 for(const [w,x,z,ry] of [[X1-X0,0,Z0-.05,0],[Z1-Z0,X1+.05,(Z0+Z1)/2,PI2]]){
  wall(w,1.0,x,.5,z,ry,paneling,1.0);wall(w,CEIL-1.0,x,1.0+(CEIL-1.0)/2,z,ry,paper,.9);
  block(ry?.04:w,.05,ry?w:.04,trim,{parent:scene,x:ry?x-.06:x,y:1.0,z:ry?z:z+.06});
 }
 // Front wall (behind the camera side) closes the box.
 wall(X1-X0,CEIL,0,CEIL/2,Z1+.05,0,paper,.9);
 // Left wall with the window opening.
 const W=BEDROOM.window,ww=1.1,wh=1.0,sill=.95;
 const leftParts=[[Z1-(W.z+ww/2),CEIL,(Z1+W.z+ww/2)/2,CEIL/2],[(W.z-ww/2)-Z0,CEIL,(Z0+W.z-ww/2)/2,CEIL/2],[ww,sill,W.z,sill/2],[ww,CEIL-sill-wh,W.z,sill+wh+(CEIL-sill-wh)/2]];
 for(const [w,h,z,y] of leftParts){block(.1,h,w,y<1.1&&h<=sill?paneling:paper,{parent:scene,x:X0-.05,y,z,tile:.9});}
 block(.16,.04,ww+.1,trim,{parent:scene,x:X0+.02,y:sill,z:W.z});
 for(const dz of [-ww/2,0,ww/2])block(.05,wh,.04,trim,{parent:scene,x:X0-.04,y:sill+wh/2,z:W.z+dz,shadow:false});
 block(.05,.04,ww,trim,{parent:scene,x:X0-.04,y:sill+wh/2,z:W.z,shadow:false});
 // Outside: trees and a lit house at night, cut from a CC0 panorama (Poly Haven).
 panel(ww+1.2,wh+.6,new THREE.MeshBasicMaterial({map:photoTexture('view-night'),toneMapped:true}),{parent:scene,x:X0-1.2,y:sill+wh/2,z:W.z,ry:PI2});
 coronaSprite('#ffb860',.9,{parent:scene,x:X0-1.1,y:sill+wh*.8,z:W.z+.3});
 // Curtains.
 const curtain=photoMat('fabric',{color:'#7a5a8a',rough:.9});
 for(const dz of [-ww/2-.12,ww/2+.12])block(.04,wh+.4,.3,curtain,{parent:scene,x:X0+.06,y:sill+wh/2+.1,z:W.z+dz,tile:.5});

 // Desk against the back wall, chair in front of it.
 const D=BEDROOM;
 block(1.5,.04,.65,wood,{parent:scene,y:D.deskY-.02,z:D.deskZ,tile:.8,surface:'bedroom.desk'});
 for(const x of [-.7,.7])block(.04,D.deskY-.04,.6,wood,{parent:scene,x,y:(D.deskY-.04)/2,z:D.deskZ,tile:.8});
 block(.4,.5,.58,wood,{parent:scene,x:.5,y:.27,z:D.deskZ,tile:.8});                 // drawers
 for(const y of [.12,.3,.46])block(.12,.02,.01,trim,{parent:scene,x:.5,y,z:D.deskZ+.3});
 chair(scene,D.chair,wood);
 // Desk lamp in the left back corner, by the modem, turned low: enough to read the desk at night.
 const lampX=-.68,lampZ=D.deskZ-.25,metal=photoMat('metal-grime',{color:'#5a5a62',rough:.4,metal:.5});
 prism(.06,.07,.02,metal,{parent:scene,x:lampX,y:D.deskY+.01,z:lampZ,sides:8});
 block(.015,.32,.015,metal,{parent:scene,x:lampX,y:D.deskY+.17,z:lampZ});
 prism(.04,.08,.09,photoMat('metal-panels',{color:'#3a6a50',rough:.5,metal:.3}),{parent:scene,x:lampX+.06,y:D.deskY+.31,z:lampZ+.04,sides:8,rz:-.5});
 const desk=new THREE.PointLight('#ffc070',.45,1.8,1.4);desk.position.set(lampX+.1,D.deskY+.45,lampZ+.05);scene.add(desk);
 // Shelf with cassette cases and a floppy box above the desk; plastic photo texture, tinted.
 block(1.2,.03,.22,wood,{parent:scene,x:-.1,y:1.6,z:Z0+.11,tile:.8});
 for(let k=0;k<14;k++){const c=['#4a4a4a','#c0503a','#3a6ac0','#e0d0b0'][Math.floor(random()*4)];block(.025,.11,.07,photoMat('plastic',{color:c,rough:.5}),{parent:scene,x:-.6+k*.035,y:1.67,z:Z0+.1,tile:.1});}
 block(.16,.14,.16,photoMat('plastic',{color:'#4a6a9a',rough:.5}),{parent:scene,x:.35,y:1.685,z:Z0+.1,tile:.2});
 // Poster: a Space Shuttle launch (NASA photo, public domain), pinned to the wall.
 panel(.6,.8,photoMat('poster-shuttle',{rough:.8}),{parent:scene,x:X1-.002,y:1.55,z:.6,ry:-PI2});
 // Bed along the right wall, with a blanket and pillow.
 block(.95,.3,1.95,wood,{parent:scene,x:X1-.5,y:.15,z:.75,tile:.8,surface:'bedroom.bed'});
 block(.92,.14,1.9,photoMat('fabric',{color:'#3a5a9a',rough:.95}),{parent:scene,x:X1-.5,y:.37,z:.78,tile:.6});
 block(.6,.1,.32,photoMat('fabric',{color:'#e8e0d0',rough:.95}),{parent:scene,x:X1-.5,y:.48,z:-.08,tile:.6});
 block(.95,.75,.06,wood,{parent:scene,x:X1-.5,y:.37,z:-.25,tile:.8});
 // Nightstand with a small lamp, switched on low.
 block(.4,.5,.38,wood,{parent:scene,x:X1-.25,y:.25,z:-.52,tile:.8});
 prism(.08,.1,.22,photoMat('fabric',{color:'#e0c890',rough:.8,emissive:'#ffb050',emissiveIntensity:.5}),{parent:scene,x:X1-.25,y:.64,z:-.52,sides:6});
 const lamp=new THREE.PointLight('#ffa850',.9,2.6,1.8);lamp.position.set(X1-.3,.8,-.5);scene.add(lamp);
 // Rug.
 block(1.4,.01,1.0,photoMat('carpet',{color:'#9a4a3a',rough:.95}),{parent:scene,x:-.2,y:.005,z:.4,tile:.8,shadow:false});
 // A faint fill so the room is never pitch black.
 const fill=new THREE.PointLight('#6a80c0',1.3,6,1.4);fill.position.set(-.5,2.1,.6);scene.add(fill);

 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'bedroom.chair':{p:D.chair,ry:Math.PI,kind:'seat',support:'bedroom.chair'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...BEDROOM}};
}
const PI=Math.PI,PI2=Math.PI/2;

function chair(scene,[x,z],wood){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 block(.44,.05,.42,wood,{parent:g,y:.45,tile:.6,surface:'bedroom.chair'});
 block(.42,.42,.04,wood,{parent:g,y:.76,z:.2,tile:.6});
 for(const [dx,dz] of [[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]])block(.035,.45,.035,wood,{parent:g,x:dx,y:.225,z:dz});
 return g;
}
