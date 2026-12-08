import * as THREE from 'three';
import { canvasTexture } from './kit.js';
import { block, coronaSprite, glow, panel, photoMat, prism } from './look/blocks.js';

const horizontal = -Math.PI/2;
/** Hand orientation from where its axes point in the prop's frame: fingers (hand -Y) and palm (hand -Z). */
function basis(fingers, palm) {
  const y=new THREE.Vector3(...fingers).negate(),z=new THREE.Vector3(...palm).negate(),x=new THREE.Vector3().crossVectors(y,z);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z));
}
const plastic = color => photoMat('plastic',{color,rough:.72});

function unit(value, name) {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(name + ' must be a finite number from 0 to 1');
  }
  return value;
}

/** Two physical sheets on a registration lightbox. Artwork belongs to the story. */
export function createLightbox({drawPage}={}) {
  if(typeof drawPage!=='function')throw new TypeError('A lightbox requires a drawPage callback');
  const root = new THREE.Group();
  const width=.32, depth=.44;
  block(.74,.034,.49,plastic('#344747'),{parent:root,y:.017});
  block(.72,.008,.47,photoMat('plastic',{color:'#eee7d3',emissive:'#fff4ce',emissiveIntensity:.45}),{parent:root,y:.038});
  panel(.732,.031,photoMat('lightbox-trim'),{parent:root,y:.018,z:.2453});
  panel(.165,.031,photoMat('lightbox-switch'),{parent:root,x:-.28,y:.018,z:.2455});
  panel(.732,.031,photoMat('lightbox-trim'),{parent:root,y:.018,z:-.2453,ry:Math.PI});
  const sheets = ['original','copy'].map((name,i)=>{
    const art=canvasTexture(640,880,drawPage);
    art.set(name);
    const material = new THREE.MeshStandardMaterial({map:art.texture,roughness:1,transparent:i===1});
    const sheet=panel(width,depth,material,{parent:root,y:.043+i*.001,rx:horizontal});
    return {art,sheet};
  });
  // A linen tester rests on the copy. The lens samples a subrectangle of the
  // same artwork, so its enlarged print stays registered during seeks and slides.
  const loupe=new THREE.Group();
  root.add(loupe);
  const radius=.055;
  const brass=photoMat('metal-panels',{color:'#ac9563',metal:.32});
  const rim=new THREE.Mesh(new THREE.RingGeometry(radius,radius+.007,16),brass);
  rim.rotation.x=horizontal;
  loupe.add(rim);
  const lensMap=sheets[1].art.texture.clone();
  lensMap.magFilter=THREE.NearestFilter;
  const magnification=1.88;
  lensMap.repeat.set(2*radius/(width*magnification),2*radius/(depth*magnification));
  const lens=new THREE.Mesh(new THREE.CircleGeometry(radius,16),new THREE.MeshBasicMaterial({map:lensMap}));
  lens.rotation.x=horizontal;
  loupe.add(lens);
  for(const x of [-radius,radius])block(.009,.026,.015,brass,{parent:loupe,x,y:-.013});
  sheets[0].sheet.position.x=-.17;
  sheets[1].sheet.position.x=.17;
  loupe.visible=false;
  const sockets={edge:[.17,.044,.2]};
  return {root,sockets,update(state){
    const slide=unit(state.registration??0,'registration');
    const transmission=unit(state.transmission??0,'transmission');
    const u=unit(state.lensU??.5,'lensU'),v=unit(state.lensV??.5,'lensV');
    const copy=sheets[1];
    const page=state.page??'copy';
    if(copy.art.state!==page){
      copy.art.set(page);
      lensMap.needsUpdate=true;
    }
    copy.sheet.position.x=.17-.34*slide;
    copy.sheet.material.opacity=1-.55*transmission;
    loupe.visible=Boolean(state.loupe);
    if(loupe.visible){
      loupe.position.set(copy.sheet.position.x+(u-.5)*width,.071,(v-.5)*depth);
      lensMap.offset.set(u-lensMap.repeat.x/2,1-v-lensMap.repeat.y/2);
    }
    sockets.edge[0]=copy.sheet.position.x;
  }};
}

