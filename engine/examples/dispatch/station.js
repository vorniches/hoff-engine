import * as T from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { block, prism, panel, photoMat } from '../../src/story/look/blocks.js';
import { photoTexture } from '../../src/story/look/photo.js';
import { canvasTexture } from '../../src/story/kit.js';
import { createKeyboard,createCrt,createMug,createDotPrinter } from '../../src/story/retro-props.js';

export function buildStation(scene){
  const architecture=new T.Group(); scene.add(architecture);
  const walls=[],mirrors=[];
  const mat=(name,color)=>photoMat(name,{color});
  const steel=mat('metal-panels','#637879'), iron=mat('metal-rivets','#394345');
  const copper=mat('metal-grime','#ba7647'),tile=mat('plaster','#a2ae9d'), teal=mat('painted-plaster','#437578');
  const grime=mat('metal-grime','#847461'),wood=mat('wood','#907048'),concrete=mat('paving','#73716c');
  const tread=mat('diamond-plate','#60696c'),paper=mat('paper','#eee7d2');
  const paint=mat('painted-plaster','#d9aa50'),leather=mat('fabric','#51443d');
  const box=(w,h,d,m,x,y,z,opts={})=>block(w,h,d,m,{parent:architecture,x,y,z,...opts});
  const solid=(w,h,d,m,x,y,z,opts={})=>{
    const mesh=box(w,h,d,m,x,y,z,opts);walls.push({x,z,w,d});return mesh;
  };
  const pipe=(a,b,r,m)=>{
    const start=new T.Vector3(...a),end=new T.Vector3(...b),dir=end.clone().sub(start);
    const c=prism(r,r,dir.length(),m,{parent:architecture,sides:10,tile:.6});
    c.position.copy(start).lerp(end,.5);c.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize());return c;
  };
  const lightMat=color=>new T.MeshBasicMaterial({color});
  const milk=lightMat('#e8dcb7'),glow=lightMat('#ffe2a3');
  const sign=(text,w,h,x,y,z,fg='#e7d5a7',bg='#1b363a',ry=0)=>{
    const height=128,width=Math.round(height*w/h);
    const tex=canvasTexture(width,height,(c,_,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;
      c.font='bold 84px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H*.54,W*.93);
    });tex.set(text);
    panel(w,h,new T.MeshBasicMaterial({map:tex.texture}),{parent:architecture,x,y,z,ry});
  };
  const spot=(x,y,z,target,color,power,angle=.95,shadow=false)=>{
    const l=new T.SpotLight(color,power,12,angle,.55,1.7);
    l.position.set(x,y,z);l.target.position.set(...target);scene.add(l,l.target);
    l.castShadow=shadow;l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0004;l.shadow.normalBias=.018;
    return l;
  };
  function strip(x,z,w,color,power,target,shadow=false){
    box(w,.11,.32,iron,x,3.32,z);
    for(const dz of [-.073,.073])box(w-.15,.025,.045,lightMat(color),x,3.254,z+dz);
    for(const dx of [-w*.38,w*.38])pipe([x+dx,3.38,z],[x+dx,3.85,z],.014,iron);
    spot(x,3.24,z,target,color,power,1.05,shadow);
  }
  function mirror(x,z,ry,w,h){
    const frame=new T.Group();frame.position.set(x,h/2+.14,z);frame.rotation.y=ry;scene.add(frame);
    block(w+.12,h+.12,.075,iron,{parent:frame,z:-.043});
    const glass=new Reflector(new T.PlaneGeometry(w,h),{textureWidth:768,textureHeight:768,color:0xf2f5ee,clipBias:.003,multisample:0});
    // The primary camera omits the wearer's head. Mirrors see it, and omit
    // the reflective surfaces themselves to keep render cost bounded.
    glass.layers.set(2);glass.camera.layers.enable(1);
    frame.add(glass);mirrors.push(glass);
  }
  function table(x,z,w,d,h){
    solid(w,.085,d,wood,x,h-.043,z,{tile:.72});
    for(const dx of [-w/2+.09,w/2-.09])for(const dz of [-d/2+.09,d/2-.09])
      box(.065,h-.08,.065,steel,x+dx,(h-.08)/2,z+dz);
  }
  function crate(x,y,z,w=.64,h=.42,d=.5){
    box(w,h,d,wood,x,y+h/2,z,{tile:.45});
    for(const dx of [-w*.36,w*.36])box(.045,h+.016,d+.015,iron,x+dx,y+h/2,z);
    box(.14,.075,.012,paper,x+.06,y+h*.65,z+d/2+.009);
  }
  const prop=(p,x,y,z,ry=0)=>{p.root.position.set(x,y,z);p.root.rotation.y=ry;scene.add(p.root);return p;};
  // The main passage runs between the dispatch desk and pump gallery.
  box(16,.14,12,concrete,0,-.07,0,{tile:1.4});
  box(3.15,.014,12,tread,.2,.003,0,{tile:.85});
  for(const x of [-1.41,1.81])box(.045,.018,12,paint,x,.007,0);
  for(const z of [-4.7,-1.65,1.45,4.55])box(16,.02,.04,iron,0,.007,z);
  for(const x of [-8,8])solid(.18,3.9,12,teal,x,1.94,0,{tile:1.65});
  solid(16,3.9,.18,tile,0,1.94,6,{tile:1.65});
  for(const x of [-4.8,4.8])solid(6.4,3.9,.18,tile,x,1.94,-6,{tile:1.65});
  box(3.2,1.5,.18,tile,0,3.15,-6);
  box(16,.12,12,iron,0,3.94,0,{tile:2});
  for(const x of [-7.86,7.86])box(.14,1.13,12,iron,x,.565,0,{tile:1.3});
  box(16,1.13,.14,teal,0,.565,5.86,{tile:1.3});
  for(const x of [-4.8,4.8])box(6.4,1.13,.14,teal,x,.565,-5.86,{tile:1.3});
  for(const z of [-5.8,-2.2,2,5.8]){
    box(15.9,.24,.22,steel,0,3.68,z);
    for(const x of [-7.84,7.84]){
      box(.23,3.8,.25,steel,x,1.9,z);
      box(.88,.15,.25,steel,x-Math.sign(x)*.35,3.4,z,{rz:Math.sign(x)*.62});
    }
  }
  for(const x of [2.65,2.98,3.24,-6.8]){
    pipe([x,3.54,-5.9],[x,3.54,5.9],.09,copper);
    for(const z of [-4,-2,0,2,4])pipe([x,3.54,z],[x,3.54,z+.065],.115,iron);
  }
  // Inset transit door with a glazed transom and an enamel kick plate.
  const doors=[];
  for(const x of [-.8,.8]){
    const first=architecture.children.length;
    box(1.55,2.27,.145,steel,x,1.145,-5.77);
    box(1.35,.91,.025,iron,x,1.56,-5.68);
    for(let slat=0;slat<8;slat++)box(1.22,.035,.038,steel,x,1.24+slat*.087,-5.65,{rx:.25});
    box(1.31,.54,.035,tread,x,.38,-5.67,{tile:.4});
    box(.23,.06,.07,paint,x*.22,1.04,-5.65);
    const leaf=new T.Group();scene.add(leaf);
    for(const mesh of architecture.children.slice(first))leaf.add(mesh);
    doors.push(leaf);
  }
  // The air door opens onto a narrow platform. The track stays beyond the guard.
  box(13,.16,4.2,concrete,0,-.08,-8.1,{tile:1.3});
  for(const x of [-6.55,6.55])solid(.13,2.4,4.3,iron,x,1.2,-8.1);
  for(const x of [-4.05,4.05])box(1.8,.12,3.25,tread,x,3.23,-7.7);
  box(13,.16,1.0,steel,0,3.24,-6.65);
  box(13,.015,.18,paint,0,.017,-9.69);
  for(let x=-6;x<=6;x+=2){
    pipe([x,0,-9.92],[x,1.1,-9.92],.047,steel);
    if(x<6)pipe([x,1.05,-9.92],[x+2,1.05,-9.92],.043,steel);
  }
  solid(13,.22,.13,iron,0,.11,-9.98);
  for(const z of [-10.92,-12.10])box(62,.13,.11,steel,0,-.27,z);
  box(62,.17,6,grime,0,-.45,-12);
  for(let i=-9;i<=9;i++){
    const h=2.4+Math.abs(Math.sin(i*2.19))*5.5,z=-18-(i*i%4)*1.3;
    box(2.35,h,2.5,iron,i*2.5,h/2-.43,z);
    for(let j=0;j<3;j++)for(let k=0;k<3;k++){
      if((i+j+k)%3===0)box(.26,.25,.02,glow,i*2.5+(k-1)*.56,h-.85-j*.67,z+1.26);
    }
  }
  const train=new T.Group();scene.add(train);
  for(const offset of [-5.3,0,5.3]){
    block(5.12,.44,1.48,iron,{parent:train,x:offset,y:.18});
    block(5.12,.86,1.60,teal,{parent:train,x:offset,y:.81});
    block(5.12,1.1,.07,steel,{parent:train,x:offset,y:1.77,z:-.735});
    block(5.12,.17,1.54,steel,{parent:train,x:offset,y:2.22});
    for(const end of [-2.49,2.49])block(.14,1.10,1.54,steel,{parent:train,x:offset+end,y:1.77});
    block(4.85,.043,.16,milk,{parent:train,x:offset,y:2.11,z:-.41});
    block(5.16,.19,1.68,iron,{parent:train,x:offset,y:2.36});
    block(5.13,.11,.035,paint,{parent:train,x:offset,y:1.11,z:.816});
    for(let i=0;i<5;i++){
      const xx=offset+(i-2)*.96;
      block(.87,.70,.02,i%3===0?glow:milk,{parent:train,x:xx,y:1.76,z:-.68});
      block(.12,.93,.08,steel,{parent:train,x:xx-.436,y:1.71,z:.75});
      block(.035,.83,.045,steel,{parent:train,x:xx+.1,y:1.73,z:.77});
      block(.75,.31,.09,teal,{parent:train,x:xx,y:1.43,z:-.36});
      block(.73,.08,.32,leather,{parent:train,x:xx,y:1.28,z:-.21});
      block(.12,.16,.14,grime,{parent:train,x:xx-.25,y:1.84,z:-.59});
    }
  }
  box(1.91,.47,.1,iron,2.8,2.4,-8.69);
  sign('04   NIGHT LINE',1.82,.34,2.8,2.4,-8.62,'#ffc66b','#252e30');
  pipe([2.8,0,-8.71],[2.8,2.36,-8.71],.041,iron);
  strip(3.85,-7.95,1.48,'#ffb164',45,[3.8,0,-8.3],true);
  strip(-3.95,-7.8,1.45,'#87bcf2',42,[-3.8,0,-8.5]);

  // Deep portal reveals split the service floor into side bays. Columns
  // stop at the edges of the passages, leaving a walkable loop through each.
  for(const [x,z,span] of [[4.9,-2.1,4.85],[-4.1,.25,4.82]]){
    const top=3.12;
    box(span,.27,.35,iron,x,top,z);
    for(const side of [-1,1]){
      const px=x+side*(span/2-.12);
      solid(.24,top,.36,steel,px,top/2,z);
      box(.32,.69,.42,tread,px,.345,z,{tile:.5});
      box(.25,.15,.372,paint,px,1.22,z);
      box(.62,.16,.34,iron,px-side*.24,top-.27,z,{rz:side*.68});
      box(.056,.69,.025,milk,px,2.32,z+.19);
    }
  }
  // Instrument cabinet and glass-fronted meters in the pump bay.
  solid(.94,1.59,.45,teal,7.19,.795,-2.98);
  for(let i=0;i<3;i++){
    const x=6.91+i*.265;
    box(.22,.22,.02,iron,x,1.28,-2.735);
    const dial=new T.Mesh(new T.CircleGeometry(.083,16),milk);
    dial.position.set(x,1.28,-2.716);architecture.add(dial);
    box(.011,.119,.01,iron,x+.016,1.29,-2.70,{rz:-.51+i*.45});
    box(.063,.046,.027,i===1?glow:steel,x,1.02,-2.716);
  }
  for(let n=0;n<8;n++)box(.72,.026,.026,iron,7.19,.28+n*.063,-2.73);
  // Maintenance floor trench covers and a low rail along the service header.
  for(let i=0;i<9;i++)box(.68,.018,.033,iron,3.25,.024,-3.1+i*.13);
  // Lit pipe chase along the east wall, beyond the inspection mirror.
  const fan=new T.Group();fan.position.set(7.81,2.14,-.27);fan.rotation.y=-Math.PI/2;scene.add(fan);
  const impeller=new T.Group();fan.add(impeller);
  const surround=new T.Mesh(new T.TorusGeometry(.44,.058,6,16),iron);fan.add(surround);
  for(let i=0;i<7;i++){
    const blade=new T.Group();blade.rotation.z=i*2*Math.PI/7;impeller.add(blade);
    block(.16,.31,.037,steel,{parent:blade,y:.24,rz:.32,ry:.26});
  }
  for(let i=-3;i<=3;i++)block(.78,.016,.015,iron,{parent:fan,y:i*.1,z:.092});
  // Steel-framed glazing with a night yard beyond the dispatch console.
  box(.09,1.60,3.3,iron,-7.84,1.94,-1.02);
  panel(3.12,1.42,new T.MeshBasicMaterial({map:photoTexture('view-night'),color:'#9fc4d9'}),{parent:architecture,x:-7.78,y:1.94,z:-1.02,ry:Math.PI/2});
  for(const z of [-2.49,-1.5,-.5,.46])box(.065,1.49,.055,steel,-7.73,1.94,z);
  // The station identifier is painted on a ribbed enamel fascia.
  box(5.1,.87,.13,iron,-.03,2.62,-5.80);
  sign('NIGHT DISPATCH',4.80,.58,-.03,2.63,-5.723);
  for(const x of [-2.68,2.62])box(.06,.85,.09,paint,x,2.64,-5.77);
  // Back-wall clock with moving hands and a dispatch board.
  const clock=new T.Mesh(new T.CircleGeometry(.32,24),new T.MeshBasicMaterial({map:photoTexture('clock-face')}));
  clock.position.set(-1.98,1.94,-5.74);architecture.add(clock);
  const staffMirror={x:-4.55,z:-5.78,ry:0};
  mirror(staffMirror.x,staffMirror.z,0,2.45,2.17);
  sign('STAFF  /  LOCKERS',2.45,.23,-4.55,2.55,-5.76);
  mirror(7.69,1.03,-Math.PI/2,1.45,1.96);
  sign('INSPECTION',1.45,.22,7.68,2.34,1.03,'#deebe4','#2b4f53',-Math.PI/2);
  // Lockers and washroom fittings.
  for(let i=0;i<4;i++){
    const x=-7.42+i*.43;
    solid(.415,1.85,.5,steel,x,.925,-5.53);
    box(.365,1.72,.013,teal,x,.94,-5.268);
    box(.028,.14,.033,iron,x+.105,.92,-5.24);
    for(let n=0;n<4;n++)box(.20,.013,.014,iron,x,1.56+n*.043,-5.252);
  }
  table(-6.65,-3.53,1.65,.39,.47);
  // Dispatch console, typing chair and the paper output bench.
  table(-3.68,-1.85,2.65,.92,.75);
  const crt=prop(createCrt({style:'green',screens:{queue:{size:22,lines:[['DISPATCH'],['FREIGHT QUEUE'],[''],['BAY 04   READY'],['LOGGED: {value}']]}}}),-3.72,.75,-2.12);
  const keyboard=prop(createKeyboard(),-3.72,.75,-1.68);
  prop(createMug(),-4.52,.75,-1.74);
  const printer=prop(createDotPrinter({lines:[['FREIGHT MANIFEST','bold'],['RECEIVED'],['BAY 04']]}),-2.72,.75,-1.95);
  solid(.48,.07,.47,leather,-3.72,.415,-1.14);
  box(.46,.45,.055,leather,-3.72,.69,-.94);
  pipe([-3.72,.05,-1.14],[-3.72,.39,-1.14],.055,iron);
  sign('CONTROL',1.7,.28,-4.1,2.81,-2.12);
  box(1.76,.34,.055,iron,-4.1,2.81,-2.16);
  for(const x of [-4.8,-3.4])pipe([x,2.95,-2.16],[x,3.67,-2.16],.012,iron);
  // Segmented pump bodies with flanges, header pipes and a service handwheel.
  const pumpX=4.75,pumpZ=-3.7;
  solid(4.1,.19,2.15,tread,4.99,.095,-4.38);
  for(const x of [3.54,5.10,6.66]){
    const z=-4.63;
    prism(.46,.53,1.36,steel,{parent:architecture,x,y:.93,z,sides:12});
    prism(.33,.46,.24,teal,{parent:architecture,x,y:1.73,z,sides:12});
    for(const y of [.34,.72,1.43])prism(.53,.53,.065,iron,{parent:architecture,x,y,z,sides:12});
    pipe([x,1.85,z],[x,2.81,z],.14,copper);
    pipe([x,.83,z+.35],[x,.83,-3.86],.145,copper);
    for(const y of [.58,.87,1.18])box(.10,.03,.06,paint,x,y,z+.51);
  }
  pipe([3.2,2.84,-4.63],[7.7,2.84,-4.63],.19,copper);
  pipe([pumpX,1.02,-4.5],[pumpX,1.02,pumpZ],.08,steel);
  const wheel=new T.Group();wheel.position.set(pumpX,1.04,pumpZ+.05);scene.add(wheel);
  wheel.add(new T.Mesh(new T.TorusGeometry(.193,.025,6,12),mat('metal-panels','#a94725')));
  for(let i=0;i<3;i++)block(.38,.027,.035,copper,{parent:wheel,rz:i*Math.PI/3});
  const gauge=new T.Group();gauge.position.set(pumpX+.34,1.53,pumpZ-.28);scene.add(gauge);
  pipe([pumpX+.34,1.18,pumpZ-.28],[pumpX+.34,1.51,pumpZ-.28],.035,copper);
  prism(.153,.153,.08,iron,{parent:gauge,rx:Math.PI/2,sides:16});
  const gaugeFace=new T.Mesh(new T.CircleGeometry(.134,20),milk);gaugeFace.position.z=.042;gauge.add(gaugeFace);
  for(let i=0;i<9;i++){
    const angle=(i-4)*.48;
    block(.009,.026,.006,iron,{parent:gauge,x:-Math.sin(angle)*.109,y:Math.cos(angle)*.109,z:.049,rz:angle});
  }
  const needle=new T.Group();needle.position.z=.054;gauge.add(needle);
  block(.012,.102,.008,copper,{parent:needle,y:.043});
  sign('04   /   PUMP GALLERY',3.58,.42,5.25,2.29,-5.77,'#ffcb7e','#573d2c');
  // Shipping shelves, strapped parcels and two hand carts.
  for(const x of [-5.95,-2.88]){
    solid(1.08,.07,.69,steel,x,.55,2.5);
    for(const dx of [-.48,.48])for(const dz of [-.29,.29])box(.047,.56,.047,iron,x+dx,.28,2.5+dz);
  }
  for(let i=0;i<3;i++){
    const z=1.75+i*1.38;
    solid(.72,2.12,.065,steel,-7.49,1.06,z);
    for(const y of [.30,.98,1.66]){
      box(1.12,.055,1.24,steel,-7.04,y,z);
      crate(-7.05,y+.032,z-.13,.70,.35,.48);
    }
  }
  sign('PARCEL INTAKE',2.25,.34,-7.84,2.59,2.98,'#e4cc91','#343c37',Math.PI/2);
  // A tiled service vestibule with bright inspection glass, sink and wall conduits.
  box(3.85,.018,3.5,mat('paving','#b5b3a1'),5.88,.008,3.95,{tile:.68});
  solid(.10,2.76,1.60,teal,3.85,1.38,4.98);
  for(const z of [3.52,4.82]){
    solid(.64,.15,.76,tile,7.40,.87,z);
    box(.48,.018,.50,steel,7.4,.953,z);
    pipe([7.63,.95,z],[7.63,1.14,z],.024,copper);
    pipe([7.63,1.14,z],[7.49,1.14,z],.024,copper);
  }
  strip(-4.55,-4.15,2.3,'#bce9e8',52,[-4.55,1,-5.7],true);
  strip(-3.68,-.4,1.5,'#a7cde9',34,[-3.72,.8,-1.8]);
  strip(4.75,-2.04,2.45,'#ffc28b',67,[4.8,.73,-4.15],true);
  strip(-4.68,2.35,1.7,'#f2cfa1',41,[-5,.8,2.5]);
  strip(6.8,1.77,1.25,'#bcf0db',38,[7.45,.85,1.05]);
  strip(.1,.34,1.38,'#e8d5b5',36,[.1,0,-1.2]);
  scene.add(new T.HemisphereLight('#c4d6d8','#a5927b',.99));
  // Merge building parts by material; animated equipment and reflection planes remain separate.
  architecture.updateMatrixWorld(true);
  const groups=new Map();
  architecture.traverse(n=>{
    if(!n.isMesh)return;
    const g=n.geometry.clone().applyMatrix4(n.matrixWorld);
    const geometry=g.index?g.toNonIndexed():g;
    if(g!==geometry)g.dispose();
    if(!groups.has(n.material))groups.set(n.material,[]);
    groups.get(n.material).push(geometry);n.geometry.dispose();
  });
  for(const [material,geometries] of groups){
    const merged=new T.Mesh(mergeGeometries(geometries),material);
    merged.castShadow=merged.receiveShadow=true;scene.add(merged);
    for(const g of geometries)g.dispose();
  }
  architecture.removeFromParent();
  return {walls,mirrors,crt,printer,keyboard,wheel,needle,impeller,doors,train,staffMirror};
}
