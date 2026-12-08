import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { block, flat, glow, panel, photoMat, prism, coronaSprite } from './look/blocks.js';

/**
 * Desk props of a home office of the 2020s, in the engine's 2000-era look: a widescreen monitor on a
 * stand, a black mid-tower PC (front from a CC0 photo), a metal dome desk lamp (shade from a CC0 photo)
 * and falling snow for a window. Front faces +Z unless stated.
 */
const PI=Math.PI;
const plastic=color=>photoMat('plastic',{color,rough:.55});
// The operator sits on the +Z side of the desk, facing -Z; a fingertip pressing down.
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};

const THEMES={
 // A dark terminal: light grey text on near-black.
 term:{bg:'#14161a',text:'#c8ccd0',bar:'#2a2d33',barText:'#9aa0a8',dim:'#6a7078'},
 // A light mail client or web page: dark text on off-white.
 page:{bg:'#eceae4',text:'#26282c',bar:'#3a4656',barText:'#e8eaee',dim:'#7a7e86'},
};

/**
 * 24-inch 16:9 monitor on a stand. `screens` maps a name to {theme, title, size, lines:[[text, color,
 * background]]}; state `screen` picks one ('off' leaves the panel dark) and `typed` reveals that many
 * characters (typing), a block cursor at the end. `drawScreen(ctx, name, w, h)` replaces the text
 * screens for a story's own artwork. The panel lights the face in front of it.
 */
export function createWideMonitor({screens={},drawScreen=null,pixels=[768,432],glowColor='#b8c8e0'}={}){
 const root=new THREE.Group(),W=.545,H=.322,D=.018,dark=plastic('#1c1d20'),back=plastic('#232428');
 // Foot, neck, the head tilted back a touch.
 block(.24,.012,.18,dark,{parent:root,y:.006,z:-.02});
 const neck=block(.05,.22,.025,back,{parent:root,y:.12,z:-.07});neck.rotation.x=.08;
 const head=new THREE.Group();head.position.set(0,.115+H/2,-.035);head.rotation.x=-.06;root.add(head);
 block(W,H,D,dark,{parent:head});
 block(W*.62,H*.58,.035,back,{parent:head,y:-.01,z:-D/2-.0175});
 const sw=W-.012,sh=H-.022,yOff=.004;
 const text=canvasTexture(pixels[0],pixels[1],(ctx,state,w,h)=>{
  const [name,typed]=String(state).split('|'),sc=screens[name];
  ctx.fillStyle='#08090a';ctx.fillRect(0,0,w,h);
  if(name==='off'||name==='')return;
  if(drawScreen){drawScreen(ctx,name,w,h);return;}
  if(!sc)return;
  const T={...THEMES[sc.theme??'term'],...(sc.colors??{})},size=sc.size??22,lh=size*1.38;
  ctx.fillStyle=T.bg;ctx.fillRect(0,0,w,h);
  let y=10;
  if(sc.title){ctx.fillStyle=T.bar;ctx.fillRect(0,0,w,size*1.6);ctx.fillStyle=T.barText;ctx.font=`bold ${size*.8}px ui-sans-serif, sans-serif`;ctx.textAlign='center';ctx.fillText(sc.title,w/2,size*1.1);ctx.textAlign='left';y=size*1.6+8;}
  ctx.font=`${sc.bold===false?'':'bold '}${size}px ui-monospace, monospace`;ctx.textBaseline='alphabetic';
  // The text block is centred: a vertical frame crops the sides of a widescreen panel.
  if(!sc.title)y=Math.max(10,(h-sc.lines.length*lh)/2-size*.3);
  const x0=Math.max(12,(w-Math.max(...sc.lines.map(([line])=>ctx.measureText(line).width)))/2);
  let left=typed===''||typed===undefined?Infinity:Number(typed),end=x0,endY=y+size;
  for(const [line,c,bgc] of sc.lines){
   if(left<=0)break;
   const shown=line.slice(0,left);left-=line.length+1;
   if(bgc){ctx.fillStyle=bgc;ctx.fillRect(0,y+size*.18,w,lh);}
   ctx.fillStyle=c??T.text;ctx.fillText(shown,x0,y+size);end=x0+ctx.measureText(shown).width;endY=y+size;y+=lh;
  }
  if(typed!==''&&typed!==undefined&&sc.cursor!==false){ctx.fillStyle=T.text;ctx.fillRect(end+2,endY-size*.8,size*.55,size*.92);}
 },{pixel:2});
 text.set('off|');
 const mat=new THREE.MeshBasicMaterial({map:text.texture,color:'#d8dce2',toneMapped:false});
 panel(sw,sh,mat,{parent:head,y:yOff,z:D/2+.001});
 // The lit panel washes the face and hands in front of it.
 const light=new THREE.PointLight(glowColor,0,2.6,1.4);light.position.set(0,0,.3);head.add(light);
 const centre=new THREE.Vector3(0,yOff,D/2);head.updateMatrix();centre.applyMatrix4(head.matrix);
 return {root,screen:text,sockets:{display:centre.toArray(),top:[0,.115+H,-.035]},
  update(state){
   const name=state.screen??'off',typed=state.typed===undefined?'':Math.floor(state.typed);
   text.set(`${name}|${typed}`);
   light.intensity=name==='off'?0:(state.glow??2.4);
  }};
}