// Sheets the output bay of the copier can show piled up, and the height of one in the pile.
const PILE=40,PILE_STEP=.001;
/**
 * Floor-standing multifunction copier with a hinged feeder and a recessed output bay. States: `feed`
 * 0..1 (a copy coming out), `outputPage`, `stack` (copies piled in the bay), `stackPage` (the top one).
 */
export function createCopier({drawPage}={}) {
  const root=new THREE.Group();
  const skin=(name,color='#ffffff')=>photoMat('copier-'+name,{color,rough:.76});
  const ivory=skin('shell','#eee7d8'), graphite=skin('feed-track','#484d50');
  const blue=skin('shell','#657c92');
  const part=(w,h,d,mat,x,y,z,parent=root)=>block(w,h,d,mat,{parent,x,y,z,
    geometry:new THREE.BoxGeometry(w,h,d)});
  const face=(name,w,h,x,y,z,parent=root,rx=0,ry=0,tint)=>panel(w,h,skin(name,tint),{parent,x,y,z,rx,ry});
  // Octagonal plan with a narrow sloped lip at both edges of each moulding.
  function housing(w,h,d,mat,x,y,z,parent=root){
    const bevel=Math.min(.009,h*.15),cut=Math.min(.035,d*.14);
    const outline=[[-w/2+cut,-d/2],[w/2-cut,-d/2],[w/2,-d/2+cut],[w/2,d/2-cut],
      [w/2-cut,d/2],[-w/2+cut,d/2],[-w/2,d/2-cut],[-w/2,-d/2+cut]];
    const shape=new THREE.Shape(outline.map(([u,v])=>new THREE.Vector2(u,-v)));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:h-2*bevel,bevelEnabled:true,
      bevelSize:bevel,bevelThickness:bevel,bevelSegments:1,steps:1});
    geometry.rotateX(-Math.PI/2);geometry.translate(0,-h/2+bevel,0);
    return block(w,h,d,mat,{geometry,parent,x,y,z});
  }
  housing(.62,.085,.57,graphite,0,.055,0);
  housing(.66,.59,.61,ivory,0,.385,0);
  for(const y of [.17,.36,.55]){
    housing(.622,.174,.044,ivory,0,y,.309);
    face('cassette',.34,.062,0,y+.025,.341);
  }
  face('service',.53,.52,.342,.39,0,root,0,Math.PI/2);
  face('service',.53,.52,-.342,.39,0,root,0,-Math.PI/2);
  housing(.67,.16,.17,graphite,0,.76,-.22);
  housing(.155,.16,.46,blue,-.252,.76,.075);
  face('vent',.105,.105,-.252,.763,.316);
  part(.48,.014,.41,graphite,.085,.684,.06);
  face('rollers',.44,.044,.07,.744,-.126);
  for(const x of [-.09,.055,.20]){
    const wheel=new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.057,8),graphite);
    wheel.rotation.z=Math.PI/2;wheel.position.set(x,.729,-.109);root.add(wheel);
  }
  housing(.71,.065,.65,ivory,0,.8725,0);
  part(.48,.006,.42,plastic('#5d8585'),-.055,.908,-.035);
  let original,output;
  if(drawPage){
    const page=canvasTexture(640,880,drawPage);
    page.set('original');
    original=page;
    const printed=canvasTexture(640,880,drawPage);
    printed.set('original');
    const sheet=panel(.245,.31,new THREE.MeshStandardMaterial({map:printed.texture,roughness:1}),
      {parent:root,x:.07,y:.697,rx:horizontal});
    // Copies pile up in the output bay: `stack` sheets, the top one printed with `stackPage`. A sheet
    // that comes out (`feed`) slides over the pile; set `stack` up by one when it has landed.
    const top=canvasTexture(640,880,drawPage);
    top.set('original');
    const pile=new THREE.Group();pile.position.set(.07,.6915,.045);root.add(pile);
    const paper=photoMat('paper',{color:'#f2efe6',rough:1});
    const leaves=Array.from({length:PILE},(_,i)=>{
      const leaf=block(.245,.0008,.31,paper,{parent:pile,y:i*PILE_STEP+.0004,shadow:false});
      leaf.rotation.y=((i*7919)%13-6)*.004;leaf.position.x=((i*104729)%11-5)*.0007;leaf.visible=false;return leaf;
    });
    const face=panel(.245,.31,new THREE.MeshStandardMaterial({map:top.texture,roughness:1}),{parent:pile,rx:horizontal});
    face.visible=false;
    output={printed,sheet,top,leaves,face};
    panel(.255,.355,new THREE.MeshStandardMaterial({map:page.texture,roughness:1}),
      {parent:root,x:-.055,y:.912,z:-.035,rx:horizontal});
  }
  // Scan lamp under the glass: additive strip and a point light; `scan` moves it along the platen.
  const lampMat=glow(new THREE.MeshBasicMaterial({color:'#c8fff0'}));
  const lamp=block(.47,.008,.035,lampMat,{parent:root,x:-.055,y:.913,z:-.24,shadow:false});
  const lampLight=new THREE.PointLight('#d8fbff',0,.9);lampLight.position.set(0,.04,0);lamp.add(lampLight);
  lamp.visible=false;
  const lid=new THREE.Group();
  lid.position.set(-.055,.915,-.26);
  root.add(lid);
  housing(.54,.052,.49,ivory,0,.026,.245,lid);
  housing(.50,.054,.39,ivory,0,.075,.22,lid);
  face('feeder',.462,.056,0,.076,.426,lid);
  housing(.18,.083,.365,blue,-.144,.123,.21,lid);
  face('vent',.12,.051,-.145,.122,.404,lid);
  part(.255,.018,.305,graphite,.08,.106,.213,lid);
  face('feed-track',.249,.293,.08,.116,.213,lid,horizontal,0,'#767e84');
  for(const x of [-.042,.202])part(.012,.035,.22,ivory,x,.126,.19,lid);
  face('guide',.238,.033,.08,.127,.083,lid);
  const controls=new THREE.Group();
  controls.position.set(.19,.93,.29);
  controls.rotation.x=.34;
  root.add(controls);
  housing(.31,.030,.175,blue,0,0,0,controls);
  housing(.164,.009,.095,graphite,-.053,.017,-.007,controls);
  face('keys',.096,.043,.091,.021,-.024,controls,horizontal);
  face('options',.126,.024,-.055,.019,.059,controls,horizontal);
  const screen=canvasTexture(384,160,(ctx,mode)=>{
    ctx.fillStyle='#aec2ae';ctx.fillRect(0,0,384,160);
    ctx.fillStyle='#344b53';ctx.fillRect(0,0,384,64);
    ctx.fillStyle='#d6f8e9';ctx.font='bold 30px Arial';
    ctx.fillText('Scan to PDF',14,44);
    ctx.font='18px Arial';ctx.textAlign='right';ctx.fillText('Job settings',368,42);ctx.textAlign='left';
    ctx.fillStyle='#768b82';ctx.fillRect(12,73,360,2);
    ctx.fillStyle='#243a3b';ctx.font='bold 40px Arial';ctx.fillText(mode,16,133);
  },{pixel:3,levels:6});
  screen.set('READY');
  panel(.148,.077,new THREE.MeshBasicMaterial({map:screen.texture}),{parent:controls,x:-.053,y:.023,z:-.007,rx:horizontal});
  housing(.044,.009,.027,graphite,.103,.018,.04,controls);
  housing(.037,.007,.021,skin('shell','#84b097'),.103,.025,.04,controls);
  return {root,sockets:{start:[.293,.947,.332],glass:[-.055,.913,-.035]},update(state){
    original?.set(state.inputPage??'original');
    if(output){
      const feed=unit(state.feed??0,'feed');
      output.printed.set(state.outputPage??'copy');
      const n=Math.max(0,Math.min(PILE,Math.round(state.stack??0)));
      output.leaves.forEach((leaf,i)=>{leaf.visible=i<n;});
      output.face.visible=n>0;
      if(n>0){const last=output.leaves[n-1];output.face.position.set(last.position.x,n*PILE_STEP+.0002,0);output.face.rotation.z=last.rotation.y;output.top.set(state.stackPage??'copy');}
      output.sheet.visible=feed>0;
      output.sheet.scale.y=feed;
      output.sheet.position.y=.697+n*PILE_STEP;
      output.sheet.position.z=-.11+.155*feed;
    }
    lid.rotation.x=-1.24*unit(state.open??0,'open');
    const scan=unit(state.scan??0,'scan');
    lamp.visible=scan>0&&scan<1;lamp.position.z=-.24+.41*scan;lampLight.intensity=lamp.visible?.5:0;
    screen.set(state.mode??'READY');
  }};
}

