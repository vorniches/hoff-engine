import * as THREE from 'three';
import { photoMat, flat, block, prism, panel } from '../look/blocks.js';
import { photoTexture } from '../look/photo.js';

/**
 * A mobile phone assembly hall of the early 2000s, in the engine's 2000-era look: a grey-green epoxy
 * floor with yellow walkway lines, walls of painted sheet panels, steel roof trusses, a long assembly line
 * down the middle (benches with blue antistatic mats either side of a belt conveyor, stools, blue parts
 * bins on racks over the benches), and a roller shutter in the end wall onto the yard.
 *
 * The belt, the light rows and the shutter move, so they are props (factory-props.js): this location
 * builds what stands still. Coordinates: floor y = 0, hall x in [-7, 7], z in [-4.5, 4.5], eaves at 5.
 * The line runs along X at z = 0 from x = -5 to x = 4; the belt top is FACTORY.beltY high. Bench tops
 * (supports 'factory.benchN', 'factory.benchS') are at FACTORY.benchY, their front edges FACTORY.benchZ
 * from the line. Stools: 'factory.n0'… 'factory.n3' (north side, facing +Z) and 'factory.s0'…
 * 'factory.s3' (south side, facing -Z) at FACTORY.stations along X. The shutter opening is in the end
 * wall at x = 7, z in [-1.6, 1.6].
 */
export const FACTORY={beltY:.82,benchY:.8,benchZ:.23,stations:[-2.65,-1.15,.35,1.85],lineX:[-5,4],shutter:{x:7,z:0,w:3.2,h:3.4}};
const X0=-7,X1=7,Z0=-4.5,Z1=4.5,EAVES=5,PI=Math.PI,PI2=PI/2;

