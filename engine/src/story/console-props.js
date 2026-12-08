import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, flat, glow, panel, photoMat, prism, coronaTexture } from './look/blocks.js';
import { interior } from './physical.js';

/**
 * Props for a living room of the mid-2000s with a game console, in the engine's 2000-era look:
 * the Xbox 360 lying flat with its ring of light (from Evan-Amos's public-domain photo), its wireless
 * controller, a bath towel that hangs, folds and wraps, and a white corrugated shipping box with four
 * top flaps. Front faces +Z unless stated.
 */
const PI=Math.PI;
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};
const hash=(a,b=0)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s);};

/**
 * Extrude a top-view outline (points [x, z], counter-clockwise seen from above) up to `height`, and sort
 * its triangles into material groups with UVs: `classify(normal, centre)` returns a group index and
 * `uv(point, normal, group)` the texture coordinate of a corner.
 */
function extrudeOutline(points,height,classify,uv){
 const shape=new THREE.Shape(points.map(([x,z])=>new THREE.Vector2(x,-z)));
 const g=new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:false,curveSegments:1});g.rotateX(-PI/2);
 const src=g.toNonIndexed().attributes.position,groups=[];
 const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),n=new THREE.Vector3(),m=new THREE.Vector3();
 for(let i=0;i<src.count;i+=3){
  a.fromBufferAttribute(src,i);b.fromBufferAttribute(src,i+1);c.fromBufferAttribute(src,i+2);
  n.crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize();m.copy(a).add(b).add(c).multiplyScalar(1/3);
  const k=classify(n,m);(groups[k]??=[]).push([a.clone(),b.clone(),c.clone(),n.clone()]);
 }
 const pos=[],uvs=[],out=new THREE.BufferGeometry();let start=0;
 groups.forEach((tris,k)=>{if(!tris)return;
  for(const [p,q,r,nn] of tris)for(const v of [p,q,r]){pos.push(v.x,v.y,v.z);uvs.push(...uv(v,nn,k));}
  out.addGroup(start,tris.length*3,k);start+=tris.length*3;});
 out.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));out.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 out.computeVertexNormals();g.dispose();return out;
}

/**
 * Xbox 360 (2005) lying flat, 31 × 8.3 × 26 cm. The concave front, the top and the grille at the right end
 * are cut from Evan-Amos's public-domain photo (`xbox-front`, `xbox-top`, `xbox-grille`); the hard drive
 * sits on the left end. The ring of light round the power button is four quadrants of additive light:
 * state `ring` 'off', 'green' (all four, as at power-on), 'one' (the top-left quadrant, player one) or
 * 'red' (three quadrants blinking red, the bottom-left dark: the general hardware failure); `on` lights
 * the power symbol in the middle. A small light spills the ring's colour onto whatever is round it.
 * Sockets: `power` (pressed with a fingertip), `powerNear` (where the finger lines up), `ring`, `top`,
 * `base` (the middle of the underside, for a towel draped over it), `gripL`, `gripR` (the ends, for a
 * two-handed lift), `center`.
 */