/**
 * A loose sheet lying flat, its artwork drawn by the story: `drawPage(ctx, page, width, height)`.
 * Options `width`, `depth` in metres and `pixels` (canvas width). State `page` selects the artwork.
 */
export function createSheet({drawPage,width=.21,depth=.297,pixels=1024}={}) {
  if(typeof drawPage!=='function')throw new TypeError('A sheet requires a drawPage callback');
  const root=new THREE.Group();
  const art=canvasTexture(pixels,Math.round(pixels*depth/width),drawPage);
  art.set('default');
  art.texture.magFilter=THREE.NearestFilter;
  // A sheet has thickness: props rest on their lowest point, so a bare plane would sit in the floor.
  block(width,.002,depth,photoMat('paper',{color:'#e8e2d2'}),{parent:root,y:.001,shadow:false});
  const face=panel(width,depth,new THREE.MeshStandardMaterial({map:art.texture,roughness:1}),{parent:root,y:.0025,rx:horizontal});
  // Two millimetres above a floor, received shadows would band (acne); the sheet only lights.
  face.receiveShadow=false;
  return {root,sockets:{center:[0,.0025,0],edge:[width*.30,.034,-depth*.40]},update(state){art.set(state.page??'default');}};
}

/**
 * A rubber stamp: octagonal knob, neck, wooden block and a rubber pad. The pad face and the index
 * print on top of the block come from `drawFace(ctx, face, width, height)`; state `face` selects it.
 * With `handle: false` it is a bare type block (a sort) whose face looks up; it is gripped at its back,
 * so a held block shows its face. `size` is the block width.
 */
