import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { block, flat, panel, photoMat, prism } from './look/blocks.js';
import { phoneBoxMaterials } from './locations/phone-shop.js';

/**
 * Desk and hand props of the late 2000s, in the engine's 2000-era look: a flat-panel monitor and a black
 * office keyboard cut from public-domain photos, a pile of €500 notes counted out one by one, a padded
 * mailing envelope, a SIM card and a USB card reader, a retail phone box.
 * Front faces +Z unless stated.
 */
const PI=Math.PI;
const plastic=color=>photoMat('plastic',{color,rough:.55});
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};
// The operator sits on the +Z side of a keyboard, facing -Z.
const PALM=new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,PI,0,'YXZ'));

/**
 * 19-inch 4:3 flat-panel monitor on a T-foot (bezel from a public-domain photo). `drawScreen(ctx, name,
 * w, h)` paints the picture; state `screen` picks it ('off' leaves the panel dark).
 */
export function createLcdMonitor({drawScreen=null,pixels=[512,384]}={}){
 const root=new THREE.Group(),W=.41,H=.36,D=.055,base=plastic('#2a2b2e'),silver=photoMat('metal-panels',{color:'#b8bcc0',metal:.6,rough:.35});
 block(.32,.025,.2,base,{parent:root,y:.0125});block(.08,.02,.1,base,{parent:root,y:.03,z:.02});
 const neck=block(.07,.2,.03,silver,{parent:root,y:.13,z:-.03});neck.rotation.x=-.08;
 const head=new THREE.Group();head.position.set(0,.36,-.01);head.rotation.x=-.05;root.add(head);
 block(W,H,D,[base,base,base,base,photoMat('lcd-monitor-front',{rough:.5}),base],{parent:head});
 const screen=canvasTexture(pixels[0],pixels[1],(ctx,name,w,h)=>{ctx.fillStyle='#101214';ctx.fillRect(0,0,w,h);if(name!=='off')drawScreen?.(ctx,name,w,h);},{pixel:2});screen.set('off');
 const glassMat=new THREE.MeshBasicMaterial({map:screen.texture,color:'#c8cbd0'});
 const sw=W*.86,sh=H*.88,display=panel(sw,sh,glassMat,{parent:head,y:H*.025,z:D/2+.001});
 return {root,skipCheck:true,screen,sockets:{display:[0,.36+H*.025,D/2],top:[0,.36+H/2,0]},
  update(state){screen.set(state.screen??'off');}};
}

/** Black office keyboard (top from a public-domain photo of a Dell L100), a low wedge. */
export function createOfficeKeyboard(){
 const root=new THREE.Group(),w=.46,d=.16,hF=.022,hB=.038;
 const g=new THREE.BoxGeometry(w,hF,d),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){const y=pos.getY(i),z=pos.getZ(i);pos.setY(i,y>0?(z<0?hB:hF):0);}
 g.computeVertexNormals();
 const fill=plastic('#1e1f22');
 block(1,1,1,[fill,fill,photoMat('office-keyboard',{rough:.6}),fill,fill,fill],{parent:root,geometry:g});
 const y=hF+(d/2)*(hB-hF)/d+.008;
 return {root,palmOrientations:{keysL:PALM,keysR:PALM},sockets:{base:[0,0,0],keysL:[.09,y,0],keysR:[-.09,y,0]}};
}

/**
 * €500 notes counted out onto a table: state `count` (0..notes) shows that many notes, each dropped a
 * little askew onto the pile. The note texture is a 64-pixel copy of a CC0 drawing of the note.
 * `hand` socket: where the counting hand lets the next note go.
 */
export function createCashPile({notes=50,seed=7}={}){
 const root=new THREE.Group(),r=rng(seed),W=.16,L=.082;
 const face=photoMat('banknote-500',{color:'#b8b2aa',rough:1});
 const edge=photoMat('paper',{color:'#b8a0d0',rough:.9});
 const sheets=[];
 for(let i=0;i<notes;i++){
  const n=block(W,.00025,L,[edge,edge,face,face,edge,edge],{geometry:new THREE.BoxGeometry(W,.00025,L),parent:root,x:(r()-.5)*.012,y:.0002+i*.00012,z:(r()-.5)*.01,ry:(r()-.5)*.14,shadow:i%8===0});
  n.visible=false;sheets.push(n);
 }
 const rest=sheets.map(sheet=>sheet.position.clone());
 return {root,skipCheck:true,sockets:{hand:[0,.035,.045],center:[0,0,0],top:[0,.01,0]},
  palmOrientations:{hand:basis([0,0,-1],[0,-1,0])},gripCurl:{hand:[.5,.6]},
  update(state){
   const count=Math.round(state.count??notes);
   sheets.forEach((sheet,i)=>{sheet.visible=i<count;sheet.position.copy(rest[i]);});
  },
  carrySheets(first,end,hand){
   const center=root.worldToLocal(hand.localToWorld(new THREE.Vector3(0,-.045,-.019)));
   for(let i=Math.max(0,first);i<Math.min(end,sheets.length);i++){
    sheets[i].visible=true;sheets[i].position.copy(center);sheets[i].position.y+=(i-first)*.00025;
   }
  }};

}

