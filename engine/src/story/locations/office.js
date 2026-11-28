import * as THREE from 'three';
import { mat, box, rbox, cyl, canvasTexture, rng } from '../kit.js';
import { photoTexture, tileUV, tileBoxUV } from '../look/photo.js';

/**
 * Open-plan office after dark. Two desks side by side face a glass wall with the server room behind it;
 * a low screen divides the desks. A suspended ceiling of 0.6 m tiles hangs at 2.8 m; some tiles are hatches
 * (left open in the grid; stories put a `hatch` prop there), the plenum above is dark.
 *
 * Coordinates: floor y = 0; desks around z = 0 with the workers on the +Z side facing -Z;
 * glass wall at z = -2.6; server room z in [-6, -2.6], its main rack spot at [0, -3.8].
 * Ceiling tile centres sit on the 0.6 m grid offset by 0.3 (…, -0.3, 0.3, 0.9, …).
 * `panels` lists the ceiling light materials, so a story can switch the lights off.
 *
 * `back` picks what stands behind the glass: 'servers' (a server room with rows of racks) or 'core'
 * (a machine hall: a shaft HALL.height high and HALL.depth deep around a pit at HALL.coreSpot, for a
 * `core` prop with its pit rim radius HALL.pit; side racks along the walls). The hall uses the engine's
 * 2000-era look: flat-shaded, low-polygon, small palettized photo textures.
 */
export const OFFICE={ceiling:2.8,glassZ:-2.6,rackSpot:[0,-3.8],deskY:.74};
export const HALL={back:-9.5,height:9,depth:6,coreSpot:[0,-5.6],pit:1.95};
const X0=-6,X1=6,Z0=-6,Z1=4.8,TILE=.6;

export function createOffice({hatches=[[-.3,-.3],[.9,.3],[-1.5,.3],[.3,.9],[-.9,-.9]],back='servers'}={}){
 const scene=new THREE.Scene(),random=rng(11),panels=[],screens=[];
 const core=back==='core',zb=core?OFFICE.glassZ:Z0;
 shell(scene,zb);
 ceiling(scene,hatches,panels,zb);
 glassWall(scene);
 if(core)coreHall(scene,random);else serverRoom(scene,random);
 windowWall(scene,zb);
 // Hero desk at the origin, the colleague's desk to its right behind a low screen.
 desk(scene,{x:0,name:'desk.hero'});chair(scene,{x:0,z:.72,name:'chair.hero'});
 desk(scene,{x:2.1,name:'desk.colleague'});chair(scene,{x:2.1,z:.72,name:'chair.colleague'});
 const screenPanel=mat('#5b6b7a',{rough:.95});
 box(.05,1.2,.9,screenPanel,{parent:scene,x:1.05,y:.6,z:-.02,surface:'partition'});
 box(.07,.03,.92,mat('#3a434c',{rough:.6,metal:.3}),{parent:scene,x:1.05,y:1.215,z:-.02});
 // Background rows: empty desks with dark monitors, chairs pushed in.
 for(const [x,z] of [[-2.3,0],[-4.4,0],[4.3,0],[-2.3,2.6],[0,2.6],[2.1,2.6],[4.3,2.6]]){
  desk(scene,{x,z,name:null,ry:z>1?Math.PI:0});monitor(scene,x,z+(z>1?.15:-.15),z>1?Math.PI:0,screens);
  chair(scene,{x,z:z>1?z-.72:z+.72,name:null,ry:z>1?0:Math.PI});
 }
 dressing(scene);
 scene.traverse(n=>{if(n.isMesh&&!n.userData.outline)n.receiveShadow=true;});
 const anchors={
  'chair.hero':{p:[0,.72],ry:Math.PI,kind:'seat',support:'chair.hero'},
  'chair.colleague':{p:[2.1,.72],ry:Math.PI,kind:'seat',support:'chair.colleague'},
 };
 hatches.forEach(([x,z],i)=>{anchors[`hatch${i+1}`]={p:[x,z],y:OFFICE.ceiling,kind:'spot'};});
 return {scene,light:'office-night',ambience:{beds:[],extras:[]},anchors,panels,screens,layout:{...OFFICE,hatches,back,...(core?{hall:HALL}:{})}};
}

