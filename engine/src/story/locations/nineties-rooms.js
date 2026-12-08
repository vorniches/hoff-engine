import * as THREE from 'three';
import { photoMat, block, prism, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { swivel } from './police-office.js';

/**
 * Places of a mid-1990s chip story, in the engine's 2000-era look:
 *
 * - `college-office`: a professor's office in a small American college, autumn afternoon. Painted
 *   cinder-block walls (CC0 photo), carpet, a desk facing the back wall, a side table along the left wall
 *   for more PCs, a chalkboard on the right wall (CC0 photo), a window with blinds onto autumn trees
 *   (Poly Haven), a bookcase, a filing cabinet.
 * - `exec-office`: an executive's corner office of the 1990s on a clear day. A wide window onto an
 *   office park car park (Poly Haven), wood paneling, carpet, a big desk facing the room with a leather
 *   chair behind it, a credenza, a bookcase.
 * - `warehouse-dock`: the shipping bay of a warehouse. Concrete floor, block walls (CC0 photo), a roller
 *   door in the back wall onto a sunny yard (the door is a prop), strip lights. Option `night`: the yard
 *   dark, a sodium light outside the door.
 * - `chip-die`: inside a processor at the scale of a person: a dark void over the die (CC0 micrograph).
 *
 * Coordinates of each: floor y = 0, see the layout constants. Seats face the stated direction.
 */
export const COLLEGE={deskY:.74,desk:[.1,-1.4],chair:[.1,-.7],side:{x:-1.725,z0:-1.5,z1:.4},board:{x:2.17,z:-.2,y:.9},window:{x:1.35,w:1.1}};
export const EXEC={deskY:.74,desk:[0,-.7],chair:[0,-1.3],guest:[.35,.35]};
export const DOCK={door:[0,-3.95],button:[1.65,-3.4],floor:[[-4,4],[-4,3]]};
const PI=Math.PI,PI2=PI/2;

function room(scene,{x0,x1,z0,z1,ceil,floor,wall,ceiling,tile=1,skip=[]}){
 block(x1-x0,.1,z1-z0,floor,{parent:scene,y:-.05,tile:1,surface:'room.floor'});
 block(x1-x0+.2,.1,z1-z0+.2,ceiling,{parent:scene,y:ceil+.05,tile:1.2});
 const w=(name,args)=>{if(!skip.includes(name))block(...args);};
 w('left',[.1,ceil,z1-z0,wall,{parent:scene,x:x0-.05,y:ceil/2,z:(z0+z1)/2,tile}]);
 w('right',[.1,ceil,z1-z0,wall,{parent:scene,x:x1+.05,y:ceil/2,z:(z0+z1)/2,tile}]);
 w('front',[x1-x0,ceil,.1,wall,{parent:scene,y:ceil/2,z:z1+.05,tile}]);
 w('back',[x1-x0,ceil,.1,wall,{parent:scene,y:ceil/2,z:z0-.05,tile}]);
}
function table(scene,[x,z],y,w,d,top,leg,surface,ry=0){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 block(w,.035,d,top,{parent:g,y:y-.0175,tile:.8,surface});
 for(const ox of [-w/2+.05,w/2-.05])for(const oz of [-d/2+.05,d/2-.05])block(.045,y-.035,.045,leg,{parent:g,x:ox,y:(y-.035)/2,z:oz});
 return g;
}
function blinds(parent,w,h){
 const mat=photoMat('plastic',{color:'#e4e0d4',rough:.6}),n=Math.round(h/.05);
 for(let i=0;i<n;i++){const s=block(w,.045,.004,mat,{parent,y:h/2-(i+.5)*h/n});s.rotation.x=.75;}
}
function shelves(scene,{x,z,ry,w=.9,h=1.9,wood}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 for(const y of [.02,h*.25,h*.5,h*.75,h-.02])block(w,.025,.32,wood,{parent:g,y,tile:.6});
 for(const sx of [-w/2,w/2])block(.025,h,.32,wood,{parent:g,x:sx,y:h/2});
 [h*.25,h*.5,h*.75].forEach(y=>block(w-.08,.24,.22,photoMat('book-spines',{rough:.8}),{parent:g,y:y+.13,z:.02,tile:.45}));
 block(w-.08,.24,.22,photoMat('book-spines',{rough:.8,color:'#c8b8a0'}),{parent:g,y:.15,z:.02,tile:.45});
}

export function createCollegeOffice(){
 const scene=new THREE.Scene(),C=COLLEGE,X0=-2.2,X1=2.2,Z0=-1.9,Z1=1.8,CEIL=2.6;
 const blocks=photoMat('cinder-block',{color:'#ffffff',rough:.95});
 room(scene,{x0:X0,x1:X1,z0:Z0,z1:Z1,ceil:CEIL,floor:photoMat('carpet',{color:'#8a8478',rough:1}),wall:blocks,ceiling:photoMat('ceiling-tiles',{color:'#f0eee8'}),tile:.75,skip:['back']});
 // Back wall with the window onto autumn trees.
 const {x:wx,w:ww}=C.window,sill=.95,wh=1.3;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]])block(b-a,CEIL,.1,blocks,{parent:scene,x:(a+b)/2,y:CEIL/2,z:Z0-.05,tile:.75});
 block(ww,sill,.1,blocks,{parent:scene,x:wx,y:sill/2,z:Z0-.05,tile:.75});block(ww,CEIL-sill-wh,.1,blocks,{parent:scene,x:wx,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.05,tile:.75});
 panel(ww+2.6,wh+1.6,new THREE.MeshBasicMaterial({map:photoTexture('view-autumn-campus'),color:'#e0dcd4'}),{parent:scene,x:wx,y:sill+wh/2+.25,z:Z0-1.8});
 const frame=photoMat('metal-panels',{color:'#b0aca4',metal:.4});
 for(const dx of [-ww/2,ww/2])block(.05,wh,.08,frame,{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0});
 for(const y of [sill,sill+wh])block(ww+.05,.05,.1,frame,{parent:scene,x:wx,y,z:Z0});
 const bl=new THREE.Group();bl.position.set(wx,sill+wh/2,Z0+.08);scene.add(bl);blinds(bl,ww-.04,wh-.04);
 // Desk facing the back wall, the side table along the left wall, a chair.
 const oak=photoMat('wood',{color:'#a88a68',rough:.7}),steel=photoMat('metal-panels',{color:'#6a6a66',metal:.4});
 table(scene,C.desk,C.deskY,1.5,.95,oak,steel,'college.desk');
 const {x:sx,z0:s0,z1:s1}=C.side;table(scene,[sx,(s0+s1)/2],C.deskY,s1-s0,.95,photoMat('plastic',{color:'#d8d0c0',rough:.6}),steel,'college.side',PI2);
 swivel(scene,C.chair,PI,photoMat('fabric',{color:'#6a5a4a',rough:.95}),photoMat('plastic',{color:'#2a2a2c'}),'college.chair.seat');
 // Bookcase and filing cabinet by the right wall, beside the chalkboard.
 shelves(scene,{x:X1-.18,z:1.15,ry:-PI2,wood:oak});
 block(.45,1.3,.6,photoMat('metal-panels',{color:'#8a8a84',metal:.3}),{parent:scene,x:-1.8,y:.65,z:1.45,tile:.5});
 // Fluorescent fittings in the ceiling, on.
 for(const z of [-.8,.8]){block(1.2,.03,.3,new THREE.MeshBasicMaterial({color:'#f4f2ea'}),{parent:scene,y:CEIL-.02,z,shadow:false});
  const l=new THREE.PointLight('#f2eee0',2.2,6,1.2);l.position.set(0,CEIL-.3,z);scene.add(l);}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'college.chair':{p:C.chair,ry:PI,kind:'seat',support:'college.chair.seat'},'college.board':{p:[C.board.x-.7,C.board.z],ry:PI2,kind:'spot'}};
 return {scene,light:'late-afternoon',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...COLLEGE}};
}

