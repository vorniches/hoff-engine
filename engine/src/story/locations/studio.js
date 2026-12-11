import * as THREE from 'three';
import { canvasTexture, rng } from '../kit.js';
import { photoMat, flat, block, prism, panel, coronaSprite } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A small software studio of the mid-1980s on a clear morning, in the engine's 2000-era look:
 * carpet, wood paneling below painted walls, a suspended ceiling with light panels, windows with
 * venetian blinds in the back wall that cut the low sun into stripes.
 *
 * Coordinates: floor y = 0, room x in [-3.5, 3.5], z in [-2.5, 2.5], ceiling at 2.7; windows in the back
 * wall (z = -2.5). The main desk top (support 'studio.desk') is centred at [0, STUDIO.deskZ], height
 * STUDIO.deskY; its chair (anchor and support 'studio.chair') faces -Z. A side table to the right
 * (support 'studio.side', centre STUDIO.side) takes a printer; STUDIO.reader is where someone stands
 * to read what comes out of it.
 */
export const STUDIO={deskY:.74,deskZ:-1.0,chair:[0,-.3],side:[1.35,-1.05],reader:[1.35,-.35]};
const CEIL=2.7,PI=Math.PI,PI2=Math.PI/2;

export function createStudio({width=7,depth=5,seats=[]}={}){
 const X0=-width/2,X1=width/2,Z0=-depth/2,Z1=depth/2;
 const scene=new THREE.Scene(),random=rng(31);
 const carpet=photoMat('carpet',{color:'#8a7a6a',rough:.95}),paint=photoMat('painted-plaster',{color:'#e8e0cc',rough:.9}),paneling=photoMat('wood-paneling',{color:'#b08460',rough:.8});
 const ceil=photoMat('ceiling-tiles',{color:'#f0ece0',rough:.9}),wood=photoMat('wood',{color:'#c09060',rough:.7}),trim=photoMat('wood',{color:'#5a3a24',rough:.7}),metal=photoMat('metal-panels',{color:'#9aa0a0',rough:.5,metal:.4});
 block(X1-X0,.1,Z1-Z0,carpet,{parent:scene,y:-.05,tile:1.2,surface:'studio.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceil,{parent:scene,y:CEIL+.05,tile:1.2});
 // Light panels in the ceiling.
 // Light panels: ceiling-tile texture lit from inside.
 const lightM=photoMat('ceiling-tiles',{color:'#ffffff',emissive:'#fff4e0',emissiveIntensity:1.2});
 for(const [x,z] of [[-1.8,-.6],[1.8,-.6],[-1.8,1.5],[1.8,1.5]])block(1.2,.02,.6,lightM,{parent:scene,x,y:CEIL-.005,z,shadow:false});
 const room=new THREE.PointLight('#fff0dc',3,9,1.4);room.position.set(0,2.4,.6);scene.add(room);
 // Side and front walls: paneling below a rail, paint above.
 const wall=(w,x,z,ry)=>{block(w,1.05,.1,paneling,{parent:scene,x,y:.525,z,ry,tile:1});block(w,CEIL-1.05,.1,paint,{parent:scene,x,y:1.05+(CEIL-1.05)/2,z,ry,tile:1.2});};
 wall(Z1-Z0,X0-.05,0,PI2);wall(Z1-Z0,X1+.05,0,PI2);wall(X1-X0,0,Z1+.05,0);
 // Back wall with two windows; the blinds' slats are real geometry, so the sun falls in stripes.
 const wins=[-1.3,1.7],ww=1.3,wh=1.25,sill=.95;
 const cuts=[X0,...wins.flatMap(x=>[x-ww/2,x+ww/2]),X1];
 for(let i=0;i<cuts.length;i+=2){const a=cuts[i],b=cuts[i+1];block(b-a,1.05,.1,paneling,{parent:scene,x:(a+b)/2,y:.525,z:Z0-.05,tile:1});block(b-a,CEIL-1.05,.1,paint,{parent:scene,x:(a+b)/2,y:1.05+(CEIL-1.05)/2,z:Z0-.05,tile:1.2});}
 // Outside: sky and a line of trees from a CC0 panorama (Poly Haven).
 for(const x of wins){
  block(ww,sill,.1,paneling,{parent:scene,x,y:sill/2,z:Z0-.05});
  block(ww,CEIL-(sill+wh),.1,paint,{parent:scene,x,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.05});
  block(ww+.12,.05,.2,trim,{parent:scene,x,y:sill,z:Z0+.03});
  for(const dx of [-ww/2,ww/2])block(.06,wh,.12,trim,{parent:scene,x:x+dx,y:sill+wh/2,z:Z0,shadow:false});
  block(ww,.06,.12,trim,{parent:scene,x,y:sill+wh,z:Z0,shadow:false});
  panel(ww+1.6,wh+1.0,new THREE.MeshBasicMaterial({map:photoTexture('view-day')}),{parent:scene,x,y:sill+wh/2,z:Z0-1.2});
  const slat=photoMat('plastic',{color:'#e8e0c8',rough:.6});
  for(let k=0;k<18;k++)block(ww-.04,.012,.05,slat,{parent:scene,x,y:sill+.05+k*(wh-.1)/17,z:Z0+.06,rx:.55});
 }
 // Main desk with drawers, the chair in front of it.
 const S=STUDIO;
 block(1.7,.05,.8,wood,{parent:scene,y:S.deskY-.025,z:S.deskZ,tile:.8,surface:'studio.desk'});
 block(.45,S.deskY-.05,.74,wood,{parent:scene,x:-.6,y:(S.deskY-.05)/2,z:S.deskZ,tile:.8});
 block(.04,S.deskY-.05,.74,wood,{parent:scene,x:.82,y:(S.deskY-.05)/2,z:S.deskZ,tile:.8});
 for(const y of [.15,.36,.56])block(.14,.02,.01,trim,{parent:scene,x:-.6,y,z:S.deskZ+.375});
 chair(scene,S.chair,photoMat('fabric',{color:'#5a4a7a',rough:.9}),metal);
 // Side table for the printer, a stack of paper under it.
 block(.7,.04,.55,wood,{parent:scene,x:S.side[0],y:S.deskY-.02,z:S.side[1],tile:.8,surface:'studio.side'});
 for(const [dx,dz] of [[-.32,-.24],[.32,-.24],[-.32,.24],[.32,.24]])block(.04,S.deskY-.04,.04,metal,{parent:scene,x:S.side[0]+dx,y:(S.deskY-.04)/2,z:S.side[1]+dz});
 block(.38,.18,.28,photoMat('paper',{rough:.9}),{parent:scene,x:S.side[0],y:.09,z:S.side[1]});
 // Second desk in the background with a dark terminal; filing cabinet; plant; cork board with notes.
 block(1.5,.05,.75,wood,{parent:scene,x:-2.4,y:S.deskY-.025,z:.4,ry:PI2,tile:.8});
 for(const dz of [-.65,.65])block(.7,S.deskY-.05,.04,wood,{parent:scene,x:-2.4,y:(S.deskY-.05)/2,z:.4+dz,tile:.8});
 // The terminal on it: the monitor faces from the photo, its screen dark.
 const side=photoMat('monitor-side',{rough:.6});
 block(.36,.29,.3,[side,side,side,photoMat('plastic',{color:'#c8bea6'}),photoMat('monitor-front',{rough:.6}),side],{parent:scene,x:-2.5,y:S.deskY+.145,z:.4,ry:PI2,geometry:new THREE.BoxGeometry(.36,.29,.3)});
 block(.5,1.3,.6,metal,{parent:scene,x:X1-.3,y:.65,z:-1.8,tile:.8});
 for(const y of [.3,.65,1.0])block(.01,.03,.2,trim,{parent:scene,x:X1-.6,y,z:-1.8});
 prism(.2,.16,.4,photoMat('plaster',{color:'#c8603a',rough:.8}),{parent:scene,x:X0+.4,y:.2,z:-2.0,sides:6});
 const leaf=photoMat('grass',{color:'#4a8a3a'});
 for(let k=0;k<7;k++){const b=block(.08,.7+k%3*.15,.22,leaf,{parent:scene,x:X0+.4,y:.75,z:-2.0});b.rotation.set(Math.sin(k*2.4)*.45,k*2.4,Math.cos(k*2.4)*.45);}
 block(.04,.9,1.4,photoMat('wood',{color:'#c8a070'}),{parent:scene,x:X1-.02,y:1.6,z:.5});
 // Cork board (ambientCG cork) with paper notes (ambientCG paper) pinned to it.
 panel(1.3,.8,photoMat('cork',{rough:.9}),{parent:scene,x:X1-.045,y:1.6,z:.5,ry:-PI2,tile:.4});
 const note=photoMat('paper',{rough:.9}),pin=photoMat('plastic',{color:'#c03030'});
 for(let k=0;k<7;k++){const z=.5-.5+((k*37)%11)/11*1.0,y=1.35+((k*53)%7)/7*.45;panel(.14,.11,note,{parent:scene,x:X1-.05,y,z,ry:-PI2,rz:(k%3-1)*.08});block(.012,.012,.012,pin,{parent:scene,x:X1-.055,y:y+.04,z});}

 // Office wall clock over the door wall: a metal rim, the dial cut from a CC0 photo.
 const clock=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.04,24),[photoMat('metal-panels',{color:'#c8ccd0',rough:.35,metal:.6}),photoMat('clock-face',{rough:.4}),photoMat('plastic',{color:'#8a8a8a'})]);
 clock.rotation.set(-PI2,0,0);clock.rotateY(-PI2);clock.position.set(.4,2.05,Z1-.02);scene.add(clock);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'studio.chair':{p:S.chair,ry:Math.PI,kind:'seat',support:'studio.chair'},'studio.reader':{p:S.reader,ry:Math.PI,kind:'spot'}};
 for(const {id,p,heading=0,color='#756452'} of seats){
  const support='studio.'+id;
  const seat=chair(scene,p,photoMat('fabric',{color,rough:.9}),metal,support);
  seat.rotation.y=heading+PI;
  anchors[support]={p,ry:heading,kind:'seat',support};
 }
 return {scene,light:'office-morning',shadowMap:2048,ambience:{beds:[{sound:'amb-office-hall',gain:.3}],extras:[]},anchors,layout:{...STUDIO}};
}

function chair(scene,[x,z],fabric,metal,surface='studio.chair'){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 block(.48,.07,.46,fabric,{parent:g,y:.44,tile:.5,surface});
 block(.46,.5,.06,fabric,{parent:g,y:.78,z:.24,tile:.5});
 prism(.025,.025,.38,metal,{parent:g,y:.22,sides:6});
 for(let k=0;k<5;k++){const a=k/5*PI*2,leg=block(.3,.03,.04,metal,{parent:g,y:.05});leg.geometry.translate(.15,0,0);leg.rotation.y=a;}
 return g;
}