function shell(scene,zb){
 // Carpet tiles in two greys; the server room gets raised pale floor tiles.
 const carpet=canvasTexture(256,256,(ctx,_,w,h)=>{
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){ctx.fillStyle=(i+j)%2?'#4a5059':'#50565f';ctx.fillRect(i*w/4,j*h/4,w/4,h/4);}
  const r=rng(3);for(let k=0;k<2500;k++){ctx.fillStyle=r()<.5?'rgba(0,0,0,.08)':'rgba(255,255,255,.05)';ctx.fillRect(r()*w,r()*h,1.5,1.5);}
 });carpet.set(1);
 carpet.texture.wrapS=carpet.texture.wrapT=THREE.RepeatWrapping;carpet.texture.repeat.set((X1-X0)/2.4,(Z1-OFFICE.glassZ)/2.4);
 const floor=new THREE.Mesh(new THREE.BoxGeometry(X1-X0,.1,Z1-OFFICE.glassZ),new THREE.MeshStandardMaterial({map:carpet.texture,roughness:.95}));
 floor.position.set(0,-.05,(Z1+OFFICE.glassZ)/2);floor.userData.surface='floor';scene.add(floor);
 if(zb===Z0){
 const raised=canvasTexture(128,128,(ctx,_,w,h)=>{ctx.fillStyle='#c9ccd0';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#9aa0a6';ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4);for(const [x,y] of [[20,20],[w-20,20],[20,h-20],[w-20,h-20]]){ctx.fillStyle='#8d9399';ctx.fillRect(x-4,y-4,8,8);}});raised.set(1);
 raised.texture.wrapS=raised.texture.wrapT=THREE.RepeatWrapping;raised.texture.repeat.set((X1-X0)/TILE,(OFFICE.glassZ-Z0)/TILE);
 const sfloor=new THREE.Mesh(new THREE.BoxGeometry(X1-X0,.1,OFFICE.glassZ-Z0),new THREE.MeshStandardMaterial({map:raised.texture,roughness:.6}));
 sfloor.position.set(0,-.05,(OFFICE.glassZ+Z0)/2);sfloor.userData.surface='floor';scene.add(sfloor);
 }
 // Walls: pale paint; they do not cast shadows, the ceiling light comes through them.
 const wall=mat('#d9d6cf',{rough:.95}),dark=mat('#2a2f36',{rough:.9});
 const walls=[[.2,OFFICE.ceiling,Z1-zb,X1+.1,OFFICE.ceiling/2,(zb+Z1)/2,wall],[X1-X0,OFFICE.ceiling,.2,0,OFFICE.ceiling/2,Z1+.1,wall]];
 if(zb===Z0)walls.push([X1-X0,OFFICE.ceiling,.2,0,OFFICE.ceiling/2,Z0-.1,dark]);
 for(const [w,h,d,x,y,z,m] of walls)box(w,h,d,m,{parent:scene,x,y,z,shadow:false});
 // Skirting along the walls.
 box(.04,.1,Z1-zb,mat('#8b8478'),{parent:scene,x:X1-.02,y:.05,z:(zb+Z1)/2,shadow:false});
}

function ceiling(scene,hatches,panels,zb){
 const nx=Math.round((X1-X0)/TILE),nz=Math.round((Z1-Z0)/TILE);
 const tileM=mat('#ecebe6',{rough:.95}),grid=mat('#b9b7b0',{rough:.6,metal:.3});
 const panelM=new THREE.MeshStandardMaterial({color:'#ffffff',emissive:'#fff6e8',emissiveIntensity:1.6,roughness:.5});panels.push(panelM);
 const hole=new Set(hatches.map(([x,z])=>`${Math.round((x-X0-TILE/2)/TILE)},${Math.round((z-Z0-TILE/2)/TILE)}`));
 const geo=new THREE.BoxGeometry(TILE-.012,.016,TILE-.012);
 const cells=[],lights=[];
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
  if(hole.has(`${i},${j}`))continue;
  const x=X0+TILE/2+i*TILE,z=Z0+TILE/2+j*TILE;
  if(z<zb)continue;
  // A light panel every third tile in both directions, never next to a hatch.
  (i%4===1&&j%3===1?lights:cells).push([x,z]);
 }
 for(const [list,m] of [[cells,tileM],[lights,panelM]]){
  const inst=new THREE.InstancedMesh(geo,m,list.length),o=new THREE.Object3D();
  list.forEach(([x,z],k)=>{o.position.set(x,OFFICE.ceiling+.008,z);o.updateMatrix();inst.setMatrixAt(k,o.matrix);});
  inst.castShadow=false;scene.add(inst);
 }
 // T-bar grid.
 for(let i=0;i<=nx;i++)box(.012,.01,Z1-zb,grid,{parent:scene,x:X0+i*TILE,y:OFFICE.ceiling-.003,z:(zb+Z1)/2,shadow:false});
 for(let j=0;j<=nz;j++)if(Z0+j*TILE>=zb-.3)box(X1-X0,.01,.012,grid,{parent:scene,x:0,y:OFFICE.ceiling-.003,z:Z0+j*TILE,shadow:false});
 // Behind a cut grid, a soffit closes the strip between the last tiles and the glass.
 if(zb>Z0){const z0=Z0+TILE*Math.ceil((zb-Z0-TILE/2)/TILE);box(X1-X0,.03,z0-zb,tileM,{parent:scene,y:OFFICE.ceiling+.005,z:(zb+z0)/2,shadow:false});}
 // The plenum above: dark, with a duct or two catching a little light through the hatches.
 const plenum=mat('#0d0f12',{rough:1});
 box(X1-X0,.02,Z1-zb,plenum,{parent:scene,y:OFFICE.ceiling+.7,z:(zb+Z1)/2,shadow:false});
 const duct=mat('#6d737a',{rough:.5,metal:.6});
 cyl(.18,.18,X1-X0,duct,{parent:scene,y:OFFICE.ceiling+.35,z:0,seg:16,shadow:false}).rotation.z=Math.PI/2;
}

