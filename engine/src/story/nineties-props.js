import { interior } from './physical.js';
import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, flat, glow, panel, photoMat, prism, coronaTexture } from './look/blocks.js';
import { photoTexture } from './look/photo.js';

/**
 * Props for stories of the mid-1990s, in the engine's 2000-era look: a wall chalkboard (from a CC0 photo)
 * with chalk writing that exists in the world, a lookup table of cells standing on a chip's die (the die
 * from a CC0 micrograph) for a view inside a processor, a keychain with a chip set in clear acrylic, a
 * warehouse roller door with its push-button box, and a pallet of cartons. Front faces +Z unless stated.
 */
const PI=Math.PI;
const basis=(fingers,palm)=>{const y=new THREE.Vector3(...fingers).normalize().negate(),z=new THREE.Vector3(...palm).normalize().negate(),x=new THREE.Vector3().crossVectors(y,z);
 return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));};

/**
 * Wall chalkboard `width` × `height` with an aluminium frame and chalk tray (board surface from a CC0
 * photo). `drawBoard(ctx, name, w, h)` writes in chalk on a transparent layer; state `board` picks the
 * writing, `write` (0..1) wipes it in from the left as it is being written, within the rows `band`
 * ([top, bottom] as fractions of the height; the rest stays written).
 */
export function createChalkboard({width=2.2,height=1.2,drawBoard=null,pixels=[512,280]}={}){
 const root=new THREE.Group(),frame=photoMat('metal-panels',{color:'#5a5450',metal:.4,rough:.5});
 block(width,height,.02,[frame,frame,frame,frame,photoMat('chalkboard',{rough:.95}),frame],{parent:root,y:height/2});
 for(const y of [0,height])block(width+.04,.035,.04,frame,{parent:root,y});
 for(const x of [-width/2,width/2])block(.035,height,.04,frame,{parent:root,x,y:height/2});
 block(width,.015,.07,frame,{parent:root,y:-.01,z:.04});
 const chalk=canvasTexture(pixels[0],pixels[1],(ctx,state,w,h)=>{ctx.clearRect(0,0,w,h);const [name,write,b0,b1]=String(state).split('|');drawBoard?.(ctx,name,w,h);
  const f=Number(write),y0=Number(b0??0)*h,y1=Number(b1??1)*h;if(f<1){ctx.clearRect(w*f,y0,w*(1-f)+1,y1-y0);}},{pixel:2});
 chalk.set('|1|0|1');
 panel(width-.04,height-.04,new THREE.MeshBasicMaterial({map:chalk.texture,transparent:true,color:'#d8d8d0'}),{parent:root,y:height/2,z:.012});
 return {root,sockets:{center:[0,height/2,.012],tray:[width*.3,0,.05]},
  update(state){const [b0,b1]=state.band??[0,1];chalk.set(`${state.board??''}|${Math.round((state.write??1)*60)/60}|${b0}|${b1}`);}};
}