export function createExecOffice(){
 const scene=new THREE.Scene(),E=EXEC,X0=-2.4,X1=2.4,Z0=-2.2,Z1=1.8,CEIL=2.7;
 const panelWood=photoMat('wood-paneling',{color:'#8a6a50',rough:.7});
 room(scene,{x0:X0,x1:X1,z0:Z0,z1:Z1,ceil:CEIL,floor:photoMat('carpet',{color:'#5a6070',rough:1}),wall:photoMat('painted-plaster',{color:'#e8e2d4'}),ceiling:photoMat('ceiling-tiles',{color:'#f0eee8'}),skip:['back']});
 // The window wall: glazing between mullions onto the office park.
 panel(X1-X0+6,4.5,new THREE.MeshBasicMaterial({map:photoTexture('view-office-park'),color:'#e8e8e8'}),{parent:scene,y:1.5,z:Z0-3});
 const mull=photoMat('metal-panels',{color:'#4a4c50',metal:.5});
 for(let x=X0;x<=X1+1e-6;x+=1.2)block(.07,CEIL,.12,mull,{parent:scene,x,y:CEIL/2,z:Z0});
 block(X1-X0,.5,.14,mull,{parent:scene,y:.25,z:Z0});block(X1-X0,.12,.14,mull,{parent:scene,y:CEIL-.06,z:Z0});
 // Paneled side wall with a bookcase; the desk faces the room, the chair behind it, a credenza.
 block(.04,CEIL,Z1-Z0,panelWood,{parent:scene,x:X1-.02,y:CEIL/2,z:(Z0+Z1)/2,tile:1});
 shelves(scene,{x:X1-.2,z:.4,ry:-PI2,w:1.2,h:2.1,wood:photoMat('wood',{color:'#6a4a34',rough:.6})});
 const walnut=photoMat('wood',{color:'#7a5640',rough:.5});
 const desk=new THREE.Group();desk.position.set(E.desk[0],0,E.desk[1]);scene.add(desk);
 block(1.8,.04,.9,walnut,{parent:desk,y:E.deskY-.02,tile:.8,surface:'exec.desk'});
 for(const x of [-.75,.75])block(.3,E.deskY-.04,.85,walnut,{parent:desk,x,y:(E.deskY-.04)/2,tile:.6});
 block(1.2,.5,.03,walnut,{parent:desk,y:.45,z:.42,tile:.6});
 block(1.6,.62,.45,walnut,{parent:scene,y:.31,z:Z0+.45,tile:.6});
 swivel(scene,E.chair,0,photoMat('leather',{color:'#2a2220',rough:.5}),photoMat('plastic',{color:'#1a1a1a'}),'exec.chair.seat');
 for(const z of [-.6,.9]){const l=new THREE.PointLight('#fff4e0',1.6,6,1.2);l.position.set(0,CEIL-.3,z);scene.add(l);}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'exec.chair':{p:E.chair,ry:0,kind:'seat',support:'exec.chair.seat'}};
 return {scene,light:'midday',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...EXEC}};
}