function glassWall(scene){
 // Glass wall with mullions.
 const glass=new THREE.MeshPhysicalMaterial({color:'#bfd6e2',roughness:.08,metalness:0,transmission:.0,transparent:true,opacity:.16,depthWrite:false});
 const g=new THREE.Mesh(new THREE.BoxGeometry(X1-X0,OFFICE.ceiling,.02),glass);g.position.set(0,OFFICE.ceiling/2,OFFICE.glassZ);g.renderOrder=2;scene.add(g);
 const frame=mat('#30363d',{rough:.5,metal:.5});
 for(let x=X0;x<=X1+1e-6;x+=1.5)box(.05,OFFICE.ceiling,.06,frame,{parent:scene,x,y:OFFICE.ceiling/2,z:OFFICE.glassZ,shadow:false});
 box(X1-X0,.06,.07,frame,{parent:scene,y:.03,z:OFFICE.glassZ,shadow:false});
 box(X1-X0,.06,.07,frame,{parent:scene,y:OFFICE.ceiling-.03,z:OFFICE.glassZ,shadow:false});
}

function serverRoom(scene,random){
 // Rows of racks beside the main spot (the story's own rack stands at OFFICE.rackSpot).
 const shell=mat('#1f2329',{rough:.5,metal:.5}),slot=mat('#2c3138',{rough:.5,metal:.4});
 const ledG=mat('#39ff7a',{emissive:'#39ff7a',emissiveIntensity:2}),ledB=mat('#59c7ff',{emissive:'#59c7ff',emissiveIntensity:2});
 for(const x of [-2.6,-1.95,-1.3,-.65,.65,1.3,1.95,2.6]){
  rbox(.62,2,.8,shell,{r:.02,parent:scene,x,y:1,z:OFFICE.rackSpot[1],line:.02});
  for(let i=0;i<20;i++){const y=.14+i*.09;box(.52,.07,.012,slot,{parent:scene,x,y,z:OFFICE.rackSpot[1]+.41,shadow:false});
   if(random()<.7)box(.012,.012,.006,random()<.6?ledG:ledB,{parent:scene,x:x+.2-random()*.05,y,z:OFFICE.rackSpot[1]+.42,shadow:false});}
 }
 // Cold blue light in the server room.
 const blue=new THREE.PointLight('#7fb6ff',6,7,1.6);blue.position.set(0,2.4,-4.6);scene.add(blue);
}