/**
 * Black mid-tower PC standing on the floor (front from a CC0 photo, logo painted out). A power button
 * with a lit ring and a drive light; state `busy` (0..1) makes the drive light flicker with disk work,
 * `on` (default 1) lights the ring.
 */
export function createTowerPC({model='black'}={}){
 if(model==='beige')return beigeTower();
 const root=new THREE.Group(),W=.2,H=.44,D=.44,body=photoMat('metal-panels',{color:'#5a5c62',metal:.3,rough:.6}),front=photoMat('tower-front',{rough:.6});
 // A hollow case: when the right side panel comes off (state `open`) the board, the cooler, the memory,
 // the graphics card and the power supply are inside.
 caseShell(root,{W,H,D,open:1,y0:.012,body,front});
 caseParts(root,{W,H,D,open:1,y0:.012,era:'modern'});
 const side=block(.008,H-.01,D-.01,body,{parent:root,x:W/2-.004,y:H/2+.012,tile:.4});
 // A light strip along the inside of the top lights the parts once the panel is off.
 const ledStrip=new THREE.Mesh(new THREE.PlaneGeometry(.012,D*.8),glow(new THREE.MeshBasicMaterial({color:'#9ab8ff',transparent:true})));
 ledStrip.rotation.x=PI/2;ledStrip.position.set(.02,H+.012-.007,0);root.add(ledStrip);
 const led=new THREE.PointLight('#9ab8ff',0,.6,1.2);led.position.set(.06,H*.8,0);root.add(led);
 for(const [x,z] of [[-.08,-.18],[.08,-.18],[-.08,.18],[.08,.18]])block(.03,.012,.05,flat('#18191b'),{parent:root,x,y:.006,z});
 // Power button with a ring of light, and the drive light below it.
 prism(.013,.013,.006,plastic('#141517'),{parent:root,x:.045,y:H-.03,z:D/2+.003,rx:PI/2,sides:10});
 const ringMat=glow(new THREE.MeshBasicMaterial({color:'#5aa0ff',transparent:true,opacity:.85}));
 const ring=new THREE.Mesh(new THREE.RingGeometry(.0135,.0175,12),ringMat);ring.position.set(.045,H-.03+.012,D/2+.0065);root.add(ring);
 const driveMat=glow(new THREE.MeshBasicMaterial({color:'#ff9a3a',transparent:true,opacity:0}));
 const drive=new THREE.Mesh(new THREE.PlaneGeometry(.008,.004),driveMat);drive.position.set(.045,H-.03-.012,D/2+.0065);root.add(drive);
 const halo=coronaSprite('#5aa0ff',.06,{parent:root,x:.045,y:H-.018,z:D/2+.012,opacity:.35});
 return {root,sockets:{top:[0,H+.012,0],front:[0,H/2,D/2],power:[.045,H-.018,D/2+.006],side:[W/2+.01,H*.6,0],sideNear:[W/2+.12,H*.6,.05]},
  update(state,t=0){
   // The panel slides out, is carried round the back corner and stood behind the case, across its back.
   const open=state.open??0,out=Math.min(1,open*2.5),round=THREE.MathUtils.clamp(open*2.5-1,0,1),home=THREE.MathUtils.clamp(open*2.5-1.5,0,1);
   side.position.set(W/2-.004+out*.13-home*(W/2+.126),H/2+.012,-round*(D/2+.05));side.rotation.y=round*PI/2;
   const on=state.on??1;led.intensity=1.6*Math.min(1,open*1.5)*on;ledStrip.material.opacity=on;ringMat.opacity=.85*on;halo.material.opacity=.35*on;
   // Disk work: a stuttering flicker driven by story time.
   const busy=state.busy??0,f=Math.sin(t*37.1)+Math.sin(t*23.3+1.7)+Math.sin(t*61.7+.4);
   driveMat.opacity=busy>0&&f>1.2-busy*1.6?.95:0;
  }};
}

