import * as THREE from 'three';
import { mat, box, rbox, canvasTexture } from './kit.js';
import { surface } from './look/materials.js';

// Moving props keep their patterns in object space; device screens use hard low-resolution pixels.
const OBJ={space:'object'};
const SCREEN={pixel:3};
const L=.02;

/**
 * Server rack with a front status display. Front faces +Z; a data port low on the front takes a cable.
 * Screen states: 'ok', 'busy' (a running cost counter from `since`, story seconds), 'down' (an error).
 * Options: `label` heads the display, `down` is the error code and text, `rate` the cents per second
 * while busy, `tokensPerCent` adds a token count under the cost (0 hides it).
 * LEDs blink with story time.
 */
export function createServerRack({width=.62,height=2,depth=.8,label='API',down=['503','API DOWN'],rate=33,tokensPerCent=0}={}){
 const root=new THREE.Group(),shell=surface('metal',{...OBJ,color:'#22262c',metal:.6,rough:.45}),face=mat('#15181c',{rough:.6}),slot=mat('#2c3138',{rough:.5,metal:.4});
 rbox(width,height,depth,shell,{r:.02,parent:root,y:height/2,line:L});
 box(width-.06,height-.08,.01,face,{parent:root,y:height/2,z:depth/2+.005});
 const leds=[],green=mat('#39ff7a',{emissive:'#39ff7a',emissiveIntensity:2.2}),amber=mat('#ffb340',{emissive:'#ffb340',emissiveIntensity:2.2}),off=mat('#1d2a22');
 for(let i=0;i<22;i++){
  const y=.12+i*.085;if(y>height-.66)break; // the display takes the top
  box(width-.1,.07,.012,slot,{parent:root,y,z:depth/2+.012});
  for(let k=0;k<3;k++){const m=box(.012,.012,.006,green,{parent:root,x:width/2-.1-k*.025,y,z:depth/2+.02,shadow:false});leds.push({m,i,k});}
 }
 const status=createStatusScreen({width:width-.14,label,down,rate,tokensPerCent});
 status.mesh.position.set(0,height-.37,depth/2+.012);root.add(status.mesh);
 return {root,screen:status.screen,sounds:{screen:{down:{sound:'error-buzzer',gain:.45}}},sockets:{top:[0,height,0],display:[0,height-.37,depth/2+.012]},
  ports:{port:{p:[0,.06,depth/2+.012],dir:[0,0,1],size:[.014,.007]}},
  update(state,t=0){
   const s=state.screen??'ok',down=s==='down';
   status.update(state,t);
   for(const {m,i,k} of leds){const on=down?k===0&&Math.floor(t*2)%2===0:Math.sin(t*(7+i*1.3+k*2.1)+i*k)>-.2;m.material=on?(down?amber:green):off;}
  }};
}

/**
 * Status display of a model endpoint, shared by the rack and the core console. States as `state.screen`:
 * 'ok', 'busy' (a running cost counter from `state.since`, story seconds), 'down' (the error in `down`).
 * Returns the display mesh (a plane facing +Z, `width` wide, 4:3), its canvas screen and `update`.
 */
export function createStatusScreen({width=.48,label='API',down=['503','API DOWN'],rate=33,tokensPerCent=0}={}){
 const screen=canvasTexture(256,192,(ctx,state,w,h)=>{
  const [name,arg]=String(state).split('|');
  ctx.textAlign='center';ctx.textBaseline='middle';
  if(name==='down'){ctx.fillStyle='#3a0b0d';ctx.fillRect(0,0,w,h);ctx.fillStyle='#ff4a4a';ctx.font='bold 76px ui-monospace, monospace';ctx.fillText(down[0],w/2,h/2-14);ctx.font='bold 24px ui-monospace, monospace';ctx.fillText(down[1],w/2,h/2+48);return;}
  ctx.fillStyle='#0b1418';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#8fd8ff';ctx.font='bold 24px ui-monospace, monospace';ctx.fillText(label,w/2,26);
  if(name==='busy'){
   const cents=Number(arg)||0;ctx.fillStyle='#ffd166';ctx.font='bold 54px ui-monospace, monospace';ctx.fillText(`$${(cents/100).toFixed(2)}`,w/2,h/2+(tokensPerCent?-6:4));
   if(tokensPerCent){ctx.fillStyle='#8fd8ff';ctx.font='bold 20px ui-monospace, monospace';ctx.fillText(`${(cents*tokensPerCent).toLocaleString('en-US')} tokens`,w/2,h/2+34);}
   ctx.fillStyle='#1f3440';ctx.fillRect(28,h-40,w-56,14);ctx.fillStyle='#8fd8ff';ctx.fillRect(28,h-40,(w-56)*((cents%40)/40),14);
  }else{ctx.fillStyle='#39ff7a';ctx.font='bold 46px ui-monospace, monospace';ctx.fillText('OK',w/2,h/2+10);}
 },SCREEN);screen.set('ok');
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,width*.75),new THREE.MeshStandardMaterial({map:screen.texture,emissive:'#ffffff',emissiveMap:screen.texture,emissiveIntensity:1,roughness:.4}));
 return {mesh,screen,update(state,t=0){const s=state.screen??'ok';screen.set(s==='busy'?`busy|${Math.max(0,Math.floor((t-(state.since??0))*rate))}`:s);}};
}

/**
 * Ceiling tile over a hatch: it lifts and slides aside as `open` goes from 0 to 1.
 * Its origin sits on the ceiling plane; socket `out` is the middle of the opening.
 */
export function createCeilingHatch({size=.6,color='#ecebe6'}={}){
 const root=new THREE.Group(),tile=new THREE.Group();root.add(tile);
 box(size-.01,.018,size-.01,mat(color,{rough:.95}),{parent:tile,y:.009,shadow:false});
 return {root,passage:{leaf:tile,axis:[1,0,0],hinge:null,portal:new THREE.Box3(new THREE.Vector3(-size/2,-.01,-size/2),new THREE.Vector3(size/2,.01,size/2))},sockets:{out:[0,0,0]},update(state){const o=state.open??0;tile.position.set(o*size*.95,Math.min(1,o*5)*.05,0);}};
}

/**
 * A glowing data packet: a small envelope that travels, gets caught and thrown.
 * State `kind`: 'real' (blue) or 'fake' (green).
 */
export function createPacket({size=.08}={}){
 const root=new THREE.Group(),spin=new THREE.Group();root.add(spin);
 const blue=new THREE.MeshStandardMaterial({color:'#8fd8ff',emissive:'#4fb8ff',emissiveIntensity:2.4,roughness:.3});
 const green=new THREE.MeshStandardMaterial({color:'#9dffb8',emissive:'#39ff7a',emissiveIntensity:2.4,roughness:.3});
 const body=rbox(size,size*.62,size*.18,blue,{r:.006,parent:spin,y:size*.31,line:.006});
 const v=size*.1;
 const flap=new THREE.Mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-size/2,size*.62,v),new THREE.Vector3(size/2,size*.62,v),new THREE.Vector3(0,size*.25,v)]),new THREE.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.6,side:THREE.DoubleSide}));spin.add(flap);
 const glow=new THREE.PointLight('#4fb8ff',.3,.8,2);glow.position.y=size*.3;root.add(glow);
 return {root,sockets:{center:[0,size*.31,0]},update(state,t=0){const fake=state.kind==='fake';body.material=fake?green:blue;glow.color.set(fake?'#39ff7a':'#4fb8ff');spin.rotation.y=Math.sin(t*6)*.3;}};
}