/**
 * Machine hall behind the glass: steel walls HALL.height high, a floor of diamond plate with an
 * octagonal pit HALL.depth deep around HALL.coreSpot (vertices at HALL.pit from its axis, one pointing
 * at the glass), a railing round the rim, racks along the side walls, lamps with coronas.
 */
function coreHall(scene,random){
 const {back:ZB,height:HH,depth:PD,coreSpot:[cx,cz],pit:R}=HALL,ZG=OFFICE.glassZ;
 const plate=(name,color)=>new THREE.MeshStandardMaterial({map:photoTexture(name),color,roughness:.8,metalness:.2,flatShading:true});
 const deck=plate('diamond-plate','#a0a8b0'),walls=plate('metal-rivets','#a8b2bc'),panel=plate('metal-panels','#9aa6b2'),grime=plate('metal-grime','#949ca4'),rail=plate('metal-panels','#c4ccd4');
 const slab=(w,h,d,material,x,y,z,tile=2)=>{const m=new THREE.Mesh(tileBoxUV(new THREE.BoxGeometry(w,h,d),w,h,d,tile),material);m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);return m;};
 const corner=k=>{const a=k*Math.PI/4;return [cx+Math.sin(a)*R,cz+Math.cos(a)*R];};
 // Floor with the pit cut out; the shape's plane is XY, laid flat so shape y is -z.
 const floor=new THREE.Shape([[X0,-ZG],[X1,-ZG],[X1,-ZB],[X0,-ZB]].map(([x,y])=>new THREE.Vector2(x,y)));
 floor.holes.push(new THREE.Path([...Array(8)].map((_,k)=>{const [x,z]=corner(k);return new THREE.Vector2(x,-z);})));
 const fg=tileUV(new THREE.ShapeGeometry(floor),1/1.5);fg.rotateX(-Math.PI/2);
 const fm=new THREE.Mesh(fg,deck);fm.receiveShadow=true;fm.userData.surface='floor';scene.add(fm);
 // Pit: plated walls, lamps going down, a dark bottom.
 const pg=tileUV(new THREE.CylinderGeometry(R,R,PD,8,1,true),8*2*R*Math.sin(Math.PI/8)/2,PD/2);
 const pm=new THREE.Mesh(pg,new THREE.MeshStandardMaterial({map:photoTexture('metal-grime'),color:'#4d555d',roughness:.85,metalness:.2,flatShading:true,side:THREE.BackSide}));
 pm.position.set(cx,-PD/2,cz);scene.add(pm);
 const bottom=new THREE.Mesh(new THREE.CircleGeometry(R,8),mat('#07090b',{rough:1}));bottom.rotation.x=-Math.PI/2;bottom.position.set(cx,-PD+.01,cz);scene.add(bottom);
 const corona=coronaTexture(),lamp=c=>new THREE.SpriteMaterial({map:corona,color:c,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
 const pitLamp=lamp('#6fdcff'),wallLamp=lamp('#cfe8ff'),warn=lamp('#ffb340');
 for(let k=0;k<8;k++)for(const y of [-1.1,-3.2]){const a=k*Math.PI/4+Math.PI/8,r=R*Math.cos(Math.PI/8)-.05,s=new THREE.Sprite(pitLamp);s.position.set(cx+Math.sin(a)*r,y,cz+Math.cos(a)*r);s.scale.setScalar(.35);scene.add(s);}
 // Rim: hazard stripes along every edge, a railing except where the bridges land.
 const stripe=canvasTexture(64,8,(ctx,_,w,h)=>{ctx.fillStyle='#d9a621';ctx.fillRect(0,0,w,h);ctx.fillStyle='#16181a';for(let x=-h;x<w;x+=16){ctx.beginPath();ctx.moveTo(x,h);ctx.lineTo(x+8,0);ctx.lineTo(x+16,0);ctx.lineTo(x+8,h);ctx.fill();}},{pixel:1});stripe.set(1);
 stripe.texture.magFilter=THREE.NearestFilter;stripe.texture.wrapS=THREE.RepeatWrapping;
 const stripeM=new THREE.MeshStandardMaterial({map:stripe.texture,roughness:.8,flatShading:true});
 for(let k=0;k<8;k++){
  const [ax,az]=corner(k),[bx,bz]=corner(k+1),len=Math.hypot(bx-ax,bz-az),ry=Math.atan2(bx-ax,bz-az);
  const midx=(ax+bx)/2,midz=(az+bz)/2,ox=(midx-cx)/R*.09,oz=(midz-cz)/R*.09;
  const g=new THREE.BoxGeometry(.16,.02,len);const uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,uv.getX(i)*len/.5);
  const s=new THREE.Mesh(g,stripeM);s.position.set(midx+ox,.011,midz+oz);s.rotation.y=ry;scene.add(s);
  for(const h of [.5,1.02]){const r=new THREE.Mesh(new THREE.BoxGeometry(.045,.045,len-.1),rail);r.position.set(midx+ox*1.6,h,midz+oz*1.6);r.rotation.y=ry;scene.add(r);}
 }
 for(let k=0;k<8;k++){const [x,z]=corner(k),ox=(x-cx)/R*.14,oz=(z-cz)/R*.14;slab(.07,1.06,.07,rail,x+ox,.53,z+oz,1);}
 // Walls, the bulkhead above the glass and the ceiling; a band of panels low on the walls.
 slab(X1-X0,HH,.3,walls,0,HH/2,ZB-.15,2.4);
 for(const sx of [-1,1])slab(.3,HH,ZG-ZB,walls,sx*(X1+.15),HH/2,(ZB+ZG)/2,2.4);
 slab(X1-X0,HH-OFFICE.ceiling,.3,walls,0,(HH+OFFICE.ceiling)/2,ZG-.17,2.4);
 slab(X1-X0+.6,.4,ZG-ZB+.3,grime,0,HH+.2,(ZB+ZG)/2,2.4).castShadow=true;
 slab(X1-X0,1.3,.08,panel,0,.65,ZB+.04,1.3);
 for(const sx of [-1,1])slab(.08,1.3,ZG-ZB,panel,sx*(X1-.04),.65,(ZB+ZG)/2,1.3);
 // Pilasters with lamps on the back wall; a beam above them.
 for(const x of [-4.5,-1.5,1.5,4.5]){
  slab(.5,HH,.35,grime,x,HH/2,ZB+.17,2);
  for(const y of [3.4,6.4]){const s=new THREE.Sprite(wallLamp);s.position.set(x,y,ZB+.42);s.scale.setScalar(.8);scene.add(s);slab(.3,.12,.12,panel,x,y,ZB+.38,1);}
 }
 slab(X1-X0,.5,.5,grime,0,HH-1.2,ZB+.25,2);
 // Racks along the side walls, facing the core, with LEDs and a warning lamp over each row.
 const shell=plate('metal-panels','#2c3238'),face=mat('#121518',{rough:.6});
 const ledG=mat('#39ff7a',{emissive:'#39ff7a',emissiveIntensity:2}),ledB=mat('#59c7ff',{emissive:'#59c7ff',emissiveIntensity:2});
 for(const sx of [-1,1])for(let z=ZB+.9;z<ZG-.8;z+=.66){
  const g=new THREE.Group();g.position.set(sx*(X1-.55),0,z);g.rotation.y=-sx*Math.PI/2;scene.add(g);
  const body=new THREE.Mesh(tileBoxUV(new THREE.BoxGeometry(.62,2.1,.8),.62,2.1,.8,1.2),shell);body.position.y=1.05;g.add(body);
  box(.54,1.95,.01,face,{parent:g,y:1.05,z:.405,shadow:false});
  for(let i=0;i<18;i++)if(random()<.75)box(.014,.014,.006,random()<.6?ledG:ledB,{parent:g,x:.2-random()*.4,y:.2+i*.1,z:.413,shadow:false});
 }
 for(const sx of [-1,1]){const s=new THREE.Sprite(warn);s.position.set(sx*(X1-.3),2.6,(ZB+ZG)/2);s.scale.setScalar(.5);scene.add(s);}
 // Cold light from the wall lamps; the core brings its own.
 for(const x of [-4.5,-1.5,1.5,4.5]){const l=new THREE.PointLight('#bcd4ff',14,9,1.4);l.position.set(x,3.6,ZB+.9);scene.add(l);}
 // A hard pool from above onto the core and the deck round it; warm light from the rack rows for contrast.
 const spot=new THREE.SpotLight('#d8f0ff',110,16,.42,.5,1.2);spot.position.set(cx+1.2,HH-.5,cz+2.2);spot.target.position.set(cx,0,cz);scene.add(spot,spot.target);
 for(const sx of [-1,1]){const l=new THREE.PointLight('#ff9a50',10,6,1.5);l.position.set(sx*(X1-1.2),1.6,cz+.4);scene.add(l);}
}