/** The walls of a hollow PC case, W × H × D, standing at y0; the side at x = open·W/2 is left out (it is the
 * removable panel), the front (+Z) carries the front photo. The inside is painted dark metal. */
function caseShell(root,{W,H,D,open,y0,body,front}){
 const inner=photoMat('metal-panels',{color:'#3a3c40',metal:.4,rough:.6}),t=.006,y=y0+H/2;
 block(.006,H,D,[body,body,body,body,body,inner].map((m,i)=>i===(open>0?0:1)?inner:m),{parent:root,x:-open*(W/2-.003),y,tile:.4});
 for(const [yy,top] of [[y0+t/2,false],[y0+H-t/2,true]])block(W,t,D,[body,body,top?body:inner,top?inner:body,body,body],{parent:root,y:yy,tile:.4});
 block(W,H,t*2,[body,body,body,body,front,inner],{parent:root,y,z:D/2-t,tile:.4});
 block(W,H,t,[body,body,body,body,inner,body],{parent:root,y,z:-D/2+t/2,tile:.4});
}
/** What is inside a case: the board on the far wall and what plugs into it, the power supply, cables. */
function caseParts(root,{W,H,D,open,y0,era}){
 const far=-open*(W/2-.009),mat=(color,o={})=>photoMat('metal-panels',{color,metal:.5,rough:.5,...o});
 const board=photoMat('pcb',{color:era==='modern'?'#5e6e58':'#7a9a6a',rough:.7});
 const x=(d)=>far+open*d;   // d metres in from the far wall towards the open side
 block(.004,H*.78,D*.72,board,{parent:root,x:x(.004),y:y0+H*.47,z:-.02,tile:.2});
 if(era==='modern'){
  // Tower cooler with its fan, two memory sticks, the graphics card across the bottom of the board.
  const fins=mat('#b8bec6',{metal:.8,rough:.3});
  for(let i=0;i<9;i++)block(.075,.09,.0035,fins,{parent:root,x:x(.05),y:y0+H*.66,z:-.08+i*.009});
  block(.07,.006,.075,mat('#c8865a',{metal:.8,rough:.3}),{parent:root,x:x(.05),y:y0+H*.66-.05,z:-.044});
  block(.025,.09,.09,plastic('#1a1b1e'),{parent:root,x:x(.05),y:y0+H*.66,z:-.002});
  prism(.04,.04,.008,plastic('#2a2c30'),{parent:root,x:x(.064),y:y0+H*.66,z:-.002,rz:PI/2,sides:14});
  for(const dz of [.07,.082])block(.03,.11,.006,plastic('#1e2a22'),{parent:root,x:x(.019),y:y0+H*.66,z:dz});
  block(.04,.035,.27,plastic('#202226'),{parent:root,x:x(.026),y:y0+H*.36,z:.03});
  block(.042,.012,.27,mat('#8a9098',{metal:.7}),{parent:root,x:x(.027),y:y0+H*.36-.023,z:.03});
  for(const dz of [-.05,.07])prism(.017,.017,.006,plastic('#2a2c30'),{parent:root,x:x(.047),y:y0+H*.36,z:dz,rz:PI/2,sides:12});
  // Power supply at the bottom back, its cables up to the board.
  block(W-.03,.08,.15,mat('#2a2b2e'),{parent:root,y:y0+.046,z:-D/2+.085});
  for(const [dx,c] of [[.0,'#16171a'],[.012,'#16171a'],[.024,'#d8a020']])block(.008,.16,.008,plastic(c),{parent:root,x:x(.035+dx),y:y0+.16,z:.11});
 }else{
  // A sound card and a modem in the slots, the drive cage at the front top with its grey ribbon cable,
  // the power supply at the back top.
  for(const [dz,c] of [[-.02,'#2e5a3a'],[.03,'#3a5a2e']])block(.07,.07,.004,photoMat('pcb',{color:c}),{parent:root,x:x(.04),y:y0+H*.28,z:dz});
  block(W-.03,.09,.11,mat('#b8b2a2',{metal:.3,rough:.6}),{parent:root,y:y0+H-.06,z:D/2-.07});
  block(W-.03,.1,.13,mat('#a8a8a4',{metal:.5}),{parent:root,y:y0+H-.06,z:-D/2+.075});
  block(.002,.03,.18,photoMat('plastic',{color:'#c8c8c4',rough:.8}),{parent:root,x:x(.03),y:y0+H*.62,z:.06,rx:.5});
  block(.02,.06,.06,photoMat('plastic',{color:'#e8e4d8'}),{parent:root,x:x(.015),y:y0+H*.62,z:-.06});
  for(const dz of [-.12,-.11])block(.006,.1,.006,plastic(dz<-.115?'#c82020':'#18181a'),{parent:root,x:x(.03),y:y0+H*.5,z:dz});
 }
}

