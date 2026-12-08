import * as THREE from 'three';
import { photoMat, flat, block, prism, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A detectives' office in a Dutch police station of the late 2000s, in the engine's 2000-era look:
 * grey linoleum, white walls, a suspended ceiling with light panels, a window with vertical blinds onto
 * a grey day, two grey steel desks pushed together, swivel chairs, a filing cabinet, a coat stand with a
 * yellow-and-blue reflective police jacket, and a pinboard of paper notices.
 *
 * Coordinates: floor y = 0, room x in [-2.2, 2.2], z in [-1.9, 1.9], ceiling at 2.75. The detective's
 * desk top (support 'police.desk') is centred at POLICE.desk, POLICE.deskY high; his chair (seat
 * 'police.chair') faces -Z towards the window wall. The facing desk ('police.desk2') is pushed against
 * it with an empty chair.
 *
 * Option `view`: the photo outside the window (default 'view-overcast'; 'view-street-day' for a sunny town).
 */
export const POLICE={deskY:.74,desk:[.1,-.55],chair:[.1,.05],desk2:[.1,-1.35]};
const X0=-2.2,X1=2.2,Z0=-1.9,Z1=1.9,CEIL=2.75,PI=Math.PI,PI2=PI/2;

export function createPoliceOffice({view='view-overcast'}={}){
 const scene=new THREE.Scene(),P=POLICE;
 const lino=photoMat('linoleum',{color:'#8c9294',rough:.7}),wallM=photoMat('painted-plaster',{color:'#e8e6de',rough:.9});
 const ceil=photoMat('ceiling-tiles',{color:'#f0eee6',rough:.9}),grey=photoMat('metal-panels',{color:'#9aa0a4',rough:.5,metal:.3});
 const top=photoMat('plastic',{color:'#b8b6ae',rough:.6}),blackPlastic=photoMat('plastic',{color:'#2a2c30',rough:.6});
 block(X1-X0,.1,Z1-Z0,lino,{parent:scene,y:-.05,tile:1.0,surface:'police.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceil,{parent:scene,y:CEIL+.05,tile:1.2});
 const lightM=photoMat('ceiling-tiles',{color:'#ffffff',emissive:'#f4f8ff',emissiveIntensity:1.1});
 for(const [x,z] of [[-1,-.8],[1,-.8],[-1,1],[1,1]])block(1.2,.02,.6,lightM,{parent:scene,x,y:CEIL-.005,z,shadow:false});
 const room=new THREE.PointLight('#eef4ff',3.0,8,1.3);room.position.set(0,2.4,0);scene.add(room);
 // Skirting along every wall.
 const skirt=flat('#5a5e60');
 for(const [w,x,z,ry] of [[Z1-Z0,X0,0,PI2],[Z1-Z0,X1,0,PI2],[X1-X0,0,Z1,0]]){block(w,CEIL,.1,wallM,{parent:scene,x:x+(ry?(x<0?-.05:.05):0),y:CEIL/2,z:z+(ry?0:.05),ry,tile:1.2});block(w,.08,.02,skirt,{parent:scene,x:x+(ry?(x<0?.01:-.01):0),y:.04,z:z+(ry?0:-.01),ry});}
 // Window wall (z = Z0): a wide window with vertical blinds, the grey town outside.
 const wx=.1,ww=2.2,wh=1.4,sill=.9;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]])block(b-a,CEIL,.1,wallM,{parent:scene,x:(a+b)/2,y:CEIL/2,z:Z0-.05,tile:1.2});
 block(ww,sill,.1,wallM,{parent:scene,x:wx,y:sill/2,z:Z0-.05});block(ww,CEIL-sill-wh,.1,wallM,{parent:scene,x:wx,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.05});
 block(ww+.1,.04,.22,photoMat('plastic',{color:'#e0ded6'}),{parent:scene,x:wx,y:sill,z:Z0+.06});
 panel(ww+2,wh+1.2,new THREE.MeshBasicMaterial({map:photoTexture(view),color:view==='view-overcast'?'#c8ccd0':'#e8e8e8'}),{parent:scene,x:wx,y:sill+wh/2,z:Z0-1.4});
 for(const dx of [-ww/2,0,ww/2])block(.05,wh,.08,flat('#d8d8d2'),{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0,shadow:false});
 const slat=photoMat('cloth',{color:'#d8d4c4',rough:.95});
 for(let k=0;k<22;k++){const b=block(.085,wh-.04,.004,slat,{parent:scene,x:wx-ww/2+.06+k*(ww-.12)/21,y:sill+wh/2,z:Z0+.12,shadow:false});b.rotation.y=.9;}
 block(ww,.04,.05,flat('#e0ded6'),{parent:scene,x:wx,y:sill+wh+.02,z:Z0+.12});
 // The two desks pushed together, grey steel with a laminate top; the facing chair empty.
 const desk=([x,z],support)=>{
  block(1.4,.03,.78,top,{parent:scene,x,y:P.deskY-.015,z,tile:.7,surface:support});
  block(.42,P.deskY-.03,.74,grey,{parent:scene,x:x-.47,y:(P.deskY-.03)/2,z,tile:.6});
  block(.04,P.deskY-.03,.7,grey,{parent:scene,x:x+.66,y:(P.deskY-.03)/2,z});
  for(const y of [.18,.4,.6])block(.36,.015,.01,flat('#c0c4c6',{metal:.6}),{parent:scene,x:x-.47,y,z:z+(z>-.9?.375:-.375)});
 };
 desk(P.desk,'police.desk');desk(P.desk2,'police.desk2');
 swivel(scene,P.chair,PI,photoMat('cloth',{color:'#30343e',rough:.9}),blackPlastic,'police.chair.seat');
 swivel(scene,[P.desk2[0]+.2,P.desk2[1]-.75],PI-.3,photoMat('cloth',{color:'#30343e',rough:.9}),blackPlastic,null);
 // Paper trays, a mug and files on the desks.
 const paper=photoMat('paper',{color:'#f2f0e8'});
 block(.24,.06,.32,blackPlastic,{parent:scene,x:P.desk[0]+.48,y:P.deskY+.03,z:P.desk[1]-.12});block(.21,.02,.29,paper,{parent:scene,x:P.desk[0]+.48,y:P.deskY+.065,z:P.desk[1]-.12});
 for(let k=0;k<3;k++){const f=block(.24,.012,.32,photoMat('paper',{color:['#d8b450','#7a9ac0','#c86a4a'][k]}),{parent:scene,x:P.desk2[0]-.35,y:P.deskY+.006+k*.012,z:P.desk2[1]+.05});f.rotation.y=k*.12-.1;}
 // Filing cabinet and coat stand by the door wall, a pinboard above the second desk.
 block(.47,1.3,.62,grey,{parent:scene,x:X1-.3,y:.65,z:-1.2,tile:.7});
 for(const y of [.28,.6,.92,1.22])block(.2,.025,.01,flat('#c0c4c6',{metal:.6}),{parent:scene,x:X1-.3,y,z:-1.2+.315});
 const stand=new THREE.Group();stand.position.set(X1-.4,0,.9);scene.add(stand);
 prism(.018,.018,1.75,flat('#2a2a2a',{metal:.5}),{parent:stand,y:.875,sides:6});
 for(let k=0;k<4;k++){const leg=block(.32,.025,.03,flat('#2a2a2a'),{parent:stand,y:.02});leg.geometry.translate(.16,0,0);leg.rotation.y=k*PI2;}
 // The reflective police jacket on the stand: yellow with a blue band (a word on its back exists in the world).
 const jacket=new THREE.Group();jacket.position.set(0,1.32,.08);stand.add(jacket);
 const yellow=photoMat('cloth',{color:'#d8e030',rough:.8}),blue=photoMat('cloth',{color:'#20306a',rough:.8});
 block(.46,.62,.14,yellow,{parent:jacket,tile:.3});block(.465,.1,.145,blue,{parent:jacket,y:-.12,tile:.3});
 block(.48,.02,.15,flat('#e8e8e8',{emissive:'#ffffff',emissiveIntensity:.25}),{parent:jacket,y:-.06});block(.48,.02,.15,flat('#e8e8e8',{emissive:'#ffffff',emissiveIntensity:.25}),{parent:jacket,y:-.18});
 for(const x of [-.28,.28]){const s=block(.12,.56,.12,yellow,{parent:jacket,x,y:-.04,tile:.3});s.rotation.z=x>0?.08:-.08;}
 // Pinboard: cork with paper notices pinned to it.
 block(1.2,.8,.03,photoMat('cork',{color:'#b08c60'}),{parent:scene,x:-1.1,y:1.55,z:Z0+.02});
 block(1.24,.84,.02,flat('#8a8a86'),{parent:scene,x:-1.1,y:1.55,z:Z0+.005});
 for(const [x,y,w,h,ry] of [[-1.45,1.7,.21,.29,.05],[-1.15,1.62,.21,.29,-.04],[-.82,1.72,.15,.2,.02],[-.85,1.38,.21,.15,-.03],[-1.4,1.35,.15,.2,.04]]){
  const s=panel(w,h,paper,{parent:scene,x,y,z:Z0+.04});s.rotation.z=ry;
  block(.012,.012,.012,flat('#c03030'),{parent:scene,x,y:y+h/2-.02,z:Z0+.045,shadow:false});
 }
 // A wall clock over the door wall.
 prism(.16,.16,.04,photoMat('clock-face'),{parent:scene,x:X0+.03,y:2.15,z:.4,rz:PI2,sides:16});
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'police.chair':{p:P.chair,ry:PI,kind:'seat',support:'police.chair.seat'}};
 return {scene,light:'office-morning',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...POLICE}};
}

/** Swivel office chair: seat, a high back, a gas column on five legs. Faces +Z when ry = 0. */
export function swivel(scene,[x,z],ry,fabric,plastic,surface){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 block(.48,.08,.46,fabric,{parent:g,y:.47,tile:.5,surface:surface||false});
 block(.44,.56,.07,fabric,{parent:g,y:.86,z:-.24,tile:.5});
 block(.06,.3,.04,plastic,{parent:g,y:.6,z:-.24});
 prism(.025,.025,.36,plastic,{parent:g,y:.23,sides:6});
 for(let k=0;k<5;k++){const a=k/5*PI*2,leg=block(.3,.03,.04,plastic,{parent:g,y:.05});leg.geometry.translate(.15,0,0);leg.rotation.y=a;}
 return g;
}