function coronaTexture(){
 const c=canvasTexture(32,32,(ctx,_,w,h)=>{const g=ctx.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.55)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);});
 c.set(1);return c.texture;
}

function windowWall(scene,zb){
 // The left wall is glass onto the city at night: lit windows of the towers across the street.
 const city=canvasTexture(1024,256,(ctx,_,w,h)=>{
  const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#0b1020');sky.addColorStop(1,'#26304a');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
  const r=rng(5);
  for(let x=0;x<w;){const bw=50+r()*90,bh=h*(.35+r()*.6);ctx.fillStyle=r()<.5?'#121826':'#171e2e';ctx.fillRect(x,h-bh,bw,bh);
   for(let wy=h-bh+8;wy<h-6;wy+=12)for(let wx=x+6;wx<x+bw-8;wx+=11){if(r()<.32){ctx.fillStyle=r()<.8?'#ffd58a':'#cfe6ff';ctx.fillRect(wx,wy,6,7);}}
   x+=bw+4+r()*10;}
 });city.set(1);
 const m=new THREE.MeshBasicMaterial({map:city.texture,toneMapped:true});
 const pane=new THREE.Mesh(new THREE.PlaneGeometry(Z1-zb,OFFICE.ceiling),m);pane.rotation.y=Math.PI/2;pane.position.set(X0-.4,OFFICE.ceiling/2,(zb+Z1)/2);scene.add(pane);
 const frame=mat('#30363d',{rough:.5,metal:.5});
 for(let z=zb;z<=Z1+1e-6;z+=1.8)box(.08,OFFICE.ceiling,.06,frame,{parent:scene,x:X0,y:OFFICE.ceiling/2,z,shadow:false});
 box(.3,.9,Z1-zb,mat('#cfcbc3',{rough:.9}),{parent:scene,x:X0-.05,y:.45,z:(zb+Z1)/2,shadow:false}); // sill wall
}