export const XBOX={W:.309,H:.083,D:.258};
export function createXbox360(){
 const root=new THREE.Group(),{W,H,D}=XBOX,R=.024,BOW=.008,F=W/2-R;
 const white=photoMat('plastic',{color:'#eeeeea',rough:.55}),front=photoMat('xbox-front',{rough:.5}),top=photoMat('xbox-top',{rough:.5});
 const frontZ=x=>Math.abs(x)>=F?D/2:D/2-BOW*(1-(x/F)**2);
 // Top view: square back, rounded front corners, the front bowing in.
 const pts=[[-W/2,-D/2],[W/2,-D/2],[W/2,D/2-R]];
 for(let i=1;i<=4;i++){const a=i/4*PI/2;pts.push([F+R*Math.cos(a),D/2-R+R*Math.sin(a)]);}
 for(let i=1;i<12;i++){const x=F-2*F*i/12;pts.push([x,frontZ(x)]);}
 for(let i=0;i<=4;i++){const a=PI/2+i/4*PI/2;pts.push([-F+R*Math.cos(a),D/2-R+R*Math.sin(a)]);}
 // Groups: 0 top, 1 front (the photo runs round the rounded corners), 2 the rest in plain plastic.
 const body=extrudeOutline(pts,H,(n,c)=>n.y>.9?0:(n.y<-.9?2:(c.z>D/2-R-.002?1:2)),(v,n,k)=>k===0?[(v.x+W/2)/W,(D/2-v.z)/D]:k===1?[(v.x+W/2)/W,v.y/H]:[(v.x+v.z)*4,v.y*4]);
 const shell=new THREE.Mesh(body,[top,front,white]);shell.castShadow=true;shell.receiveShadow=true;root.add(shell);
 // Right end: the grey perforated grille in a white frame. Left end: the hard drive, grille and silver shell.
 const grille=photoMat('xbox-grille',{rough:.7});
 panel(D-R-.03,H-.016,grille,{parent:root,x:W/2+.0005,y:H/2,z:-R/2+.004,ry:PI/2});
 const drive=new THREE.Group();drive.position.set(-W/2,0,-.018);root.add(drive);
 block(.016,H-.01,D-R-.05,photoMat('metal-panels',{color:'#b8bcc0',metal:.4,rough:.45}),{parent:drive,x:-.008,y:H/2,tile:.08});
 panel(D-R-.09,H-.03,photoMat('xbox-grille',{color:'#c8ccd0',rough:.6}),{parent:drive,x:-.0161,y:H/2,ry:-PI/2});
 // Four feet under it.
 for(const x of [-W/2+.04,W/2-.04])for(const z of [-D/2+.04,D/2-.05])prism(.008,.008,.003,flat('#3a3c40'),{parent:root,x,y:-.0015,z,sides:8});
 // The ring of light: four quadrants with small gaps, the power symbol inside, a halo and a spill light.
 const ring={x:-W/2+.699*W,y:H*(1-.5625)};ring.z=frontZ(ring.x)+.0012;
 const ringGroup=new THREE.Group();ringGroup.position.set(ring.x,ring.y,ring.z);root.add(ringGroup);
 const quads=[0,1,2,3].map(k=>{
  // k: 0 top-right, 1 top-left, 2 bottom-left, 3 bottom-right (counter-clockwise from +X).
  const m=glow(new THREE.MeshBasicMaterial({color:'#000000',side:THREE.DoubleSide}));
  const q=new THREE.Mesh(new THREE.RingGeometry(.0114,.0136,6,1,k*PI/2+.09,PI/2-.18),m);ringGroup.add(q);return m;});
 const symbol=glow(new THREE.MeshBasicMaterial({color:'#000000',side:THREE.DoubleSide}));
 ringGroup.add(new THREE.Mesh(new THREE.RingGeometry(.0024,.0031,10,1,PI/2+.5,2*PI-1.0),symbol));
 const bar=new THREE.Mesh(new THREE.PlaneGeometry(.0007,.0028),symbol);bar.position.y=.0021;ringGroup.add(bar);
 const halo=new THREE.Sprite(glow(new THREE.SpriteMaterial({map:coronaTexture(),color:'#000000'})));halo.scale.setScalar(.075);halo.position.z=.002;ringGroup.add(halo);
 const spill=new THREE.PointLight('#000000',0,.9,1.6);spill.position.set(0,0,.05);ringGroup.add(spill);
 const GREEN=new THREE.Color('#5cff4a'),RED=new THREE.Color('#ff2a1a'),OFF=new THREE.Color('#000000'),tmp=new THREE.Color();
 const p=(x,y,z)=>[x,y,z];
 return {root,fingertipSockets:['power'],
  sockets:{power:p(ring.x,ring.y,ring.z+.004),powerNear:p(ring.x,ring.y+.03,ring.z+.07),ring:p(ring.x,ring.y,ring.z),top:p(0,H,0),base:p(0,0,0),center:p(0,H/2,0),
   gripL:p(-W/2-.012,H*.45,.02),gripR:p(W/2+.012,H*.45,.02)},
  palmOrientations:{gripR:basis([0,-.35,1],[-1,0,0]),gripL:basis([0,-.35,1],[1,0,0]),power:basis([0,.2,-1],[0,-1,0])},gripCurl:{gripR:[.5,.7],gripL:[.5,.7],power:[.2,.35]},
  update(state,t=0){
   const mode=state.ring??'off',on=state.on??(mode==='off'?0:1),blink=(t*1.6)%1<.55?1:.12;
   let lit=0;
   quads.forEach((m,k)=>{
    let c=OFF;
    if(mode==='green')c=GREEN;else if(mode==='one'&&k===1)c=GREEN;else if(mode==='red'&&k!==2)c=RED;
    const level=mode==='red'?blink:1;m.color.copy(c).multiplyScalar(level);if(c!==OFF)lit=Math.max(lit,level);
   });
   symbol.color.copy(GREEN).multiplyScalar(on*.9);
   const base=mode==='red'?RED:GREEN;
   halo.material.color.copy(tmp.copy(base).multiplyScalar(.55*lit+.15*on));
   spill.color.copy(base);spill.intensity=(.35*lit+.05*on)*(state.spill??1);
  }};
}

