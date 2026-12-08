import * as THREE from 'three';
import { canvasTexture, rng } from './kit.js';
import { photoMat, flat, block, prism, panel, glow, coronaSprite } from './look/blocks.js';

/**
 * Street enforcement props of the 2010s in the engine's 2000-era look: the red-light camera on a
 * signal mast arm, a parking ticket with the camera's photo printed on it, a pile of envelopes.
 * Faces from a public-domain photo of a red-light camera in Springfield, Ohio (scripts/device-textures.py).
 */
const PI=Math.PI;
const _sphere=new THREE.Sphere(),_frustum=new THREE.Frustum(),_m4=new THREE.Matrix4();

/**
 * Signal mast with a red-light camera. The pole stands at the origin on the kerb; the arm reaches
 * `span` metres along -Z over the road at `height`; signal heads hang over the lanes. The camera box
 * sits on the arm at `cameraAt` (distance along the arm) and looks along +X, down at the oncoming lane.
 * State `flash` 0..1 fires the strobe. Sockets: `lens` (front of the camera), `sign`, `top`.
 * `camera: false` leaves a plain signal mast: no camera, strobe or sign.
 */
export function createEnforcementCamera({span=6.2,height=5.6,cameraAt=3.2,tilt=.42,signals=[1.6,4.6],camera=true}={}){
 const root=new THREE.Group();
 const green=photoMat('metal-grime',{color:'#3f8a64',rough:.6,metal:.3});
 const steel=photoMat('metal-panels',{color:'#b8bcc0',rough:.5,metal:.4});
 // Pole, base plate and the arm with its end cap.
 prism(.13,.16,height+.4,green,{parent:root,y:(height+.4)/2,sides:8,tile:.6});
 block(.5,.08,.5,steel,{parent:root,y:.04});
 const arm=prism(.075,.09,span,green,{parent:root,y:height,z:-span/2,rx:PI/2,sides:8,tile:.6});arm.rotation.x=PI/2;
 prism(.09,.09,.06,green,{parent:root,y:height,z:-span,rx:PI/2,sides:8});
 // Signal heads: a painted yellow housing on a black backplate, three lenses of dark tinted glass under
 // black visors, facing traffic (+X). The lit lens glows.
 const paint=photoMat('metal-grime',{color:'#e2b234',rough:.55,metal:.2}),black=flat('#151515',{rough:.6});
 const heads=[];
 for(const z of signals){
  const g=new THREE.Group();g.position.set(0,height-.55,-z);root.add(g);
  block(.04,.18,.04,green,{parent:g,y:.52});
  block(.26,.9,.3,paint,{parent:g});
  block(.02,1.12,.5,black,{parent:g,x:-.14});
  const lenses=[['#ff2a1a','#3a0c08'],['#ffb020','#3a2608'],['#3aff7a','#08301a']].map(([c,dark],i)=>{
   const y=.3-i*.3;
   block(.2,.015,.25,black,{parent:g,x:.23,y:y+.125});
   for(const s of [-1,1])block(.2,.17,.015,black,{parent:g,x:.23,y:y+.04,z:s*.125});
   const lens=prism(.1,.1,.02,flat(dark,{emissive:c,emissiveIntensity:0,rough:.2}),{parent:g,x:.14,y,rz:PI/2,sides:12});
   return {lens,halo:coronaSprite(c,0,{parent:g,x:.19,y,opacity:.8})};
  });
  heads.push(lenses);
 }
 const signalState=on=>{for(const lenses of heads)lenses.forEach(({lens,halo},i)=>{lens.material.emissiveIntensity=i===on?3:0;halo.scale.setScalar(i===on?.5:0);});};
 // A plain signal mast without the camera, its strobe and its sign (`camera: false`).
 if(!camera)return {root,sockets:{lens:[0,height,-cameraAt],sign:[.18,2.9,0],top:[0,height+.4,0]},update(state){signalState(state.light??0);}};
 // The sign on the pole, facing traffic (+X).
 panel(.6,.8,photoMat('enforcement-sign',{rough:.7}),{parent:root,x:.17,y:2.9,ry:PI/2,shadow:true});
 block(.02,.84,.64,steel,{parent:root,x:.155,y:2.9});
 // Camera: a white box on a short post under the arm, tilted down at the lane; the lens window in front.
 const cam=new THREE.Group();cam.position.set(0,height-.12,-cameraAt);root.add(cam);
 block(.08,.25,.08,steel,{parent:cam,y:-.1});
 const box=new THREE.Group();box.position.y=-.38;box.rotation.z=-tilt;cam.add(box);
 const shell={px:'enforcement-camera-back',nx:'enforcement-camera-back',py:'enforcement-camera-side',ny:'enforcement-camera-side',pz:'enforcement-camera-side',nz:'enforcement-camera-side'};
 block(.62,.4,.42,['px','nx','py','ny','pz','nz'].map(k=>photoMat(shell[k],{rough:.5})),{parent:box,tile:.5});
 block(.02,.24,.3,flat('#101418',{rough:.15,metal:.5}),{parent:box,x:.315});
 prism(.07,.07,.03,flat('#22303a',{rough:.1,metal:.6}),{parent:box,x:.33,rz:PI/2,sides:10});
 // Strobe beside the camera: a second, smaller box with a frosted window.
 const strobe=new THREE.Group();strobe.position.set(0,height-.5,-cameraAt+.55);strobe.rotation.z=-tilt;root.add(strobe);
 block(.34,.24,.26,photoMat('enforcement-camera-side',{rough:.5}),{parent:strobe,tile:.4});
 const lamp=block(.02,.16,.2,flat('#d8dee6',{emissive:'#ffffff',emissiveIntensity:0}),{parent:strobe,x:.18,shadow:false});
 const halo=coronaSprite('#e8f0ff',0,{parent:strobe,x:.3});
 const light=new THREE.PointLight('#eef4ff',0,40,1.2);light.position.set(.6,-.2,0);strobe.add(light);
 // The lens socket in world-local coordinates.
 box.updateMatrix();cam.updateMatrix();
 const lensLocal=new THREE.Vector3(.34,0,0).applyMatrix4(box.matrix).applyMatrix4(cam.matrix);
 return {root,
  sockets:{lens:lensLocal.toArray(),sign:[.18,2.9,0],top:[0,height+.4,0]},
  update(state){
   const f=state.flash??0;
   lamp.material.emissiveIntensity=f*6;halo.scale.setScalar(f*3.2);halo.material.opacity=f;light.intensity=f*900;
   // Signals: `light` 0 red, 1 amber, 2 green.
   signalState(state.light??0);
  }};
}

