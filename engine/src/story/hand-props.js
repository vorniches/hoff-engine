import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, panel, photoMat, prism } from './look/blocks.js';

const PI=Math.PI;
const paper=photoMat('paper',{color:'#e4d7b6'});
const steel=photoMat('metal-panels',{color:'#a9aeb0',metal:.4,rough:.43});
const black=photoMat('plastic',{color:'#343538'});

/** A hinged entrance door. The root is at the hinge, with the shut door extending right. */
export function createHingedDoor({width=.94,height=2.14}={}) {
  const root=new THREE.Group(),leaf=new THREE.Group();
  root.add(leaf);
  const wood=photoMat('wood',{color:'#85614c'});
  const recess=photoMat('wood',{color:'#735140'});
  block(width,height,.064,wood,{parent:leaf,x:width/2,y:height/2,tile:.65});
  for(const x of [width*.27,width*.73])for(const y of [.51,1.51]){
    block(width*.34,.68,.018,recess,{parent:leaf,x,y,z:.036,tile:.5});
  }
  prism(.031,.024,.044,steel,{parent:leaf,x:width-.12,y:1.04,z:.064,rx:PI/2,sides:8});
  return {root,skipCheck:true,sockets:{knob:[width-.12,1.04,.08]},update(state){
    leaf.rotation.y=(state.open??0)*PI*.57;
  }};
}

/** Upright paper sleeve with a tear strip and sockets for an item extracted sideways. */
export function createPaperEnvelope({width=.36,height=.20,label='',tint='#e4d7b6'}={}) {
  const root=new THREE.Group(),strip=new THREE.Group(),sockets={};
  const stock=photoMat('paper',{color:tint});
  const edge=photoMat('paper',{color:'#a79677'});
  block(width,height,.009,stock,{parent:root,tile:.16});
  block(width-.012,.0015,.0015,edge,{parent:root,y:-height*.30,z:.005,shadow:false});
  block(.019,height,.010,stock,{parent:strip});
  block(.002,height-.007,.011,edge,{parent:strip,x:.009,shadow:false});
  root.add(strip);
  if(label){
    const art=canvasTexture(256,128,(ctx,_,w,h)=>{
      ctx.clearRect(0,0,w,h);ctx.fillStyle='#504530';ctx.font='bold 19px monospace';ctx.fillText(label,13,31);
      ctx.font='12px monospace';ctx.fillText('MOTOR VEHICLE SERVICES',13,48);
    });
    art.set(label);
    panel(width*.91,height*.86,new THREE.MeshStandardMaterial({map:art.texture,transparent:true,roughness:.98}),{parent:root,z:.0053});
  }
  return {root,sockets,skipCheck:true,update(state){
    const tear=state.tear??0,pull=state.pull??0;
    strip.position.set(width*.5+.15*tear,.09*tear,.014+.025*tear);
    strip.rotation.z=-tear*.59;
    strip.visible=tear<.99;
    sockets.left=[-width*.36,0,-.015];
    sockets.right=[strip.position.x,strip.position.y,-.014];
    sockets.grip=sockets.left;
    sockets.item=[pull*(width*.97),.019*pull,-.021];
  }};
}

/** Screwdriver facing into -Z. State advance moves it axially and turn rotates the handle. */
export function createScrewdriver(){
  const root=new THREE.Group(),tool=new THREE.Group(),sockets={};
  const handle=photoMat('plastic',{color:'#a55025',rough:.52});
  root.add(tool);
  prism(.003,.003,.085,steel,{parent:tool,z:.0475,rx:PI/2,sides:7});
  block(.006,.004,.014,steel,{parent:tool,z:.007});
  prism(.016,.018,.098,handle,{parent:tool,z:.138,rx:PI/2,sides:7,tile:.12});
  for(const x of [-.013,.013])block(.007,.011,.075,black,{parent:tool,x,z:.138});
  return {root,sockets,gripCurl:{grip:[1.15,1.35]},skipCheck:true,update(state){
    tool.position.z=state.advance??0;
    tool.rotation.z=state.turn??0;
    sockets.grip=[0,0,.14+tool.position.z];
  }};
}

/** Curbside rural mailbox. The door opens down towards +Z. */
export function createMailbox(){
  const root=new THREE.Group(),door=new THREE.Group(),sockets={};
  const paint=photoMat('metal-grime',{color:'#58747b',metal:.18,rough:.63});
  const inner=photoMat('metal-panels',{color:'#242e2d'});
  const shape=new THREE.Shape();
  shape.moveTo(-.145,0);shape.lineTo(.145,0);shape.lineTo(.145,.147);
  shape.lineTo(.108,.214);shape.lineTo(.048,.243);shape.lineTo(-.048,.243);
  shape.lineTo(-.108,.214);shape.lineTo(-.145,.147);shape.closePath();
  const hole=new THREE.Path();
  hole.moveTo(-.128,.014);hole.lineTo(-.128,.143);hole.lineTo(-.096,.197);
  hole.lineTo(-.044,.225);hole.lineTo(.044,.225);hole.lineTo(.096,.197);
  hole.lineTo(.128,.143);hole.lineTo(.128,.014);hole.closePath();
  shape.holes.push(hole);
  const shell=new THREE.ExtrudeGeometry(shape,{depth:.47,bevelEnabled:false});
  block(.001,.001,.001,paint,{parent:root,y:1.03,z:-.24,geometry:shell});
  block(.275,.18,.022,inner,{parent:root,y:1.12,z:-.221});
  block(.15,1.04,.13,photoMat('wood',{color:'#766454'}),{parent:root,y:.52,z:-.04});
  block(.37,.036,.55,steel,{parent:root,y:1.01,z:-.015});
  door.position.set(0,1.04,.235);root.add(door);
  const lid=new THREE.ShapeGeometry(new THREE.Shape(shape.getPoints()));
  const lidMesh=new THREE.Mesh(lid,paint.clone());lidMesh.material.side=THREE.DoubleSide;door.add(lidMesh);
  block(.11,.026,.028,steel,{parent:door,y:.19,z:.023});
  const flag=new THREE.Group();flag.position.set(.165,1.12,.13);root.add(flag);
  const red=photoMat('metal-panels',{color:'#b5462c'});
  block(.019,.22,.022,red,{parent:flag,y:.10});
  block(.021,.08,.105,red,{parent:flag,y:.196,z:.032});
  return {root,sockets,skipCheck:true,update(state){
    door.rotation.x=(state.open??0)*PI*.48;
    flag.rotation.x=(1-(state.flag??0))*-PI/2;
    sockets.latch=[0,1.04+Math.cos(door.rotation.x)*.19,.25+Math.sin(door.rotation.x)*.19];
    sockets.slot=[0,1.135,.19];
    sockets.flag=[.165,1.30,.16];
  }};
}

