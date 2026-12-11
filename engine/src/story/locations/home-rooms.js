import * as THREE from 'three';
import { photoMat, block, prism, panel, coronaSprite } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';
import { swivel } from './police-office.js';

/**
 * Three small rooms at night where someone works at a computer, in the engine's 2000-era look:
 *
 * - `home-office`: a home office of the 2020s in a city flat. Grey painted walls, wood floor, a long black
 *   desk against the back wall (two monitors, a keyboard, a lamp go on it as props, the tower on the
 *   floor to its right), an office chair, a bookcase, a window on the left wall with venetian blinds onto
 *   a street at night.
 * - `nordic-study`: a study in a Nordic flat on a winter night. Pine paneling, wood floor, a desk under a
 *   wide window onto a snowy park with an apartment block (snow falls outside as a prop), a radiator
 *   under the sill, bookcase with binders, a rug.
 * - `dark-room`: a bare rented room lit by its screen. Dark painted concrete, a closed roller blind with
 *   street light leaking round its edges, a plain desk, an office chair, a radiator.
 *
 * Coordinates of each: floor y = 0, room x in [-1.8, 1.8], z in [-1.6, 1.6], ceiling 2.5, the desk
 * against the back wall (z = -1.6), its top `deskY` high, centred at `desk`; the chair faces -Z.
 */
export const HOME_OFFICE={deskY:.74,desk:[0,-1.25],chair:[0,-.55],window:{x:-1.8,z:-.35}};
export const NORDIC_STUDY={deskY:.74,desk:[-.25,-1.25],chair:[-.25,-.55],window:{x:.55,w:1.5,sill:.9,h:1.3}};
export const DARK_ROOM={deskY:.73,desk:[0,-1.25],chair:[0,-.6]};
const X0=-1.8,X1=1.8,Z0=-1.6,Z1=1.6,CEIL=2.5,PI=Math.PI,PI2=PI/2;