export function createWarehouseDock({night=false}={}){
 const scene=new THREE.Scene(),X0=-5,X1=5,Z0=-4,Z1=4,CEIL=5;
 const wall=photoMat('dock-blocks',{color:'#d8c8b8',rough:.95});
 block(X1-X0,.1,Z1-Z0,photoMat('dock-concrete',{color:'#c8c4bc',rough:.95}),{parent:scene,y:-.05,tile:1.2,surface:'dock.floor'});
 block(X1-X0,.1,Z1-Z0,photoMat('metal-panels',{color:'#8a8c90',metal:.4}),{parent:scene,y:CEIL+.05,tile:2});
 for(const x of [X0,X1])block(.2,CEIL,Z1-Z0,wall,{parent:scene,x,y:CEIL/2,z:0,tile:1.2});
 block(X1-X0,CEIL,.2,wall,{parent:scene,y:CEIL/2,z:Z1,tile:1.2});
 // Back wall with the door opening (2.6 × 2.8) onto the sunny yard; the door itself is a prop.
 const [dx,dz]=DOCK.door,dw=2.6,dh=2.8;
 for(const [a,b] of [[X0,dx-dw/2-.05],[dx+dw/2+.05,X1]])block(b-a,CEIL,.2,wall,{parent:scene,x:(a+b)/2,y:CEIL/2,z:Z0,tile:1.2});
 block(dw+.1,CEIL-dh,.2,wall,{parent:scene,x:dx,y:dh+(CEIL-dh)/2,z:Z0,tile:1.2});
 panel(dw+8,6,new THREE.MeshBasicMaterial({map:photoTexture('view-office-park'),color:night?'#2a3444':'#ffffff'}),{parent:scene,x:dx,y:2.2,z:Z0-4});
 block(dw+6,.1,4,photoMat('road-aggregate',{color:'#b8b4ac'}),{parent:scene,x:dx,y:-.05,z:Z0-2.1,tile:1.5});
 const sun=new THREE.PointLight(night?'#ffb060':'#fff0d0',night?2.5:6,7,1.1);sun.position.set(dx,2,Z0+.6);scene.add(sun);
 // Strip lights.
 for(const z of [-1.5,1.5])for(const x of [-2.5,2.5]){block(1.4,.06,.18,new THREE.MeshBasicMaterial({color:'#f4f4ea'}),{parent:scene,x,y:CEIL-.1,z,shadow:false});
  const l=new THREE.PointLight('#eef0e8',3,8,1.1);l.position.set(x,CEIL-.4,z);scene.add(l);}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'dock.button':{p:[DOCK.button[0],DOCK.button[1]],ry:PI,kind:'spot'}};
 return {scene,light:night?'room-night':'midday',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...DOCK}};
}