/** Unmarked step van for deliveries, facing +X. */
export function createDeliveryVan(){
  const root=new THREE.Group(),wheels=[];
  const body=photoMat('metal-panels',{color:'#dddcd0',rough:.61});
  const glass=photoMat('camry-glass',{color:'#737d7e',rough:.26});
  const rubber=photoMat('plastic',{color:'#303032'});
  block(3.2,1.77,1.84,body,{parent:root,x:-.49,y:1.55,tile:1.2});
  block(.87,1.03,1.84,body,{parent:root,x:1.54,y:1.16,tile:1.2});
  block(.76,.67,1.62,glass,{parent:root,x:1.46,y:1.93,tile:.74});
  block(.88,.095,1.89,body,{parent:root,x:1.53,y:2.39,tile:1.1});
  block(.075,.13,1.96,steel,{parent:root,x:2.02,y:.71});
  block(.069,.21,.94,black,{parent:root,x:1.98,y:1.12});
  for(const z of [-.88,.88]){
    block(2.78,.075,.016,photoMat('painted-plaster',{color:'#53717d'}),{parent:root,x:-.40,y:1.35,z:z*1.05});
    block(.067,.18,.23,photoMat('plastic',{color:'#eee0b1'}),{parent:root,x:1.98,y:1.17,z:z*.82});
    for(const x of [-1.25,1.36]){
      const tyre=prism(.35,.35,.19,rubber,{parent:root,x,y:.35,z,sides:10,rx:PI/2,tile:.38});
      tyre.geometry.rotateX(PI/2);tyre.rotation.x=0;wheels.push(tyre);
      prism(.198,.198,.021,steel,{parent:root,x,y:.35,z:z*1.115,rx:PI/2,sides:10});
    }
  }
  return {root,skipCheck:true,update(state){for(const wheel of wheels)wheel.rotation.z=(state.distance??0)/.35;}};
}

/** Printing desktop calculator with movable keys and a paper strip that emerges from its slot. */
export function createPrintingCalculator({drawTape=(ctx,_,w,h)=>{ctx.fillStyle='#eee9da';ctx.fillRect(0,0,w,h);}}={}){
  const root=new THREE.Group(),keys=[];
  const shell=photoMat('plastic',{color:'#bab5a7',rough:.62});
  block(.23,.05,.255,shell,{parent:root,y:.025});
  block(.23,.048,.095,shell,{parent:root,y:.058,z:-.075});
  block(.177,.024,.03,black,{parent:root,y:.082,z:-.096});
  const tape=canvasTexture(192,256,drawTape);tape.set('receipt');
  const strip=panel(.102,.15,new THREE.MeshStandardMaterial({map:tape.texture,roughness:.9}),{parent:root,y:.093,z:-.107,rx:-PI/2});
  const light=photoMat('plastic',{color:'#d8d1c1'}),accent=photoMat('plastic',{color:'#825042'});
  for(let row=0;row<4;row++)for(let col=0;col<4;col++){
    keys.push(block(.034,.009,.025,col===3?accent:light,{parent:root,x:(col-1.5)*.045,y:.055,z:-.025+row*.036}));
  }
  const sockets=Object.fromEntries(keys.map((key,i)=>['key'+i,[key.position.x,.070,key.position.z]]));
  return {root,sockets,skipCheck:true,update(state){
    const feed=state.feed??0;
    strip.visible=feed>.002;
    strip.scale.y=Math.max(.001,feed);
    strip.position.z=-.106-.072*feed;
    keys.forEach((key,i)=>{key.position.y=.055-(state.key===String(i)?.005:0);});
  }};
}

/** Short mist jets from a stationary garden sprinkler. */
export function createSprinkler() {
  const root=new THREE.Group();
  const spray=new THREE.Group();root.add(spray);
  prism(.04,.053,.08,black,{parent:root,y:.04,sides:8});
  const water=new THREE.MeshBasicMaterial({color:'#e2eff1',transparent:true,opacity:.58,depthWrite:false,side:THREE.DoubleSide});
  const particles=[];
  for(let i=0;i<42;i++){
    const mesh=panel(.012,.065,water,{parent:spray});
    particles.push({mesh,angle:(i%7-3)*.17,phase:(i*17%43)/43});
  }
  return {root,skipCheck:true,update(state,t){
    spray.visible=Boolean(state.on);
    if(!spray.visible)return;
    for(const {mesh,angle,phase} of particles){
      const p=(phase+t*1.5)%1,heading=angle+Math.sin(t*7)*.4;
      mesh.position.set(Math.sin(heading)*p*1.35,.08+Math.sin(PI*p)*.55,Math.cos(heading)*p*1.35);
      mesh.rotation.set(.60*p,heading,angle);
    }
  }};
}