function shell(scene,{floor,wall,ceiling,tile=1}){
 block(X1-X0,.1,Z1-Z0,floor,{parent:scene,y:-.05,tile:1,surface:'room.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceiling,{parent:scene,y:CEIL+.05,tile:1.2});
 return {wall:(w,h,x,y,z,ry=0)=>block(w,h,.1,wall,{parent:scene,x,y,z,ry,tile})};
}
function desk(scene,[x,z],y,top,leg,{w=1.5,d=.72,surface}){
 block(w,.035,d,top,{parent:scene,x,y:y-.0175,z,tile:.8,surface});
 for(const ox of [-w/2+.05,w/2-.05])for(const oz of [-d/2+.06,d/2-.06])block(.045,y-.035,.045,leg,{parent:scene,x:x+ox,y:(y-.035)/2,z:z+oz});
}
function bookcase(scene,{x,z,ry,w=.8,h=1.8,wood,books,binders=null}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 for(const y of [.02,h*.25,h*.5,h*.75,h-.02])block(w,.025,.32,wood,{parent:g,y,tile:.6});
 for(const sx of [-w/2,w/2])block(.025,h,.32,wood,{parent:g,x:sx,y:h/2});
 block(w,h,.01,wood,{parent:g,y:h/2,z:-.16});
 [h*.25,h*.5,h*.75].forEach((y,i)=>block(w-.08,.24,.22,binders&&i===1?binders:books,{parent:g,y:y+.13,z:.02,tile:.45}));
 return g;
}
/** Venetian blinds: slats across a window `w` wide, `h` high; `open` turns the slats (0 shut, 1 open). */
function blinds(parent,{w,h,open=.6,color='#d8d6d0',z=0}){
 const mat=photoMat('plastic',{color,rough:.6}),n=Math.round(h/.05);
 for(let i=0;i<n;i++){const s=block(w,.045,.004,mat,{parent,y:h/2-(i+.5)*h/n,z,shadow:true});s.rotation.x=(1-open)*1.3+.15;}
 block(w+.04,.05,.06,mat,{parent,y:h/2+.03,z});
}

export function createHomeOffice(){
 const scene=new THREE.Scene(),H=HOME_OFFICE;
 const plaster=photoMat('painted-plaster',{color:'#8e9296',rough:.95});
 const {wall}=shell(scene,{floor:photoMat('wood-floor',{color:'#a88864',rough:.65}),wall:plaster,ceiling:photoMat('plaster',{color:'#e8e6e0'})});
 wall(X1-X0,CEIL,0,CEIL/2,Z0-.05);wall(X1-X0,CEIL,0,CEIL/2,Z1+.05);wall(Z1-Z0,CEIL,X1+.05,CEIL/2,0,PI2);
 // Left wall with the window onto the street.
 const wz=H.window.z,ww=1.2,wh=1.35,sill=.9;
 for(const [a,b] of [[Z0,wz-ww/2],[wz+ww/2,Z1]])wall(b-a,CEIL,X0-.05,CEIL/2,(a+b)/2,PI2);
 wall(ww,sill,X0-.05,sill/2,wz,PI2);wall(ww,CEIL-sill-wh,X0-.05,sill+wh+(CEIL-sill-wh)/2,wz,PI2);
 panel(ww+2.6,wh+1.5,new THREE.MeshBasicMaterial({map:photoTexture('view-alley-night'),color:'#c8c4c0'}),{parent:scene,x:X0-1.8,y:sill+wh/2+.2,z:wz,ry:PI2});
 const frame=photoMat('plastic',{color:'#e6e4de',rough:.6});
 for(const dz of [-ww/2,ww/2])block(.08,wh,.06,frame,{parent:scene,x:X0,y:sill+wh/2,z:wz+dz,ry:PI2});
 for(const y of [sill,sill+wh])block(ww+.06,.06,.08,frame,{parent:scene,x:X0,y,z:wz,ry:PI2});
 const bl=new THREE.Group();bl.position.set(X0+.07,sill+wh/2,wz);bl.rotation.y=PI2;scene.add(bl);blinds(bl,{w:ww-.04,h:wh-.04,open:.55});
 // The long black desk against the back wall and its chair.
 const black=photoMat('plastic',{color:'#26272a',rough:.5}),steel=photoMat('metal-panels',{color:'#2e3034',metal:.5,rough:.45});
 desk(scene,H.desk,H.deskY,black,steel,{w:1.7,d:.7,surface:'home.desk'});
 swivel(scene,H.chair,PI,photoMat('fabric',{color:'#3a3d44',rough:.95}),photoMat('plastic',{color:'#1e1f22'}),'home.chair.seat');
 // Bookcase on the right wall, a rug.
 bookcase(scene,{x:X1-.18,z:-.1,ry:-PI2,wood:photoMat('wood',{color:'#4a3e36',rough:.7}),books:photoMat('book-spines',{rough:.8})});
 block(1.5,.008,1.1,photoMat('cloth',{color:'#4a5058',rough:1}),{parent:scene,x:.1,y:.004,z:-.2,tile:.6,shadow:false});
 // A ceiling light, switched off at night; the room is lit by the screens and the desk lamp.
 prism(.16,.18,.05,photoMat('plaster',{color:'#e8e6e0'}),{parent:scene,y:CEIL-.03,z:0,sides:12});
 const fill=new THREE.PointLight('#8090b0',2.4,7,1.1);fill.position.set(X0+.4,1.9,wz);scene.add(fill);
 // Night spill from the hall door behind, so the room reads in the dark.
 const spill=new THREE.PointLight('#c0a888',3.2,7,1.1);spill.position.set(.6,2.1,1.2);scene.add(spill);
 // Bounce off the floor under the desk, so the tower reads.
 const bounce=new THREE.PointLight('#a09080',1.8,2.2,1.1);bounce.position.set(.7,.45,-.6);scene.add(bounce);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'home.chair':{p:H.chair,ry:PI,kind:'seat',support:'home.chair.seat'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...HOME_OFFICE}};
}

export function createNordicStudy({view=true}={}){
 const scene=new THREE.Scene(),N=NORDIC_STUDY,pine=photoMat('wood-paneling',{color:'#d8b890',rough:.75});
 const {wall}=shell(scene,{floor:photoMat('wood-floor',{color:'#c09a70',rough:.6}),wall:pine,ceiling:photoMat('plaster',{color:'#efece4'}),tile:1.2});
 wall(Z1-Z0,CEIL,X0-.05,CEIL/2,0,PI2);wall(Z1-Z0,CEIL,X1+.05,CEIL/2,0,PI2);wall(X1-X0,CEIL,0,CEIL/2,Z1+.05);
 // Back wall with a wide window onto the snowy park.
 const {x:wx,w:ww,sill,h:wh}=N.window;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]])wall(b-a,CEIL,(a+b)/2,CEIL/2,Z0-.05);
 wall(ww,sill,wx,sill/2,Z0-.05);wall(ww,CEIL-sill-wh,wx,sill+wh+(CEIL-sill-wh)/2,Z0-.05);
 // `view: false` leaves the window open onto whatever the story builds outside it (an engine courtyard).
 if(view)panel(ww+3.2,wh+1.9,new THREE.MeshBasicMaterial({map:photoTexture('view-snow-night'),color:'#b8b4b4'}),{parent:scene,x:wx,y:sill+wh/2+.25,z:Z0-2.2});
 const frame=photoMat('wood',{color:'#f0ece4',rough:.6});
 for(const dx of [-ww/2,0,ww/2])block(.07,wh,.09,frame,{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0});
 for(const y of [sill,sill+wh])block(ww+.07,.07,.09,frame,{parent:scene,x:wx,y,z:Z0});
 block(ww+.16,.03,.2,frame,{parent:scene,x:wx,y:sill-.01,z:Z0+.09});
 // Radiator under the window, the desk beside it, the chair.
 block(1.0,.5,.08,photoMat('metal-panels',{color:'#eeece4',metal:.2}),{parent:scene,x:wx+.2,y:.4,z:Z0+.1,tile:.4});
 const birch=photoMat('wood',{color:'#e0c8a8',rough:.7});
 desk(scene,N.desk,N.deskY,birch,birch,{w:1.3,d:.7,surface:'nordic.desk'});
 swivel(scene,N.chair,PI,photoMat('fabric',{color:'#5a4a40',rough:.95}),photoMat('plastic',{color:'#2a2a2c'}),'nordic.chair.seat');
 // Bookcase with binders on the left wall, a rag rug.
 bookcase(scene,{x:X0+.18,z:-.1,ry:PI2,wood:birch,books:photoMat('book-spines',{rough:.8}),binders:photoMat('book-spines',{color:'#8aa0c0',rough:.8})});
 block(1.4,.008,.9,photoMat('cloth',{color:'#7a8a9a',rough:1}),{parent:scene,x:.1,y:.004,z:.1,tile:.4,shadow:false});
 const cold=new THREE.PointLight('#8aa0c8',.5,5,1.4);cold.position.set(wx,1.5,Z0+.5);scene.add(cold);
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'nordic.chair':{p:N.chair,ry:PI,kind:'seat',support:'nordic.chair.seat'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...NORDIC_STUDY}};
}