export function createChipDie(){
 const scene=new THREE.Scene();
 // The die far beyond the table, and a dark sky over it.
 block(80,.05,80,photoMat('die',{rough:.5,metal:.4,color:'#8a7a60'}),{parent:scene,y:-.08,tile:2.4,surface:'die.ground'});
 const dome=new THREE.Mesh(new THREE.SphereGeometry(60,16,8),new THREE.MeshBasicMaterial({color:'#05060a',side:THREE.BackSide}));scene.add(dome);
 const key=new THREE.PointLight('#ffd890',18,30,1.1);key.position.set(-4,6,4);scene.add(key);
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors:{},layout:{}};
}

/**
 * `press-room`: a company's press room of the 1990s. A low stage with a lectern and a bunch of microphones
 * in front of a blue curtain, carpet, rows of chairs for reporters, strip lights. Light preset `midday`
 * with stage spots. Seats `press.s0`…`press.s7` face the stage (-Z); spot `press.lectern` behind the
 * lectern facing +Z.
 */
export const PRESS={stage:[0,-2.2],lectern:[0,-1.9],rows:[[-1.5,-.5,.5,1.5],[.4,1.4]]};
export function createPressRoom({lectern=true}={}){
 const scene=new THREE.Scene(),X0=-3.2,X1=3.2,Z0=-3.2,Z1=3,CEIL=3.2;
 room(scene,{x0:X0,x1:X1,z0:Z0,z1:Z1,ceil:CEIL,floor:photoMat('carpet',{color:'#4a5468',rough:1}),wall:photoMat('painted-plaster',{color:'#c8c4bc'}),ceiling:photoMat('ceiling-tiles',{color:'#e8e6e0'})});
 const curtain=photoMat('cloth',{color:'#2a4a8a',rough:1});
 for(let i=0;i<14;i++){const p=block(.48,CEIL-.1,.06,curtain,{parent:scene,x:X0+.25+i*.46,y:(CEIL-.1)/2,z:Z0+.12+(i%2)*.06,tile:.6});}
 const wood=photoMat('wood',{color:'#6a4a34',rough:.6});
 block(5,.3,2,photoMat('carpet',{color:'#3a3a48'}),{parent:scene,y:.15,z:Z0+1.1,surface:'press.stage'});
 const lec=new THREE.Group();lec.position.set(PRESS.lectern[0],.3,PRESS.lectern[1]+.45);if(lectern)scene.add(lec); // lectern:false makes it a screening room
 block(.7,1.1,.45,wood,{parent:lec,y:.55,tile:.6});block(.8,.06,.55,wood,{parent:lec,y:1.12,z:.02});
 const mic=photoMat('metal-panels',{color:'#2a2a2c',metal:.6});
 for(const [x,r] of [[-.15,.4],[-.05,.15],[.05,-.1],[.14,-.35],[0,.0]]){const g=new THREE.Group();g.position.set(x,1.15,.18);g.rotation.set(-.6,r,0);lec.add(g);
  prism(.006,.006,.3,mic,{parent:g,y:.15,sides:6});prism(.02,.016,.05,photoMat('cloth',{color:['#c03030','#2a6ac0','#e0e0e0','#e0a020','#30a050'][Math.abs(Math.round(x*40))%5]}),{parent:g,y:.32,sides:8});}
 for(const [z,xs] of [[.2,[-1.5,-.5,.5,1.5]],[1.2,[-1.5,-.5,.5,1.5]]])for(const x of xs)seatChair(scene,[x,z],wood);
 for(const x of [-1.5,1.5]){const l=new THREE.SpotLight('#fff4e0',22,9,.45,.5,1.2);l.position.set(x*.6,CEIL-.1,.5);l.target.position.set(0,1.3,PRESS.lectern[1]);scene.add(l,l.target);}
 for(const z of [-1,1.5]){block(1.4,.04,.3,new THREE.MeshBasicMaterial({color:'#f4f2ea'}),{parent:scene,y:CEIL-.02,z,shadow:false});const l=new THREE.PointLight('#f0eee8',4,7,1.1);l.position.set(0,CEIL-.3,z);scene.add(l);}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'press.lectern':{p:[PRESS.lectern[0],PRESS.lectern[1]],ry:0,kind:'spot'}};
 let k=0;for(const [z,xs] of [[.2,[-1.5,-.5,.5,1.5]],[1.2,[-1.5,-.5,.5,1.5]]])for(const x of xs)anchors[`press.s${k++}`]={p:[x,z],ry:PI,kind:'seat',support:`press.seat${k-1}`};
 return {scene,light:'midday',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...PRESS}};
}
let seatIndex=0;
function seatChair(scene,[x,z],wood){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=PI;scene.add(g);
 const steel=photoMat('metal-panels',{color:'#3a3c40',metal:.5}),pad=photoMat('fabric',{color:'#3a3a48'});
 block(.44,.05,.42,pad,{parent:g,y:.45,surface:`press.seat${seatIndex++%8}`});
 for(const [lx,lz] of [[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]])block(.025,.43,.025,steel,{parent:g,x:lx,y:.215,z:lz});
 block(.42,.36,.04,pad,{parent:g,y:.78,z:-.2});
}

