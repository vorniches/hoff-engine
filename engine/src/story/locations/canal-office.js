import * as THREE from 'three';
import { photoMat, flat, block, prism, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { swivel } from './police-office.js';

/**
 * The office of a fraud investigator in an Amsterdam canal house, in the engine's 2000-era look: wide
 * old floorboards, white walls, dark ceiling beams, two tall small-paned windows onto the canal and the
 * gabled houses across the water, a desk in front of them, a workbench against the right wall with a
 * soldering station and parts drawers, a cabinet with a fax machine on it, and shelves of binders.
 *
 * Coordinates: floor y = 0, room x in [-2.3, 2.3], z in [-2.0, 2.0], ceiling at 3.1. The windows are in
 * the back wall (z = -2.0). The desk (support 'canal.desk') stands in front of them; its chair (seat
 * 'canal.chair') faces -Z. The workbench (support 'canal.bench') runs along the right wall (x = 2.3);
 * its two stools (seats 'canal.benchA', 'canal.benchB') face +X. The cabinet top (support
 * 'canal.cabinet') is against the left wall.
 */
export const CANAL={deskY:.75,desk:[-.4,-1.1],chair:[-.4,-.45],benchY:.9,bench:[1.95,.3],benchA:[1.15,.0],benchB:[1.15,.75],cabinet:[-2.0,.6],cabinetY:.82};
const X0=-2.3,X1=2.3,Z0=-2.0,Z1=2.0,CEIL=3.1,PI=Math.PI,PI2=PI/2;

export function createCanalOffice(){
 const scene=new THREE.Scene(),C=CANAL;
 const boards=photoMat('wood-floor',{color:'#a07850',rough:.8}),wallM=photoMat('painted-plaster',{color:'#ece8dc',rough:.9});
 const beam=photoMat('wood',{color:'#4a4044',rough:.8}),wood=photoMat('wood',{color:'#8c7c74',rough:.75}),paint=photoMat('wood',{color:'#e6e2d6',rough:.7});
 const steel=photoMat('metal-panels',{color:'#8a9096',rough:.5,metal:.4}),black=photoMat('plastic',{color:'#26282c',rough:.6});
 block(X1-X0,.1,Z1-Z0,boards,{parent:scene,y:-.05,tile:1.1,surface:'canal.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,photoMat('plaster',{color:'#e8e4d8'}),{parent:scene,y:CEIL+.05,tile:1.2});
 for(let k=0;k<6;k++)block(.16,.2,Z1-Z0,beam,{parent:scene,x:X0+.4+k*.7,y:CEIL-.1,tile:.8});
 for(const [w,x,z,ry] of [[Z1-Z0,X0,0,PI2],[Z1-Z0,X1,0,PI2],[X1-X0,0,Z1,0]])block(w,CEIL,.1,wallM,{parent:scene,x:x+(ry?(x<0?-.05:.05):0),y:CEIL/2,z:z+(ry?0:.05),ry,tile:1.2});
 // Back wall with two tall windows: white-painted frames, small panes, the canal outside.
 const sill=.7,wh=1.9,ww=.95,wxs=[-1.05,.25];
 let left=X0;
 for(const wx of wxs){block(wx-ww/2-left,CEIL,.12,wallM,{parent:scene,x:(left+wx-ww/2)/2,y:CEIL/2,z:Z0-.06,tile:1.2});left=wx+ww/2;}
 block(X1-left,CEIL,.12,wallM,{parent:scene,x:(left+X1)/2,y:CEIL/2,z:Z0-.06,tile:1.2});
 for(const wx of wxs){
  block(ww,sill,.12,wallM,{parent:scene,x:wx,y:sill/2,z:Z0-.06});block(ww,CEIL-sill-wh,.12,wallM,{parent:scene,x:wx,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.06});
  block(ww+.08,.04,.24,paint,{parent:scene,x:wx,y:sill,z:Z0+.05});
  for(const dx of [-ww/2,0,ww/2])block(.05,wh,.07,paint,{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0+.01,shadow:false});
  for(let r=0;r<=4;r++)block(ww,.04,.07,paint,{parent:scene,x:wx,y:sill+r*wh/4,z:Z0+.01,shadow:false});
  for(let r=0;r<3;r++)block(ww,.015,.03,paint,{parent:scene,x:wx,y:sill+wh/8+r*wh/4+wh/8,z:Z0+.02,shadow:false});
 }
 panel(5.5,3.2,new THREE.MeshBasicMaterial({map:photoTexture('view-canal')}),{parent:scene,x:-.4,y:1.9,z:Z0-1.6});
 const day=new THREE.PointLight('#e8eef8',2.4,6,1.4);day.position.set(-.4,1.9,Z0+.6);scene.add(day);
 const lamp=new THREE.PointLight('#ffe8c8',1.8,7,1.4);lamp.position.set(.6,2.6,.6);scene.add(lamp);
 // Desk under the windows: an old oak desk; its chair faces the windows.
 const [dx,dz]=C.desk;
 block(1.5,.05,.78,wood,{parent:scene,x:dx,y:C.deskY-.025,z:dz,tile:.8,surface:'canal.desk'});
 for(const sx of [-.55,.55])block(.4,C.deskY-.05,.72,wood,{parent:scene,x:dx+sx,y:(C.deskY-.05)/2,z:dz,tile:.8});
 for(const sx of [-.55,.55])for(const y of [.18,.42])block(.12,.02,.01,flat('#c8b080',{metal:.6}),{parent:scene,x:dx+sx,y,z:dz+.365});
 swivel(scene,C.chair,PI,photoMat('leather',{color:'#3a2a22',rough:.6}),black,'canal.chair.seat');
 // Workbench along the right wall: a thick top, a steel frame, parts drawers, a pegboard of tools.
 const [bx,bz]=C.bench;
 block(.62,.05,2.0,photoMat('wood',{color:'#b8a690',rough:.85}),{parent:scene,x:bx,y:C.benchY-.025,z:bz,tile:.7,surface:'canal.bench'});
 for(const oz of [-.95,.95])for(const ox of [-.27,.27])block(.04,C.benchY-.05,.04,steel,{parent:scene,x:bx+ox,y:(C.benchY-.05)/2,z:bz+oz});
 block(.55,.03,1.9,steel,{parent:scene,x:bx,y:.2,z:bz});
 const drawers=new THREE.Group();drawers.position.set(X1-.13,C.benchY,bz-.55);drawers.rotation.y=-PI2;scene.add(drawers);
 block(.5,.36,.2,steel,{parent:drawers,y:.18});
 for(let r=0;r<4;r++)for(let c=0;c<5;c++)block(.08,.06,.01,photoMat('plastic',{color:'#c8d0d8',rough:.4}),{parent:drawers,x:-.2+c*.1,y:.05+r*.085,z:.1});
 block(.03,.9,1.5,photoMat('cork',{color:'#c8a878'}),{parent:scene,x:X1-.02,y:C.benchY+.75,z:bz+.25});
 for(const [z,y,h] of [[-.2,1.45,.22],[0,1.4,.3],[.25,1.5,.18],[.5,1.42,.25],[.75,1.46,.2]])block(.02,h,.03,[steel,black][Math.round(z*4)&1],{parent:scene,x:X1-.05,y,z:bz+z});
 for(const [x,z] of [C.benchA,C.benchB])stool(scene,[x,z],black,steel,`canal.${x===C.benchA[0]&&z===C.benchA[1]?'benchA':'benchB'}.seat`);
 // Cabinet against the left wall (the fax stands on it), shelves of binders above.
 const [cx,cz]=C.cabinet;
 block(.5,C.cabinetY,1.1,paint,{parent:scene,x:cx,y:C.cabinetY/2,z:cz,tile:.7});
 block(.54,.03,1.14,wood,{parent:scene,x:cx,y:C.cabinetY+.015,z:cz,surface:'canal.cabinet'});
 for(const oz of [-.27,.27])block(.01,.5,.5,paint,{parent:scene,x:cx+.255,y:.4,z:cz+oz});
 const binders=['#2a4a8a','#8a2a2a','#2a6a4a','#c8a030','#3a3a3a','#2a4a8a','#6a3a7a'];
 for(const y of [1.45,1.9]){
  block(.3,.025,1.2,wood,{parent:scene,x:X0+.15,y,z:cz,tile:.7});
  for(let k=0;k<14;k++)block(.27,.31,.07,photoMat('plastic',{color:binders[(k*3+(y>1.6?2:0))%binders.length],rough:.5}),{parent:scene,x:X0+.16,y:y+.17,z:cz-.52+k*.075});
 }
 // A hanging lamp over the workbench.
 prism(.05,.2,.14,photoMat('metal-panels',{color:'#2a3a34',metal:.4}),{parent:scene,x:bx-.1,y:2.2,z:bz,sides:10,open:true});
 block(.008,CEIL-2.27,.008,flat('#1a1a1a'),{parent:scene,x:bx-.1,y:2.27+(CEIL-2.27)/2,z:bz,shadow:false});
 const benchLamp=new THREE.SpotLight('#fff0d8',4,4,.9,.5,1.5);benchLamp.position.set(bx-.1,2.15,bz);benchLamp.target.position.set(bx,C.benchY,bz);scene.add(benchLamp,benchLamp.target);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={
  'canal.chair':{p:C.chair,ry:PI,kind:'seat',support:'canal.chair.seat'},
  'canal.benchA':{p:C.benchA,ry:PI2,kind:'seat',support:'canal.benchA.seat'},
  'canal.benchB':{p:C.benchB,ry:PI2,kind:'seat',support:'canal.benchB.seat'},
 };
 return {scene,light:'office-morning',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...CANAL}};
}

/** Workshop stool: a round seat on a column with a foot ring and a cross base. */
function stool(scene,[x,z],seat,metal,surface){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const top=prism(.17,.17,.05,seat,{parent:g,y:.6,sides:10});top.userData.surface=surface;
 prism(.025,.025,.55,metal,{parent:g,y:.3,sides:6});prism(.16,.16,.02,metal,{parent:g,y:.25,sides:8,open:true});
 for(let k=0;k<4;k++){const leg=block(.32,.03,.04,metal,{parent:g,y:.02});leg.geometry.translate(.16,0,0);leg.rotation.y=k*PI2+PI/4;}
 return g;
}