/** Beige mini-tower of the 1990s (front from a public-domain photo, logo painted out), with a green power light and an amber drive light. */
function beigeTower(){
 const root=new THREE.Group(),W=.19,H=.38,D=.42,shell=photoMat('plastic',{color:'#d8d2c0',rough:.6}),front=photoMat('beige-tower-front',{rough:.6});
 // A hollow case; the left side panel lifts off (state `open`): the green board, cards, the drive cage
 // with its ribbon cable and the power supply are inside.
 caseShell(root,{W,H,D,open:-1,y0:.01,body:shell,front});
 caseParts(root,{W,H,D,open:-1,y0:.01,era:'nineties'});
 const side=block(.008,H-.01,D-.01,shell,{parent:root,x:-W/2+.004,y:H/2+.01,tile:.3});
 for(const [x,z] of [[-.08,-.18],[.08,-.18],[-.08,.18],[.08,.18]])block(.03,.01,.04,flat('#3a3832'),{parent:root,x,y:.005,z});
 const power=glow(new THREE.MeshBasicMaterial({color:'#60ff70',transparent:true,opacity:.9}));
 const p=new THREE.Mesh(new THREE.PlaneGeometry(.006,.004),power);p.position.set(-.03,H*.43,D/2+.002);root.add(p);
 const driveMat=glow(new THREE.MeshBasicMaterial({color:'#ffb040',transparent:true,opacity:0}));
 const d=new THREE.Mesh(new THREE.PlaneGeometry(.006,.004),driveMat);d.position.set(-.012,H*.43,D/2+.002);root.add(d);
 return {root,sockets:{top:[0,H+.01,0],front:[0,H/2,D/2],side:[-W/2-.01,H*.6,0],sideNear:[-W/2-.12,H*.6,.05],socket:[W/2-.045,H*.62+.04,-.06]},ports:{keyboard:{p:[.03,.10,-D/2],dir:[0,0,-1],size:[.008,.008]},mouse:{p:[-.03,.075,-D/2],dir:[0,0,-1],size:[.008,.008]}},
  update(state,t=0){const open=state.open??0;side.position.set(-W/2+.004-open*.25,H/2+.01-open*.17,open*.08);side.rotation.z=open*1.2;
   const busy=state.busy??0,f=Math.sin(t*37.1)+Math.sin(t*23.3+1.7)+Math.sin(t*61.7+.4);driveMat.opacity=busy>0&&f>1.2-busy*1.6?.95:0;}};
}