/** A wad of €500 notes held in a hand (counting from it): a short stack with a band of rubber. */
export function createCashWad({notes=40}={}){
 const root=new THREE.Group(),W=.16,L=.082,h=notes*.00012;
 const face=photoMat('banknote-500',{color:'#b8b2aa',rough:1}),edge=photoMat('paper',{color:'#b8a0d0',rough:.9});
 block(W,h,L,[edge,edge,face,face,edge,edge],{geometry:new THREE.BoxGeometry(W,h,L),parent:root,y:h/2});
 block(.012,h+.002,L+.002,flat('#8a3a2a',{rough:.8}),{parent:root,x:-.05,y:h/2});
 return {root,dispensesSheets:true,skipCheck:true,sockets:{grip:[0,-.019,0],center:[0,h+.025,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,1,0])},gripCurl:{grip:[.7,.8]},
  update(state){root.scale.y=Math.max(.05,state.left??1);}};
}

/**
 * A padded mailing envelope (kraft paper over bubble lining) lying flat, its open end towards +Z, a white
 * address label on top. `item` is where what it holds sits; state `pull` 0..1 moves it out of the mouth.
 */
export function createPaddedEnvelope({width=.17,length=.26,thickness=.028}={}){
 const root=new THREE.Group(),sockets={};
 const kraft=photoMat('cardboard',{color:'#d8b888',rough:.95});
 const wall=Math.min(.0015,thickness/8,width/8,length/8);
 for(const y of [wall/2,thickness-wall/2])
  block(width,wall,length,kraft,{parent:root,y,tile:.2});
 for(const x of [-(width-wall)/2,(width-wall)/2])
  block(wall,thickness-2*wall,length,kraft,{parent:root,x,y:thickness/2,tile:.2});
 block(width-2*wall,thickness-2*wall,wall,kraft,{parent:root,y:thickness/2,z:-(length-wall)/2,tile:.2});
 const label=canvasTexture(128,80,(ctx,_,w,h)=>{ctx.fillStyle='#f4f2ea';ctx.fillRect(0,0,w,h);ctx.fillStyle='#4a4a4e';for(let k=0;k<4;k++)ctx.fillRect(10,14+k*16,[86,70,96,52][k],5);},{pixel:2});label.set(1);
 panel(.09,.056,new THREE.MeshStandardMaterial({map:label.texture,color:'#b6b2a9',roughness:1}),{parent:root,y:thickness+.0006,z:-.03,rx:-PI/2});
 // Folded-over mouth with its peeled strip.
 block(width,.002,.02,photoMat('cardboard',{color:'#c8a878'}),{parent:root,y:thickness+.001,z:length/2-.01});
 return {root,skipCheck:true,sockets,outlet:'item',
  palmOrientations:{grip:basis([0,0,1],[0,-1,0]),pin:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.5,.6],pin:[.4,.5]},
  update(state){const p=THREE.MathUtils.clamp(state.pull??0,0,1);sockets.item=[0,wall+.001,length/2-.068+p*.14];sockets.grip=[0,thickness+.01,-length/2+.04];sockets.pin=[0,thickness+.012,length/2-.07];sockets.mouth=[0,thickness/2,length/2];sockets.center=[0,0,0];}};
}

/** A mini SIM card: white plastic with gold contacts, 25 × 15 mm. `grip` for finger and thumb. */
export function createSimCard({color='#f0f0ec'}={}){
 const root=new THREE.Group();
 block(.025,.0008,.015,plastic(color),{parent:root,y:.0004});
 block(.009,.0002,.008,flat('#c8a440',{metal:.7,rough:.3}),{parent:root,x:-.005,y:.0009});
 return {root,skipCheck:true,sockets:{grip:[0,.001,0],center:[0,0,0]},palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.9,1.0]}};
}

/**
 * USB card reader for SIM cards: a small black stick with a slot on top and a light; the cable plugs
 * into its `usb` port. State `busy` blinks the light; `card` 0..1 shows a card sitting in the slot.
 */
export function createSimReader(){
 const root=new THREE.Group(),body=plastic('#202226');
 block(.06,.014,.032,body,{parent:root,y:.007});
 block(.03,.002,.02,flat('#0a0a0a'),{parent:root,x:.008,y:.0145});
 const card=block(.025,.0008,.015,plastic('#f0f0ec'),{parent:root,x:.008,y:.0152});
 const led=block(.004,.002,.004,flat('#402010',{emissive:'#ff5020',emissiveIntensity:0}),{parent:root,x:-.022,y:.0145,shadow:false});
 return {root,skipCheck:true,sockets:{slot:[.008,.016,0],top:[0,.016,0]},
  ports:{usb:{p:[-.031,.007,0],dir:[-1,0,0],size:[.012,.005]}},
  update(state,t=0){card.visible=(state.card??0)>.5;const b=state.busy??0;led.material=b&&Math.sin(t*25)>0?flat('#ff5020',{emissive:'#ff5020',emissiveIntensity:2.5}):flat('#402010');}};
}

/** A retail phone box (printed card), 0.1 × 0.2 × 0.06 m, standing upright, front +Z. */
export function createPhoneBox(){
 const root=new THREE.Group();
 block(.1,.2,.06,phoneBoxMaterials(),{parent:root,y:.1});
 return {root,skipCheck:true,sockets:{grip:[0,.1,-.03],gripR:[.05,.1,0],gripL:[-.05,.1,0],center:[0,.1,0]},
  palmOrientations:{gripR:basis([0,1,0],[-1,0,0]),gripL:basis([0,1,0],[1,0,0])},gripCurl:{gripR:[.9,1],gripL:[.9,1]}};
}
