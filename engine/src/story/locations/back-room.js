import * as THREE from 'three';
import { photoMat, flat, block, prism, panel, glow, coronaSprite } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A back room at night, in the engine's 2000-era look: a bare concrete floor, a brick back wall, walls
 * painted a tired green below and off-white above, a steel door, a high wired-glass window onto the
 * street light, crates in the corner, an old radiator, and one enamel lamp hanging low over a wooden
 * table with four chairs. A room where things change hands.
 *
 * Coordinates: floor y = 0, room x in [-2.1, 2.1], z in [-1.8, 1.8], ceiling at 2.7. The table top
 * (support 'back.table') is centred at the origin, BACK_ROOM.tableY high, long along X. Seats:
 * 'back.north' (behind the table, facing +Z), 'back.south' (in front, facing -Z), 'back.west' and
 * 'back.east' at the ends, facing the table. The lamp hangs over the table centre.
 */
export const BACK_ROOM={tableY:.76,table:[1.3,.78],lampY:1.72};
const X0=-2.1,X1=2.1,Z0=-1.8,Z1=1.8,CEIL=2.7,PI=Math.PI,PI2=PI/2;

export function createBackRoom({tableAt=[0,0],chairs=true}={}){
 const scene=new THREE.Scene(),R=BACK_ROOM;
 const floor=photoMat('driveway-concrete',{color:'#8a8478',rough:.95}),ceil=photoMat('plaster',{color:'#8e8a80',rough:.95});
 const green=photoMat('painted-plaster',{color:'#6f7d68',rough:.9}),white=photoMat('painted-plaster',{color:'#cfc8b4',rough:.9});
 const brick=photoMat('bricks',{color:'#a08070',rough:.95}),steel=photoMat('metal-panels',{color:'#6c7a80',rough:.55,metal:.4});
 const wood=photoMat('wood',{color:'#806c64',rough:.8}),dark=photoMat('wood',{color:'#4c4448',rough:.8}),crate=photoMat('wood',{color:'#b0a490',rough:.9});
 block(X1-X0,.1,Z1-Z0,floor,{parent:scene,y:-.05,tile:1.4,surface:'back.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceil,{parent:scene,y:CEIL+.05,tile:1.2});
 // Walls: the back wall bare brick; the others green to a dark rail at 1.2 m, off-white above.
 block(X1-X0,CEIL,.12,brick,{parent:scene,y:CEIL/2,z:Z0-.06,tile:.9});
 const wall=(len,x,z,ry)=>{
  block(len,1.2,.1,green,{parent:scene,x,y:.6,z,ry,tile:1});block(len,CEIL-1.2,.1,white,{parent:scene,x,y:1.2+(CEIL-1.2)/2,z,ry,tile:1.2});
  block(len,.04,.03,photoMat('painted-plaster',{color:'#3e4a3c'}),{parent:scene,x:x+(ry?(x<0?.06:-.06):0),y:1.2,z:z+(ry?0:(z<0?.06:-.06)),ry});
 };
 const doorwayZ=.9,doorWidth=.92,doorHeight=2.05;
 for(const [a,b] of [[Z0,doorwayZ-doorWidth/2],[doorwayZ+doorWidth/2,Z1]])wall(b-a,X0-.05,(a+b)/2,PI2);
 block(.1,CEIL-doorHeight,doorWidth,white,{parent:scene,x:X0-.05,y:(CEIL+doorHeight)/2,z:doorwayZ});
 wall(Z1-Z0,X1+.05,0,PI2);wall(X1-X0,0,Z1+.05,0);
 // High window in the brick wall: wired glass lit from the street outside, bars of the frame.
 const wx=.7,wy=2.05,ww=.9,wh=.42;
 const glass=new THREE.MeshBasicMaterial({color:'#3a5a7a'});
 panel(ww,wh,glass,{parent:scene,x:wx,y:wy,z:Z0+.005});
 const street=glow(new THREE.MeshBasicMaterial({color:'#7088b0',opacity:.35}));
 panel(ww,wh,street,{parent:scene,x:wx,y:wy,z:Z0+.01});
 for(let k=1;k<6;k++)block(.006,wh,.006,flat('#222830'),{parent:scene,x:wx-ww/2+k*ww/6,y:wy,z:Z0+.015,shadow:false});
 for(let k=1;k<3;k++)block(ww,.006,.006,flat('#222830'),{parent:scene,x:wx,y:wy-wh/2+k*wh/3,z:Z0+.015,shadow:false});
 block(ww+.08,.05,.12,steel,{parent:scene,x:wx,y:wy-wh/2-.025,z:Z0+.04});
 const streetLight=new THREE.SpotLight('#8aa0d0',6,7,.6,.8,1.2);streetLight.position.set(wx,wy,Z0-.3);streetLight.target.position.set(wx-.3,0,Z0+1.8);scene.add(streetLight,streetLight.target);
 // Steel door in the left wall, its frame and handle.
 const door=new THREE.Group();door.position.set(X0+.01,0,.9);door.rotation.y=PI2;scene.add(door);
 const leaf=new THREE.Group();leaf.position.x=-doorWidth/2;door.add(leaf);
 block(doorWidth,doorHeight,.05,steel,{parent:leaf,x:doorWidth/2,y:doorHeight/2,tile:.8});
 block(1.02,.06,.07,steel,{parent:door,y:2.08});for(const x of [-.49,.49])block(.06,2.1,.07,steel,{parent:door,x,y:1.05});
 block(.14,.03,.04,flat('#b8bcc0',{metal:.7,rough:.35}),{parent:leaf,x:doorWidth-.12,y:1.02,z:.04});
 const doors={'back.door':{root:door,leaf,axis:[0,1,0],hinge:leaf.position.toArray(),
  portal:new THREE.Box3(new THREE.Vector3(-doorWidth/2,0,-.05),new THREE.Vector3(doorWidth/2,doorHeight,.05)),
  setOpen(u){leaf.rotation.y=-u*Math.PI/2;}}};
 // Radiator under the window: a row of columns.
 for(let k=0;k<12;k++)block(.05,.6,.1,photoMat('metal-panels',{color:'#c8c4b8',metal:.3}),{parent:scene,x:wx-.33+k*.06,y:.4,z:Z0+.12});
 // Crates stacked in the far right corner, a shelf of boxes on the right wall.
 const crateAt=(x,y,z,s=.5,ry=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);
  block(s,s*.7,s*.8,crate,{parent:g,y:s*.35,tile:.5});for(const dy of [.12,.58])block(s+.01,.05,s*.8+.01,dark,{parent:g,y:s*.7*dy+.02,tile:.5});};
 crateAt(1.7,0,-1.4,.55,.1);crateAt(1.72,.385,-1.38,.5,-.15);crateAt(1.2,0,-1.45,.5,.05);
 const shelf=new THREE.Group();shelf.position.set(X1-.2,0,.5);shelf.rotation.y=-PI2;scene.add(shelf);
 for(const y of [.4,1.0,1.6])block(1.2,.03,.36,wood,{parent:shelf,y,tile:.6});
 for(const x of [-.58,.58])block(.04,1.8,.36,dark,{parent:shelf,x,y:.9});
 const card=photoMat('cardboard',{color:'#b89868',rough:.95});
 for(const [x,y,w,h] of [[-.35,.415,.4,.3],[.1,.415,.35,.22],[.38,1.015,.3,.28],[-.3,1.015,.42,.2],[0,1.615,.5,.24]])block(w,h,.3,card,{parent:shelf,x,y:y+h/2,tile:.4});
 // The table and four chairs.
 const table=new THREE.Group();table.position.set(tableAt[0],0,tableAt[1]);scene.add(table);
 const [tw,td]=R.table;
 block(tw,.05,td,wood,{parent:table,y:R.tableY-.025,tile:.8,surface:'back.table'});
 block(tw-.1,.08,td-.1,dark,{parent:table,y:R.tableY-.09});
 for(const [x,z] of [[-tw/2+.06,-td/2+.06],[tw/2-.06,-td/2+.06],[-tw/2+.06,td/2-.06],[tw/2-.06,td/2-.06]])block(.06,R.tableY-.05,.06,dark,{parent:table,x,y:(R.tableY-.05)/2,z});
 const seats=chairs?{north:[0,-.78,0],south:[0,.78,PI],west:[-1.02,0,PI2],east:[1.02,0,-PI2]}:{};
 for(const [name,[x,z,ry]] of Object.entries(seats))chair(table,[x,z],ry,wood,dark,`back.${name}.seat`);
 // The lamp: a cord from the ceiling, an enamel shade, the bulb and its light.
 block(.008,CEIL-R.lampY-.12,.008,flat('#1a1a1a'),{parent:scene,y:R.lampY+.12+(CEIL-R.lampY-.12)/2,shadow:false});
 prism(.035,.24,.16,photoMat('plastic',{color:'#2e4a3a',rough:.4}),{parent:scene,y:R.lampY+.04,sides:12,open:true});
 prism(.035,.035,.04,flat('#2e4a3a'),{parent:scene,y:R.lampY+.13,sides:8});
 const bulb=new THREE.Mesh(new THREE.IcosahedronGeometry(.04,1),flat('#fff4d0',{emissive:'#fff0c8',emissiveIntensity:3}));bulb.position.y=R.lampY-.01;scene.add(bulb);
 coronaSprite('#ffe0a0',.35,{parent:scene,y:R.lampY-.03,opacity:.55});
 const lamp=new THREE.SpotLight('#ffd8a0',4.5,6,1.0,.6,1.6);lamp.position.set(0,R.lampY,0);lamp.target.position.set(0,0,0);lamp.castShadow=true;lamp.shadow.mapSize.set(1024,1024);lamp.shadow.bias=-.0004;scene.add(lamp,lamp.target);
 const fill=new THREE.PointLight('#ffcc90',1.4,5,1.5);fill.position.set(0,R.lampY-.2,0);scene.add(fill);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors=Object.fromEntries(Object.entries(seats).map(([name,[x,z,ry]])=>[`back.${name}`,{p:[x+tableAt[0],z+tableAt[1]],ry,kind:'seat',support:`back.${name}.seat`}]));
 return {scene,doors,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...BACK_ROOM,seats}};
}

/** Wooden kitchen chair: seat, three back slats between two posts, four legs. Faces +Z when ry = 0. */
function chair(scene,[x,z],ry,wood,dark,surface){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 block(.42,.04,.4,wood,{parent:g,y:.45,tile:.5,surface});
 for(const [lx,lz] of [[-.18,-.17],[.18,-.17],[-.18,.17],[.18,.17]])block(.035,.43,.035,dark,{parent:g,x:lx,y:.215,z:lz});
 for(const lx of [-.18,.18])block(.035,.5,.035,dark,{parent:g,x:lx,y:.72,z:-.18});
 for(const y of [.62,.74,.86])block(.36,.05,.02,wood,{parent:g,y,z:-.18});
 return g;
}