export function createPhoneFactory(){
 const scene=new THREE.Scene(),F=FACTORY;
 const epoxy=photoMat('epoxy-floor',{color:'#8a9a90',rough:.45}),panels=photoMat('sheet-panels',{color:'#d8dcd8',rough:.6,metal:.2});
 const dado=photoMat('sheet-panels',{color:'#6a7a84',rough:.6,metal:.2}),steel=photoMat('metal-panels',{color:'#7a8288',rough:.45,metal:.5});
 const yellow=flat('#d8b820',{rough:.6});
 block(X1-X0,.1,Z1-Z0,epoxy,{parent:scene,y:-.05,tile:1.6,surface:'factory.floor'});
 // Walkway lines either side of the line and along the end.
 for(const z of [-2.2,2.2])block(F.lineX[1]-F.lineX[0]+2.5,.004,.08,yellow,{parent:scene,x:(F.lineX[0]+F.lineX[1])/2+.4,y:.002,z,shadow:false});
 // Walls: a dark dado to 1.2 m, light sheet panels above; the end wall has the shutter opening.
 const wall=(w,x,z,ry)=>{block(w,1.2,.12,dado,{parent:scene,x,y:.6,z,ry,tile:1.2});block(w,EAVES-1.2,.12,panels,{parent:scene,x,y:1.2+(EAVES-1.2)/2,z,ry,tile:1.2});};
 wall(X1-X0,0,Z0-.06,0);wall(X1-X0,0,Z1+.06,0);wall(Z1-Z0,X0-.06,0,PI2);
 const S=F.shutter;
 for(const [a,b] of [[Z0,S.z-S.w/2],[S.z+S.w/2,Z1]])wall(b-a,X1+.06,(a+b)/2,PI2);
 block(.12,EAVES-S.h,S.w,panels,{parent:scene,x:X1+.06,y:S.h+(EAVES-S.h)/2,z:S.z,tile:1.2});
 for(const dz of [-S.w/2,S.w/2])block(.2,S.h,.12,yellow,{parent:scene,x:X1-.04,y:S.h/2,z:S.z+dz});
 block(.3,.35,S.w+.3,steel,{parent:scene,x:X1-.05,y:S.h+.18,z:S.z});
 // The yard beyond the shutter: a backdrop of the day outside.
 panel(S.w+4,S.h+2.5,new THREE.MeshBasicMaterial({map:photoTexture('view-yard')}),{parent:scene,x:X1+3,y:S.h/2+.6,z:S.z,ry:-PI2});
 block(6,.1,S.w+4,photoMat('driveway-concrete',{color:'#a8a49a'}),{parent:scene,x:X1+3,y:-.05,z:S.z,tile:1.4});
 // Roof: a ribbed deck over steel trusses.
 block(X1-X0+.4,.1,Z1-Z0+.4,photoMat('corrugated',{color:'#b8bcb8',metal:.3}),{parent:scene,y:EAVES+.9,tile:1.2});
 for(let k=0;k<8;k++){
  const x=X0+1+k*(X1-X0-2)/7,g=new THREE.Group();g.position.set(x,EAVES,0);scene.add(g);
  block(.12,.14,Z1-Z0,steel,{parent:g,y:0});block(.12,.12,Z1-Z0,steel,{parent:g,y:.8});
  for(let d=0;d<10;d++){const z=Z0+.45+d*(Z1-Z0-.9)/9,b=block(.06,.9,.06,steel,{parent:g,y:.4,z});b.rotation.x=d%2?.5:-.5;}
 }
 // The assembly line: a conveyor frame (the belt is a prop), benches with antistatic mats each side.
 const [lx0,lx1]=F.lineX,len=lx1-lx0,mid=(lx0+lx1)/2;
 for(let x=lx0+.2;x<lx1;x+=1.5)for(const z of [-.2,.2])block(.06,F.beltY-.06,.06,steel,{parent:scene,x,y:(F.beltY-.06)/2,z});
 for(const z of [-.23,.23])block(len,.05,.04,steel,{parent:scene,x:mid,y:F.beltY-.085,z});
 const mat=photoMat('rubber',{color:'#4a6a9a',rough:.8}),benchTop=photoMat('plastic',{color:'#c8c8c0',rough:.6});
 const bins=['#2a5aa8','#2a5aa8','#c8a020','#2a5aa8','#c04030'];
 for(const side of [-1,1]){
  const z=side*(F.benchZ+.11),name=side<0?'factory.benchN':'factory.benchS';
  block(len,.04,.22,benchTop,{parent:scene,x:mid,y:F.benchY-.02,z,tile:.8,surface:name});
  block(len-.05,.006,.20,mat,{parent:scene,x:mid,y:F.benchY+.003,z,tile:.6,shadow:false});
  for(let x=lx0+.1;x<=lx1;x+=1.5)block(.05,F.benchY-.04,.18,steel,{parent:scene,x,y:(F.benchY-.04)/2,z});
  // Rack over the bench: two uprights per bay, a shelf of parts bins, a lamp bar.
  // Keep the parts rack on the supply side, outside the operator's reach across the belt.
  if(side<0){
  const rz=side*2.7;
  for(let x=lx0+.1;x<=lx1;x+=1.5)block(.04,.9,.04,steel,{parent:scene,x,y:F.benchY+.45,z:rz});
  block(len,.02,.24,steel,{parent:scene,x:mid,y:F.benchY+.62,z:rz+side*.1});
  for(let k=0;k<len/.22-1;k++){const bx=lx0+.15+k*.22;block(.16,.11,.2,photoMat('plastic',{color:bins[k%bins.length],rough:.5}),{parent:scene,x:bx,y:F.benchY+.69,z:rz+side*.1});}
  block(len,.04,.08,flat('#e8e8e8',{emissive:'#ffffff',emissiveIntensity:.6}),{parent:scene,x:mid,y:F.benchY+.88,z:rz+side*.06,shadow:false});
  }
  F.stations.forEach((sx,i)=>stool(scene,[sx,side*(F.benchZ+.43)],`${name.replace('bench','')}${i}`.replace('factory.N','factory.n').replace('factory.S','factory.s')+'.seat',steel));
 }
 // End of the line: a packing table and a stack of empty totes.
 block(1.2,.04,.8,benchTop,{parent:scene,x:lx1+1.0,y:F.benchY-.02,z:0,surface:'factory.pack'});
 for(const [ox,oz] of [[-.55,-.35],[.55,-.35],[-.55,.35],[.55,.35]])block(.04,F.benchY-.04,.04,steel,{parent:scene,x:lx1+1.0+ox,y:(F.benchY-.04)/2,z:oz});
 for(let k=0;k<5;k++)block(.6,.18,.4,photoMat('plastic',{color:'#2a5aa8',rough:.5}),{parent:scene,x:X0+.6,y:.09+k*.19,z:-3.6});
 // Fixture housings of the light rows (their tubes are the `lightRows` prop).
 for(let r=0;r<4;r++)for(let k=0;k<5;k++)block(1.3,.08,.2,steel,{parent:scene,x:X0+1.6+k*2.6,y:3.6+.06,z:-3+r*2,shadow:false});
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 const anchors={};
 F.stations.forEach((sx,i)=>{
  anchors[`factory.n${i}`]={p:[sx,-(F.benchZ+.43)],ry:0,work:{kind:'inspect',socket:'keys',view:{eye:[1.15,1.52,1.4],focus:[0,.96,.42],fov:50}},kind:'seat',support:`factory.n${i}.seat`};
  anchors[`factory.s${i}`]={p:[sx,F.benchZ+.43],ry:PI,work:{kind:'inspect',socket:'keys',view:{eye:[1.15,1.52,1.4],focus:[0,.96,.42],fov:50}},kind:'seat',support:`factory.s${i}.seat`};
 });
 return {scene,light:'office-morning',shadowMap:2048,ambience:{beds:[],extras:[]},anchors,layout:{...FACTORY}};
}