function desk(scene,{x,z=0,name,ry=0}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 const top=box(1.5,.04,.75,mat('#e3ddd2',{rough:.7}),{parent:g,y:OFFICE.deskY-.02,line:.015});
 if(name)top.userData.surface=name;
 const leg=mat('#3b4148',{rough:.4,metal:.6});
 for(const sx of [-1,1]){box(.05,OFFICE.deskY-.04,.6,leg,{parent:g,x:sx*.7,y:(OFFICE.deskY-.04)/2});}
 box(1.36,.35,.02,leg,{parent:g,y:.5,z:-.33}); // modesty panel
 return g;
}

function chair(scene,{x,z,name,ry=Math.PI}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;scene.add(g);
 const fabric=mat('#2b3340',{rough:.9}),metal=mat('#50565e',{rough:.4,metal:.6});
 const seat=rbox(.48,.07,.46,fabric,{r:.03,parent:g,y:.44,line:.015});
 if(name){seat.userData.surface=name;}
 // Backrest behind the sitter (local -Z is the sitter's back when the chair faces +Z).
 rbox(.46,.5,.06,fabric,{r:.03,parent:g,y:.78,z:-.24,line:.015});
 cyl(.025,.025,.38,metal,{parent:g,y:.22});
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2,leg=box(.3,.03,.04,metal,{parent:g,y:.05});leg.geometry.translate(.15,0,0);leg.rotation.y=a;}
 return g;
}