export function createStamp({drawFace,size=.11,handle=true}={}) {
  if(typeof drawFace!=='function')throw new TypeError('A stamp requires a drawFace callback');
  const root=new THREE.Group();
  const wood=photoMat('wood',{color:'#b88b5e'}),pad=photoMat('rubber-cup',{color:'#5a4038'});
  const art=canvasTexture(128,128,drawFace);
  art.set('default');
  art.texture.magFilter=THREE.NearestFilter;
  const print=new THREE.MeshStandardMaterial({map:art.texture,roughness:.9});
  if(handle){
    block(size,.012,size,pad,{parent:root,y:.006});
    panel(size*.94,size*.94,print,{parent:root,y:-.0005,rx:Math.PI/2});
    block(size,.04,size,wood,{parent:root,y:.032});
    panel(size*.8,size*.8,print,{parent:root,y:.0525,rx:horizontal});
    prism(.016,.02,.045,wood,{parent:root,y:.075});
    prism(.03,.026,.04,wood,{parent:root,y:.115});
    return {root,sockets:{grip:[0,.125,0],face:[0,0,0],top:[0,.135,0]},update(state){art.set(state.face??'default');}};
  }
  const metal=photoMat('metal-panels',{color:'#8e8778',metal:.5,rough:.5});
  block(size,.03,size,metal,{parent:root,y:.015});
  panel(size*.94,size*.94,print,{parent:root,y:.0305,rx:horizontal});
  return {root,sockets:{grip:[0,0,0],face:[0,.03,0],top:[0,.03,0]},update(state){art.set(state.face??'default');}};
}

/**
 * A wooden type case: a shallow tray divided into `cols` × `rows` cells, each holding a stamp whose
 * index print comes from `drawIndex(ctx, cell, width, height)`. Cells listed in `empty` stay empty
 * (for a stamp prop that is taken out). Sockets `cell0`… sit on the floor of each cell.
 */
export function createTypeCase({drawIndex,cols=5,rows=2,cell=.13,empty=[]}={}) {
  const root=new THREE.Group();
  const wood=photoMat('wood',{color:'#9a7048'}),dark=photoMat('wood',{color:'#6e4c30'});
  const w=cols*cell,d=rows*cell;
  block(w+.03,.02,d+.03,dark,{parent:root,y:.01});
  for(let i=0;i<=cols;i++)block(.015,.06,d+.03,wood,{parent:root,x:-w/2+i*cell,y:.05});
  for(let j=0;j<=rows;j++)block(w+.03,.06,.015,wood,{parent:root,y:.05,z:-d/2+j*cell});
  const sockets={};
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const n=j*cols+i,x=-w/2+(i+.5)*cell,z=-d/2+(j+.5)*cell;
    sockets['cell'+n]=[x,.02,z];
    if(empty.includes(n)||typeof drawIndex!=='function')continue;
    const s=createStamp({drawFace:(ctx,_,cw,ch)=>drawIndex(ctx,n,cw,ch),size:cell*.75});
    s.update({});s.root.position.set(x,.02,z);root.add(s.root);
  }
  return {root,sockets,update(){}};
}