/**
 * `machine-room`: the machine room of a late-1990s studio. A raised floor of grey tiles (CC0 floor-tile
 * photo) with one tile lifted, painted block walls, a suspended ceiling with fluorescent panels, rows of
 * dark-blue rack cabinets along the back and right walls with drive lamps that flicker with story time
 * (`update(t)`), an air-conditioning unit, and a steel table on the left for a tape drive.
 * Coordinates: floor y = 0, x in [-3.5, 3.5], z in [-3.5, 3]; the story's file server stands at
 * MACHINE.server (its front to +Z), its power strip at MACHINE.strip, the tape table top (support
 * 'machine.table') at MACHINE.table, height MACHINE.tableY. Spots 'machine.strip' (kneeling at the strip)
 * and 'machine.tape' (standing at the table).
 */
export const MACHINE={server:[0,-2.4],strip:[.62,-1.75],table:[-2.6,-.4],tableY:.76};
export function createMachineRoom(){
 const scene=new THREE.Scene(),X0=-3.5,X1=3.5,Z0=-3.5,Z1=3,CEIL=2.7,PI2=Math.PI/2;
 const tiles=photoMat('floor-tiles',{color:'#b8bcbe',rough:.8}),wall=photoMat('cinder-block',{color:'#d8dcd8',rough:.9}),ceil=photoMat('ceiling-tiles',{color:'#f0f0ea',rough:.9});
 block(X1-X0,.1,Z1-Z0,tiles,{parent:scene,y:-.05,z:(Z0+Z1)/2,tile:.6,surface:'machine.floor'});
 // Tile joints of the raised floor every 60 cm, and one tile lifted and leant against a rack.
 const joint=photoMat('rubber',{color:'#3a3c40',rough:.9});
 for(let x=X0+.6;x<X1;x+=.6)block(.012,.004,Z1-Z0,joint,{parent:scene,x,y:.001,z:(Z0+Z1)/2,shadow:false});
 for(let z=Z0+.6;z<Z1;z+=.6)block(X1-X0,.004,.012,joint,{parent:scene,y:.001,z,shadow:false});
 block(.6,.6,.03,tiles,{parent:scene,x:2.9,y:.31,z:.9,rz:.12,ry:PI2,tile:.6});
 block(.58,.02,.58,photoMat('metal-grime',{color:'#2a2a2c'}),{parent:scene,x:2.4,y:.002,z:.6,shadow:false});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceil,{parent:scene,y:CEIL+.05,z:(Z0+Z1)/2,tile:.6});
 const lightM=photoMat('ceiling-tiles',{color:'#ffffff',emissive:'#f0f8ff',emissiveIntensity:1.3});
 for(const [x,z] of [[-1.8,-1.8],[1.8,-1.8],[-1.8,1.2],[1.8,1.2],[0,-.3]])block(1.2,.02,.6,lightM,{parent:scene,x,y:CEIL-.005,z,shadow:false});
 for(const [x,z] of [[-1.5,-1.2],[1.5,-1.2],[0,1.5]]){const l=new THREE.PointLight('#eef4ff',3.2,8,1.3);l.position.set(x,2.45,z);scene.add(l);}
 for(const [w,x,z,ry] of [[Z1-Z0,X0-.05,(Z0+Z1)/2,PI2],[Z1-Z0,X1+.05,(Z0+Z1)/2,PI2],[X1-X0,0,Z0-.05,0],[X1-X0,0,Z1+.05,0]])block(w,CEIL,.1,wall,{parent:scene,x,y:CEIL/2,z,ry,tile:1.2});
 // Racks: a row along the back wall (the story's server stands in a gap in the middle) and one along the right.
 const shell=photoMat('metal-panels',{color:'#2e3a5e',metal:.35,rough:.5}),face=photoMat('metal-panels',{color:'#1c2234',metal:.3,rough:.6}),bay=photoMat('plastic',{color:'#4a4e58',rough:.6});
 const lamps=[];
 const rack=(x,z,ry,h=1.9)=>{const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  block(.6,h,.8,[shell,shell,shell,shell,face,shell],{parent:g,y:h/2,tile:.5});
  for(let i=0;i<12;i++){const y=.3+i*.12;if(y>h-.15)break;block(.48,.08,.015,bay,{parent:g,y,z:.41,tile:.3});
   const m=new THREE.MeshBasicMaterial({color:i%3?'#60ff80':'#ffb040',transparent:true,opacity:.9});const l=new THREE.Mesh(new THREE.PlaneGeometry(.012,.008),m);l.position.set(.2,y,.419);g.add(l);lamps.push({m,seed:x*7.1+z*3.3+i*1.9});}};
 for(const x of [-2.7,-2.05,-1.4,-.75,.75,1.4,2.05])rack(x,Z0+.45,0);
 for(const z of [-1.9,-1.25,-.6])rack(X1-.45,z,-PI2);
 // Air conditioning unit in the corner, beige with a grille.
 block(.9,1.9,.8,photoMat('plastic',{color:'#d8d0b8',rough:.6}),{parent:scene,x:X0+.5,y:.95,z:Z1-.6,tile:.5});
 block(.7,.5,.01,photoMat('metal-grime',{color:'#8a8a84'}),{parent:scene,x:X0+.5,y:1.5,z:Z1-.6-.41,tile:.2});
 // Tape table on the left: steel legs, a laminate top.
 const M_=MACHINE,steel=photoMat('metal-panels',{color:'#8a8e92',metal:.5,rough:.5});
 block(1.4,.04,.7,photoMat('plastic',{color:'#b8b4a8',rough:.7}),{parent:scene,x:M_.table[0],y:M_.tableY-.02,z:M_.table[1],ry:PI2,tile:.6,surface:'machine.table'});
 for(const [dx,dz] of [[-.3,-.65],[.3,-.65],[-.3,.65],[.3,.65]])block(.04,M_.tableY-.04,.04,steel,{parent:scene,x:M_.table[0]+dx,y:(M_.tableY-.04)/2,z:M_.table[1]+dz});
 // A shelf of tapes on the left wall above the table.
 block(.25,.03,1.2,steel,{parent:scene,x:X0+.13,y:1.45,z:M_.table[1]});
 for(let k=0;k<9;k++)block(.1,.105,.025,photoMat('plastic',{color:'#5a5e66'}),{parent:scene,x:X0+.12,y:1.52,z:M_.table[1]-.5+k*.12});
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'machine.strip':{p:[M_.strip[0]+.05,M_.strip[1]+.55],ry:Math.PI,kind:'spot'},'machine.tape':{p:[M_.table[0]+.65,M_.table[1]],ry:-PI2,kind:'spot'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...MACHINE},
  update(t){for(const {m,seed} of lamps)m.opacity=Math.sin(t*(3+seed%5)+seed)>-.6?.9:.15;}};
}