/**
 * Metal dome desk lamp on a round foot with a jointed arm (shade from a CC0 photo). State `on` (0..1)
 * lights the bulb, the glow under the shade and a spot on the desk. Socket `switch` is the push button
 * on the foot (pressed with a fingertip); the shade points towards +Z.
 */
export function createDeskLamp({color='#c8c8cc'}={}){
 const root=new THREE.Group(),metal=photoMat('lamp-shade',{color,metal:.5,rough:.4}),foot=photoMat('metal-panels',{color:'#4a4c50',metal:.5,rough:.45});
 prism(.075,.08,.022,foot,{parent:root,y:.011,sides:12});
 prism(.012,.012,.012,plastic('#202124'),{parent:root,x:.045,y:.028,sides:8});
 // Arm: up from the foot, then forward and down to the shade.
 const arm1=prism(.007,.007,.36,metal,{parent:root,y:.2,z:-.02,sides:6});arm1.rotation.x=-.12;
 const elbow=new THREE.Vector3(0,.375,-.042);
 const arm2=prism(.006,.006,.3,metal,{parent:root,x:0,y:elbow.y+.04,z:elbow.z+.14,sides:6});arm2.rotation.x=1.25;
 const shade=new THREE.Group();shade.position.set(0,.43,.27);shade.rotation.x=.55;root.add(shade);
 prism(.025,.085,.13,metal,{parent:shade,y:-.065,sides:10,open:true,tile:.15});
 prism(.025,.025,.04,metal,{parent:shade,y:.015,sides:10});
 // Inside of the shade, the bulb, its glow and the light it throws.
 const inner=new THREE.Mesh(new THREE.CylinderGeometry(.024,.084,.128,10,1,true),new THREE.MeshBasicMaterial({color:'#2a2622',side:THREE.BackSide}));inner.position.y=-.065;shade.add(inner);
 const bulbMat=new THREE.MeshBasicMaterial({color:'#5a5248',toneMapped:false});
 const bulb=new THREE.Mesh(new THREE.IcosahedronGeometry(.03,0),bulbMat);bulb.position.y=-.06;shade.add(bulb);
 const halo=coronaSprite('#ffd9a0',.22,{parent:shade,y:-.11,opacity:0});
 const spot=new THREE.SpotLight('#ffd6a0',0,2.2,.75,.55,1.4);spot.position.set(0,-.05,0);spot.castShadow=true;spot.shadow.mapSize.set(512,512);
 const aim=new THREE.Object3D();aim.position.set(0,-1,0);shade.add(spot,aim);spot.target=aim;
 return {root,fingertipSockets:['switch'],sockets:{switch:[.045,.036,0],top:[0,.48,.2]},
  palmOrientations:{switch:basis([0,0,-1],[0,-1,0])},gripCurl:{switch:[.1,.2]},
  update(state){
   const on=state.on??1;
   bulbMat.color.set(on>.5?'#fff2d0':'#5a5248');halo.material.opacity=.55*on;spot.intensity=3.2*on;
  }};
}

/**
 * Snow falling through a box `width` × `height` × `depth` (centred on the prop's origin, bottom at y = 0),
 * small square flakes drifting as they fall, driven by story time. For a window: put it between the glass
 * and the view.
 */