/**
 * A parking ticket notice: a sheet of paper with print from `drawPage(ctx, state, w, h)` and a photo
 * window that shows a live black-and-white picture of the world from `state.feedP` towards
 * `state.feedL` (`state.feedFov`), like the photo of a traffic camera printed on the notice. The window
 * is `photo` = [u, v, w, h] in fractions of the page (from the top left). Lies flat in XZ, the page's top
 * edge towards -Z, printed side up. Sockets: `center`, `photo` (centre of the picture), `gripL`, `gripR`.
 */
export function createTicket({drawPage,drawRecord,width=.216,depth=.28,photo=[.08,.2,.84,.42],feed=[192,108],pixels=512}={}){
 if(typeof drawPage!=='function')throw new TypeError('A ticket requires a drawPage callback');
 const root=new THREE.Group();
 const art=canvasTexture(pixels,Math.round(pixels*depth/width),drawPage);art.set('default');art.texture.magFilter=THREE.NearestFilter;
 block(width,.0015,depth,photoMat('paper',{color:'#f0ece2'}),{parent:root,y:.00075,shadow:false});
 const face=panel(width,depth,new THREE.MeshStandardMaterial({map:art.texture,roughness:1}),{parent:root,y:.0016,rx:-PI/2});face.receiveShadow=false;
 const [pu,pv,pw,ph]=photo,PW=pw*width,PH=ph*depth,px=(pu+pw/2-.5)*width,pz=(pv+ph/2-.5)*depth;
 const uniforms={map:{value:null},has:{value:0},grain:{value:0},color:{value:0},flash:{value:0}};
 const print=new THREE.ShaderMaterial({uniforms,
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  // A laser print of a camera still: grey, hard contrast, a little toner noise, paper white highlights.
  fragmentShader:`uniform sampler2D map;uniform float has,grain,color,flash;varying vec2 vUv;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){
    vec3 c=has>.5?texture2D(map,vUv).rgb:vec3(.5);
    c=1.-exp(-c*1.5);
    float g=dot(c,vec3(.3,.59,.11));
    g=clamp((g-.5)*1.45+.52,0.,1.);
    g+= (h(floor(vUv*vec2(${feed[0]}.,${feed[1]}.))+grain)-.5)*.06;
    g=floor(g*10.+.5)/10.;
    vec3 ink=mix(vec3(.08,.08,.09),vec3(.93,.92,.88),g);
    gl_FragColor=vec4(mix(mix(ink,c,color),vec3(1.),flash),1.);
    #include <colorspace_fragment>
   }`});
 const pic=panel(PW,PH,print,{parent:root,x:px,y:.0018,z:pz,rx:-PI/2});pic.receiveShadow=false;
 let record=null;
 if(drawRecord){
  const recordArt=canvasTexture(512,80,drawRecord);recordArt.set('record');
  record=panel(PW,PH*.12,new THREE.MeshBasicMaterial({map:recordArt.texture,transparent:true,toneMapped:false}),{
   parent:root,x:px,y:.002,z:pz+PH*.44,rx:-PI/2});
 }
 const gripOrientation=side=>{
  const y=new THREE.Vector3(side*.28,0,1).normalize(),z=new THREE.Vector3(0,-1,0);
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y,z),y,z));
 };
 let target=null,cam=null,live=false;
 return {root,palmOrientations:{gripL:gripOrientation(-1),gripR:gripOrientation(1)},
  gripCurl:{gripL:[.10,.14],gripR:[.10,.14]},elbowDirections:{gripL:[.23,-1,-.28],gripR:[.23,-1,-.28]},
  sockets:{center:[0,.0016,0],photo:[px,.0018,pz],gripL:[-width/2-.006,-.030,depth*.447],gripR:[width/2+.006,-.030,depth*.447]},
  renderFeed(renderer,scene,fit,{view=null,lightsAt=null}={}){
   if(!live||!cam)return;
   if(view){pic.updateWorldMatrix(true,false);_sphere.copy(pic.geometry.boundingSphere??(pic.geometry.computeBoundingSphere(),pic.geometry.boundingSphere)).applyMatrix4(pic.matrixWorld);
    _frustum.setFromProjectionMatrix(_m4.multiplyMatrices(view.projectionMatrix,view.matrixWorldInverse));if(!_frustum.intersectsSphere(_sphere))return;}
   lightsAt?.(cam.position);
   target??=new THREE.WebGLRenderTarget(feed[0],feed[1],{type:THREE.HalfFloatType,magFilter:THREE.NearestFilter,minFilter:THREE.NearestFilter,depthBuffer:true});
   uniforms.map.value=target.texture;uniforms.has.value=1;
   fit?.(cam,cam.userData.distance);
   root.visible=false;const before=renderer.getRenderTarget();
   renderer.setRenderTarget(target);renderer.render(scene,cam);renderer.setRenderTarget(before);
   root.visible=true;
  },
  update(state){
   art.set(state.page??'default');
   uniforms.color.value=state.color??0;uniforms.flash.value=state.flash??0;
   if(record)record.visible=Boolean(state.record);
   live=!!state.feedP;
   if(!live)return;
   cam??=new THREE.PerspectiveCamera(30,feed[0]/feed[1],.1,400);
   const p=state.feedP,l=state.feedL??[0,0,0];
   cam.position.set(...p);cam.lookAt(...l);cam.fov=state.feedFov??30;cam.updateProjectionMatrix();cam.updateMatrixWorld();
   cam.userData.distance=Math.hypot(p[0]-l[0],p[1]-l[1],p[2]-l[2]);
  }};
}