const VALUE_COLORS={'2':'#ffd060','1':'#ffe8a0','0':'#c0c8d0','-1':'#a0c8ff','-2':'#70a0ff'};
const valueTexture=(()=>{const cache=new Map();return v=>{
 if(!cache.has(v)){const t=canvasTexture(64,64,(ctx,_,w,h)=>{ctx.fillStyle='#0a0c10';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#3a3020';ctx.lineWidth=4;ctx.strokeRect(2,2,w-4,h-4);
  if(v!=='empty'){ctx.fillStyle=VALUE_COLORS[v];ctx.font='bold 34px ui-monospace, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(Number(v)>0?`+${v}`:v,w/2,h/2+2);}},{pixel:2});t.set(v);cache.set(v,t.texture);}
 return cache.get(v);};})();

/**
 * A lookup table standing on a chip's die: `cols` × `rows` cells, each a small block with its value (+2,
 * +1, 0, -1, -2) lit on top, in the staircase pattern of a division table. `empty` lists [col, row] cells
 * that should hold +2 and hold nothing. State `lit` (0..1) lights the cells in a sweep from the first
 * column, `flag` (0..1) makes the empty cells glow red. The die (CC0 micrograph) is the floor under it.
 * Cell pitch `pitch` metres; the table is centred on the origin, columns along X, rows along -Z.
 */
export function createCellTable({cols=22,rows=12,pitch=.5,empty=[],die=true}={}){
 const root=new THREE.Group(),cells=[];
 const valueAt=(c,r)=>Math.max(-2,Math.min(2,2-Math.floor((r*1.15+c*.42)/2.6)));
 if(die){const d=photoMat('die',{rough:.5,metal:.4,color:'#b8a888'});block(cols*pitch+4,.05,rows*pitch+4,d,{parent:root,y:-.025,tile:2.4,surface:'die.floor'});}
 const side=photoMat('metal-panels',{color:'#4a4030',metal:.6,rough:.4}),geo=new THREE.BoxGeometry(pitch*.86,.12,pitch*.86);
 const emptySet=new Set(empty.map(([c,r])=>`${c},${r}`));
 for(let c=0;c<cols;c++)for(let r=0;r<rows;r++){
  const isEmpty=emptySet.has(`${c},${r}`),v=isEmpty?'empty':String(valueAt(c,r));
  const top=new THREE.MeshBasicMaterial({map:valueTexture(v),color:'#303030',toneMapped:false});
  const m=new THREE.Mesh(geo,[side,side,top,side,side,side]);m.position.set((c-(cols-1)/2)*pitch,.06,-(r-(rows-1)/2)*pitch);m.castShadow=true;root.add(m);
  let halo=null;
  if(isEmpty){halo=new THREE.Mesh(new THREE.PlaneGeometry(pitch*.95,pitch*.95),glow(new THREE.MeshBasicMaterial({color:'#ff3020',transparent:true,opacity:0})));halo.rotation.x=-PI/2;halo.position.set(m.position.x,.125,m.position.z);root.add(halo);}
  cells.push({c,top,halo,isEmpty});
 }
 const sockets={center:[0,.12,0]};
 for(const [i,[c,r]] of empty.entries())sockets[`empty${i}`]=[(c-(cols-1)/2)*pitch,.12,-(r-(rows-1)/2)*pitch];
 return {root,sockets,
  update(state){
   const lit=state.lit??1,flag=state.flag??0;
   for(const cell of cells){const on=cell.c/(cols-1)<=lit+1e-6;cell.top.color.set(on?(cell.isEmpty?'#202020':'#ffffff'):'#303030');
    if(cell.halo)cell.halo.material.opacity=flag*.9;}
  }};
}

/**
 * Keychain: a chip's die set in a clear acrylic block, a steel split ring through a hole at the top.
 * `back` is the text engraved on the back (lines). Lies flat, face up; the ring towards -Z.
 */
export function createChipKeychain({back=[],flipped=false}={}){
 const outer=new THREE.Group(),root=new THREE.Group(),W=.042,L=.056,T=.009;outer.add(root);
 // Lying back up: the engraved back faces the camera.
 if(flipped){root.rotation.z=PI;root.position.y=T;}
 const acrylic=new THREE.MeshStandardMaterial({color:'#e8f0f4',transparent:true,opacity:.16,roughness:.1,metalness:0,flatShading:true});
 const body=block(W,T,L,acrylic,{parent:root,y:T/2});body.castShadow=false;
 // The die inside, and its gold pad frame.
 block(.026,.0012,.026,photoMat('die',{rough:.4,metal:.5}),{parent:root,y:T/2,z:.004});
 block(.032,.0006,.032,flat('#a08040',{metal:.6,rough:.4}),{parent:root,y:T/2-.001,z:.004});
 if(back.length){const t=canvasTexture(256,320,(ctx,_,w,h)=>{ctx.clearRect(0,0,w,h);ctx.fillStyle='#f4f4f0';ctx.font='bold 22px ui-sans-serif, sans-serif';ctx.textAlign='center';back.forEach((line,i)=>ctx.fillText(line,w/2,60+i*30));},{pixel:1});t.set('back');
  panel(W*.92,L*.8,new THREE.MeshBasicMaterial({map:t.texture,transparent:true}),{parent:root,y:-.0006,rx:PI/2,rz:PI});}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.013,.0016,6,14),photoMat('metal-panels',{color:'#c8ccd0',metal:.9,rough:.3}));
 ring.rotation.x=PI/2;ring.position.set(0,.002,-L/2-.011);ring.castShadow=true;root.add(ring);
 return {root:outer,sockets:{grip:[0,T,0],ring:[0,.002,-L/2-.011],center:[0,T/2,0],top:[0,T,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.5,.6]}};
}

/**
 * Warehouse roller door in a `width` × `height` opening, the steel curtain from a CC0 photo, with its
 * drum housing above and a push-button box on the wall to the right. State `open` (0..1) rolls the curtain
 * up. Socket `button` is the push button (pressed with a fingertip); the door faces +Z.
 */
export function createRollerDoor({width=2.6,height=2.8}={}){
 const root=new THREE.Group(),steel=photoMat('roller-door',{rough:.7}),grey=photoMat('metal-panels',{color:'#6a6c70',metal:.4});
 const curtain=new THREE.Group();root.add(curtain);
 const slats=block(width,height,.03,steel,{parent:curtain,y:height/2,tile:1.0});
 block(width+.1,.05,.05,grey,{parent:curtain,y:.025,z:.01});
 for(const x of [-width/2-.05,width/2+.05])block(.08,height,.1,grey,{parent:root,x,y:height/2});
 prism(.22,.22,width+.2,grey,{parent:root,y:height+.22,z:-.05,rz:PI/2,sides:8});
 const box=block(.1,.16,.06,photoMat('plastic',{color:'#c8c4b8'}),{parent:root,x:width/2+.35,y:1.3,z:.03});
 for(const [y,c] of [[1.34,'#2a9a3a'],[1.26,'#c02a20']])prism(.016,.016,.012,flat(c),{parent:root,x:width/2+.35,y,z:.066,rx:PI/2,sides:8});
 return {root,passage:{leaf:slats,axis:[0,1,0],hinge:null,portal:new THREE.Box3(new THREE.Vector3(-width/2,0,-.05),new THREE.Vector3(width/2,height,.05))},barriers:[{mesh:slats}],fingertipSockets:['button'],
  sockets:{button:[width/2+.35,1.26,.075],buttonNear:[width/2+.35,1.26,.2],center:[0,height/2,.05]},
  palmOrientations:{button:basis([0,1,0],[0,0,-1]),buttonNear:basis([0,1,0],[0,0,-1])},gripCurl:{button:[.1,.2],buttonNear:[.1,.2]},
  update(state){const open=state.open??0;slats.scale.y=Math.max(.001,1-open);slats.position.y=height-height*(1-open)/2;curtain.children[1].position.y=height*open+.025;}};
}

/** A pallet stacked with `nx` × `ny` × `nz` cartons (cardboard photo texture), banded. */
export function createCartonPallet({nx=2,ny=3,nz=2,size=[.55,.42,.5],color='#ffffff'}={}){
 const root=new THREE.Group(),wood=photoMat('wood',{color:'#b89870',rough:.8}),card=photoMat('cardboard',{color,rough:.9});
 const [sx,sy,sz]=size,W=nx*sx,D=nz*sz;
 for(const z of [-D/2+.05,0,D/2-.05])block(W,.1,.1,wood,{parent:root,y:.05,z});
 for(let i=0;i<5;i++)block(.1,.025,D,wood,{parent:root,x:-W/2+.05+i*(W-.1)/4,y:.112});
 // Each carton: packing tape over the top and down the faces, a white shipping label on the outer faces.
 const tape=photoMat('plastic',{color:'#a8783a',rough:.4}),label=photoMat('paper',{color:'#eceae2',rough:.9});
 for(let x=0;x<nx;x++)for(let y=0;y<ny;y++)for(let z=0;z<nz;z++){
  const cx=(x-(nx-1)/2)*sx,cy=.125+sy/2+y*sy,cz=(z-(nz-1)/2)*sz;
  block(sx-.01,sy-.01,sz-.01,card,{parent:root,x:cx,y:cy,z:cz,tile:.6});
  block(.06,sy-.006,sz-.006,tape,{parent:root,x:cx,y:cy,z:cz});
  if(z===nz-1)block(.14,.1,.004,label,{parent:root,x:cx+sx*.22,y:cy+sy*.12,z:cz+sz/2});
  if(z===0)block(.14,.1,.004,label,{parent:root,x:cx-sx*.22,y:cy+sy*.12,z:cz-sz/2});
 }
 return {root,sockets:{top:[0,.125+ny*sy,0],center:[0,.125+ny*sy/2,0]}};
}

/**
 * A Pentium-era processor: a square ceramic package with a gold heat spreader and a grid of pins
 * underneath. Held in the fingertips at `grip`; lies pins down. Size in metres (about 5 cm).
 */
export function createCpuChip({bga=false,...options}={}){
 if(bga)return createBgaChip(options);
 const root=new THREE.Group(),W=.05,T=.004;
 block(W,T,W,photoMat('plastic',{color:'#9a9a94',rough:.6}),{parent:root,y:.004+T/2});
 block(W*.55,.0012,W*.55,photoMat('metal-panels',{color:'#d8b060',metal:.9,rough:.3}),{parent:root,y:.004+T+.0006});
 block(W*.3,.0006,W*.3,photoMat('die',{rough:.4,metal:.5}),{parent:root,y:.004+T+.0015});
 const pin=photoMat('metal-panels',{color:'#d8b060',metal:.9,rough:.3});
 for(let i=0;i<9;i++)for(let k=0;k<9;k++){if(i>2&&i<6&&k>2&&k<6)continue;block(.0009,.004,.0009,pin,{parent:root,x:(i-4)*.005,y:.002,z:(k-4)*.005,shadow:false});}
 return {root,sockets:{grip:[0,.008,0],center:[0,.006,0],top:[0,.0095,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.55,.65]}};
}

/**
 * `cpuChip` with `bga: true`: a graphics chip at a person's scale, for a view inside a console. A package
 * `size` metres square (circuit-board photo, dark green) stands on a grid of `balls` × `balls` solder balls
 * over copper pads; two bare dies sit on top (die micrograph). Each ball is two halves, one soldered to
 * the pad and one to the package. State `heat` 0..1 makes the dies and the balls glow and lights the
 * room orange; `warp` 0..1 bends the package (its corners lift, as it does cooling down); `crack` 0..1
 * opens the balls, outer rows first, the upper half lifting and tilting off the lower; `melt` 0..1 runs
 * them back together into one rounded ball that glows while it is soft. Front +Z.
 * Sockets: `center` (top of the package), `edge` (under the front row), `corner` (the front left ball).
 */
function createBgaChip({size=3.2,balls=20}={}){
 const root=new THREE.Group(),pitch=size/balls,r=pitch*.34,T=pitch*.55,lift=r*1.9;
 const sub=photoMat('pcb',{color:'#2e4a34',rough:.5,metal:.15}),copper=photoMat('metal-panels',{color:'#c88a50',metal:.8,rough:.35});
 const solder=new THREE.MeshStandardMaterial({color:'#c4c8cc',metalness:.85,roughness:.3,flatShading:true,emissive:'#ff6a1a',emissiveIntensity:0});
 // Package: a subdivided slab so it can bow.
 const slab=new THREE.BoxGeometry(size,T,size,12,1,12),base=Float32Array.from(slab.attributes.position.array);
 const pkg=new THREE.Mesh(slab,sub);pkg.position.y=lift+T/2;pkg.castShadow=true;pkg.receiveShadow=true;root.add(pkg);
 const dieMat=photoMat('die',{rough:.35,metal:.4,emissive:'#ff5a10',emissiveIntensity:0});
 const dies=[block(size*.42,pitch*.25,size*.42,dieMat,{parent:pkg,x:-size*.12,y:T/2+pitch*.125,z:-size*.05,tile:size*.42}),
  block(size*.2,pitch*.22,size*.26,dieMat,{parent:pkg,x:size*.26,y:T/2+pitch*.11,z:size*.06,tile:size*.2})];
 // Balls: lower halves on pads, upper halves under the package; instanced.
 const n=balls*balls,half=new THREE.SphereGeometry(r,8,4,0,PI*2,0,PI/2),bottom=new THREE.SphereGeometry(r,8,4,0,PI*2,PI/2,PI/2);
 const upper=new THREE.InstancedMesh(half,solder,n),lower=new THREE.InstancedMesh(bottom,solder,n),pads=new THREE.InstancedMesh(new THREE.BoxGeometry(pitch*.78,.01,pitch*.78),copper,n);
 for(const m of [upper,lower,pads]){m.castShadow=true;m.receiveShadow=true;root.add(m);}
 const cells=[];
 for(let i=0;i<balls;i++)for(let k=0;k<balls;k++){
  const x=(i-(balls-1)/2)*pitch,z=(k-(balls-1)/2)*pitch,edge=Math.max(Math.abs(x),Math.abs(z))/(size/2);
  const h=Math.sin(i*12.9898+k*78.233)*43758.5453;
  // Outer rows crack first; corner balls first of all.
  cells.push({x,z,first:Math.max(0,1-edge*1.05-(Math.abs(x)>size*.4&&Math.abs(z)>size*.4?.12:0))*.85+(h-Math.floor(h))*.12,tilt:(h-Math.floor(h))-.5});
 }
 const m4=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),s=new THREE.Vector3(),v=new THREE.Vector3();
 cells.forEach((c,j)=>{m4.makeTranslation(c.x,.005,c.z);pads.setMatrixAt(j,m4);});
 const glowLight=new THREE.PointLight('#ff7a28',0,size*2.4,1.4);glowLight.position.set(0,lift+T+pitch*2,0);root.add(glowLight);
 const bow=(x,z,w)=>w*pitch*.9*((x*x+z*z)/((size/2)**2));
 let last='';
 return {root,sockets:{center:[0,lift+T,0],edge:[0,lift*.5,size/2],corner:[cells[balls-1].x,lift*.5,cells[balls-1].z]},
  update(state){
   const heat=state.heat??0,warp=state.warp??0,crack=state.crack??0,melt=state.melt??0;
   const key=[heat,warp,crack,melt].map(x=>x.toFixed(3)).join('|');if(key===last)return;last=key;
   const p=slab.attributes.position;
   for(let i=0;i<p.count;i++)p.setY(i,base[i*3+1]+bow(base[i*3],base[i*3+2],warp));
   p.needsUpdate=true;slab.computeVertexNormals();
   cells.forEach((c,j)=>{
    const open=Math.max(0,Math.min(1,(crack-c.first)/.18))*(1-melt),up=bow(c.x,c.z,warp);
    // Lower half sits on its pad; the upper hangs from the package, lifting off as the crack opens.
    m4.compose(v.set(c.x,r+.01,c.z),q.identity(),s.set(1,1-.35*melt,1));lower.setMatrixAt(j,m4);
    e.set(open*c.tilt*.35,0,open*c.tilt*-.3);q.setFromEuler(e);
    m4.compose(v.set(c.x,r+.01+up+open*r*.32,c.z),q,s.set(1+.12*melt,1-.25*melt,1+.12*melt));upper.setMatrixAt(j,m4);
   });
   upper.instanceMatrix.needsUpdate=true;lower.instanceMatrix.needsUpdate=true;pads.instanceMatrix.needsUpdate=true;
   const soft=Math.max(heat,melt*(1-Math.max(0,melt-.85)/.15));
   solder.emissiveIntensity=soft*1.4;dieMat.emissiveIntensity=heat*.9;glowLight.intensity=heat*6;
  }};
}

/**
 * Press photographers' flashes: a burst of light at a point, as additive geometry and a short point light.
 * State `fire` lists story times (seconds) at which it flashes; each flash lasts about 0.07 s.
 */
export function createCameraFlash({color='#f4f6ff',size=.22,power=3.5}={}){
 const root=new THREE.Group(),black=photoMat('plastic',{color:'#242528',rough:.9});
 const silver=photoMat('metal-panels',{color:'#a9a9a0',rough:.75});
 block(.145,.09,.055,black,{parent:root});
 panel(.143,.087,photoMat('camera-front',{rough:.85}),{parent:root,z:.028});
 block(.064,.025,.05,silver,{parent:root,y:.053});
 prism(.033,.037,.057,black,{parent:root,x:-.012,z:.055,rx:PI/2,sides:10});
 const lens=prism(.027,.027,.002,[black,photoMat('camera-lens',{rough:.4}),black],{parent:root,x:-.012,z:.085,rx:PI/2,sides:10});
 block(.025,.065,.025,black,{parent:root,x:.025,y:.09});
 block(.085,.047,.045,black,{parent:root,x:.025,y:.141});
 panel(.072,.033,photoMat('plastic',{color:'#c6c5b7'}),{parent:root,x:.025,y:.141,z:.023});
 const halo=new THREE.Sprite(glow(new THREE.SpriteMaterial({map:coronaTexture(),color,opacity:0})));
 halo.position.set(.025,.141,.029);halo.scale.setScalar(size);root.add(halo);
 const light=new THREE.PointLight(color,0,4,1.5);light.position.copy(halo.position);root.add(light);
 // `gripL` is under the lens barrel, where the left hand steadies a camera held to the eye; `gripR` is the
 // right end of the body, by the shutter.
 return {root,sockets:{center:[0,0,0],viewfinder:[0,.035,-.036],gripL:[-.035,-.045,.05],gripR:[.066,-.01,0]},
  gripCurl:{gripL:[.8,.9],gripR:[.8,.9]},
  // Held to the eye the left elbow hangs under the camera and the right one points down and out.
  // (A hint is the side the arm bends towards; the elbow points the other way.)
  elbowHints:{gripL:[-.1,1,.5],gripR:[-.5,.9,.4]},
  update(state,t=0){
   let k=0;for(const f of state.fire??[]){const d=t-f;if(d>=0&&d<.07)k=Math.max(k,1-d/.07);}
   halo.material.opacity=k*.8;light.intensity=power*k;
  }};
}

/**
 * SGI Octane workstation (1997–2000): a teal deskside box on a dark plinth. Front, rear and the ribbed
 * side are cut from CC0 photos (textures `octane-front`, `octane-rear`, `octane-side`); the top reuses the
 * side's plastic. Front faces +Z. State `on` lights the power lamp, `busy` flickers it with disk work,
 * A blanket is carried separately and laid on the machine.
 * `gripL`, `gripR` are under the sides for a two-handed carry (pickUp with hands 'both').
 */
export function createOctane(){
 const root=new THREE.Group(),W=.26,H=.36,D=.42,B=.025;
 const side=photoMat('octane-side',{rough:.55}),front=photoMat('octane-front',{rough:.55}),rear=photoMat('octane-rear',{rough:.5,metal:.2});
 const shell=photoMat('octane-side',{rough:.55,color:'#d0d8d8'}),plinth=photoMat('plastic',{color:'#3a3e44',rough:.7});
 // Body: the side photo on both sides (mirrored on the left by the box's UVs), front and rear photos.
 const g=new THREE.BoxGeometry(W,H,D);
 block(W,H,D,[side,side,shell,plinth,front,rear],{parent:root,y:B+H/2,geometry:g});
 // The rounded top edge front to back: a low cap a little narrower than the body.
 block(W-.02,.018,D-.03,shell,{parent:root,y:B+H+.009,tile:.3});
 // Plinth, set back a little under the body.
 block(W-.01,B,D-.02,plinth,{parent:root,y:B/2,tile:.3});
 // Power lamp beside the button (geometry over the photo).
 const lampMat=glow(new THREE.MeshBasicMaterial({color:'#7aff9a',transparent:true,opacity:0}));
 const lamp=new THREE.Mesh(new THREE.CircleGeometry(.004,8),lampMat);lamp.position.set(.099,B+H*(1-60/176),D/2+.001);root.add(lamp);
 const sockets={top:[0,B+H+.018,0],center:[0,B+H/2,0],front:[0,B+H/2,D/2],gripL:[-W/2-.01,B+.06,0],gripR:[W/2+.01,B+.06,0],power:[.099,B+H*(1-43/176),D/2]};
 return {root,sockets,
  palmOrientations:{gripR:basis([0,1,0],[-1,0,0]),gripL:basis([0,1,0],[1,0,0])},gripCurl:{gripR:[.6,.8],gripL:[.6,.8]},
  update(state,t=0){
   const on=state.on??1,busy=state.busy??0,f=Math.sin(t*37.1)+Math.sin(t*23.3+1.7)+Math.sin(t*61.7+.4);
   lampMat.opacity=on*(busy>0&&f>1.2-busy*1.6?.35:.95);
  }};
}

/** A folded wool blanket carried to the machine as an independent item. */
export function createBlanket({color='#7a3a30',width=.42,depth=.34}={}){
 const root=new THREE.Group(),wool=photoMat('cloth',{color,rough:.96});
 const stripe=photoMat('cloth',{color:'#d8c8a0',rough:.95});
 for(let i=0;i<4;i++)block(width,.013,depth,wool,{parent:root,y:.0065+i*.013,z:(i%2)*.006,tile:.25});
 for(const x of [-width*.28,-width*.19])block(.014,.001,depth,stripe,{parent:root,x,y:.0525,tile:.25});
 return {root,sockets:{center:[0,.026,0]}};
}
const toyMat=(name,color,rough=.6)=>photoMat(name,{color,rough});

/**
 * Desk toys at toy scale (front +Z), as plastic and cloth toys of the 1990s: a cowboy doll about 30 cm
 * tall (`toyCowboy`, his hat is the separate `toyHat` sitting on socket `head`), a ceramic piggy bank
 * (`piggyBank`) and a green plastic dinosaur (`toyDino`).
 */
export function createToyCowboy(){
 const root=new THREE.Group(),body=new THREE.Group(),boots=new THREE.Group();root.add(body,boots);
 const denim=toyMat('fabric','#4a6a9a',.9),shirt=toyMat('fabric','#c8a040',.9),skin=toyMat('plastic','#e8b890',.5),leather=toyMat('leather','#6a4024',.6),hair=toyMat('plastic','#5a3a20',.7),scarf=toyMat('fabric','#b83a30',.9);
 for(const s of [-1,1]){
  block(.034,.05,.06,leather,{parent:boots,x:s*.024,y:.025,z:.008});
  block(.03,.11,.034,denim,{parent:body,x:s*.024,y:.105});
  block(.024,.09,.026,shirt,{parent:body,x:s*.062,y:.205,rz:s*.12});
  block(.022,.022,.022,skin,{parent:body,x:s*.068,y:.152});
 }
 block(.09,.1,.05,shirt,{parent:body,y:.215});
 block(.094,.018,.054,leather,{parent:body,y:.165});
 prism(.016,.022,.014,scarf,{parent:body,y:.27,sides:6});
 prism(.03,.032,.06,skin,{parent:body,y:.305,sides:8});
 prism(.031,.031,.02,hair,{parent:body,y:.33,sides:8});
 for(const s of [-1,1])block(.005,.006,.002,flat('#1a1410'),{parent:body,x:s*.011,y:.31,z:.031});
 block(.014,.003,.002,flat('#7a2a20'),{parent:body,y:.293,z:.031});
 return {root,sockets:{head:[0,.335,0],center:[0,.17,0],top:[0,.34,0]}};
}
export function createToyHat(){
 const root=new THREE.Group(),g=new THREE.Group();root.add(g);
 const felt=toyMat('leather','#8a5a30',.8),band=toyMat('leather','#3a2416',.7);
 // Wide flat brim with its sides rolled up, a low pinched crown: a cowboy hat, not a top hat.
 prism(.072,.072,.005,felt,{parent:g,y:.0025,sides:14}).scale.set(1,1,.78);
 for(const s of [-1,1])block(.022,.004,.09,felt,{parent:g,x:s*.07,y:.012,rz:-s*.75});
 prism(.03,.034,.03,felt,{parent:g,y:.02,sides:8}).scale.set(1,1,.82);
 prism(.035,.035,.007,band,{parent:g,y:.009,sides:8}).scale.set(1,1,.82);
 for(const s of [-1,1])block(.024,.01,.05,felt,{parent:g,x:s*.012,y:.036,rz:s*.35});
 return {root,sockets:{seat:[0,0,0],grip:[0,.04,0],center:[0,.02,0]},
  palmOrientations:{grip:basis([0,0,-1],[0,-1,0])},gripCurl:{grip:[.5,.6]}};
}
export function createPiggyBank(){
 const root=new THREE.Group(),g=new THREE.Group();root.add(g);
 const pink=toyMat('plaster','#e89aa8',.35),dark=flat('#3a1a20');
 const b=prism(.055,.055,.13,pink,{parent:g,y:.075,rz:PI/2,sides:10});b.scale.set(1,1,.9);
 prism(.024,.026,.03,pink,{parent:g,x:.075,y:.08,rz:PI/2,sides:8});
 for(const s of [-1,1]){block(.012,.03,.025,pink,{parent:g,x:.035,y:.135,z:s*.025,rx:s*.3});
  for(const x of [-.04,.04])prism(.012,.012,.03,pink,{parent:g,x,y:.015,z:s*.03,sides:6});
  block(.002,.008,.008,dark,{parent:g,x:.062,y:.1,z:s*.022});}
 block(.03,.004,.006,dark,{parent:g,y:.13});
 return {root,sockets:{center:[0,.075,0],top:[0,.13,0]}};
}
export function createToyDino(){
 const root=new THREE.Group(),g=new THREE.Group();root.add(g);
 const green=toyMat('plastic','#5a9a40',.45),dark=flat('#1a2a10');
 block(.06,.07,.09,green,{parent:g,y:.11,rx:-.5});
 block(.04,.04,.08,green,{parent:g,y:.07,z:-.08,rx:.35});
 block(.03,.03,.07,green,{parent:g,y:.045,z:-.14,rx:.25});
 block(.05,.05,.075,green,{parent:g,y:.18,z:.045});
 block(.045,.02,.05,green,{parent:g,y:.157,z:.06});
 for(const s of [-1,1]){block(.022,.07,.03,green,{parent:g,x:s*.034,y:.04,z:-.01});block(.024,.012,.045,green,{parent:g,x:s*.034,y:.006,z:.005});
  block(.012,.03,.012,green,{parent:g,x:s*.032,y:.12,z:.045,rx:.8});block(.004,.006,.004,dark,{parent:g,x:s*.02,y:.19,z:.075});}
 return {root,sockets:{center:[0,.1,0],top:[0,.2,0]}};
}

/**
 * Deskside file server of the late 1990s (front +Z): a tall dark-blue cabinet with a column of drive
 * bays whose lamps flicker with disk work (`busy` 0..1) and go dark with `on` 0. Its mains cord runs from
 * the back to a `powerStrip`; the story pulls the plug there.
 */
export function createFileServer({height=1.5}={}){
 const root=new THREE.Group(),W=.6,D=.75,H=height;
 const shell=photoMat('metal-panels',{color:'#3a4a7a',metal:.3,rough:.5}),face=photoMat('metal-panels',{color:'#22283a',metal:.3,rough:.6}),bay=photoMat('plastic',{color:'#5a5e66',rough:.6});
 block(W,H,D,[shell,shell,shell,shell,face,shell],{parent:root,y:H/2,tile:.5});
 block(W+.02,.06,D+.02,face,{parent:root,y:H+.03});
 const lamps=[];
 for(let i=0;i<10;i++){const y=.35+i*.1;block(W-.16,.07,.02,bay,{parent:root,y,z:D/2+.01,tile:.3});
  for(let k=0;k<2;k++){const m=glow(new THREE.MeshBasicMaterial({color:k?'#ffb040':'#60ff80',transparent:true,opacity:0}));const l=new THREE.Mesh(new THREE.PlaneGeometry(.012,.008),m);l.position.set(W/2-.13+k*.022,y,D/2+.021);root.add(l);lamps.push({m,i,k});}}
 const vent=photoMat('octane-rear',{rough:.5});
 panel(W-.12,.22,vent,{parent:root,y:H-.2,z:D/2+.002});
 return {root,sockets:{top:[0,H+.06,0],front:[0,1,D/2],back:[0,.15,-D/2]},
  update(state,t=0){const on=state.on??1,busy=state.busy??0;
   for(const {m,i,k} of lamps){if(!on){m.opacity=0;continue;}
    m.opacity=k?(busy>0&&Math.sin(t*(41+i*7)+i*1.7)+Math.sin(t*(29+i*3))>1.4-busy*2?.95:0):.85;}}};
}
/**
 * A floor power strip with one heavy black plug in it and the cord to its machine (`to`, a point in the
 * strip's frame). State `pull` 0..1 draws the plug out of its socket and up into the hand (socket `plug`).
 */
export function createPowerStrip({to=[0,.15,-.8]}={}){
 const root=new THREE.Group(),case_=photoMat('plastic',{color:'#d8d4c8',rough:.6}),black=photoMat('rubber',{color:'#1a1a1c',rough:.8});
 block(.36,.045,.07,case_,{parent:root,y:.0225});
 for(let i=0;i<4;i++)block(.03,.002,.03,flat('#2a2a2a'),{parent:root,x:-.12+i*.08,y:.046});
 const lamp=new THREE.Mesh(new THREE.PlaneGeometry(.012,.008),glow(new THREE.MeshBasicMaterial({color:'#ff5030',transparent:true,opacity:.9})));lamp.rotation.x=-PI/2;lamp.position.set(.16,.0461,0);root.add(lamp);
 const plug=new THREE.Group();root.add(plug);block(.035,.05,.04,black,{parent:plug,y:.025});
 const cordMat=black,cord=new THREE.Mesh(new THREE.BufferGeometry(),cordMat);cord.castShadow=true;root.add(cord);
 const home=new THREE.Vector3(-.12,.046,0),sockets={plug:[-.12,.07,0],center:[0,.03,0],plugNear:[-.12,.2,.05]};
 const path=new THREE.Vector3(...to);
 const out={root,sockets,palmOrientations:{plug:basis([0,-1,0],[0,0,-1])},gripCurl:{plug:[1.0,1.15]},
  update(state){const p=state.pull??0,pos=home.clone().add(new THREE.Vector3(0,p*.32,p*.18));plug.position.copy(pos);plug.rotation.x=p*.6;
   sockets.plug=[pos.x,pos.y+.03,pos.z];sockets.plugNear=[pos.x,pos.y+.16,pos.z+.05];
   const c=new THREE.CatmullRomCurve3([pos.clone().add(new THREE.Vector3(0,.05,0)),pos.clone().add(new THREE.Vector3(0,.09,-.06)),new THREE.Vector3(pos.x,.02,(pos.z+path.z)/2),path]);
   cord.geometry.dispose();cord.geometry=new THREE.TubeGeometry(c,16,.006,5,false);
   lamp.material.opacity=p>.1?0:.9;}};
 out.update({});return out;
}
/**
 * DLT tape drive of the 1990s on a table (front +Z): beige box, a slot with a flap, a row of lamps
 * (state `lamp`: 0 off, 1 green, 2 red, blinking with story time). `slot` is where a `tapeCartridge`
 * goes in (attach it there with travel). `tapeCartridge` is the square grey cartridge with a label.
 */
export function createTapeDrive(){
 const root=new THREE.Group(),c=photoMat('plastic',{color:'#cfc8b4',rough:.6}),dark=flat('#1a1a1c');
 block(.22,.052,.32,c,{parent:root,y:.026,tile:.2});
 block(.22,.022,.32,c,{parent:root,y:.099,tile:.2});
 for(const x of [-.0875,.0875])block(.045,.036,.32,c,{parent:root,x,y:.07,tile:.2});
 block(.13,.036,.012,dark,{parent:root,y:.07,z:.015});
 const lamps=[0,1,2].map(i=>{const m=glow(new THREE.MeshBasicMaterial({color:'#60ff80',transparent:true,opacity:0}));const l=new THREE.Mesh(new THREE.PlaneGeometry(.008,.005),m);l.position.set(-.08+i*.015,.03,.161);root.add(l);return m;});
 return {root,interior:interior([-.065,.052,.021],[.065,.088,.16],[0,0,1]),sockets:{slot:[0,.07,.14],slotOut:[0,.07,.23],top:[0,.11,0]},
  update(state,t=0){const s=state.lamp??0;lamps.forEach((m,i)=>{m.color.set(s===2?'#ff3020':'#60ff80');m.opacity=s===0?0:s===2?(Math.sin(t*12)>0?.95:.15):(i===0||Math.sin(t*20+i)>.3?.9:.1);});}};
}
export function createTapeCartridge(){
 const root=new THREE.Group();
 block(.105,.025,.105,photoMat('plastic',{color:'#5a5e66',rough:.6}),{parent:root,y:.0125,tile:.2});
 block(.06,.002,.04,photoMat('paper',{rough:.9}),{parent:root,y:.026,z:.02});
 return {root,sockets:{grip:[0,.0125,-.04],center:[0,.0125,0],front:[0,.0125,.05]},
  palmOrientations:{grip:basis([0,0,1],[0,-1,0])},gripCurl:{grip:[.9,1.1]}};
}
/** A sheet of plywood, `width` × `depth` (wood photo texture), held flat by people round it (sockets `edge0`…`edge7`). */
export function createPlywood({width=2.44,depth=1.22}={}){
 const root=new THREE.Group(),ply=photoMat('wood',{color:'#d8b888',rough:.85});
 block(width,.018,depth,ply,{parent:root,y:.009,tile:.6});
 const sockets={top:[0,.018,0],center:[0,.009,0]},palmOrientations={},gripCurl={};
 const spots=[[-.8,1],[0,1],[.8,1],[-.8,-1],[0,-1],[.8,-1],[-1,0],[1,0]];
 // `edgeN` is the middle of a bearer's place on the rim; `edgeNL` / `edgeNR` are that bearer's left and
 // right hand, 17 cm to either side along the rim (the bearer stands outside, facing the centre).
 spots.forEach(([u,s],i)=>{const side=i<6,base=side?[u*width/2,0,s*depth/2]:[u*width/2,0,0];
  const right=side?[s*.17,0,0]:[0,0,-u*.17],palm=side?basis([0,0,-s],[0,1,0]):basis([-u,0,0],[0,1,0]);
  sockets[`edge${i}`]=base;sockets[`edge${i}R`]=base.map((v,k)=>v+right[k]);sockets[`edge${i}L`]=base.map((v,k)=>v-right[k]);
  for(const n of ['','L','R']){palmOrientations[`edge${i}${n}`]=palm;gripCurl[`edge${i}${n}`]=[.4,.5];}});
 return {root,sockets,palmOrientations,gripCurl};
}
/** A sleeping bag on the floor (`color`), zipped (`open` 0) or with its top folded back (`open` 1), and a pillow-roll. */
export function createSleepingBag({color='#3a5a8a',length=1.9}={}){
 const root=new THREE.Group(),nylon=photoMat('fabric',{color,rough:.7}),lining=photoMat('cloth',{color:'#c8b070',rough:.9});
 block(.72,.07,length,nylon,{parent:root,y:.035,tile:.4});
 for(let i=1;i<6;i++)block(.73,.01,.02,flat('#22304a'),{parent:root,y:.071,z:-length/2+i*length/6});
 const flap=block(.72,.02,length*.4,lining,{parent:root,y:.08,z:length*.3,tile:.4});
 block(.5,.1,.25,photoMat('cloth',{color:'#d8d0c0',rough:.9}),{parent:root,y:.1,z:length/2-.15});
 return {root,sockets:{top:[0,.075,0],head:[0,.12,length/2-.15]},update(state){flap.visible=(state.open??1)>.5;}};
}
/** Office waste bin, open top (metal mesh photo texture); things dropped at `mouth` land inside. */
export function createWasteBin(){
 const root=new THREE.Group(),m=photoMat('metal-grime',{color:'#6a6e72',metal:.5,rough:.5,side:THREE.DoubleSide});
 prism(.22,.19,.38,m,{parent:root,y:.19,sides:10,open:true});
 prism(.19,.19,.01,m,{parent:root,y:.005,sides:10});
 // A dark liner seen from inside, so the bin's mouth reads as a shadowed hollow, not a lit white wall.
 prism(.215,.185,.37,new THREE.MeshStandardMaterial({color:'#2a2c2e',roughness:.9,side:THREE.BackSide}),{parent:root,y:.195,sides:10,open:true});
 return {root,interior:interior([-.125,.011,-.125],[.125,.38,.125],[0,1,0]),sockets:{mouth:[0,.4,0],inside:[0,.08,0],top:[0,.38,0]}};
}

/**
 * The talking toy of 1998 (original Furby, about 15 cm), sitting on its feet, facing +Z. A faceted egg of
 * fur (`furby-fur`, a CC0 photo, tinted by `color`; `belly` lightens the front), a tuft on top, two big
 * furry ears with a lighter inside (`inner`), a plastic face plate (`plate`) round two eyes with an iris
 * (`iris`), mechanical eyelids with lashes, a forehead mark, a beak that opens over a red mouth, plush
 * feet. `bare: true` builds it without its fur: the black plastic body of the mechanism with the white
 * eyeballs, the beak, ear stalks and the round speaker grille in its belly.
 *
 * State: `lids` 0 open … 1 shut (tween it for a slow close), `blink` (a list of story times; each is a
 * quick shut and open), `talk` 0..1 (the beak flaps on story time while it is up; the amplitude follows it),
 * `ears` (radians the ears lift above their rest), `wiggle` 0..1 (the ears twitch on story time), `tilt`
 * (radians the body rocks forward, as the toy does when it talks), `glow` 0..1 (the eyes shine in the dark,
 * for a toy that wakes up in a dark room).
 * Sockets: `center`, `top`, `base`, `eyes`, `mouth`, `gripL`, `gripR` (a hand on either side of the body,
 * both for a two-handed hold), `grip` (a hand from below and behind, the toy sitting in the palm), `front`.
 */
export function createFurby({color='#9a9a9e',belly='#d8d4cc',inner='#e8b0b8',plate='#d8bc90',iris='#4a7ab0',bare=false,seed=0}={}){
 const root=new THREE.Group(),body=new THREE.Group();root.add(body);
 const furTex=photoTexture('furby-fur');
 const fur=new THREE.MeshStandardMaterial({map:furTex,color:'#ffffff',vertexColors:true,roughness:1,flatShading:true});
 const furPlain=c=>photoMat('furby-fur',{color:c,rough:1});
 const plastic=c=>photoMat('plastic',{color:c,rough:.45});
 const black=plastic('#1c1c1e'),white=plastic('#eeeae2');
 const base=new THREE.Color(color),light=new THREE.Color(belly);
 const SEG=10,TILE=.045;
 // The body: horizontal sections [y, half width, front, back], lofted with flat facets.
 const rows=bare?[[.012,.046,.042,.046],[.04,.056,.05,.056],[.07,.058,.052,.056],[.1,.052,.046,.05],[.125,.04,.036,.038],[.138,.016,.016,.016]]
  :[[.012,.05,.046,.05],[.036,.064,.06,.062],[.066,.068,.064,.064],[.096,.064,.06,.06],[.121,.054,.05,.05],[.141,.036,.034,.034],[.153,.01,.01,.01]];
 const pos=[],uv=[],col=[],idx=[],n=SEG+1;
 rows.forEach(([y,w,f,b],j)=>{for(let i=0;i<=SEG;i++){const a=i/SEG*PI*2,c=Math.cos(a),x=Math.sin(a)*w,z=c*(c>0?f:b);
  pos.push(x,y,z);uv.push(a*Math.max(w,.02)/TILE,y/TILE);
  // The belly: the front below the face is lighter.
  const k=bare?0:Math.max(0,Math.min(1,(c-.55)/.3))*Math.max(0,Math.min(1,(.088-y)/.03));const m=base.clone().lerp(light,k);col.push(m.r,m.g,m.b);}});
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<SEG;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,b,c,b,d,c);}
 const bottom=pos.length/3;pos.push(0,rows[0][0],0);uv.push(0,0);col.push(base.r,base.g,base.b);
 for(let i=0;i<SEG;i++)idx.push(bottom,i+1,i);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
 const shell=new THREE.Mesh(g,bare?black:fur);shell.castShadow=shell.receiveShadow=true;body.add(shell);
 const r=(()=>{let s=seed*9301+49297;return()=>((s=(s*9301+49297)%233280)/233280);})();
 // Locks of fur stand out of the surface all over, so the outline is shaggy, not an egg.
 if(!bare){const lockM=new THREE.MeshStandardMaterial({map:furTex,color:base.clone().multiplyScalar(.92),roughness:1,flatShading:true});
  for(let i=0;i<46;i++){const j=Math.min(rows.length-2,Math.floor(r()*(rows.length-1.4))),f=r(),[y0,w0,f0,b0]=rows[j],[y1,w1,f1,b1]=rows[j+1];
   const y=y0+(y1-y0)*f,w=w0+(w1-w0)*f,a=r()*PI*2,c=Math.cos(a);
   // Leave the face clear.
   if(c>.55&&y>.06&&y<.13)continue;
   const z=c*(c>0?f0+(f1-f0)*f:b0+(b1-b0)*f),x=Math.sin(a)*w,len=.016+r()*.01;
   const m=new THREE.Mesh(new THREE.ConeGeometry(.007+r()*.003,len,3),c>.55?new THREE.MeshStandardMaterial({map:furTex,color:light.clone().lerp(base,.3),roughness:1,flatShading:true}):lockM);
   const out=new THREE.Vector3(x,0,z).normalize(),dir=out.clone().multiplyScalar(.38).add(new THREE.Vector3(0,-.92,0)).normalize();
   m.position.set(x+out.x*.002,y-len*.25,z+out.z*.002);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir);m.scale.z=.45;m.castShadow=true;body.add(m);}}
 // Feet: two plush ovals poking out in front.
 for(const s of [-1,1]){const foot=new THREE.Mesh(new THREE.SphereGeometry(1,7,4),bare?black:furPlain(belly));foot.scale.set(.02,.011,.03);foot.position.set(s*.028,.01,.04);foot.rotation.y=s*.15;foot.castShadow=true;root.add(foot);}
 // Tuft: a few stiff locks standing up and out of the crown.
 if(!bare)for(let i=0;i<7;i++){const a=i/7*PI*2+r()*.4,lock=prism(.001,.007,.034+r()*.012,furPlain(base.clone().lerp(light,.25).getStyle()),{parent:body,sides:4,x:Math.sin(a)*.006,y:.163,z:Math.cos(a)*.006-.004});
  lock.rotation.set(Math.cos(a)*.45-.15,0,-Math.sin(a)*.45);}
 // Ears: a leaf of fur with a lighter inside, pivoting at the side of the head.
 const ears=[];
 for(const s of [-1,1]){
  const pivot=new THREE.Group();pivot.position.set(s*.048,.122,-.006);body.add(pivot);
  if(bare){prism(.003,.004,.03,black,{parent:pivot,sides:5,x:s*.012,y:.006,rz:-s*1.1});ears.push({pivot,s});continue;}
  const shape=new THREE.Shape();shape.moveTo(0,-.014);shape.quadraticCurveTo(.05,-.02,.082,.0);shape.quadraticCurveTo(.05,.024,0,.02);shape.lineTo(0,-.014);
  const leaf=new THREE.ExtrudeGeometry(shape,{depth:.007,bevelEnabled:false,curveSegments:4});leaf.translate(0,0,-.0035);
  const uvs=leaf.attributes.uv;for(let i=0;i<uvs.count;i++)uvs.setXY(i,uvs.getX(i)/TILE,uvs.getY(i)/TILE);
  const outer=new THREE.Mesh(leaf,furPlain(color));outer.castShadow=true;
  const inside=new THREE.Mesh(new THREE.ShapeGeometry(shape,4),furPlain(inner));inside.scale.set(.88,.7,1);inside.position.set(.006,.001,.0037);
  const ear=new THREE.Group();ear.add(outer,inside);ear.scale.x=s;
  // Out to the side, lifted, the inside turned forward.
  ear.rotation.set(0,s*-.35,s*.5);pivot.add(ear);ears.push({pivot,s});
 }
 // The face: plate, eyes, lids, lashes, forehead mark, beak.
 const face=new THREE.Group();face.position.set(0,0,0);body.add(face);
 const eyeY=bare?.096:.1,eyeZ=bare?.044:.054,eyeX=bare?.021:.022,R=bare?.019:.0175;
 const lids=[],glows=[];
 if(!bare){
  const plateM=plastic(plate);
  for(const s of [-1,1]){const ring=new THREE.Mesh(new THREE.TorusGeometry(R+.004,.0045,4,12),plateM);ring.position.set(s*eyeX,eyeY,eyeZ+.004);ring.scale.z=.8;face.add(ring);}
  block(.012,.012,.008,plateM,{parent:face,y:eyeY,z:eyeZ+.006});
  // The dark mark on the forehead above the plate.
  const mark=prism(.0055,.0025,.003,plastic('#4a3024'),{parent:face,sides:5,y:eyeY+.027,z:eyeZ-.002,rx:PI/2-.4});mark.scale.set(1.1,1,1.5);
 }
 const irisM=plastic(iris),pupil=plastic('#0c0c0e'),shine=new THREE.MeshBasicMaterial({color:'#ffffff'});
 const lidM=bare?white:plastic(plate),lash=plastic('#141416');
 for(const s of [-1,1]){
  const eye=new THREE.Group();eye.position.set(s*eyeX,eyeY,eyeZ);face.add(eye);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(R,10,7),white);eye.add(ball);
  if(!bare){
   // Iris, pupil and glow are caps on the eyeball's front, so a shut lid covers them.
   const cap=(r,arc,m,seg=10)=>{const c=new THREE.Mesh(new THREE.SphereGeometry(r,seg,3,0,PI*2,0,arc),m);c.rotation.x=PI/2;eye.add(c);return c;};
   cap(R*1.004,.62,irisM);cap(R*1.008,.3,pupil,8);
   const hi=new THREE.Mesh(new THREE.CircleGeometry(R*.1,5),shine);hi.position.set(R*.2,R*.22,R*.985);eye.add(hi);
   glows.push(cap(R*1.012,.66,glow(new THREE.MeshBasicMaterial({color:'#9ad8ff',transparent:true,opacity:0}))).material);
  }
  // The lid: a cap over the top half of the eyeball that rolls down over its front.
  const lid=new THREE.Group();eye.add(lid);
  const lidCap=new THREE.Mesh(new THREE.SphereGeometry(R*1.07,10,4,0,PI*2,0,PI/2+.08),lidM);lid.add(lidCap);
  if(!bare)for(let k=0;k<4;k++){const a=(k-1.5)*.42;const l=block(.0012,.009,.0012,lash,{parent:lid,x:Math.sin(a)*R*1.07,y:-.001,z:Math.cos(a)*R*1.07,shadow:false});l.rotation.set(.95,0,-a*.6);}
  lids.push(lid);
 }
 // Beak: upper beak fixed, lower beak hinged; a red mouth between them.
 const beakM=plastic(bare?'#e8b820':'#f0b830'),mouthM=plastic('#b83a3a');
 const by=bare?.07:.074,bz=bare?.05:.061;
 const upper=new THREE.Mesh(new THREE.ConeGeometry(.012,.022,5),beakM);upper.position.set(0,by,bz+.008);upper.rotation.x=PI/2+.5;upper.scale.set(1.25,1,.8);face.add(upper);
 const jaw=new THREE.Group();jaw.position.set(0,by-.006,bz);face.add(jaw);
 const lower=new THREE.Mesh(new THREE.ConeGeometry(.0095,.017,5),beakM);lower.position.set(0,-.003,.008);lower.rotation.x=PI/2+1.05;lower.scale.set(1.2,1,.7);jaw.add(lower);
 const mouth=block(.011,.005,.01,mouthM,{parent:face,y:by-.004,z:bz,shadow:false});
 // The speaker grille in a bare toy's belly.
 if(bare){const grill=prism(.017,.017,.004,white,{parent:body,sides:10,y:.045,z:.052,rx:PI/2-.15});
  for(let k=0;k<6;k++){const a=k/6*PI*2;block(.003,.003,.002,black,{parent:body,x:Math.sin(a)*.008,y:.045+Math.cos(a)*.008,z:.0545,rx:-.15,shadow:false});}
  block(.003,.003,.002,black,{parent:body,y:.045,z:.0548,rx:-.15,shadow:false});void grill;}
 const sockets={center:[0,.075,0],top:[0,.165,0],base:[0,0,0],eyes:[0,eyeY,eyeZ+.02],mouth:[0,by,bz+.02],front:[0,.07,.07],
  gripL:[-.078,.07,0],gripR:[.078,.07,0],grip:[0,-.012,-.01]};
 return {root,sockets,
  palmOrientations:{gripR:basis([0,1,0],[-1,0,0]),gripL:basis([0,1,0],[1,0,0]),grip:basis([0,0,1],[0,1,0])},
  gripCurl:{gripR:[.55,.75],gripL:[.55,.75],grip:[.45,.6]},
  elbowHints:{gripL:[-.6,-.5,.2],gripR:[.6,-.5,.2]},
  update(state,t=0){
   let shut=state.lids??0;
   for(const b of state.blink??[]){const d=t-b;if(d>=0&&d<.32)shut=Math.max(shut,d<.12?d/.12:d<.2?1:1-(d-.2)/.12);}
   for(const lid of lids)lid.rotation.x=-.42+shut*(PI/2+.5);
   const talk=state.talk??0,flap=talk>0?talk*(.55+.45*Math.sin(t*17.3+Math.sin(t*5.1)*2)):0;
   jaw.rotation.x=flap*.95;mouth.scale.y=1+flap*2.2;mouth.position.y=by-.004-flap*.004;
   const wig=(state.wiggle??0)*Math.sin(t*9.5)*.22;
   for(const {pivot,s} of ears)pivot.rotation.z=s*((state.ears??0)+wig);
   body.rotation.x=(state.tilt??0)+talk*.04*Math.sin(t*6.3);
   for(const m of glows)m.opacity=(state.glow??0)*.55*(1-shut);
  }};
}