export function createSnowfall({width=2,height=2,depth=.6,count=500,speed=.55,size=.012,seed=3,color='#f4f2f0'}={}){
 const root=new THREE.Group(),r=rng(seed),base=new Float32Array(count*4),pos=new Float32Array(count*3);
 for(let i=0;i<count;i++){base[i*4]=(r()-.5)*width;base[i*4+1]=r()*height;base[i*4+2]=(r()-.5)*depth;base[i*4+3]=r()*PI*2;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const mat=new THREE.PointsMaterial({color,size,sizeAttenuation:true,transparent:true,opacity:.85,depthWrite:false,toneMapped:false});
 const points=new THREE.Points(g,mat);points.frustumCulled=false;root.add(points);
 return {root,flakeRadius:size/2,sockets:{center:[0,height/2,0]},
  update(state,t=0){
   const s=(state.speed??1)*speed;mat.opacity=.85*(state.on??1);
   for(let i=0;i<count;i++){
    const ph=base[i*4+3],fall=(base[i*4+1]-t*s*(.7+.3*Math.sin(ph*3)))%height;
    pos[i*3]=base[i*4]+Math.sin(t*.8+ph)*.05;pos[i*3+1]=fall<0?fall+height:fall;pos[i*3+2]=base[i*4+2];
   }
   g.attributes.position.needsUpdate=true;
  }};
}

/**
 * Home Wi-Fi router lying on a shelf: a white box, two antennas, a row of status lights that blink with
 * story time. State `on` (0..1). Socket `button` (pressed with a fingertip) is the power button on top.
 */
export function createRouter(){
 const root=new THREE.Group(),shell=plastic('#e8e6e0'),W=.22,H=.035,D=.15;
 block(W,H,D,shell,{parent:root,y:H/2});
 for(const x of [-.08,.08]){const a=block(.012,.16,.008,plastic('#2a2a2c'),{parent:root,x,y:H+.08,z:-D/2+.01});a.rotation.x=-.12;}
 const leds=[];
 for(let i=0;i<5;i++){const m=glow(new THREE.MeshBasicMaterial({color:i===0?'#60ff80':'#80c0ff',transparent:true,opacity:.9}));
  const l=new THREE.Mesh(new THREE.PlaneGeometry(.006,.004),m);l.position.set(-.05+i*.022,H*.55,D/2+.001);root.add(l);leds.push(m);}
 prism(.008,.008,.004,plastic('#c8c4bc'),{parent:root,x:.08,y:H+.002,z:.03,sides:8});
 return {root,fingertipSockets:['button'],sockets:{button:[.08,H+.004,.03],top:[0,H,0]},
  palmOrientations:{button:basis([0,0,-1],[0,-1,0])},gripCurl:{button:[.1,.2]},
  update(state,t=0){const on=state.on??1;leds.forEach((m,i)=>{const blink=i===0?1:(Math.sin(t*(9+i*3.1)+i)>-.2?1:.15);m.opacity=.9*on*blink;});}};
}

/** A ring of keys on a split ring, lying flat: three keys (steel and brass). Held at `grip`. */
export function createKeyring(){
 const root=new THREE.Group(),steel=photoMat('metal-panels',{color:'#c8ccd0',metal:.9,rough:.3}),brass=photoMat('metal-panels',{color:'#c8a858',metal:.9,rough:.35});
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.016,.0018,6,14),steel);ring.rotation.x=PI/2;ring.position.y=.003;ring.castShadow=true;root.add(ring);
 [[.0,steel],[.9,brass],[-.8,steel]].forEach(([a,m],i)=>{
  const g=new THREE.Group();g.position.set(Math.sin(a)*.016,.002+i*.001,Math.cos(a)*.016);g.rotation.y=a;root.add(g);
  block(.022,.003,.022,m,{parent:g,z:.012});block(.008,.002,.045,m,{parent:g,z:.045});
  for(let k=0;k<3;k++)block(.004,.002,.005,m,{parent:g,x:.006,z:.035+k*.009});
 });
 return {root,sockets:{grip:[0,.004,.02],push:[0,.006,.02],center:[0,.002,0]},surfaceTouch:'push',fingertipSockets:['push'],palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.6,.7]}};
}

/** A light that pulses: an additive glow and a point light, `color`, `size`; state `on` (0..1), `rate` (pulses per second). */
export function createPulseLight({color='#ff3020',size=1.2,power=4,distance=4}={}){
 const root=new THREE.Group(),halo=coronaSprite(color,size,{parent:root,opacity:0}),light=new THREE.PointLight(color,0,distance,1.3);root.add(light);
 return {root,sourceRadius:size/2,sockets:{center:[0,0,0]},update(state,t=0){const on=state.on??0,p=.55+.45*Math.sin(t*PI*2*(state.rate??.8));halo.material.opacity=.8*on*p;light.intensity=power*on*p;}};
}
