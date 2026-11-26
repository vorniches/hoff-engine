import { validateWeatherTime } from './engine/presentation.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { WorldError, diagnostic } from './engine/scene/errors.js';
import { checked } from './engine/construction/data.js';
import { PostChain } from './engine/visual/post.js';
const reviewSchema={type:'object',additionalProperties:false,properties:{baseColor:{type:'boolean'},weather:{type:'boolean'},atmosphere:{type:'boolean'}}};
/** The application owns one viewer, regardless of the number of runtime replacements. */
export class Viewer {
 constructor(container){
  this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.91;
  this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  this.camera=new THREE.PerspectiveCamera(53,innerWidth/innerHeight,.07,500);
  this.canvas=this.renderer.domElement;this.canvas.tabIndex=0;this.canvas.setAttribute('aria-label','Interactive winter courtyard. Drag to orbit, right-drag to pan, WASD to move, Q and E to change height.');container.append(this.canvas);
  this.controls=new OrbitControls(this.camera,this.canvas);
  Object.assign(this.controls,{enableDamping:true,dampingFactor:.075,minDistance:.2,maxDistance:270,maxPolarAngle:Math.PI-.015,screenSpacePanning:true,zoomToCursor:true});
  this.held=new Set();this.elapsed=0;this.paused=false;this.viewMode=null;this.active=null;this.pending=null;this.closed=false;this.frames=0;this.completedDraws=0;this.reviewLocked=false;
  this.reviewSettings={baseColor:false,weather:true,atmosphere:true};
  this.listeners=new AbortController();const options={signal:this.listeners.signal};
  const on=(target,event,fn)=>target.addEventListener(event,fn,options);
  on(this.canvas,'pointerdown',()=>{this.reviewLocked=false;this.canvas.focus({preventScroll:true});});on(this.canvas,'wheel',()=>{this.reviewLocked=false;});
  on(window,'keydown',event=>{
   if(event.target.closest?.('button,input,textarea,select'))return;
   if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(event.code)){event.preventDefault();this.reviewLocked=false;this.held.add(event.code);}
   if(event.code==='Space'){event.preventDefault();this.setPaused(!this.paused);}
  });
  on(window,'keyup',e=>this.held.delete(e.code));on(window,'blur',()=>this.held.clear());
  on(document,'visibilitychange',()=>{this.lastTime=undefined;this.held.clear();});
  on(document,'visibilitychange',()=>{if(document.hidden)void this.simulationDriver?.suspend().catch(error=>this.simulation?.presentationFault(error));});
  on(window,'resize',()=>this.resize());
  for(const button of document.querySelectorAll('[data-view]'))on(button,'click',()=>this.applyView(button.dataset.view));
  on(document.querySelector('#pause'),'click',()=>this.setPaused(!this.paused));
  on(document.querySelector('#fullscreen'),'click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}});
  try{this.post=new PostChain(this.renderer,{bloomStrength:.6,bloomRadius:.75,bloomThreshold:.55,vignette:.5,grain:.05,lift:[.012,.016,.022],gain:[.97,.99,1.02],saturation:.82,contrast:1.06});}catch{this.post=null;}
  this.resize();this.renderer.setAnimationLoop(time=>this.frame(time));
 }
 publish(request){
  return new Promise((resolve,reject)=>{
   if(this.pending){reject(new WorldError([diagnostic('BUILD_FAILED','/render','Viewer already has pending publication')]));return;}
   if(this.closed||request.signal.aborted){reject(new WorldError([diagnostic('DISPOSED_RUNTIME','','Viewer is unavailable')]));return;}
   const onAbort=()=>{if(this.pending?.request===request)this.pending=null;reject(new WorldError([diagnostic('DISPOSED_RUNTIME','','Publication cancelled')]));};
   request.signal.addEventListener('abort',onAbort,{once:true});
   this.pending={request,resolve:()=>{request.signal.removeEventListener('abort',onAbort);resolve();},reject:error=>{request.signal.removeEventListener('abort',onAbort);reject(error);}};
  });
 }
 frame(time){
  if(this.closed)return;
  this.frames++;
  if(this.pending){const pending=this.pending;this.pending=null;try{
   const {generation,world,replace,commit}=pending.request;
   commit();this.active={generation,world};this.renderer.toneMappingExposure=generation.exposure;
   this.renderer.shadowMap.enabled=generation.visual.profileId==='winter-courtyard'?generation.visual.effective.rendering.shadows:true;
   generation.defaultFog=generation.root.fog;this.applyReviewSettings();
   if(replace){this.elapsed=0;this.lastTime=undefined;this.setPaused(false);this.applyView(world.getScene().initialViewId);}
   pending.resolve();
  }catch(error){pending.reject(error);}}
  const dt=this.lastTime===undefined?0:Math.min((time-this.lastTime)/1000,.05);this.lastTime=time;
  if(!this.active)return;
  if(this.simulationRenderError)return;
  if(!this.paused)this.elapsed+=dt;if(!this.reviewLocked){this.moveCamera(dt);this.controls.update();}
  if(!this.reviewLocked&&this.camera.position.y<.55){const lift=.55-this.camera.position.y;this.camera.position.y+=lift;this.controls.target.y+=lift;}
  const {generation}=this.active;
  for(const weather of generation.weather)weather.update(this.elapsed);
  generation.sky.position.copy(this.camera.position);if(generation.visual.profileId==='winter-courtyard')generation.sky.scale.setScalar(this.camera.far*.9);
  try{
   const alpha=this.simulationDriver?.frame(time)??1;this.dynamicActors?.draw(this.simulation?.inspectSimulation().lifecycle==='running'?alpha:1);
   if(this.post&&generation.visual.profileId==='winter-courtyard'&&this.reviewSettings.atmosphere)this.post.render(generation.root,this.camera,this.elapsed);else this.renderer.render(generation.root,this.camera);
   if(this.dynamicActors?.active){const gl=this.renderer.getContext();if(gl.isContextLost()||this.renderer.info.programs.some(p=>!gl.getProgramParameter(p.program,gl.LINK_STATUS)))throw new Error('Dynamic canvas program or graphics context failed');}
   this.completedDraws++;
   if(this.simulation){const s=this.simulation.inspectSimulation(),controls=document.querySelector('#simulation-controls');if(controls){controls.hidden=!s.state;document.querySelector('#simulation-status').textContent=s.state?`${s.lifecycle} · round ${s.state.round.index} ${s.state.round.status} · tick ${s.state.tick} · delivered ${s.state.counters.delivered}`:'';document.querySelector('#simulation-start').disabled=s.lifecycle!=='paused'||s.state?.round.status==='completed';document.querySelector('#simulation-step').disabled=s.lifecycle!=='paused'||s.state?.round.status==='completed';document.querySelector('#simulation-pause').disabled=s.lifecycle!=='running';}}
  }catch(error){this.simulation?.presentationFault(error);this.simulationRenderError=error.message;throw error;}
 }
 findView(id){const document=this.active?.world.getScene();if(!document)return null;return document.views.find(v=>v.id===id)??document.views.find(v=>v.id===document.initialViewId.slice(0,document.initialViewId.lastIndexOf(':')+1)+id)??null;}
 applyView(id){
  const view=this.findView(id);if(!view)return false;
  return this.applyViewRecord(view);
 }
 applyViewRecord(view,exact=false){
  this.reviewLocked=exact;
  this.held.clear();this.controls.enableDamping=false;this.controls.update();
  const p=new THREE.Vector3(...view.position),t=new THREE.Vector3(...view.target);
  if(view.relativeTo!==null){const matrix=this.active.world.matrices.get(view.relativeTo);p.applyMatrix4(matrix);t.applyMatrix4(matrix);}
  this.camera.position.copy(p);this.controls.target.copy(t);Object.assign(this.camera,{fov:view.fov,near:view.near,far:view.far});this.camera.updateProjectionMatrix();
  if(exact)this.camera.lookAt(this.controls.target);else this.controls.update();this.controls.enableDamping=true;this.viewMode=view.id;
  for(const button of document.querySelectorAll('[data-view]')){const selected=this.findView(button.dataset.view);button.disabled=!selected;button.setAttribute('aria-pressed',String(selected?.id===view.id));}return true;
 }
 setPaused(value){this.paused=Boolean(value);const button=document.querySelector('#pause');button.textContent=this.paused?'Resume snow':'Pause snow';button.setAttribute('aria-label',this.paused?'Resume snowfall':'Pause snowfall');}
 setWeatherTime(time){validateWeatherTime(time);this.elapsed=time;for(const w of this.active?.generation.weather??[])w.update(time);}
 setReviewSettings(input){const settings=checked(reviewSchema,input,'/diagnostics');this.reviewSettings={baseColor:false,weather:true,atmosphere:true,...settings};this.applyReviewSettings();}
 applyReviewSettings(){
  const generation=this.active?.generation;if(!generation)return;
  generation.root.fog=this.reviewSettings.atmosphere?generation.defaultFog:null;
  for(const weather of generation.weather)weather.points.visible=this.reviewSettings.weather;
  generation.root.traverse(node=>{for(const material of [node.material].flat().filter(Boolean))if(material.userData.visualUniforms)material.userData.visualUniforms.uBaseColor.value=Number(this.reviewSettings.baseColor);});
 }
 restoreReviewSettings(){this.setReviewSettings({});}
 moveCamera(dt){
  const forward=new THREE.Vector3();this.camera.getWorldDirection(forward);forward.y=0;forward.normalize();
  const right=new THREE.Vector3().crossVectors(forward,this.camera.up).normalize(),movement=new THREE.Vector3();
  if(this.held.has('KeyW'))movement.add(forward);if(this.held.has('KeyS'))movement.sub(forward);
  if(this.held.has('KeyA'))movement.sub(right);if(this.held.has('KeyD'))movement.add(right);
  if(this.held.has('KeyQ'))movement.y--;if(this.held.has('KeyE'))movement.y++;
  if(movement.lengthSq()){
   movement.normalize().multiplyScalar(dt*(this.held.has('ShiftLeft')||this.held.has('ShiftRight')?29:9));
   const next=this.camera.position.clone().add(movement);next.y=THREE.MathUtils.clamp(next.y,.55,150);next.x=THREE.MathUtils.clamp(next.x,-230,230);next.z=THREE.MathUtils.clamp(next.z,-230,230);
   movement.copy(next).sub(this.camera.position);this.camera.position.copy(next);this.controls.target.add(movement);
  }
 }
 resize(){this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setSize(innerWidth,innerHeight);this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.post?.resize();for(const w of this.active?.generation.weather??[])w.resize();}
 detach(generation){if(this.active?.generation===generation){this.active=null;this.post?.release();}this.held.clear();}
 diagnostics(){const generation=this.active?.generation,lights={point:0,directional:0,hemisphere:0,ambient:0,shadowCasting:0};generation?.root.traverse(n=>{if(n.isPointLight)lights.point++;if(n.isDirectionalLight)lights.directional++;if(n.isHemisphereLight)lights.hemisphere++;if(n.isAmbientLight)lights.ambient++;if(n.isLight&&n.castShadow)lights.shadowCasting++;});const resources=[...(generation?.resources.items??[])];return {lights,ownedResources:{total:resources.length,geometries:resources.filter(x=>x.isBufferGeometry).length,materials:resources.filter(x=>x.isMaterial).length,textures:resources.filter(x=>x.isTexture).length},visual:generation?structuredClone(generation.visual):null,definitions:this.active?.world.getScene().objects.map(({id,type,typeVersion})=>({id,type,typeVersion}))??[],reviewSettings:{...this.reviewSettings},rendering:{target:this.renderer.getRenderTarget()===null?'canvas':'render-target',toneMapping:this.renderer.toneMapping,outputColorSpace:this.renderer.outputColorSpace,exposure:this.renderer.toneMappingExposure,shadowEnabled:this.renderer.shadowMap.enabled,shadowType:this.renderer.shadowMap.type,shadow:generation?.shadow??null},weatherCapabilities:generation?.weather.map(w=>({count:w.count,pointSizeRange:w.pointSizeRange,minimumCssPixels:w.minimumCssPixels,maximumCssPixels:w.maximumCssPixels,strategy:w.strategy}))??[],textures:this.renderer.info.memory.textures,programs:this.renderer.info.programs.length,ready:Boolean(this.active),paused:this.paused,elapsed:this.elapsed,viewMode:this.viewMode,camera:this.camera.position.toArray(),target:this.controls.target.toArray(),snowCount:this.active?.generation.weather.reduce((sum,w)=>sum+w.count,0)??0,instances:this.active?.generation.batch.count??0,drawCalls:this.renderer.info.render.calls,triangles:this.renderer.info.render.triangles,geometries:this.renderer.info.memory.geometries,width:innerWidth,height:innerHeight,pixelRatio:this.renderer.getPixelRatio(),frames:this.frames,completedDraws:this.completedDraws,animationLoops:this.closed?0:1,proceduralMaterials:true};}
 dispose(){if(this.closed)return;this.closed=true;this.simulationDriver?.dispose();this.simulation?.dispose();this.dynamicActors?.detach();this.listeners.abort();this.renderer.setAnimationLoop(null);this.controls.dispose();this.post?.dispose();this.pending?.reject(new Error('Viewer shut down'));this.pending=null;this.active=null;this.renderer.dispose();this.renderer.forceContextLoss();this.canvas.remove();}
}