export function createDarkRoom(){
 const scene=new THREE.Scene(),D=DARK_ROOM,concrete=photoMat('painted-plaster',{color:'#4a4c50',rough:1});
 const {wall}=shell(scene,{floor:photoMat('epoxy-floor',{color:'#5a5a5c',rough:.9}),wall:concrete,ceiling:photoMat('plaster',{color:'#6a6a6a'})});
 wall(Z1-Z0,CEIL,X0-.05,CEIL/2,0,PI2);wall(Z1-Z0,CEIL,X1+.05,CEIL/2,0,PI2);wall(X1-X0,CEIL,0,CEIL/2,Z1+.05);
 // Back wall with a window shut by a roller blind; sodium light leaks round its edges.
 const wx=.9,ww=1.1,sill=.95,wh=1.3;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]])wall(b-a,CEIL,(a+b)/2,CEIL/2,Z0-.05);
 wall(ww,sill,wx,sill/2,Z0-.05);wall(ww,CEIL-sill-wh,wx,sill+wh+(CEIL-sill-wh)/2,Z0-.05);
 const leak=new THREE.MeshBasicMaterial({color:'#b07a3a',toneMapped:false});
 panel(ww,wh,leak,{parent:scene,x:wx,y:sill+wh/2,z:Z0-.12});
 block(ww-.04,wh-.03,.01,photoMat('cloth',{color:'#3a3632',rough:1,emissive:'#6a4420',emissiveIntensity:.9}),{parent:scene,x:wx,y:sill+wh/2+.01,z:Z0-.02,tile:.5});
 prism(.03,.03,ww+.1,photoMat('plastic',{color:'#2a2a2a'}),{parent:scene,x:wx,y:sill+wh+.02,z:Z0+.02,rz:PI2,sides:6});
 const street=new THREE.PointLight('#c08840',5,4.5,1.2);street.position.set(wx,sill+wh/2,Z0+.3);scene.add(street);
 block(.8,.45,.08,photoMat('metal-panels',{color:'#8a8a86',metal:.2}),{parent:scene,x:wx,y:.45,z:Z0+.1,tile:.4});
 const back=new THREE.PointLight('#6a7898',2.6,5,1.2);back.position.set(-1.2,2.0,1.0);scene.add(back);
 const top=photoMat('wood',{color:'#5a5450',rough:.8}),leg=photoMat('metal-panels',{color:'#2a2a2c',metal:.5});
 desk(scene,D.desk,D.deskY,top,leg,{w:1.3,d:.65,surface:'dark.desk'});
 swivel(scene,D.chair,PI,photoMat('fabric',{color:'#2a2a2e',rough:.95}),photoMat('plastic',{color:'#1a1a1c'}),'dark.chair.seat');
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={'dark.chair':{p:D.chair,ry:PI,kind:'seat',support:'dark.chair.seat'}};
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...DARK_ROOM}};
}

