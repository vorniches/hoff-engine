import { interior } from './physical.js';
import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, panel, photoMat, prism } from './look/blocks.js';

const PI=Math.PI;
const paper=photoMat('paper',{color:'#e4d7b6'});
const steel=photoMat('metal-panels',{color:'#a9aeb0',metal:.4,rough:.43});
const black=photoMat('plastic',{color:'#343538'});

/** A hinged entrance door. The root is at the hinge, with the shut door extending right. */
export function createHingedDoor({width=.94,height=2.14}={}) {
  const root=new THREE.Group(),leaf=new THREE.Group(),sockets={};root.add(leaf);
  const wood=photoMat('wood',{color:'#85614c'}),jamb=photoMat('metal-panels',{color:'#858a8d',rough:.9});
  const slab=block(width-.012,height-.012,.048,wood,{parent:leaf,x:width/2,y:height/2,tile:.65});
  for(const x of [width*.27,width*.73])for(const y of [height*.25,height*.73])
    block(width*.34,height*.30,.012,photoMat('wood',{color:'#735140'}),{parent:leaf,x,y,z:.03,tile:.5});
  prism(.031,.024,.044,steel,{parent:leaf,x:width-.12,y:height*.48,z:.064,rx:PI/2,sides:8});
  for(const x of [-.045,width+.045])block(.09,height+.09,.15,jamb,{parent:root,x,y:(height+.09)/2,z:-.015});
  block(width,.09,.15,jamb,{parent:root,x:width/2,y:height+.045,z:-.015});
  block(width,.006,.15,jamb,{parent:root,x:width/2,y:.003,z:-.015});
  for(const y of [height*.18,height*.78])prism(.012,.012,.09,steel,{parent:root,x:0,y,z:0,sides:8});
  return {root,sockets,passage:{leaf,axis:[0,1,0],hinge:[0,0,0],portal:new THREE.Box3(new THREE.Vector3(0,0,-.08),new THREE.Vector3(width,height,.08))},barriers:[{mesh:slab}],floorAnchor:[0,0,0],restOffset:0,update(state){
    leaf.rotation.y=Math.max(0,Math.min(1,state.open??0))*PI*.57;
    leaf.updateMatrix();
    sockets.knob=new THREE.Vector3(width-.12,height*.48,.086).applyMatrix4(leaf.matrix).toArray();
  }};
}

/** Hand orientation from where its axes point in the prop's frame: fingers (hand -Y) and palm (hand -Z). */
const handBasis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};

/**
 * A mailing envelope held upright, front (+Z) printed: a return address in the upper left, a
 * postage indicia in the upper right, an address window. With `label` the return address is that
 * agency's. It has the thickness of what it holds (`depth`), and a tear strip along its right end.
 * Held at both short edges: palms on the edges, fingers behind the envelope, thumbs on its front.
 * State `tear` 0..1 tears the strip off, `pull` 0..1 slides the content out to the right.
 */
