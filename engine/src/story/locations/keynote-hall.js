import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { photoMat, block, prism, panel, coronaSprite } from '../look/blocks.js';

/**
 * `keynote-hall`: a convention centre hall set up for a product keynote of 2007. A wide black stage
 * 1.1 m high in front of black drapes, a projection screen of 16 × 9 m above it, a small demo table on the
 * stage, wedge monitors along the stage edge and confidence monitors on the floor facing it, a lighting
 * truss with lamps over the front, line-array speakers hanging at both sides; on the flat carpeted floor,
 * banquet chairs in three blocks with two aisles, 36 rows, a camera riser behind the last row.
 *
 * Options:
 * - `crowd`: fill the unreserved seats with instanced background figures. Centre-block seats
 *   listed in `clearSeats` stay empty for aisle and audience coverage.
 * - `house`: 'show' (house dark, a dim wash on the audience, warm spots on the stage) or 'work' (the
 *   hall's work lights on, as at rehearsals).
 * - `reserved`: seats left empty for actors, as [row, seat] in the centre block (row 1 is the front row,
 *   seat 0 the one at -X).
 * - `name` (default 'keynote'): the prefix of anchors and supports, so a story can build the hall twice
 *   (the show and the rehearsals) as two sets.
 *
 * Coordinates: the stage front edge at z = 0, the stage from z = 0 back to z = -9 at y = 1.1, the
 * audience towards +Z. Seats face the stage (-Z). Anchors: `keynote.center` (centre stage, facing the
 * audience), `keynote.wing` (stage left wing), `keynote.r<row>s<seat>` (reserved seats); supports
 * `keynote.stage`, `keynote.table` (demo table top), `keynote.floor`, `keynote.riser` (with the default name). Layout `KEYNOTE`.
 */
const PI=Math.PI;
export const KEYNOTE={
 stageY:1.1,stageZ:[-9,0],stageW:30,
 screen:{x:0,y:3.4,z:-8.55,w:16,h:9},
 table:[3.4,-2.4],tableY:1.1+.78,
 rows:36,row0:3.4,pitch:.95,seat:.58,centre:30,side:12,aisle:1.6,
 seatX(seat){return -(this.centre-1)/2*this.seat+seat*this.seat;},
 rowZ(row){return this.row0+(row-1)*this.pitch;},
};
const DEFAULTS={house:'show',name:'keynote',reserved:[[4,0],[4,1],[4,2],[4,3],[4,4],[4,5],[5,0],[5,1],[5,2],[5,3],[5,4],[5,5]]};

function addCrowd(parent,seats){
 const box=(w,h,d,x,y,z)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
 const parts=[
  [mergeGeometries([box(.33,.32,.20,0,.79,0),box(.11,.24,.17,-.20,.77,-.03),box(.11,.24,.17,.20,.77,-.03)]),
   'fabric',['#252a36','#384b62','#695449','#564452','#545c51','#646367']],
  [mergeGeometries([box(.15,.16,.35,-.10,.53,-.09),box(.15,.16,.35,.10,.53,-.09)]),
   'cloth',['#282b32','#38373a','#353e4a']],
  [new THREE.IcosahedronGeometry(1,1).scale(.095,.12,.099).translate(0,1.08,-.013),
   null,['#c99775','#92674f','#ae7c5e','#6b4c3b','#dbac89']],
  [new THREE.IcosahedronGeometry(1,0).scale(.096,.079,.102).translate(0,1.132,.016),
   null,['#332925','#211d1e','#49382d','#655843','#413036']],
 ];
 const matrix=new THREE.Matrix4(),rotation=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 const position=new THREE.Vector3(),scale=new THREE.Vector3(),color=new THREE.Color();
 for(const [geometry,texture,palette] of parts){
  const people=new THREE.InstancedMesh(geometry,photoMat(texture),seats.length);
  people.userData.scenery=true;
  for(const [i,seat] of seats.entries()){
   const variation=Math.imul(i+1,2654435761)>>>0;
   position.set(seat.x,0,seat.z);
   rotation.setFromAxisAngle(up,((variation>>>16)%19-9)*.018);
   scale.set(.9+(variation%17)*.012,.91+((variation>>>8)%19)*.01,1);
   people.setMatrixAt(i,matrix.compose(position,rotation,scale));
   people.setColorAt(i,color.set(palette[(variation>>>4)%palette.length]));
  }
  parent.add(people);
 }
}

