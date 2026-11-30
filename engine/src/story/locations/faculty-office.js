import * as THREE from 'three';
import { rng } from '../kit.js';
import { photoMat, flat, block, prism, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A university professor's office of the 1990s on a sunny afternoon, in the engine's 2000-era look:
 * carpet, wood paneling below painted walls, a suspended ceiling with light panels, a window with
 * venetian blinds in the back wall, bookcases full of old books, a big desk facing the room, a side
 * table in the corner for a workstation, and a free stretch of the left wall for a wall map.
 *
 * Coordinates: floor y = 0, room x in [-2.6, 2.6], z in [-2.2, 2.2], ceiling at 2.6. The window is in
 * the back wall (z = -2.2) at x ≈ 1.2. The desk top (support 'faculty.desk') is centred at
 * [FACULTY.desk[0], FACULTY.desk[1]], height FACULTY.deskY; its chair (seat 'faculty.chair') stands
 * behind it, facing +Z, into the room. The side table (support 'faculty.side') stands against the
 * right wall; its chair (seat 'faculty.server') faces +X. The left wall (x = -2.6) is free around
 * FACULTY.map for something hung on it (face +X, ry = PI/2); 'faculty.map' is a standing spot in front
 * of it, facing the wall.
 */
export const FACULTY={deskY:.75,desk:[.2,-.95],chair:[.2,-1.6],side:[2.25,.55],server:[1.52,.55],map:{x:-2.6,z:-.15,y:1.5},mapSpot:[-2.0,-.15]};
const X0=-2.6,X1=2.6,Z0=-2.2,Z1=2.2,CEIL=2.6,PI=Math.PI,PI2=Math.PI/2;

export function createFacultyOffice(){
 const scene=new THREE.Scene(),random=rng(17),F=FACULTY;
 const carpet=photoMat('carpet',{color:'#7c6a86',rough:.95}),paint=photoMat('painted-plaster',{color:'#e4dcc4',rough:.9}),paneling=photoMat('wood-paneling',{color:'#9a6c48',rough:.8});
 const ceil=photoMat('ceiling-tiles',{color:'#f0ece0',rough:.9}),wood=photoMat('wood',{color:'#8a5a36',rough:.7}),dark=photoMat('wood',{color:'#4a2e1c',rough:.7}),metal=photoMat('metal-panels',{color:'#8a8e8c',rough:.5,metal:.4});
 block(X1-X0,.1,Z1-Z0,carpet,{parent:scene,y:-.05,tile:1.2,surface:'faculty.floor'});
 block(X1-X0+.2,.1,Z1-Z0+.2,ceil,{parent:scene,y:CEIL+.05,tile:1.2});
 const lightM=photoMat('ceiling-tiles',{color:'#ffffff',emissive:'#fff2dc',emissiveIntensity:1.1});
 for(const [x,z] of [[-1.2,-.5],[1.2,-.5],[-1.2,1.3],[1.2,1.3]])block(1.1,.02,.55,lightM,{parent:scene,x,y:CEIL-.005,z,shadow:false});
 const room=new THREE.PointLight('#fff0dc',2.6,8,1.4);room.position.set(0,2.3,.4);scene.add(room);
 // Walls: paneling below a rail, paint above. The back wall has the window.
 const wall=(w,x,z,ry)=>{block(w,1.0,.1,paneling,{parent:scene,x,y:.5,z,ry,tile:1});block(w,CEIL-1.0,.1,paint,{parent:scene,x,y:1.0+(CEIL-1.0)/2,z,ry,tile:1.2});block(w,.05,.04,dark,{parent:scene,x:x+(ry?(x<0?.06:-.06):0),y:1.0,z:z+(ry?0:(z<0?.06:-.06)),ry});};
 wall(Z1-Z0,X0-.05,0,PI2);wall(Z1-Z0,X1+.05,0,PI2);wall(X1-X0,0,Z1+.05,0);
 const wx=1.2,ww=1.4,wh=1.3,sill=.95;
 for(const [a,b] of [[X0,wx-ww/2],[wx+ww/2,X1]]){block(b-a,1.0,.1,paneling,{parent:scene,x:(a+b)/2,y:.5,z:Z0-.05,tile:1});block(b-a,CEIL-1.0,.1,paint,{parent:scene,x:(a+b)/2,y:1.0+(CEIL-1.0)/2,z:Z0-.05,tile:1.2});}
 block(ww,sill,.1,paneling,{parent:scene,x:wx,y:sill/2,z:Z0-.05});
 block(ww,CEIL-(sill+wh),.1,paint,{parent:scene,x:wx,y:sill+wh+(CEIL-sill-wh)/2,z:Z0-.05});
 block(ww+.12,.05,.2,dark,{parent:scene,x:wx,y:sill,z:Z0+.03});
 for(const dx of [-ww/2,ww/2])block(.06,wh,.12,dark,{parent:scene,x:wx+dx,y:sill+wh/2,z:Z0,shadow:false});
 block(ww,.06,.12,dark,{parent:scene,x:wx,y:sill+wh,z:Z0,shadow:false});
 // Outside: campus trees in the afternoon sun (CC0 panorama, Poly Haven).
 panel(ww+1.8,wh+1.1,new THREE.MeshBasicMaterial({map:photoTexture('view-day')}),{parent:scene,x:wx,y:sill+wh/2,z:Z0-1.3});
 const slat=photoMat('plastic',{color:'#e6dcc2',rough:.6});
 for(let k=0;k<18;k++)block(ww-.04,.012,.05,slat,{parent:scene,x:wx,y:sill+.05+k*(wh-.1)/17,z:Z0+.06,rx:.6});

 // Bookcases along the back wall left of the window and on the right wall: shelves of old books
 // (a CC0 photo of book spines, tiled), each row a little different in height and depth.
 const books=photoMat('book-spines',{rough:.8});
 const bookcase=(x,z,ry,w)=>{
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
  const H=2.1,D=.32;
  for(const dx of [-w/2,w/2])block(.03,H,D,wood,{parent:g,x:dx,y:H/2,tile:.8});
  block(w,.03,D,wood,{parent:g,y:H,tile:.8});block(w,H,.02,dark,{parent:g,y:H/2,z:-D/2+.01,tile:.8});
  for(let k=0;k<5;k++){
   const y=.08+k*.41;block(w-.03,.025,D-.02,wood,{parent:g,y,tile:.8});
   // Books in runs, with a gap now and then and an odd book lying flat.
   let left=-w/2+.03;
   while(left<w/2-.1){
    const run=Math.min(w/2-.03-left,.25+random()*.35),h=.24+random()*.1,d=.18+random()*.06;
    block(run,h,d,books,{parent:g,x:left+run/2,y:y+.0125+h/2,z:-D/2+.02+d/2,tile:.45});
    left+=run+(random()<.3?.04+random()*.06:.005);
   }
  }
  return g;
 };
 bookcase(-1.4,Z0+.17,0,1.9);
 bookcase(X1-.17,-1.15,-PI2,1.5);

 // The desk, facing the room, with a modesty panel and drawers; the professor's chair behind it.
 const [dx,dz]=F.desk;
 block(1.6,.05,.8,wood,{parent:scene,x:dx,y:F.deskY-.025,z:dz,tile:.8,surface:'faculty.desk'});
 block(.45,F.deskY-.05,.74,wood,{parent:scene,x:dx-.55,y:(F.deskY-.05)/2,z:dz,tile:.8});
 block(.45,F.deskY-.05,.74,wood,{parent:scene,x:dx+.55,y:(F.deskY-.05)/2,z:dz,tile:.8});
 block(.7,.5,.03,wood,{parent:scene,x:dx,y:.45,z:dz+.36,tile:.8});
 for(const sx of [-.55,.55])for(const y of [.15,.36,.56])block(.14,.02,.01,metal,{parent:scene,x:dx+sx,y,z:dz-.375});
 chair(scene,F.chair,0,photoMat('leather',{color:'#5a3426',rough:.6}),metal,'faculty.chair',true);
 // A guest chair in front of the desk.
 chair(scene,[dx-.5,dz+1.0],PI*.92,photoMat('fabric',{color:'#5a6a4a',rough:.9}),metal,null,false);

 // Side table against the right wall for a workstation; its chair faces the wall.
 const [sx,sz]=F.side;
 block(.6,.04,1.1,wood,{parent:scene,x:sx,y:F.deskY-.02,z:sz,tile:.8,surface:'faculty.side'});
 for(const [ox,oz] of [[-.27,-.5],[.27,-.5],[-.27,.5],[.27,.5]])block(.04,F.deskY-.04,.04,metal,{parent:scene,x:sx+ox,y:(F.deskY-.04)/2,z:sz+oz});
 chair(scene,F.server,PI2,photoMat('fabric',{color:'#3a4a6a',rough:.9}),metal,'faculty.server.seat',false);

 // Filing cabinet by the window, a plant in the corner, a framed diploma (paper texture) on the right wall.
 block(.46,1.32,.6,metal,{parent:scene,x:2.3,y:.66,z:-1.85+.3-.3,tile:.8});
 for(const y of [.3,.62,.94,1.24])block(.16,.025,.01,photoMat('metal-panels',{color:'#c8ccc8',metal:.6}),{parent:scene,x:2.3,y,z:-1.25});
 prism(.18,.15,.36,photoMat('plaster',{color:'#b8603a',rough:.8}),{parent:scene,x:X0+.35,y:.18,z:Z1-.4,sides:6});
 const leaf=photoMat('grass',{color:'#4a7a34'});
 for(let k=0;k<8;k++){const b=block(.07,.6+k%3*.18,.2,leaf,{parent:scene,x:X0+.35,y:.7,z:Z1-.4});b.rotation.set(Math.sin(k*2.4)*.5,k*2.4,Math.cos(k*2.4)*.5);}
 block(.36,.28,.025,dark,{parent:scene,x:X1-.02,y:1.75,z:1.3,ry:-PI2});
 panel(.3,.22,photoMat('paper',{color:'#f2ead6',rough:.9}),{parent:scene,x:X1-.035,y:1.75,z:1.3,ry:-PI2});
 // Sun through the window: a soft warm fill near the sill, so the blinds read even off the sun axis.
 const sun=new THREE.PointLight('#ffd8a8',1.2,4,1.6);sun.position.set(wx,1.6,Z0+.5);scene.add(sun);

 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={
  'faculty.chair':{p:F.chair,ry:0,kind:'seat',support:'faculty.chair'},
  'faculty.server':{p:F.server,ry:PI2,kind:'seat',support:'faculty.server.seat'},
  'faculty.map':{p:F.mapSpot,ry:-PI2,kind:'spot'},
 };
 return {scene,light:'late-afternoon',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...FACULTY}};
}

/** Office chair: seat, back, a column on five legs. Faces +Z when ry = 0 (the back on the -Z side). */
function chair(scene,[x,z],ry,fabric,metal,surface,high){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 block(.5,.08,.48,fabric,{parent:g,y:.45,tile:.5,surface:surface||false});
 block(.48,high?.7:.48,.07,fabric,{parent:g,y:high?.88:.76,z:-.24,tile:.5});
 prism(.025,.025,.38,metal,{parent:g,y:.22,sides:6});
 for(let k=0;k<5;k++){const a=k/5*PI*2,leg=block(.3,.03,.04,metal,{parent:g,y:.05});leg.geometry.translate(.15,0,0);leg.rotation.y=a;}
 return g;
}