/**
 * `living-room`: the living room of a rented American apartment, 2007, at night. Beige carpet and walls, a
 * low laminate TV stand against the back wall (a row of green game cases on its shelf; the television is a
 * prop on top), a coffee table, a fabric couch facing the television, a computer desk in the back left
 * corner, a window with blinds onto the street on the left wall, a floor lamp, and a doorway in the right
 * wall into a small tiled bathroom with a towel bar opposite the door, lit and bright.
 *
 * Coordinates: floor y = 0, the room x in [-2.4, 2.4], z in [-2, 2.2], ceiling 2.45; the bathroom x in
 * [2.4, 4.2], z in [-2, .2]. LIVING gives the stand top (`standY`, support `living.stand`), where the
 * television and the console go, the coffee table (`living.table`), the desk (`living.desk.top`), the
 * towel bar (`bar`: x, y, z, along Z). Seats `living.couch` (faces -Z, the television) and `living.desk`
 * (faces -Z); spots `living.console` (kneeling in front of the console, faces -Z) and `living.bath`
 * (in front of the towel bar, faces +X).
 */
export const LIVING={standY:.52,stand:[0,-1.74],tv:[0,-1.76],console:[.78,-1.28],table:[0,.35],tableY:.42,couch:[-.05,1.38],
 deskY:.74,desk:[-1.8,-1.62],deskChair:[-1.8,-1.0],window:{z:.35,w:1.4,sill:.85,h:1.3},door:{z:-.9,w:.82,h:2.05},bar:{x:4.07,y:1.22,z:-.9},bath:[3.62,-.9]};
/**
 * Options: `leather` (a dark brown leather couch instead of the fabric one), `view` (the photo behind the
 * window, `view-street-night` by default), `day` (daylight through the window: the lamps are off, light
 * preset `office-morning`). Two more seats on the couch's cushions: `living.couchL`, `living.couchR`.
 */