/**
 * A scan lamp: a long housing with a glowing strip under it and the band of light it casts on the
 * surface `drop` metres below, all additive geometry, plus a point light. Option `length` along X. State `on` (0..1) dims the lamp.
 */
export function createScanBar({length=2,drop=.9,color='#bff4ff'}={}) {
  const root=new THREE.Group();
  const housing=photoMat('metal-panels',{color:'#3e454b',metal:.4,rough:.6});
  block(length,.07,.1,housing,{parent:root,y:.035});
  const stripMat=glow(new THREE.MeshBasicMaterial({color}));
  const strip=block(length*.97,.012,.035,stripMat,{parent:root,y:-.004,shadow:false});
  // Where the lamp lights the page: a narrow additive band on the surface below.
  const fanMat=glow(new THREE.MeshBasicMaterial({color,transparent:true,opacity:.55}));
  const fan=new THREE.Mesh(new THREE.PlaneGeometry(length*.97,.07),fanMat);
  fan.rotation.x=-Math.PI/2;fan.position.y=-drop+.004;root.add(fan);
  const light=new THREE.PointLight(color,3,drop*2.2);light.position.y=-.08;root.add(light);
  const base=new THREE.Color(color);
  return {root,sockets:{strip:[0,-.01,0]},update(state){
    const on=unit(state.on??1,'on');
    stripMat.color.copy(base).multiplyScalar(on);fanMat.opacity=.55*on;light.intensity=3*on;
    strip.visible=fan.visible=on>0;
  }};
}

/**
 * A bound stack of printed sheets. Loose sheets are separate carryable objects. `drawTop(ctx, w, h)`
 * prints the top sheet (a year on a block of tear-off calendar pages); `band` sets the spacing of the
 * darker bands down its sides. Sockets `gripL` and `gripR` are the middles of its left and right sides,
 * for carrying it in both hands.
 */
export function createPaperStack({width=.21,depth=.297,height=1,drawTop=null,band:bandStep=.09}={}) {
  const root=new THREE.Group(),stack=new THREE.Group();root.add(stack);
  const paper=photoMat('paper',{color:'#cdc5b2'}),band=photoMat('paper',{color:'#a59c88'});
  // The block itself carries what is stacked on it.
  block(width,height,depth,paper,{parent:stack,y:height/2,tile:.3}).userData.support=true;
  for(let y=bandStep*.66;y<height;y+=bandStep)block(width+.004,.006,depth+.004,band,{parent:stack,y,tile:.3});
  if(drawTop){
    const px=256,art=canvasTexture(px,Math.round(px*depth/width),(ctx,_,w,h)=>drawTop(ctx,w,h),{pixel:2});art.set(1);
    panel(width*.98,depth*.98,new THREE.MeshStandardMaterial({map:art.texture,roughness:.9}),{parent:stack,y:height+.0015,rx:-Math.PI/2});
  }
  return {root,sockets:{top:[0,height,0],gripL:[-width/2,height*.5,0],gripR:[width/2,height*.5,0],center:[0,height/2,0]}};
}

/**
 * Falling code: columns of glowing digits that stream down through a volume `width` × `height` ×
 * `depth`, additive. Each column scrolls one shared glyph strip at its own speed from story time, so
 * seeking shows the same picture. Options `columns`, `glyphs`, `color`, `seed`; `clear` [halfWidth,
 * fromZ] keeps a lane free in front of the origin (columns there move out to the sides) so the rain
 * does not cover a subject. State `on` (0..1) dims it, `speed` scales the fall.
 */