export function createKeynoteHall(options={}){
 const o={...DEFAULTS,...options},K=KEYNOTE,scene=new THREE.Scene(),N=o.name;
 const X0=-32,X1=32,Z0=-14,Z1=48,CEIL=14;
 // Floor, walls of dark acoustic panels, a black ceiling.
 const carpet=photoMat('carpet',{color:'#3e4250',rough:1});
 block(X1-X0,.1,Z1-Z0,carpet,{parent:scene,y:-.05,z:(Z0+Z1)/2,tile:1.2,surface:`${N}.floor`});
 const wall=photoMat('fabric',{color:'#2c2e36',rough:1}),drape=photoMat('cloth',{color:'#141418',rough:1});
 for(const [w,x,z,ry] of [[Z1-Z0,X0,(Z0+Z1)/2,PI/2],[Z1-Z0,X1,(Z0+Z1)/2,PI/2],[X1-X0,0,Z1,0]])block(w,CEIL,.2,wall,{parent:scene,x,y:CEIL/2,z,ry,tile:2});
 block(X1-X0+.4,.2,Z1-Z0+.4,photoMat('metal-panels',{color:'#1a1b1e'}),{parent:scene,y:CEIL+.1,z:(Z0+Z1)/2,tile:2});
 // Back drapes behind the stage, hung in folds.
 for(let i=0;i<64;i++)block(1.02,CEIL,.12,drape,{parent:scene,x:-32+i*1.0+.5,y:CEIL/2,z:Z0+4.6+(i%2)*.1,tile:1});
 // The stage: deck, black fascia, stairs at both ends of the front.
 const deck=photoMat('rubber-cup',{color:'#2a2a2e',rough:.95}),black=photoMat('fabric',{color:'#18181c',rough:1});
 block(K.stageW,K.stageY,9,[black,black,deck,black,black,black],{parent:scene,y:K.stageY/2,z:-4.5,tile:1,surface:`${N}.stage`});
 for(const s of [-1,1])for(let k=0;k<5;k++){const h=K.stageY*(k+1)/6;
  block(1.6,h,.32,deck,{parent:scene,x:s*(K.stageW/2-1.4),y:h/2,z:.16+(4-k)*.32,surface:`${N}.stair${s<0?'L':'R'}${k}`});}
 // Masking flats at the wings.
 for(const s of [-1,1])block(.2,8,4,black,{parent:scene,x:s*(K.stageW/2-.2),y:K.stageY+4,z:-6.5});
 // The screen: a black frame round the projection surface; the picture is the story's own prop.
 const S=K.screen,frame=photoMat('fabric',{color:'#0c0c0e',rough:1});
 block(S.w+1.2,S.h+1.2,.3,frame,{parent:scene,x:S.x,y:S.y+S.h/2,z:S.z-.2});
 panel(S.w,S.h,new THREE.MeshStandardMaterial({color:'#2a2c30',roughness:1}),{parent:scene,x:S.x,y:S.y+S.h/2,z:S.z-.04});
 // The bottom rail of the frame: the projected picture (a story prop) stands on it (`<name>.screenSill`).
 block(S.w+.4,.12,.4,frame,{parent:scene,x:S.x,y:S.y-.06,z:S.z+.1,surface:`${N}.screenSill`});
 // Demo table: a black cloth to the floor.
 const [tx,tz]=K.table;
 block(1.4,.04,.7,black,{parent:scene,x:tx,y:K.tableY-.02,z:tz,surface:`${N}.table`});
 block(1.42,.74,.72,black,{parent:scene,x:tx,y:K.stageY+.37,z:tz});
 // Wedge monitors along the stage edge, confidence monitors on the floor facing the stage.
 const grille=photoMat('metal-grime',{color:'#3a3a3e',metal:.4}),cab=photoMat('fabric',{color:'#1c1c20'});
 for(const x of [-6,-1.5,3,7.5]){const w=new THREE.Group();w.position.set(x,K.stageY,-.45);w.rotation.y=PI;scene.add(w);
  block(.6,.28,.42,cab,{parent:w,y:.14});const g=block(.56,.34,.02,grille,{parent:w,y:.2,z:-.12});g.rotation.x=-.9;}
 const monitors=[];
 for(const x of [-4,4]){const g=new THREE.Group();g.position.set(x,0,1.6);g.rotation.y=PI;scene.add(g);
  block(.9,.5,.5,cab,{parent:g,y:.25});block(1.0,.66,.32,photoMat('plastic',{color:'#222226'}),{parent:g,y:.85,rx:-.2});
  const m=new THREE.MeshBasicMaterial({color:'#5a6a8a',toneMapped:false});panel(.86,.5,m,{parent:g,y:.88,z:.17,rx:-.2});monitors.push(m);}
 // Lighting truss over the stage front with its lamps; line arrays hanging at both sides.
 const galv=photoMat('metal-panels',{color:'#8a8c8e',metal:.7,rough:.4});
 for(const [dy,dz] of [[0,0],[.4,0],[0,.4],[.4,.4]])block(26,.05,.05,galv,{parent:scene,y:11.2+dy,z:.6+dz,shadow:false});
 for(let i=0;i<52;i++)block(.03,.57,.03,galv,{parent:scene,x:-13+i*.5,y:11.4,z:.6+(i%2)*.4,rz:(i%2?1:-1)*.7,shadow:false});
 const can=photoMat('metal-panels',{color:'#1a1a1c',metal:.4});
 const lampFaces=[];
 for(let i=0;i<12;i++){const x=-11+i*2;const g=new THREE.Group();g.position.set(x,10.9,.8);g.rotation.x=-.75-(i%3)*.05;scene.add(g);
  prism(.13,.13,.36,can,{parent:g,y:-.18,sides:8});const face=new THREE.MeshBasicMaterial({color:'#ffe2b0',toneMapped:false});
  const f=prism(.11,.11,.01,face,{parent:g,y:-.37,sides:8,shadow:false});lampFaces.push(face);}
 for(const s of [-1,1]){for(let k=0;k<8;k++)block(1.1,.4,.7,cab,{parent:scene,x:s*15.5,y:10.4-k*.42,z:1.2,rx:k*.04,ry:-s*.3});}
 // A camera riser behind the last row: a platform, two cameras on tripods, an operator's desk.
 const backZ=K.rowZ(K.rows)+2.2;
 block(8,1.2,3,black,{parent:scene,y:.6,z:backZ+1.5,surface:`${N}.riser`});
 for(const x of [-1.6,1.6]){prism(.03,.03,1.3,galv,{parent:scene,x,y:1.85,z:backZ+1.2,sides:6});block(.5,.32,.7,photoMat('plastic',{color:'#2a2a2c'}),{parent:scene,x,y:2.6,z:backZ+1.1});
  prism(.09,.09,.3,photoMat('metal-panels',{color:'#141416',metal:.5}),{parent:scene,x,y:2.6,z:backZ+.6,rx:PI/2,sides:8});}

 // Banquet chairs: padded seat and back on a steel frame, facing -Z. One instanced mesh per material, so
 // every chair is its own solid in the physical world (meshShape reads each instance) and the hall stays
 // cheap to draw. Reserved chairs are real meshes below: their seats are supports for actors.
 const reserved=new Set(o.reserved.map(([r,s])=>`${r},${s}`));
 const seats=[];
 for(let r=1;r<=K.rows;r++){const z=K.rowZ(r);
  for(let s=0;s<K.centre;s++)seats.push({r,s,x:K.seatX(s),z,block:'c'});
  for(const side of [-1,1])for(let s=0;s<K.side;s++){const x=side*(K.seatX(K.centre-1)+K.aisle+s*K.seat);seats.push({r,s,x,z,block:side<0?'l':'r'});}}
 const reservedSeats=seats.filter(seat=>seat.block==='c'&&reserved.has(`${seat.r},${seat.s}`));
 const free=seats.filter(seat=>!reservedSeats.includes(seat));
 const chairParts=(w,h,d,y,z,rx=0)=>{const g=new THREE.BoxGeometry(w,h,d);g.applyMatrix4(new THREE.Matrix4().makeRotationX(rx).setPosition(0,y,z));return g;};
 const clothChair=mergeGeometries([chairParts(.46,.07,.44,.45,0),chairParts(.44,.42,.06,.72,.2,-.08)]);
 const steelChair=mergeGeometries([[-.2,-.19],[.2,-.19],[-.2,.19],[.2,.19]].map(([lx,lz])=>chairParts(.025,.42,.025,.21,lz).translate(lx,0,0)));
 const instanced=(geometry,material)=>{
  const mesh=new THREE.InstancedMesh(geometry,material,free.length),m=new THREE.Matrix4();
  free.forEach((seat,i)=>mesh.setMatrixAt(i,m.makeTranslation(seat.x,0,seat.z)));
  mesh.castShadow=false;mesh.receiveShadow=true;scene.add(mesh);return mesh;
 };
 instanced(clothChair,photoMat('fabric',{color:'#3a3e52',rough:1}));
 instanced(steelChair,photoMat('metal-panels',{color:'#5a5c60',metal:.5,rough:.5}));
 if(o.crowd){
  const clear=new Set((o.clearSeats??[]).map(([row,seat])=>`${row},${seat}`));
  addCrowd(scene,free.filter(seat=>seat.block!=='c'||!clear.has(`${seat.r},${seat.s}`)));
 }
 // Reserved chairs are real meshes: their seats are supports for the actors who sit in them.
 const anchors={[`${N}.center`]:{p:[0,-2.4],ry:0,kind:'spot'},[`${N}.wing`]:{p:[-12.5,-4],ry:PI/2,kind:'spot'}};
 const solidCloth=photoMat('fabric',{color:'#3a3e52',rough:1}),solidSteel=photoMat('metal-panels',{color:'#5a5c60',metal:.5,rough:.5});
 for(const seat of reservedSeats){const g=new THREE.Group();g.position.set(seat.x,0,seat.z);scene.add(g);const name=`${N}.r${seat.r}s${seat.s}`;
  block(.46,.07,.44,solidCloth,{parent:g,y:.45,surface:name});block(.44,.42,.06,solidCloth,{parent:g,y:.72,z:.2,rx:-.08});
  for(const [lx,lz] of [[-.2,-.19],[.2,-.19],[-.2,.19],[.2,.19]])block(.025,.42,.025,solidSteel,{parent:g,x:lx,y:.21,z:lz});
  anchors[name]={p:[seat.x,seat.z],ry:PI,kind:'seat',support:name};}

 // Light. Show: the house dark with a dim cool wash, warm spots on the stage, the screen's spill.
 // Work: the hall's work lights on over everything.
 const work=o.house==='work';
 if(work){
  const lampM=new THREE.MeshBasicMaterial({color:'#f4f0e0',toneMapped:false});
  for(let ix=-2;ix<=2;ix++)for(let iz=0;iz<4;iz++){const x=ix*12,z=-6+iz*14;block(1.2,.1,.5,lampM,{parent:scene,x,y:CEIL-.1,z,shadow:false});}
  for(const [x,z] of [[-12,2],[12,2],[0,-5],[0,8],[-12,22],[12,22],[0,32]]){const l=new THREE.PointLight('#e8dcc0',145,60,1.2);l.position.set(x,CEIL-1,z);scene.add(l);}
 }else{
  // The house at half: a dim cool wash, enough to read the rows and the faces near the stage.
  for(const [x,z] of [[-12,10],[12,10],[0,6],[-12,26],[12,26],[0,34]]){const l=new THREE.PointLight('#6a78a8',160,40,1.3);l.position.set(x,9,z);scene.add(l);}
 }
 const spots=[];
 for(const [x,tx2] of [[-5,-1.2],[5,1.6],[0,0]]){const l=new THREE.SpotLight('#ffe8c8',work?0:110,30,.3,.6,1.2);l.position.set(x,10.8,1);l.target.position.set(tx2,K.stageY,-2.4);scene.add(l,l.target);spots.push(l);}
 const spill=new THREE.PointLight('#a8c0ff',work?0:260,30,1.3);spill.position.set(0,7,-5.5);scene.add(spill);
 if(!work)for(const f of lampFaces){f.color.set('#ffe2b0');}else for(const f of lampFaces)f.color.set('#3a3836');
 // A red exit sign over each side door.
 for(const s of [-1,1]){const m=new THREE.MeshBasicMaterial({color:'#e03020',toneMapped:false});block(.8,.3,.08,m,{parent:scene,x:s*(X1-.2),y:3.2,z:20,ry:PI/2,shadow:false});
  coronaSprite('#ff3020',1.2,{parent:scene,x:s*(X1-.5),y:3.2,z:20,opacity:.35});}
 scene.traverse(n=>{if(n.isMesh&&n.receiveShadow!==false)n.receiveShadow=true;});
 return {scene,light:'room-night',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...K,backZ,X0,X1,Z0,Z1,CEIL},
  update(t){for(const m of monitors)m.color.setRGB(.35+.05*Math.sin(t*.7),.42,.55);}};
}
