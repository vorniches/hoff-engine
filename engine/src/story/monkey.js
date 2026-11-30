import * as THREE from 'three';
import { mat } from './kit.js';
import { photoMat } from './look/blocks.js';

/**
 * Chimpanzee, a prop with its own rig. Origin at the feet, facing +Z, sitting on its haunches with its
 * knuckles down. Faceted parts share a pixel atlas sampled from the character reference.
 *
 * Numeric state channels (0..1, they tween with `set`) blend attitudes on top of the sit:
 *   type   hammering a keyboard in front of it
 *   cheer  arms up, bouncing
 *   reach  right arm stretched forward, body leaning in
 *   hold   right hand up in front of the face (looking at what it holds)
 *   toss   right arm flung up and back over the shoulder
 *   hang   hanging from both hands; the origin is then the grip (place it under a ceiling)
 *   peek   upside down, head first through an opening; the origin is then the eyes
 *   grin   bared teeth
 *   glow   eyes glow in the dark
 *   look   head turn, radians (positive: to its left)
 * Options `shades` (dark glasses) and `coat` (a colour that tints worn leather: a long coat with a raised
 * collar, its skirt spread on the ground around the sitting chimp) dress it up; without them it is the accepted chimp.
 * Story time drives the typing, bouncing and breathing, so seeking shows the same picture.
 * Sockets `handR`, `handL` and `head` follow the animated body; `holdR` is a point just in front of
 * the right fist, where a held flat thing shows instead of hiding in the hand.
 */
const SEGS=7,COLS=4;

/** Replace the UVs of a coat piece with a wrap around its Y axis at a fixed world scale (`tile` metres per repeat). */
function wrapUV(g,tile=.12){
 const p=g.attributes.position,uv=[];
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);uv.push(Math.atan2(x,z)*Math.max(r,.05)/tile,y/tile);}
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
}