function monitor(scene,x,z,ry,screens){
 const g=new THREE.Group();g.position.set(x,OFFICE.deskY,z);g.rotation.y=ry;scene.add(g);
 const m=mat('#1c1f24',{rough:.5});
 box(.2,.02,.16,m,{parent:g,y:.01});box(.04,.25,.03,m,{parent:g,y:.14,z:-.03});
 box(.58,.35,.03,m,{parent:g,y:.42,z:-.01,line:.012});
 const scr=new THREE.MeshStandardMaterial({color:'#0e1117',roughness:.3});screens.push(scr);
 const s=new THREE.Mesh(new THREE.PlaneGeometry(.54,.31),scr);s.position.set(0,.42,.006);g.add(s);
 box(.44,.015,.15,mat('#2a2e34'),{parent:g,y:.008,z:.28}); // keyboard
}

function dressing(scene){
 // Plants, a water cooler, a whiteboard on the right wall.
 const pot=mat('#e9e4da',{rough:.8}),leaf=mat('#3f7a3a',{rough:.8}),leafB=mat('#5b9a4c',{rough:.8});
 for(const [x,z] of [[5.4,-2.1],[-5.4,4.2],[5.4,4.2]]){
  cyl(.2,.16,.4,pot,{parent:scene,x,y:.2,z});
  for(let k=0;k<9;k++){const a=k*2.4,r=.12+k%3*.05,b=box(.06,.55+k%4*.12,.16,k%2?leaf:leafB,{parent:scene,x:x+Math.cos(a)*r*.5,y:.7,z:z+Math.sin(a)*r*.5});b.rotation.set(Math.sin(a)*.4,a,Math.cos(a)*.4);}
 }
 const board=mat('#f8f8f4',{rough:.3});
 box(.03,1.1,2,board,{parent:scene,x:X1-.03,y:1.5,z:1.2,shadow:false});
 box(.04,1.16,2.06,mat('#9aa1a8',{metal:.5,rough:.4}),{parent:scene,x:X1-.01,y:1.5,z:1.2,shadow:false});
 cyl(.16,.16,1.1,mat('#dfe3e8',{rough:.5}),{parent:scene,x:5.4,y:.55,z:2.6});
 cyl(.14,.14,.4,new THREE.MeshPhysicalMaterial({color:'#8fc6ff',transparent:true,opacity:.5,roughness:.1}),{parent:scene,x:5.4,y:1.3,z:2.6});
 // A mug on the hero desk.
 cyl(.04,.035,.1,mat('#c9362c',{rough:.5}),{parent:scene,x:.55,y:OFFICE.deskY+.05,z:-.15});
}