export function createGlyphRain({width=3,height=2,depth=2,columns=60,glyphs='0123456789',color='#7dff9a',seed=1,clear=null}={}) {
  const root=new THREE.Group();
  let s=seed>>>0;const rand=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
  const rows=24,cw=32,ch=40;
  const strip=canvasTexture(cw,ch*rows,(ctx,_,w,h)=>{
    ctx.clearRect(0,0,w,h);ctx.font='bold 34px monospace';ctx.textAlign='center';ctx.textBaseline='middle';
    // One streak per strip: a white head at the bottom and a green tail fading upward, then a gap.
    for(let i=0;i<rows;i++){
      const k=i/rows,tail=k<.62?k/.62:0;if(!tail)continue;
      ctx.fillStyle=tail>.95?'#e8ffe8':`rgba(${tail>.8?160:60},255,${tail>.8?170:110},${tail})`;
      ctx.fillText(glyphs[(i*7+3)%glyphs.length],w/2,(i+.5)*ch);
    }
  });
  strip.set(1);
  strip.texture.wrapT=THREE.RepeatWrapping;strip.texture.magFilter=THREE.NearestFilter;
  const tint=new THREE.Color(color);
  const cols=[];
  for(let i=0;i<columns;i++){
    const texture=strip.texture.clone();texture.needsUpdate=true;
    const len=height*(.45+rand()*.55),cell=.045+rand()*.04;
    texture.repeat.set(1,len/(cell*rows));
    const material=glow(new THREE.MeshBasicMaterial({map:texture,color:tint,transparent:true,opacity:1,side:THREE.DoubleSide}));
    const mesh=new THREE.Mesh(new THREE.PlaneGeometry(cell*.8,len),material);
    mesh.position.set((rand()-.5)*width,height-len/2-rand()*(height-len),(rand()-.5)*depth);
    if(clear&&Math.abs(mesh.position.x)<clear[0]&&mesh.position.z>clear[1]){
      const side=mesh.position.x<0?-1:1;mesh.position.x=side*(clear[0]+rand()*(width/2-clear[0]));
    }
    root.add(mesh);
    cols.push({mesh,texture,material,speed:(.5+rand()*1.1)/(cell*rows),phase:rand()});
  }
  return {root,sockets:{},update(state,t=0){
    const on=unit(state.on??1,'on'),speed=state.speed??1;
    root.visible=on>0;
    for(const c of cols){c.texture.offset.y=(c.phase+t*c.speed*speed)%1;c.material.opacity=on;}
  }};
}

/**
 * An upright glowing card, `width` × `height`, with artwork from `drawFace(ctx, face, w, h)`, lit
 * by itself (a screen or a hologram). State `face` selects the artwork, `on` (0..1) fades it.
 */
export function createGlowCard({drawFace,width=.2,height=.26,pixels=256}={}) {
  if(typeof drawFace!=='function')throw new TypeError('A glow card requires a drawFace callback');
  const root=new THREE.Group();
  const art=canvasTexture(pixels,Math.round(pixels*height/width),drawFace);
  art.set('default');art.texture.magFilter=THREE.NearestFilter;
  const material=new THREE.MeshBasicMaterial({map:art.texture,transparent:true,toneMapped:false,side:THREE.DoubleSide});
  panel(width,height,material,{parent:root,y:height/2});
  // Projected or emitted light, not a body: it rests on nothing, so the physical checks skip it.
  // Device state: `face`, the picture shown.
  return {root,states:['face'],sockets:{center:[0,height/2,0]},update(state){
    art.set(state.face??'default');const on=unit(state.on??1,'on');material.opacity=on;root.visible=on>0;
  }};
}

/**
 * A framed wall map. The story draws the printed map and whatever is drawn on it by hand with
 * `drawMap(ctx, ink, width, height)`: `ink` (state, 0..1, in steps of 1/500) is how much of the hand
 * drawing is done, so a circle can be drawn stroke by stroke. Hangs facing +Z, centred on its origin.
 *
 * Positions on the map are given as [u, v], fractions of its width and height from the top left.
 * `marks` names positions; each is a socket on the map surface. `pins` are push pins stuck into marks
 * ({at, color}); state `pin_<name>` (0..1) pushes a pin in. `threads` are lines of light running from one
 * mark to another in an arc off the surface ({from, to, color, lift}); state `thread_<name>` (0..1) is
 * how far the light has run and `glow_<name>` (0..1, default 1) its brightness, so a thread can die
 * out. `ring` ({at, color}) is a ring of light spreading over the map from a mark; state `ring` is its
 * radius as a fraction of the map width and `ringGlow` (0..1) its brightness. Light is additive geometry.
 */