/**
 * Xbox 360 wireless controller, white, 15.5 cm across: the outline is traced from Evan-Amos's public-domain
 * photo seen from above and extruded 3 cm; the top is that photo (`gamepad-top`), the sides grey plastic,
 * the two thumbsticks stand up as geometry. The handles point towards +Z, the player. `gripL`, `gripR`
 * hold the handles from below, palms up and in, fingers forward; `center` is in the middle of the top.
 */
const PAD_OUTLINE=[[.987,.438],[.988,.479],[.987,.521],[.984,.563],[.983,.607],[.979,.652],[.972,.699],[.964,.748],[.954,.801],[.941,.856],[.917,.906],[.887,.952],[.843,.978],[.771,.94],[.646,.707],[.612,.668],[.59,.651],[.573,.647],[.556,.64],[.54,.635],[.525,.626],[.511,.619],[.497,.614],[.482,.609],[.467,.605],[.45,.602],[.434,.596],[.418,.588],[.403,.577],[.386,.567],[.356,.563],[.092,.673],[.02,.65],[.005,.599],[.01,.543],[.025,.489],[.04,.438],[.06,.391],[.081,.348],[.103,.307],[.123,.267],[.145,.231],[.168,.196],[.191,.161],[.216,.129],[.242,.098],[.27,.068],[.298,.039],[.329,.013],[.372,.01],[.412,.01],[.452,.019],[.494,.061],[.529,.103],[.556,.121],[.581,.128],[.604,.14],[.627,.15],[.65,.158],[.675,.162],[.698,.171],[.724,.178],[.753,.184],[.799,.175],[.855,.166],[.898,.178],[.936,.2],[.965,.232],[.983,.27],[.988,.313],[.987,.356],[.988,.397]];
export function createGamepad(){
 const root=new THREE.Group(),PW=.155,PD=.1415,T=.03,TURN=.28;
 const top=photoMat('gamepad-top',{rough:.5}),grey=photoMat('plastic',{color:'#9a9ea2',rough:.6});
 // The photo shows it turned about 16° (its right handle nearer the camera); the body is turned back so
 // the handles are level.
 const pts=PAD_OUTLINE.map(([u,v])=>[(u-.5)*PW,(v-.5)*PD]).reverse();
 const g=extrudeOutline(pts,T,n=>n.y>.9?0:1,(v,n,k)=>k===0?[v.x/PW+.5,.5-v.z/PD]:[(v.x+v.z)*8,v.y*8]);
 const body=new THREE.Group();body.rotation.y=TURN;body.position.set(-.006,0,-.012);root.add(body);
 const shell=new THREE.Mesh(g,[top,grey]);shell.castShadow=true;shell.receiveShadow=true;body.add(shell);
 // Thumbsticks over their printed places, as short grey posts.
 const stick=photoMat('plastic',{color:'#6a6e72',rough:.7});
 for(const [u,v] of [[.33,.16],[.67,.43]])prism(.011,.012,.012,stick,{parent:body,x:(u-.5)*PW,y:T+.006,z:(v-.5)*PD,sides:8});
 // Shoulder buttons along the back edge.
 for(const s of [-1,1])block(.034,.012,.014,grey,{parent:body,x:s*.05,y:T-.004,z:-PD/2+.022,ry:-s*.15});
 const local=(x,z)=>{const c=Math.cos(TURN),s=Math.sin(TURN);return [x*c+z*s-.006,-x*s+z*c-.012];};
 const [lx,lz]=local(-.068,.024),[rx,rz]=local(.054,.064);
 return {root,sockets:{gripL:[lx+.008,-.012,lz-.012],gripR:[rx-.008,-.012,rz-.012],center:[0,T,0],top:[0,T,0]},
  // Palms up and in under the handles, fingers forward along them, curled round the underside.
  palmOrientations:{gripL:basis([0,.25,-1],[.55,.84,0]),gripR:basis([0,.25,-1],[-.55,.84,0])},gripCurl:{gripL:[.9,1.1],gripR:[.9,1.1]},
  elbowHints:{gripL:[-.6,-.4,.4],gripR:[.6,-.4,.4]}};
}