export function createPaperEnvelope({width=.36,height=.20,depth=.012,label='',tint='#f1eee6'}={}) {
  const root=new THREE.Group(),strip=new THREE.Group(),sockets={};
  const stock=photoMat('paper',{color:tint,rough:.9});
  const edge=photoMat('paper',{color:'#c9c2b0'});
  const wall=Math.min(.001,depth/5);
  for(const z of [-1,1])block(width,height,wall,stock,{parent:root,z:z*(depth-wall)/2,tile:.16});
  for(const y of [-1,1])block(width,wall,depth,stock,{parent:root,y:y*(height-wall)/2,tile:.16});
  block(wall,height,depth,stock,{parent:root,x:-(width-wall)/2,tile:.16});
  // The flap's edge on the back and the glued seam at the bottom.
  block(width-.01,.0015,.0015,edge,{parent:root,y:height*.18,z:-depth/2-.0008,shadow:false});
  block(.022,height,depth*.9,stock,{parent:strip});
  root.add(strip);
  const art=canvasTexture(512,Math.round(512*height/width),(ctx,_,w,h)=>{
    ctx.clearRect(0,0,w,h);
    const ink='#2c2c30';ctx.fillStyle=ink;
    if(label){
      ctx.font=`bold ${h*.075}px Arial, sans-serif`;ctx.fillText('STATE OF CALIFORNIA',w*.05,h*.13);
      ctx.font=`${h*.065}px Arial, sans-serif`;ctx.fillText('DEPARTMENT OF MOTOR VEHICLES',w*.05,h*.215);
      ctx.fillText('SPECIAL PLATES UNIT',w*.05,h*.29);ctx.fillText('SACRAMENTO CA 94232',w*.05,h*.365);
    }
    // Postage indicia.
    ctx.lineWidth=2;ctx.strokeStyle=ink;ctx.strokeRect(w*.77,h*.06,w*.19,h*.3);
    ctx.font=`${h*.05}px Arial, sans-serif`;ctx.fillText('PRSRT STD',w*.79,h*.14);ctx.fillText('U.S. POSTAGE',w*.79,h*.21);ctx.fillText('PAID',w*.79,h*.28);
    // Address window: the glassine shows the addressee through it.
    ctx.fillStyle='rgba(214,220,222,.95)';ctx.fillRect(w*.32,h*.52,w*.46,h*.3);
    ctx.strokeStyle='#9aa2a6';ctx.strokeRect(w*.32,h*.52,w*.46,h*.3);
    ctx.fillStyle=ink;ctx.font=`bold ${h*.06}px "Courier New", monospace`;
    ctx.fillText('J TARTARO',w*.35,h*.61);
    ctx.fillStyle='#6a6e72';for(let k=0;k<2;k++)ctx.fillRect(w*.35,h*(.66+k*.07),w*(.3-k*.06),h*.025);
  });
  art.set(label||'plain');
  panel(width,height,new THREE.MeshStandardMaterial({map:art.texture,transparent:true,roughness:.95}),{parent:root,z:depth/2+.0006});
  // Hands at the short edges: palm towards the middle, fingers back behind the envelope.
  const palmOrientations={left:handBasis([0,.15,1],[1,0,0]),right:handBasis([0,.15,1],[-1,0,0])};
  return {root,sockets,interior:interior([-width/2+wall,-height/2+wall,-depth/2+wall],[width/2,height/2-wall,depth/2-wall],[1,0,0],strip),palmOrientations,gripCurl:{left:[.9,1.05],right:[.9,1.05]},elbowDirections:{left:[.32,-1,-.28],right:[.32,-1,-.28]},update(state){
    const tear=state.tear??0,pull=state.pull??0;
    strip.position.set(width*.5-.011+.15*tear,.09*tear,.025*tear);
    strip.rotation.z=-tear*.59;
    strip.visible=tear<.99;
    sockets.left=[-width/2+.01,-height*.1,-depth/2-.01];
    sockets.right=[strip.position.x+.005,strip.position.y-height*.1,-depth/2-.01];
    sockets.grip=sockets.left;
    // Carried in front of the body: attach `hold` to an actor's `carry` and the envelope sits low and forward.
    sockets.hold=[0,.06,.035];
    sockets.item=[pull*(width*.97),0,0];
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
  return {root,sockets,gripCurl:{grip:[1.15,1.35]},update(state){
    tool.position.z=state.advance??0;
    tool.rotation.z=state.turn??0;
    sockets.grip=[0,0,.14+tool.position.z];
  }};
}

/** Curbside rural mailbox. The door opens down towards +Z. */
export function createMailbox(){
  const root=new THREE.Group(),door=new THREE.Group(),sockets={};
  // The standard US curbside box: straight sides and a round top, galvanised steel painted black.
  const paint=photoMat('metal-grime',{color:'#3a3f41',metal:.2,rough:.5});
  const inner=photoMat('metal-panels',{color:'#242e2d'});
  const tunnel=(r,base,n=12)=>{const pts=[[-r,base]];for(let i=0;i<=n;i++){const a=PI-i*PI/n;pts.push([Math.cos(a)*r,.105+Math.sin(a)*r]);}pts.push([r,base]);return pts;};
  const shape=new THREE.Shape(tunnel(.145,0).map(([x,y])=>new THREE.Vector2(x,y)));
  const hole=new THREE.Path(tunnel(.128,.014).map(([x,y])=>new THREE.Vector2(x,y)).reverse());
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
  return {root,sockets,interior:interior([-.12,1.044,-.21],[.12,1.16,.235],[0,0,1],door),update(state){
    door.rotation.x=(state.open??0)*PI*.48;
    flag.rotation.x=(1-(state.flag??0))*-PI/2;
    sockets.latch=[0,1.04+Math.cos(door.rotation.x)*.19,.25+Math.sin(door.rotation.x)*.19];
    sockets.slot=[0,1.135,.19];
    sockets.inside=[0,1.075,-.035];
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
  return {root,update(state){for(const wheel of wheels)wheel.rotation.z=(state.distance??0)/.35;}};
}

/** Printing desktop calculator with movable keys and a paper strip that emerges from its slot. */
export function createPrintingCalculator({drawTape}={}){
  const root=new THREE.Group(),deck=new THREE.Group(),keys=[];
  const shell=photoMat('copier-shell',{color:'#c6beac'}),base=photoMat('plastic',{color:'#403d39'});
  // Side elevation of the molded case, with a raised printer bay behind the keyboard.
  const profile=new THREE.Shape();
  const outline=[[-.143,.01],[-.143,.082],[-.128,.104],[-.058,.104],[-.04,.080],[.123,.042],[.139,.031],[.139,.01]];
  outline.forEach(([z,y],i)=>i?profile.lineTo(-z,y):profile.moveTo(-z,y));profile.closePath();
  const casing=new THREE.ExtrudeGeometry(profile,{depth:.213,bevelEnabled:true,bevelSize:.005,bevelThickness:.004,bevelSegments:1});
  casing.translate(0,0,-.1065);casing.rotateY(PI/2);
  const caseMesh=new THREE.Mesh(casing,shell);caseMesh.castShadow=true;root.add(caseMesh);
  block(.21,.012,.27,base,{parent:root,y:.006});
  deck.position.set(0,.067,.018);deck.rotation.x=.22;root.add(deck);
  const legends=['7','8','9','÷','4','5','6','×','1','2','3','−','0','00','.','='];
  const sockets={};
  for(const [i,label] of legends.entries()){
    const x=(i%4-1.5)*.043,z=(Math.floor(i/4)-1.5)*.036;
    const g=new THREE.Group();g.position.set(x,.004,z);deck.add(g);keys.push(g);
    const op=i%4===3,cap=photoMat('plastic',{color:op?'#754136':'#ded7c3'});
    block(.035,.009,.028,base,{parent:g,y:.003});block(.031,.01,.024,cap,{parent:g,y:.009});
    const glyph=canvasTexture(64,48,(ctx,_,w,h)=>{ctx.clearRect(0,0,w,h);ctx.fillStyle=op?'#fff5df':'#272626';ctx.font='bold 34px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,w/2,h/2);});glyph.set(label);
    panel(.029,.023,new THREE.MeshBasicMaterial({map:glyph.texture,transparent:true}),{parent:g,y:.0143,rx:-PI/2});
    const pos=new THREE.Vector3(x,.027,z);deck.localToWorld(pos);sockets['key'+i]=pos.toArray();
  }
  for(const side of [-1,1])block(.012,.065,.028,base,{parent:root,x:side*.061,y:.107,z:-.123});
  const spool=prism(.031,.031,.105,paper,{parent:root,y:.141,z:-.125,rz:PI/2,sides:24});
  for(const side of [-1,1])prism(.009,.009,.009,black,{parent:root,x:side*.054,y:.141,z:-.125,rz:PI/2,sides:12});
  block(.135,.009,.019,black,{parent:root,y:.105,z:-.080});
  const tape=canvasTexture(256,320,drawTape??((ctx,_,w,h)=>{ctx.fillStyle='#efe8d6';ctx.fillRect(0,0,w,h);}));tape.set('receipt');
  const sections=16,geometry=new THREE.PlaneGeometry(1,1,1,sections),p=geometry.attributes.position,uv=geometry.attributes.uv;
  // The printed face is the upper side of the curled stock. The reverse is blank.
  const indices=geometry.index;for(let i=0;i<indices.count;i+=3){const b=indices.getX(i+1);indices.setX(i+1,indices.getX(i+2));indices.setX(i+2,b);}
  const strip=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map:tape.texture,side:THREE.FrontSide,roughness:.92}));
  const reverse=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:'#e4d7b6',side:THREE.BackSide,roughness:.92}));reverse.frustumCulled=false;root.add(reverse);
  strip.frustumCulled=false;root.add(strip);
  return {root,sockets,update(state){
    const feed=Math.max(0,Math.min(1,state.feed??0));
    // Advance a constant-width strip around the guide. Printed characters keep
    // their physical size as successive rows clear the slot.
    for(let row=0;row<=sections;row++){
      const length=feed*(1-row/sections),theta=length*1.35;
      for(let edge=0;edge<2;edge++){
        const i=row*2+edge;
        p.setXYZ(i,(edge-.5)*.112,.108+.14*Math.sin(theta),-.080+.096*(1-Math.cos(theta)));
        uv.setXY(i,1-edge,1-feed+length);
      }
    }
    strip.visible=reverse.visible=feed>.001;p.needsUpdate=true;uv.needsUpdate=true;geometry.computeVertexNormals();
    spool.rotation.x=-feed*4.4;
    keys.forEach((g,i)=>{g.position.y=.004-(state.key===String(i)?.005:0);});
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
  return {root,update(state,t){
    spray.visible=Boolean(state.on);
    if(!spray.visible)return;
    for(const {mesh,angle,phase} of particles){
      const p=(phase+t*1.5)%1,heading=angle+Math.sin(t*7)*.4;
      mesh.position.set(Math.sin(heading)*p*1.35,.08+Math.sin(PI*p)*.55,Math.cos(heading)*p*1.35);
      mesh.rotation.set(.60*p,heading,angle);
    }
  }};
}