/**
 * Envelopes piling up on the ground: `max` window envelopes in a loose heap; state `count` shows the
 * first `count` of them (fractions grow the last one in). Seeded, so the heap is the same on every seek.
 * The heap spreads over `radius` and rises toward the middle.
 */
export function createEnvelopes({max=60,radius=.55,seed=11,spill=false}={}){
 const root=new THREE.Group(),random=rng(seed),paper=photoMat('paper',{color:'#f2efe6',rough:.9}),manila=photoMat('paper',{color:'#d9c49a',rough:.9});
 const windowMat=flat('#cfd6da',{rough:.4}),list=[];
 for(let i=0;i<max;i++){
  const g=new THREE.Group(),a=random()*PI*2,r=Math.sqrt(random())*radius*(1-i/max*.5);
  const y=.004+i*.0042*(1-.65*r/radius);
  g.position.set(Math.cos(a)*r,y,Math.sin(a)*r);g.rotation.set((random()-.5)*.12,random()*PI*2,(random()-.5)*.12);
  const m=random()<.4?manila:paper;
  block(.24,.004,.105,m,{parent:g,shadow:true});
  block(.09,.001,.032,windowMat,{parent:g,x:-.04,y:.0025,z:.01,shadow:false});
  root.add(g);list.push(g);
  if(spill){
   // Packed sheets leave along the open door, then fan out under gravity.
   // Keep the landing and the flight on the same mesh at its printed size.
   g.userData.flight={delay:(i<max*.55?.18+i*.033:1.04+(i-max*.55)*.046),
    x:(random()-.5)*.032,y:1.067+i*.003,z:.07+random()*.045,
    dx:-.23-random()*.83,dz:.64+random()*.64,yaw:(random()-.5)*2.5,
    flutter:.4+random()*.65,phase:random()*PI*2,duration:.64+random()*.26};
  }
 }
 return {root,sockets:{top:[0,.01+max*.0042,0]},update(state,t){
  if(spill){
   const elapsed=t-(state.releaseAt??Infinity);
   for(const [i,g] of list.entries()){
    const f=g.userData.flight,age=Math.max(0,elapsed-f.delay),slide=Math.min(age/.22,1);
    const u=Math.min(1,Math.max(0,(age-.22)/f.duration)),wave=Math.sin(PI*u);
    const x=f.x+f.dx*u,z=f.z+(.54-f.z)*slide+f.dz*u;
    const floor=state.ground(root.position.x+f.x+f.dx,root.position.z+.54+f.dz,.2)-root.position.y+.003;
    g.position.set(x,f.y+(floor+.003*(i%4)-f.y)*u*u+.08*wave,z);
    g.rotation.set(wave*.56*Math.sin(f.phase+u*7),f.yaw*u,wave*f.flutter*Math.sin(f.phase+u*9));
   }
   return;
  }
  const c=state.count??0;
  list.forEach((g,i)=>{const k=Math.min(1,Math.max(0,c-i));g.visible=k>0;g.scale.setScalar(k>0?.6+.4*k:1);});
 }};
}

/**
 * The setting sun as light geometry: a bright disc and a wide warm halo, additive, unaffected by fog,
 * so it reads through the haze at the end of a long street. Place it far away (beyond the location's
 * backdrop ring, so the ridge covers its lower edge). Option `size` (metres), `color`.
 */
export function createSunDisc({size=40,color='#ffc070'}={}){
 const root=new THREE.Group();
 const disc=coronaSprite('#fff0c8',size,{parent:root});disc.material.fog=false;
 const halo=coronaSprite(color,size*4.5,{parent:root,opacity:.55});halo.material.fog=false;
 const wide=coronaSprite('#ff7a3a',size*10,{parent:root,opacity:.25});wide.material.fog=false;
 for(const s of [disc,halo,wide])s.renderOrder=-1;
 return {root,sourceRadius:size/2,sockets:{center:[0,0,0]}};
}