/**
 * A bath towel (terry cloth photo texture, `color`), `width` × `length` metres, as a grid of facets whose
 * shape follows its state. `hang` 0..1: folded over a rail through the origin along X, both halves
 * hanging down. `fold` 0..1: folded into a bundle (thirds across, quarters along) lying on the origin.
 * `drape` 0..1: thrown over a box `over` [w, h, d] standing on the origin, hanging down its sides; the
 * cloth that reaches the floor bunches round the base, and `tuck` 0..1 pushes it in tight. `layer` lifts
 * a second or third towel over the first; `lift` raises the towel as it is (held spread over a box before
 * it falls). A flat towel lies on the origin. Wrinkles are fixed per towel
 * (`seed`). Sockets: `center` (the origin), `gripL`, `gripR` (the ends of the bundle), `top`.
 */
export function createTowel({width=.68,length=1.3,color='#c8d4e0',over=[.31,.085,.26],layer=0,seed=1}={}){
 const root=new THREE.Group(),NX=12,NZ=24;
 const g=new THREE.PlaneGeometry(width,length,NX,NZ);g.rotateX(-PI/2);
 const pos=g.attributes.position,n=pos.count,base=Float32Array.from(pos.array);
 const cloth=photoMat('cloth',{color,rough:1,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(g,cloth);mesh.castShadow=true;mesh.receiveShadow=true;root.add(mesh);
 const TH=.007,[bw,bh,bd]=over,pad=.004+layer*.011;
 const ux=i=>base[i*3]/width+.5,uz=i=>base[i*3+2]/length+.5;
 // Folds are a smooth field over the cloth (a few long waves), not noise per vertex, so the towel reads
 // as heavy terry cloth rather than crumpled paper.
 const o=seed*1.7,wave=(u,v,k)=>Math.sin(u*(5.1+k)+v*(2.3-k*.4)+o*(k+1))*.6+Math.sin(u*(1.9+k*.7)-v*(6.7+k)+o*2.3)*.4;
 const noise=Array.from({length:n},(_,i)=>[wave(ux(i),uz(i),0)*.5,wave(ux(i),uz(i),1)*.5,wave(ux(i),uz(i),2)*.5]);
 const accordion=(s,panels,size)=>{const k=Math.min(panels-1,Math.floor(s*panels)),f=s*panels-k;return {k,x:((k%2?1-f:f)-.5)*size/panels};};
 const out=new THREE.Vector3(),a=new THREE.Vector3();
 function hangAt(i,v){ // over a rail of radius 1.2 cm along X
  const x=base[i*3],d=(uz(i)-.5)*length,r=.012,arc=PI*r/2;
  if(Math.abs(d)<arc){const ang=d/r;return v.set(x,r*Math.cos(ang)-r,r*Math.sin(ang));}
  return v.set(x,-r-(Math.abs(d)-arc),Math.sign(d)*(r+.002+Math.abs(noise[i][2])*.006));
 }
 function foldAt(i,v){
  const X=accordion(ux(i),3,width),Z=accordion(uz(i),4,length);
  const layerIndex=Z.k*3+(Z.k%2?2-X.k:X.k);
  return v.set(X.x,TH*(layerIndex+.5),Z.x);
 }
 function drapeAt(i,v,tuck){
  const x=base[i*3],z=base[i*3+2],W2=bw/2+pad,D2=bd/2+pad,Hh=bh+pad;
  const ex=Math.max(0,Math.abs(x)-W2),ez=Math.max(0,Math.abs(z)-D2),e=Math.max(ex,ez);
  // Down the side first, then out along the floor. `tuck` pushes the floor part back in against the
  // sides, where it piles up in rolls and folds as high as the top edge: a thick bundle round the box.
  const f=Math.max(0,e-Hh),roll=.5+.5*Math.sin(f*16+noise[i][0]*3);
  const floor=f*(1-tuck)+tuck*(.015+.035*roll*Math.min(1,f*6));
  const push=(s,ext,half)=>ext<=0?s:Math.sign(s)*(half+(ext>=e-1e-6?floor:floor*ext/Math.max(e,1e-6)));
  const flatY=e<=0?Hh:Math.max(.004,Hh-Math.min(e,Hh));
  const y=f>0?flatY+tuck*Math.min(1,f*5)*Hh*(.2+.85*roll):flatY;
  v.set(push(x,ex,W2),y,push(z,ez,D2));
  // Folds: bigger where the cloth bunches (the floor part, the corners).
  const k=.004+(e>0?.01:0)+(ex>0&&ez>0?.014:0)+Math.min(.018,f*.06);
  return v.add(a.set(noise[i][0]*k,(noise[i][1]+.5)*k*.9,noise[i][2]*k));
 }
 let last='';
 // Built folded: the bundle is its physical shape for grips and contacts; the story sets the state.
 const towel={root,sockets:{center:[0,0,0],top:[0,.05,0],gripL:[-width/6-.01,TH*6,0],gripR:[width/6+.01,TH*6,0]},
  palmOrientations:{gripL:basis([0,0,-1],[1,0,0]),gripR:basis([0,0,-1],[-1,0,0])},gripCurl:{gripL:[.7,.9],gripR:[.7,.9]},
  update(state){
   const hang=state.hang??0,fold=state.fold??0,drape=state.drape??0,tuck=state.tuck??0,lift=state.lift??0;
   const key=[hang,fold,drape,tuck,lift].map(v=>v.toFixed(3)).join('|');if(key===last)return;last=key;
   for(let i=0;i<n;i++){
    out.set(base[i*3],.002+Math.abs(noise[i][1])*.004,base[i*3+2]);
    if(hang>0)out.lerp(hangAt(i,a.clone()),hang);
    if(fold>0)out.lerp(foldAt(i,a.clone()),fold);
    // Lifted, it is held spread by its edges and sags in the middle.
    if(lift>0){const r=Math.hypot(base[i*3]/width*2,base[i*3+2]/length*2);out.y+=lift-Math.min(lift*.85,.16*(1-r*r*.6)+.03*noise[i][0]);}
    if(drape>0)out.lerp(drapeAt(i,a.clone(),tuck),drape);
    pos.setXYZ(i,out.x,out.y,out.z);
   }
   pos.needsUpdate=true;g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  }};
 towel.update({fold:1});
 return towel;
}

/**
 * A white corrugated shipping box `w` × `h` × `d` (cardboard photo texture), with four top flaps on
 * hinges, foam end caps inside and a printed return label on the long flap. State `open` 0..1: at 1 all
 * flaps stand open outwards; closing, the short flaps fold in first (1 → .5), then the long ones; `tape`
 * 0..1 runs a strip of tape along the seam. `label` lines are the label's text. Front +Z.
 * Sockets: `inside` (the floor of the box), `gripL`, `gripR` (the ends), `top`, `center`.
 */
export function createShippingBox({w=.5,h=.2,d=.42,color='#ecebe4',label=['RETURN SERVICE','REPAIR CENTER','McALLEN TX 78503']}={}){
 const root=new THREE.Group(),T=.005,card=photoMat('cardboard',{color,rough:.95}),inner=photoMat('cardboard',{color:'#d8d4c8',rough:.95});
 block(w,T,d,inner,{parent:root,y:T/2,tile:.4});
 for(const s of [-1,1]){
  block(T,h,d,card,{parent:root,x:s*(w-T)/2,y:h/2,tile:.4});
  block(w-2*T,h,T,card,{parent:root,y:h/2,z:s*(d-T)/2,tile:.4});
 }
 // Grey foam end caps with a cut-out for the console.
 const foam=photoMat('cloth',{color:'#7a7e84',rough:1});
 for(const s of [-1,1]){block(.06,h*.7,d-2*T,foam,{parent:root,x:s*(w/2-T-.03),y:T+h*.35,tile:.2});}
 const tex=canvasTexture(256,128,(ctx,_,W2,H2)=>{
  ctx.fillStyle='#f6f5ef';ctx.fillRect(0,0,W2,H2);ctx.fillStyle='#1a1a1a';ctx.font='bold 22px ui-monospace, monospace';
  label.forEach((line,i)=>ctx.fillText(line,12,30+i*26));
  for(let x=12;x<240;x+=3)if(hash(x,7)>.45)ctx.fillRect(x,104,hash(x,3)>.5?2:1,18);
 },{pixel:2});tex.set(1);
 const flaps=[];
 // Long flaps hinge on the front and back edges, short flaps on the ends; each folds in to cover half.
 for(const [axis,s,len,span] of [['x',-1,d/2,w],['x',1,d/2,w],['z',-1,w/2,d],['z',1,w/2,d]]){
  const hinge=new THREE.Group();root.add(hinge);
  if(axis==='x')hinge.position.set(0,h,s*d/2);else hinge.position.set(s*w/2,h,0);
  const leaf=axis==='x'?block(span-.004,T,len-.002,card,{parent:hinge,y:T/2,z:-s*(len/2),tile:.4}):block(len-.002,T,span-.004,inner,{parent:hinge,x:-s*(len/2),y:T/2-T,tile:.4});
  if(axis==='x'&&s>0){const lp=panel(.16,.08,new THREE.MeshStandardMaterial({map:tex.texture,roughness:.9}),{parent:leaf,y:T/2+.0006,x:.08,rx:-PI/2});lp.rotation.z=0;}
  flaps.push({hinge,axis,s,long:axis==='x'});
 }
 const tape=block(1,.0015,.05,photoMat('plastic',{color:'#c8b890',rough:.4,transparent:true,opacity:.85}),{parent:root,y:h+T+.002});
 return {root,interior:interior([-w/2+T,T,-d/2+T],[w/2-T,h,d/2-T],[0,1,0]),
  sockets:{inside:[0,T,0],gripL:[-w/2-.012,h*.6,0],gripR:[w/2+.012,h*.6,0],top:[0,h+T,0],center:[0,h/2,0]},
  palmOrientations:{gripR:basis([0,1,0],[-1,0,0]),gripL:basis([0,1,0],[1,0,0])},gripCurl:{gripR:[.4,.6],gripL:[.4,.6]},
  update(state){
   const open=state.open??1,shortK=Math.min(1,Math.max(0,(open-.5)*2)),longK=Math.min(1,open*2);
   for(const f of flaps){
    const k=f.long?longK:shortK,ang=k*(PI*.62);
    if(f.axis==='x')f.hinge.rotation.x=f.s*ang;else f.hinge.rotation.z=-f.s*ang;
    // Closed flaps lie flat: the short ones under the long ones.
    f.hinge.position.y=h+(f.long?0:-T*.2);
   }
   const tp=state.tape??0;tape.visible=tp>.01;tape.scale.x=Math.max(.001,tp*(w+.1));tape.position.x=-(w+.1)/2*(1-tp);
  }};
}