/** Industrial stool: round seat on a column with a foot ring and a cross base. */
function stool(scene,[x,z],surface,metal){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const seat=prism(.17,.17,.05,photoMat('plastic',{color:'#2a2c30',rough:.6}),{parent:g,y:.6,sides:10});seat.userData.surface=surface;
 prism(.025,.025,.55,metal,{parent:g,y:.3,sides:6});prism(.16,.16,.02,metal,{parent:g,y:.25,sides:8,open:true});
 for(let k=0;k<4;k++){const leg=block(.32,.03,.04,metal,{parent:g,y:.02});leg.geometry.translate(.16,0,0);leg.rotation.y=k*PI2+PI/4;}
 return g;
}

/**
 * The front of the phone works: the street, a pavement, the office block of horizontal silver cladding
 * bands and ribbon windows, a glazed stair tower, and a sign box on the roof (the `roofSign` prop stands
 * on its socket 'front.sign'). The street runs along X at z = 6; the facade faces +Z at z = 0, 30 m
 * long, 12 m high.
 */
export const FACTORY_FRONT={length:30,height:12,signAt:[4,12,-.6]};
export function createFactoryFront(){
 const scene=new THREE.Scene(),L=FACTORY_FRONT.length,H=FACTORY_FRONT.height;
 const cladding=photoMat('sheet-panels',{color:'#c8ccd0',rough:.4,metal:.5}),glassM=photoMat('plastic',{color:'#5a7088',rough:.15,metal:.6});
 block(80,.1,40,photoMat('road-aggregate',{color:'#6a6a68'}),{parent:scene,y:-.05,z:10,tile:2,surface:'front.road'});
 block(L+20,.15,3,photoMat('driveway-concrete',{color:'#b0aca4'}),{parent:scene,y:.075,z:2.5,tile:1.4,surface:'front.walk'});
 block(L+20,.15,.25,flat('#8a8a86'),{parent:scene,y:.075,z:4.1});
 // The block: four bands of cladding with ribbon windows between them.
 for(let s=0;s<4;s++){
  const y=s*3;
  block(L,1.4,.4,cladding,{parent:scene,y:y+.7,z:-.2,tile:1});
  block(L-.4,1.5,.3,glassM,{parent:scene,y:y+2.15,z:-.25,tile:2});
  for(let k=0;k<=L/1.5;k++)block(.06,1.5,.08,flat('#9aa0a6',{metal:.6}),{parent:scene,x:-L/2+k*1.5,y:y+2.15,z:-.06,shadow:false});
 }
 block(L,.4,.5,cladding,{parent:scene,y:H+.2,z:-.2});
 // Glazed stair tower at the left end, rising above the roof.
 block(3,H+2,3,glassM,{parent:scene,x:-L/2-1.2,y:(H+2)/2,z:-.8,tile:2});
 for(let k=0;k<6;k++)block(3.05,.08,3.05,flat('#9aa0a6',{metal:.6}),{parent:scene,x:-L/2-1.2,y:k*2.6+.5,z:-.8});
 // Car park lamps and a strip of grass along the pavement.
 block(L+20,.05,1.2,photoMat('grass',{color:'#5a7a3a'}),{parent:scene,y:.02,z:.6,tile:1});
 for(const x of [-12,-4,4,12]){prism(.06,.08,6,flat('#7a7e82',{metal:.5}),{parent:scene,x,y:3,z:4.6,sides:6});block(.8,.12,.25,flat('#7a7e82'),{parent:scene,x:x-.3,y:6,z:4.6});}
 scene.traverse(n=>{if(n.isMesh)n.receiveShadow=true;});
 return {scene,light:'late-afternoon',shadowMap:2048,ambience:{beds:[],extras:[]},anchors:{},layout:{...FACTORY_FRONT}};
}