export function createWallMap({drawMap,width=1.6,height=1.2,pixels=1400,marks={},pins={},threads={},ring=null,frame='#5a3a24'}={}) {
  if(typeof drawMap!=='function')throw new TypeError('A wall map requires a drawMap callback');
  const root=new THREE.Group();
  const art=canvasTexture(pixels,Math.round(pixels*height/width),drawMap);
  art.set(0);art.texture.magFilter=THREE.NearestFilter;
  const at=([u,v],lift=0)=>new THREE.Vector3((u-.5)*width,(.5-v)*height,.012+lift);
  // Backing board, the printed face, a wooden frame.
  block(width+.02,height+.02,.01,photoMat('paper',{color:'#d8d0bc'}),{parent:root,z:.005});
  const face=panel(width,height,new THREE.MeshStandardMaterial({map:art.texture,roughness:.95}),{parent:root,z:.0105});
  face.receiveShadow=true;
  const wood=photoMat('wood',{color:frame,rough:.6}),bar=.035;
  for(const [w,h,x,y] of [[width+bar*2,bar,0,height/2+bar/2],[width+bar*2,bar,0,-height/2-bar/2],[bar,height,-width/2-bar/2,0],[bar,height,width/2+bar/2,0]])
    block(w,h,.025,wood,{parent:root,x,y,z:.0125,tile:.4});
  const sockets={center:[0,0,.012]},palmOrientations={},gripCurl={};
  for(const [name,uv] of Object.entries(marks))sockets[name]=at(uv).toArray();
  // A pin is pushed in with the fingertips: socket `<pin>Pin` just off the map, palm to the wall, fingers up.
  const push=basis([0,1,0],[0,0,-1]);
  // `<pin>Near` is a forearm's length out in front of it, where a hand lines up before it pushes.
  for(const [name,spec] of Object.entries(pins)){
    const uv=marks[spec.at]??[.5,.5];
    sockets[name+'Pin']=at(uv,.065).toArray();sockets[name+'Near']=at(uv,.22).toArray();
    for(const k of [name+'Pin',name+'Near']){palmOrientations[k]=push;gripCurl[k]=[.5,.6];}
  }
  const mark=name=>{const uv=marks[name];if(!uv)throw new Error(`Wall map: unknown mark "${name}"`);return uv;};
  // Push pins: a plastic head on a steel needle, pushed in from the front.
  const pinMeshes={};
  const steel=photoMat('metal-panels',{color:'#c8ccd0',metal:.6,rough:.35});
  for(const [name,spec] of Object.entries(pins)){
    const g=new THREE.Group();g.position.copy(at(mark(spec.at)));root.add(g);
    const head=new THREE.Group();head.rotation.x=Math.PI/2;g.add(head);
    prism(.0016,.0016,.018,steel,{parent:head,y:.009,sides:6,shadow:false});
    prism(.008,.006,.012,photoMat('plastic',{color:spec.color??'#c03030',rough:.4}),{parent:head,y:.022,sides:8});
    prism(.004,.007,.006,photoMat('plastic',{color:spec.color??'#c03030',rough:.4}),{parent:head,y:.031,sides:8});
    pinMeshes[name]=g;
  }
  // Threads of light: a thin additive tube, drawn up to its progress, with a bright head.
  const threadParts={};
  for(const [name,spec] of Object.entries(threads)){
    const a=at(mark(spec.from)),b=at(mark(spec.to)),len=a.distanceTo(b);
    const mid=a.clone().add(b).multiplyScalar(.5);mid.z+=len*(spec.lift??.18);
    const curve=new THREE.QuadraticBezierCurve3(a,mid,b),segments=48,radial=5;
    const color=new THREE.Color(spec.color??'#fff2b0');
    const core=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,.0035,radial,false),glow(new THREE.MeshBasicMaterial({color,transparent:true})));
    const halo=new THREE.Mesh(new THREE.TubeGeometry(curve,segments,.011,radial,false),glow(new THREE.MeshBasicMaterial({color,transparent:true,opacity:.28})));
    const spark=coronaSprite(spec.color??'#fff2b0',.07,{parent:root});
    root.add(core,halo);threadParts[name]={core,halo,spark,curve,segments,radial,color};
  }
  // The ring of light: a bright band with a faint wide halo, lying just off the map.
  let ringParts=null;
  if(ring){
    const c=at(mark(ring.at),.004),color=new THREE.Color(ring.color??'#fff2b0');
    const band=new THREE.Mesh(new THREE.RingGeometry(.985,1,96),glow(new THREE.MeshBasicMaterial({color,transparent:true,side:THREE.DoubleSide})));
    const halo=new THREE.Mesh(new THREE.RingGeometry(.9,1.02,96),glow(new THREE.MeshBasicMaterial({color,transparent:true,opacity:.25,side:THREE.DoubleSide})));
    for(const m of [band,halo]){m.position.copy(c);root.add(m);}
    ringParts={band,halo};
  }
  return {root,sockets,palmOrientations,gripCurl,update(state){
    art.set(Math.round(unit(state.ink??0,'ink')*500)/500);
    for(const [name,g] of Object.entries(pinMeshes)){
      const p=unit(state['pin_'+name]??0,'pin_'+name);g.visible=p>0;
      // Pushed in: the pin comes from a few centimetres out and lands in the map.
      g.position.z=.012+(1-p)*.05;g.scale.setScalar(.6+.4*p);
    }
    for(const [name,t] of Object.entries(threadParts)){
      const p=unit(state['thread_'+name]??0,'thread_'+name),g=unit(state['glow_'+name]??1,'glow_'+name);
      const n=Math.floor(p*t.segments)*t.radial*6;
      for(const m of [t.core,t.halo]){m.geometry.setDrawRange(0,n);m.visible=n>0&&g>0;}
      t.core.material.opacity=g;t.halo.material.opacity=.28*g;
      t.spark.visible=p>0&&p<1&&g>0;if(t.spark.visible)t.spark.position.copy(t.curve.getPoint(p));
      t.spark.material.opacity=g;
    }
    if(ringParts){
      const r=Math.max(1e-4,(state.ring??0)*width),g=unit(state.ringGlow??0,'ringGlow');
      for(const m of [ringParts.band,ringParts.halo]){m.scale.setScalar(r);m.visible=g>0&&r>1e-3;}
      ringParts.band.material.opacity=g;ringParts.halo.material.opacity=.25*g;
    }
  }};
}