export function createLivingRoom({leather=false,view='view-street-night',day=false}={}){
 const scene=new THREE.Scene(),L=LIVING,XA=-2.4,XB=2.4,ZA=-2,ZB=2.2,C=2.45;
 const wallMat=photoMat('painted-plaster',{color:'#c8bca8',rough:.95}),trim=photoMat('wood',{color:'#ece8de',rough:.6});
 block(XB-XA,.1,ZB-ZA,photoMat('cloth',{color:'#a89a7e',rough:1}),{parent:scene,y:-.05,tile:.5,surface:'living.floor'});
 block(XB-XA+.2,.1,ZB-ZA+.2,photoMat('plaster',{color:'#ece8e0'}),{parent:scene,y:C+.05,tile:1.2});
 const wall=(w,h,x,y,z,ry=0,mat=wallMat)=>block(w,h,.1,mat,{parent:scene,x,y,z,ry,tile:1});
 wall(XB-XA,C,0,C/2,ZA-.05);wall(XB-XA,C,0,C/2,ZB+.05);
 // Left wall with the window.
 const {z:wz,w:ww,sill,h:wh}=L.window;
 for(const [a,b] of [[ZA,wz-ww/2],[wz+ww/2,ZB]])wall(b-a,C,XA-.05,C/2,(a+b)/2,PI2);
 wall(ww,sill,XA-.05,sill/2,wz,PI2);wall(ww,C-sill-wh,XA-.05,sill+wh+(C-sill-wh)/2,wz,PI2);
 panel(ww+2.6,wh+1.5,new THREE.MeshBasicMaterial({map:photoTexture(view),color:day?'#e8e6e2':'#b0aca8'}),{parent:scene,x:XA-1.8,y:sill+wh/2+.2,z:wz,ry:PI2});
 for(const dz of [-ww/2,ww/2])block(.08,wh,.06,trim,{parent:scene,x:XA,y:sill+wh/2,z:wz+dz,ry:PI2});
 for(const y of [sill,sill+wh])block(ww+.06,.06,.1,trim,{parent:scene,x:XA,y,z:wz,ry:PI2});
 const bl=new THREE.Group();bl.position.set(XA+.07,sill+wh/2,wz);bl.rotation.y=PI2;scene.add(bl);blinds(bl,{w:ww-.04,h:wh-.04,open:.5,color:'#e4e0d6'});
 // Right wall with the bathroom doorway.
 const {z:dz,w:dw,h:dh}=L.door;
 for(const [a,b] of [[ZA,dz-dw/2],[dz+dw/2,ZB]])wall(b-a,C,XB+.05,C/2,(a+b)/2,PI2);
 wall(dw,C-dh,XB+.05,dh+(C-dh)/2,dz,PI2);
 for(const s of [-1,1])block(.12,dh,.05,trim,{parent:scene,x:XB,y:dh/2,z:dz+s*(dw/2+.025)});
 block(.12,.06,dw+.1,trim,{parent:scene,x:XB,y:dh+.03,z:dz});
 // Baseboards.
 for(const [w,x,z,ry] of [[XB-XA,0,ZA+.01,0],[XB-XA,0,ZB-.01,0],[ZB-ZA,XA+.01,(ZA+ZB)/2,PI2]])block(w,.08,.015,trim,{parent:scene,x,y:.04,z,ry});
 // The bathroom: white tiles, a grey tile floor, a sink with a mirror, the towel bar opposite the door.
 const tile=photoMat('floor-tiles',{color:'#f0f0ea',rough:.4}),BX=4.2,BZ0=ZA,BZ1=.2;
 block(BX-XB,.1,BZ1-BZ0,photoMat('floor-tiles',{color:'#a8aaa8',rough:.5}),{parent:scene,x:(XB+BX)/2,y:-.05,z:(BZ0+BZ1)/2,tile:.5,surface:'living.bathfloor'});
 block(BX-XB+.2,.1,BZ1-BZ0+.2,photoMat('plaster',{color:'#f4f2ec'}),{parent:scene,x:(XB+BX)/2,y:C+.05,z:(BZ0+BZ1)/2,tile:1.2});
 wall(BZ1-BZ0,C,BX+.05,C/2,(BZ0+BZ1)/2,PI2,tile);wall(BX-XB,C,(XB+BX)/2,C/2,BZ0-.05,0,tile);wall(BX-XB,C,(XB+BX)/2,C/2,BZ1+.05,0,tile);
 const sink=new THREE.Group();sink.position.set(3.3,0,BZ0+.28);scene.add(sink);
 block(.55,.82,.42,photoMat('wood',{color:'#e8e4da',rough:.6}),{parent:sink,y:.41,tile:.5});
 block(.6,.04,.48,photoMat('plaster',{color:'#f6f6f2',rough:.3}),{parent:sink,y:.84});
 panel(.6,.75,photoMat('metal-panels',{color:'#c8d0d8',metal:.9,rough:.08}),{parent:sink,y:1.45,z:-.2});
 const {x:bx,y:by,z:bz}=L.bar,chrome=photoMat('metal-panels',{color:'#d8dce0',metal:.9,rough:.2});
 prism(.011,.011,.72,chrome,{parent:scene,x:bx,y:by,z:bz,rx:PI2,sides:8});
 for(const s of [-1,1])block(.13,.03,.03,chrome,{parent:scene,x:bx+.06,y:by,z:bz+s*.37});
 const bathLight=new THREE.PointLight('#fff0d8',5,4,1.2);bathLight.position.set(3.3,2.2,-.9);scene.add(bathLight);
 coronaSprite('#fff4e0',.35,{parent:scene,x:3.3,y:2.38,z:-.9,opacity:.6});
 prism(.14,.16,.04,photoMat('plaster',{color:'#fffaf0',emissive:'#fff0d0',emissiveIntensity:.9}),{parent:scene,x:3.3,y:C-.02,z:-.9,sides:10});
 // TV stand: laminate, an open shelf of green game cases.
 const lam=photoMat('wood',{color:'#4a3a30',rough:.55}),[sx,sz]=L.stand;
 block(1.25,.04,.46,lam,{parent:scene,x:sx,y:L.standY-.02,z:sz,tile:.6,surface:'living.stand'});
 block(1.25,.04,.46,lam,{parent:scene,x:sx,y:.06,z:sz,tile:.6});
 for(const s of [-1,1])block(.04,L.standY,.46,lam,{parent:scene,x:sx+s*.605,y:L.standY/2,z:sz,tile:.6});
 block(.04,L.standY-.08,.44,lam,{parent:scene,x:sx-.1,y:L.standY/2,z:sz,tile:.6});
 block(1.2,L.standY-.06,.01,lam,{parent:scene,x:sx,y:L.standY/2,z:sz-.225,tile:.6});
 const cases=photoMat('plastic',{color:'#3e8a3a',rough:.45});
 for(let i=0;i<9;i++)block(.014,.19,.135,cases,{parent:scene,x:sx-.58+.02+i*.016+(i>5?.02:0),y:.08+.095,z:sz+.05});
 block(.4,.07,.3,photoMat('plastic',{color:'#1e1f22',rough:.5}),{parent:scene,x:sx+.3,y:.08+.035,z:sz});
 // Coffee table with a soda can ring stain's worth of clutter left to the story.
 const [tx,tz]=L.table;
 block(1.0,.035,.55,photoMat('wood',{color:'#6a4e38',rough:.6}),{parent:scene,x:tx,y:L.tableY-.0175,z:tz,tile:.6,surface:'living.table'});
 for(const ox of [-.45,.45])for(const oz of [-.22,.22])block(.045,L.tableY-.035,.045,lam,{parent:scene,x:tx+ox,y:(L.tableY-.035)/2,z:tz+oz});
 // Couch facing the television.
 const couch=new THREE.Group();couch.position.set(L.couch[0],0,L.couch[1]+.08);couch.rotation.y=PI;scene.add(couch);
 const cloth=leather?photoMat('leather',{color:'#5a3626',rough:.55}):photoMat('cloth',{color:'#7a6a58',rough:1});
 block(2.0,.24,.9,cloth,{parent:couch,y:.17,tile:.5});
 for(const x of [-.48,.48])block(.94,.14,.66,cloth,{parent:couch,x,y:.36,z:.09,tile:.5,surface:'living.couch.seat'});
 block(2.0,.5,.24,cloth,{parent:couch,y:.6,z:-.33,tile:.5});
 for(const x of [-.93,.93])block(.2,.62,.9,cloth,{parent:couch,x,y:.31,tile:.5});
 for(const x of [-.9,.9])for(const z of [-.38,.38])block(.05,.05,.05,lam,{parent:couch,x,y:.025,z});
 block(2.3,.008,1.6,photoMat('cloth',{color:'#6a3a30',rough:1}),{parent:scene,x:0,y:.004,z:.45,tile:.6,shadow:false});
 // Computer desk in the back left corner and its chair.
 const black=photoMat('plastic',{color:'#2a2a2c',rough:.5}),steel=photoMat('metal-panels',{color:'#3a3c40',metal:.5,rough:.45});
 const [ddx,ddz]=L.desk;
 block(1.1,.03,.62,photoMat('wood',{color:'#3a3634',rough:.55}),{parent:scene,x:ddx,y:L.deskY-.015,z:ddz,tile:.6,surface:'living.desk.top'});
 for(const ox of [-.5,.5])for(const oz of [-.26,.26])block(.04,L.deskY-.03,.04,steel,{parent:scene,x:ddx+ox,y:(L.deskY-.03)/2,z:ddz+oz});
 swivel(scene,L.deskChair,PI,photoMat('fabric',{color:'#2e3038',rough:.95}),photoMat('plastic',{color:'#1e1f22'}),'living.desk.seat');
 // Floor lamp in the front right corner.
 const lampX=2.05,lampZ=1.85;
 prism(.13,.14,.025,steel,{parent:scene,x:lampX,y:.0125,z:lampZ,sides:10});
 prism(.012,.012,1.45,steel,{parent:scene,x:lampX,y:.74,z:lampZ,sides:6});
 prism(.13,.2,.26,photoMat('cloth',{color:'#e8dcc0',rough:1,emissive:'#ffcf8a',emissiveIntensity:.55}),{parent:scene,x:lampX,y:1.55,z:lampZ,sides:10,open:true});
 if(!day){
  coronaSprite('#ffd8a0',.5,{parent:scene,x:lampX,y:1.5,z:lampZ,opacity:.45});
  const lampLight=new THREE.PointLight('#ffc888',4.2,6.5,1.2);lampLight.position.set(lampX,1.45,lampZ);scene.add(lampLight);
  // Bounce from the lamp off the ceiling, so the room reads at night.
  const bounce=new THREE.PointLight('#d8c0a0',1.6,7,1.1);bounce.position.set(.4,2.2,.2);scene.add(bounce);
  const street=new THREE.PointLight('#8a98b8',1.2,5,1.3);street.position.set(XA+.4,1.6,wz);scene.add(street);
 }else{
  // Daylight from the window: a broad cool fill from the left wall and a soft bounce off the floor.
  const sky=new THREE.PointLight('#e8f0ff',6,7,1.1);sky.position.set(XA+.5,1.7,wz);scene.add(sky);
  const bounce=new THREE.PointLight('#f0e4d0',2.2,7,1.1);bounce.position.set(.6,2.1,.4);scene.add(bounce);
 }
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={
  'living.couch':{p:L.couch,ry:PI,kind:'seat',support:'living.couch.seat'},
  'living.couchL':{p:[L.couch[0]+.48,L.couch[1]],ry:PI,kind:'seat',support:'living.couch.seat'},
  'living.couchR':{p:[L.couch[0]-.48,L.couch[1]],ry:PI,kind:'seat',support:'living.couch.seat'},
  'living.desk':{p:L.deskChair,ry:PI,kind:'seat',support:'living.desk.seat'},
  'living.console':{p:[L.console[0],L.console[1]+.62],ry:PI,kind:'spot'},
  'living.bath':{p:L.bath,ry:PI2,kind:'spot'},
 };
 return {scene,light:day?'office-morning':'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...LIVING}};
}