/** Loft through horizontal sections [y, halfWidth, front, back, zShift]; seam at the back, a flat panel at the front. */
function loft(rows,tile){
 const pos=[],uv=[],idx=[],y0=rows[0][0],y1=rows.at(-1)[0];
 const ring=r=>{const [y,w,f,b,dz=0]=r;const out=[];for(let i=0;i<=SEGS;i++){const a=i/SEGS*Math.PI*2,c=Math.cos(a);out.push([Math.sin(a)*w,y,dz-c*(c>0?b:f)]);}return out;};
 const U=u=>(tile+.01+.98*u)/COLS;
 rows.forEach((r,j)=>{ring(r).forEach((p,i)=>{pos.push(...p);uv.push(U(i/SEGS),.52+.47*(r[0]-y0)/(y1-y0||1));});});
 const n=SEGS+1;
 for(let j=0;j<rows.length-1;j++)for(let i=0;i<SEGS;i++){const a=j*n+i,b=a+1,c=a+n,d=c+1;idx.push(a,c,b,b,c,d);}
 // Caps: fans to the centre of the first and last section.
 for(const [j,top] of [[0,false],[rows.length-1,true]]){
  const [y,,f,b,dz=0]=rows[j],centre=pos.length/3;pos.push(0,y,dz+(f-b)/2);uv.push(U(.5),top?.99:.52);
  for(let i=0;i<SEGS;i++){const a=j*n+i;top?idx.push(centre,a+1,a):idx.push(centre,a,a+1);}
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();return g;
}

// Each horizontal slice follows the jaw, muzzle, eye sockets or crown. The
// front vertices sample matching landmarks in the leveled reference crop.
// The remaining panels close the skull with the same fur used on the body.
function skull(){
 const positions=[],uvs=[];
 const slices=[
  // height, half width, front depth, temple depth, back depth, UV left/center/right, UV height
  [-.065,.075,.078,.012,-.065,89,182,315,291],
  [-.033,.145,.153,.018,-.105,55,185,360,287],
  [.033,.14,.182,.033,-.118,72,209,348,224],
  [.079,.12,.159,.023,-.123,91,222,331,167],
  [.112,.105,.121,.014,-.12,107,224,305,131],
  [.138,.108,.099,.005,-.115,107,218,296,104],
  [.16,.105,.115,.001,-.108,120,218,286,85],
  [.19,.086,.085,-.008,-.09,142,209,270,61],
  [.223,.043,.01,-.023,-.064,160,196,245,42],
 ];
 const rings=slices.map(([y,w,z,side,back,l,c,r,v])=>{
  const point=(x,d,u)=>({position:[x,y,d],uv:[.5+u/850,1-v/380]});
  return [point(-w,side,l),point(-w*.71,z-.022,(l+c)*.5),
   point(0,z,c),point(w*.71,z-.022,(r+c)*.5),point(w,side,r),
   point(w*.72,back,0),point(-w*.72,back,0)];
 });
 function triangle(points,uv=points.map(p=>p.uv)){
  points.forEach((p,i)=>{positions.push(...p.position);uvs.push(...uv[i]);});
 }
 for(let j=1;j<rings.length;j++){
  const below=rings[j-1],above=rings[j];
  for(let i=0;i<below.length;i++){
   const n=(i+1)%below.length;
   const first=[below[i],below[n],above[i]],second=[below[n],above[n],above[i]];
   if(i<4){triangle(first);triangle(second);}
   else{
    const lo=.52+.47*(j-1)/(rings.length-1),hi=.52+.47*j/(rings.length-1);
    triangle(first,[[.005,lo],[.245,lo],[.005,hi]]);
    triangle(second,[[.245,lo],[.245,hi],[.005,hi]]);
   }
  }
 }
 for(const [ring,top] of [[rings[0],false],[rings.at(-1),true]]){
  for(let i=1;i<ring.length-1;i++){
   triangle(top?[ring[0],ring[i],ring[i+1]]:[ring[0],ring[i+1],ring[i]],[[.01,.55],[.23,.7],[.12,.9]]);
  }
 }
 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
 g.computeVertexNormals();return g;
}

const GRADE=new THREE.Color('#e6e8de');
const atlas=new THREE.Texture();
atlas.name='Chimpanzee atlas';atlas.colorSpace=THREE.SRGBColorSpace;
atlas.magFilter=THREE.NearestFilter;atlas.minFilter=THREE.LinearMipmapLinearFilter;
let loading;
export function loadMonkeyTexture(){
 if(!loading){
  const url=new URL('./textures/reference-ape.png',import.meta.url);
  loading=new THREE.ImageLoader().loadAsync(url.href).then(image=>{atlas.image=image;atlas.needsUpdate=true;}).catch(error=>{loading=undefined;throw error;});
 }
 return loading;
}

export function createMonkey({tint='#ffffff',skin='#ffffff',hands='#ffffff',scale=.85,seed=0,shades=false,coat=null}={}){
 const root=new THREE.Group(),rig=new THREE.Group();root.add(rig);rig.scale.setScalar(scale);
 if(typeof document!=='undefined')loadMonkeyTexture();
 const F=new THREE.MeshStandardMaterial({map:atlas,color:tint,roughness:1,flatShading:true});
 const S=F.clone(),Hm=F.clone();
 S.color.set(skin);Hm.color.set(hands);
 // The office light and tone mapping push the atlas towards rust; this grade pulls it back to the
 // reference's dark brown fur and pink-beige skin.
 for(const m of [F,S,Hm])m.color.multiply(GRADE);
 const teethM=mat('#d5bda4',{rough:.8});
 const pivot=(parent,x,y,z)=>{const g=new THREE.Group();g.position.set(x,y,z);parent.add(g);return g;};
 const part=(parent,geo,material)=>{const m=new THREE.Mesh(geo,material);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m;};
 // A limb segment hanging down from its pivot: sections from the joint to the next one.
 const segment=(parent,len,r0,r1)=>part(parent,loft([[-len-.01,r1,r1,r1],[.01,r0,r0,r0]],0),F);

 const hips=pivot(rig,0,.2,0);
 const torso=loft([[-.05,.12,.1,.1],[.12,.17,.15,.14],[.31,.215,.16,.15,-.02],[.375,.202,.135,.14,-.016],[.43,.09,.075,.08,-.01]],0).toNonIndexed();
 // Project the chest texture across the pectorals and belly. Separate UVs
 // at the flank keep the back and shoulders covered in fur.
 const bodyPos=torso.attributes.position,bodyUV=torso.attributes.uv;
 for(let i=0;i<bodyPos.count;i+=3){
  if([i,i+1,i+2].every(j=>bodyPos.getZ(j)>-.005)){
   for(let j=i;j<i+3;j++){
    bodyUV.setXY(j,.25+bodyPos.getX(j)*1.14,.01+.475*(bodyPos.getY(j)+.05)/.48);
   }
  }
 }
 part(hips,torso,F);
 const neck=pivot(hips,0,.4,.02);
 const head=pivot(neck,0,.04,.02);
 // Head: small skull, heavy brow, the muzzle pushed forward.
 part(head,skull(),F);
 for(const side of [-1,1]){
  const geo=new THREE.SphereGeometry(1,7,4);
  const pos=geo.attributes.position,uv=geo.attributes.uv;
  for(let i=0;i<pos.count;i++){
   uv.setXY(i,.5+(337+side*pos.getX(i)*29)/850,1-(132-pos.getY(i)*37)/380);
  }
  const ear=part(head,geo,S);
  ear.position.set(side*.128,.128,-.014);
  ear.scale.set(.053,.058,.028);ear.rotation.z=-side*.35;
 }
 const teeth=pivot(head,0,.026,.181);
 for(let i=-2;i<=2;i++){
  const tooth=part(teeth,new THREE.BoxGeometry(.019,.011,.008),teethM);
  tooth.position.set(i*.02,.001,.003-Math.abs(i)*.0045);
  tooth.rotation.y=i*.09;
 }
 const glowM=new THREE.MeshBasicMaterial({color:'#ffd36a',toneMapped:false});
 const glowEyes=[-1,1].map(s=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.022,.014,.01),glowM);m.position.set(s*.042,.138,.093);m.visible=false;head.add(m);return m;});

 const arm=s=>{
  const shoulder=pivot(hips,s*.172,.34,.0);
  segment(shoulder,.22,.077,.056);
  const elbow=pivot(shoulder,0,-.22,0);
  segment(elbow,.21,.059,.043);
  const hand=pivot(elbow,0,-.22,0);
  part(hand,loft([[-.093,.039,.038,.03],[-.068,.052,.051,.036],[.009,.042,.039,.034]],1),Hm);
  const thumb=part(hand,loft([[-.06,.018,.025,.018],[0,.025,.028,.022]],1),Hm);
  thumb.position.set(-s*.032,-.015,.034);thumb.rotation.z=-s*.3;
  return {shoulder,elbow,hand};
 };
 const leg=s=>{
  const hip=pivot(hips,s*.075,0,.01);
  segment(hip,.17,.082,.061);
  const knee=pivot(hip,0,-.17,0);
  segment(knee,.16,.063,.05);
  const foot=pivot(knee,0,-.165,0);
  part(foot,loft([[-.034,.059,.115,.054],[-.006,.064,.12,.056],[.036,.048,.065,.045]],1),Hm);
  for(let i=-1;i<=1;i++){
   const toe=part(foot,loft([[-.03,.018,.035,.026],[.004,.019,.034,.027],[.017,.015,.024,.019]],1),Hm);
   toe.position.set(i*.037,0,.099-Math.abs(i)*.009);
  }
  return {hip,knee,foot};
 };
 const arms={L:arm(1),R:arm(-1)},legs={L:leg(1),R:leg(-1)};


 if(shades){
  // Narrow dark lenses over the brow line, a bridge and two arms back to the ears.
  const lens=photoMat('plastic',{color:'#0b0d0e',rough:.18,metal:.6});
  for(const s of [-1,1]){
   const l=part(head,new THREE.BoxGeometry(.068,.032,.012),lens);l.position.set(s*.047,.138,.104);l.rotation.y=s*.18;
   const a=part(head,new THREE.BoxGeometry(.008,.008,.11),lens);a.position.set(s*.098,.142,.05);
  }
  const bridge=part(head,new THREE.BoxGeometry(.03,.008,.01),lens);bridge.position.set(0,.146,.11);
 }
 if(coat){
  // Worn black leather (photo texture, creases and scuffs) tinted by `coat`; matte, a faint sheen only.
  const hide=photoMat('leather',{color:coat,rough:.5});
  const twoSided=photoMat('leather',{color:coat,rough:.5,side:THREE.DoubleSide});
  const piece=(parent,g,m=hide)=>part(parent,wrapUV(g),m);
  // Body: the torso section a little larger; collar: a raised open ring round the neck.
  piece(hips,loft([[-.05,.135,.115,.115],[.12,.185,.165,.155],[.31,.23,.175,.165,-.02],[.39,.215,.15,.155,-.016]],0));
  piece(hips,new THREE.CylinderGeometry(.13,.105,.11,8,1,true),twoSided).position.set(0,.43,-.01);
  // Skirt: from the waist down to the ground, flaring over the folded legs.
  piece(hips,new THREE.CylinderGeometry(.15,.33,.22,8,1,true),twoSided).position.set(0,-.1,.02);
  // Sleeves over the upper and lower arms.
  for(const a of [arms.L,arms.R]){
   piece(a.shoulder,loft([[-.2,.07,.07,.07],[.02,.088,.088,.088]],0));
   piece(a.elbow,loft([[-.17,.06,.06,.06],[.01,.072,.072,.072]],0));
  }
 }
 const sockets={handR:[0,.3,.2],handL:[0,.3,.2],holdR:[0,.3,.3],head:[0,.7,0],seat:[0,.12,0]};
 const tmp=new THREE.Vector3(),tmp2=new THREE.Vector3();
 const W=(st,k)=>Math.min(1,Math.max(0,st[k]??0));

 function update(st={},t=0){
  const type=W(st,'type'),cheer=W(st,'cheer'),reach=W(st,'reach'),hold=W(st,'hold'),toss=W(st,'toss'),hang=W(st,'hang'),grin=W(st,'grin');
  const ph=seed*1.7,sit=1-hang;
  // Haunches: thighs up against the belly, shins folded down, feet flat. Hanging, the legs dangle.
  for(const s of ['L','R']){const g=legs[s],side=s==='L'?1:-1;
   g.hip.rotation.set(-1.55*sit-.35*hang,0,side*(.3*sit+.12*hang));g.knee.rotation.set(2.2*sit+.5*hang,0,0);g.foot.rotation.set(-.62*sit+.2*hang,0,0);}
  const bounce=cheer*Math.abs(Math.sin(t*9+ph))*.08,breathe=Math.sin(t*2.1+ph)*.01;
  hips.position.y=.2+bounce;
  // Hunched: the chest leans over the knees; more when it reaches or types.
  hips.rotation.set((.35+reach*.35+type*.15+hold*.05-cheer*.25+breathe)*sit+.05*hang,0,0);
  neck.rotation.set((-.3-reach*.25-type*.1-hold*.2+cheer*.15)*sit+.35*hang,(st.look??0),0);
  head.rotation.set(Math.sin(t*1.3+ph)*.04-cheer*.3,Math.sin(t*.7+ph)*.08*(1-type),cheer*Math.sin(t*9+ph)*.12);
  // Arms: knuckles on the ground in front of the feet, then the attitudes on top.
  for(const s of ['L','R']){
   const a=arms[s],side=s==='L'?1:-1,beat=Math.sin(t*26+(side>0?0:Math.PI)+ph);
   let x=-.55,z=side*.12,ex=-.25;
   x+=type*(-.55+beat*.3);ex+=type*(-.75+Math.max(0,-beat)*.45);
   x+=cheer*(-2.2-.4*Math.sin(t*9+ph+side));z+=cheer*side*.45;ex+=cheer*.25;
   if(s==='R'){x+=reach*-.95+hold*-.55+toss*-2.6;ex+=reach*.25+hold*-1.6+toss*.3;z+=hold*-.2+toss*-.1;}
   x+=hang*(-Math.PI-x);ex+=hang*(-ex);z+=hang*(side*.12-z);
   a.shoulder.rotation.set(x,0,z);a.elbow.rotation.set(ex,0,0);
  }
  teeth.scale.set(1,Math.max(.001,grin),1);teeth.visible=grin>.05;
  // Hanging: the whole body shifts so the hands sit at the origin.
  // Peeking: lying on its belly above an opening, head down through it; the head sits at the origin.
  const peek=W(st,'peek');
  rig.position.set(0,0,0);rig.rotation.set(peek*Math.PI*.92,0,0);
  if(hang>0){
   root.updateMatrixWorld(true);
   arms.L.hand.getWorldPosition(tmp);arms.R.hand.getWorldPosition(tmp2);tmp.add(tmp2).multiplyScalar(.5);root.worldToLocal(tmp);
   rig.position.set(-tmp.x*hang,-tmp.y*hang,-tmp.z*hang);
  }
  if(peek>0){
   root.updateMatrixWorld(true);
   head.localToWorld(tmp.set(0,.08,.03));root.worldToLocal(tmp);
   rig.position.set(-tmp.x*peek,-tmp.y*peek,-tmp.z*peek);
  }
  const glow=(st.glow??0)>.5;for(const m of glowEyes)m.visible=glow;
  root.updateMatrixWorld(true);
  for(const s of ['L','R']){arms[s].hand.getWorldPosition(tmp);root.worldToLocal(tmp);sockets[`hand${s}`]=tmp.toArray();}
  {const [x,y,z]=sockets.handR;sockets.holdR=[x,y+.03,z+.1];}
  head.getWorldPosition(tmp);root.worldToLocal(tmp);sockets.head=tmp.toArray();
 }
 update({},0);
 return {root,sockets,skipCheck:true,update};
}