/**
 * A felt-tip marker: a slim plastic body with a cap on its back end, tip at the origin, pointing -Y with
 * its back end leaning `lean` radians towards +Z (the writer sits on the +Z side), or pointing -Z with
 * `forward` (to write on a wall: turn the prop so -Z faces the wall).
 *
 * Held like a pen: the fingers run along the body towards the tip and the marker lies in front of the
 * palm, so the fingers curl onto it near the tip. The hand's origin sits behind the marker, on the far
 * side from the palm; the grip socket is that point, not a point on the marker's axis.
 */
export function createMarker({color='#1e2a6a',forward=false,lean=.45}={}) {
  const outer=new THREE.Group(),root=new THREE.Group();outer.add(root);root.rotation.x=forward?Math.PI/2:lean;
  const body=photoMat('plastic',{color:'#e8e4da',rough:.5}),cap=photoMat('plastic',{color,rough:.45});
  prism(.0035,.0015,.012,photoMat('plastic',{color:'#20202a',rough:.6}),{parent:root,y:.006,sides:6});
  prism(.007,.0055,.012,cap,{parent:root,y:.018,sides:6});
  prism(.0075,.0075,.1,body,{parent:root,y:.074,sides:6});
  prism(.008,.008,.025,cap,{parent:root,y:.136,sides:6});
  // In the marker's own frame: fingers towards the tip (-Y), palm facing +Z (the writer's side, down
  // once the marker leans back), the hand's origin 2.6 cm behind the marker and 11 cm up from the tip.
  const turn=new THREE.Quaternion().setFromEuler(root.rotation);
  const hold=turn.clone().multiply(basis([0,-1,0],[0,0,1]));
  const grip=new THREE.Vector3(0,.11,-.026).applyQuaternion(turn).toArray(),back=new THREE.Vector3(0,.148,0).applyQuaternion(turn).toArray();
  return {root:outer,sockets:{tip:[0,0,0],grip,back},palmOrientations:{grip:hold},gripCurl:{grip:[.5,.65]}};
}
