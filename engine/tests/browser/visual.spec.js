import {test,expect} from '@playwright/test';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {migrateScene} from '../../src/engine/scene/migration.js';
const original=JSON.parse(readFileSync('scenes/minimal.scene.json'));
const winter={...migrateScene(original),visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}}};
const output=process.env.VISUAL_BROWSER_OUTPUT??'docs/verification/phase-3/browser';
mkdirSync(output,{recursive:true});
async function ready(page){await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);await page.evaluate(doc=>world.loadScene(doc),winter);}
test('P3 R14 R17 R18 R23 R24 actual canvas visual state, projection and transient diagnostics',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await ready(page);
 const evidence=await page.evaluate(async()=>{
  const before=world.exportScene(),revision=world.revision;
  const diagnostic=await courtyard.reviewFrame({view:'window',weatherTime:17,diagnostics:{baseColor:true,weather:false,atmosphere:false}});
  courtyard.restoreReviewSettings();const restored=await courtyard.reviewFrame({view:'window',weatherTime:17});
  const view={id:'wide',position:[0,20,60],target:[0,10,-30],fov:85};const wide=await courtyard.reviewFrame({view,weatherTime:17});
  const gl=document.querySelector('#scene canvas').getContext('webgl2'),uniforms=[];
  return {diagnostic,restored,wide,authoredPreserved:world.exportScene()===before&&world.revision===revision,pointRange:Array.from(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)),uniforms};
 });
 expect(evidence.authoredPreserved).toBe(true);expect(evidence.diagnostic.reviewSettings).toEqual({baseColor:true,weather:false,atmosphere:false});expect(evidence.restored.reviewSettings).toEqual({baseColor:false,weather:true,atmosphere:true});expect(evidence.restored.visual.profileId).toBe('winter-courtyard');expect(evidence.restored.rendering.outputColorSpace).toBe('srgb');expect(evidence.restored.weatherCapabilities[0].strategy).toBe('projection-scaled-point-sprites');expect(evidence.pointRange[1]).toBeGreaterThanOrEqual(19);expect(errors).toEqual([]);
 writeFileSync(`${output}/diagnostics.json`,JSON.stringify(evidence,null,2)+'\n');
});
test('P3 R06 R25 winter canvas-only shader fault preserves renderer and generation, then recovers',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{createRegistry}=await import('/src/definitions/index.js'),{Viewer}=await import('/src/viewer.js');
  const holder=document.createElement('div');document.body.append(holder);const viewer=new Viewer(holder),registry=createRegistry();
  class FaultAdapter extends RenderAdapter{fault=false;checkShaders(g){if(this.fault){g.root.traverse(n=>{const m=n.material;if(m?.userData.visualUniforms){const original=m.onBeforeCompile;m.onBeforeCompile=s=>{original(s);s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','#ifdef TONE_MAPPING\nBROKEN_CANVAS_VARIANT\n#endif\n#include <tonemapping_fragment>');};}});}return super.checkShaders(g);}}
  const adapter=new FaultAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),r=new WorldRuntime({registry,adapter,viewer});
  try{
   await r.loadScene(world.getScene());viewer.setPaused(true);viewer.setWeatherTime(17);const before=r.exportScene(),revision=r.revision,generation=viewer.active.generation,settings=viewer.diagnostics().rendering;
   adapter.fault=true;let failure;try{await r.applyChanges([{op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{rendering:{exposure:1.1,shadows:false}}}}]);}catch(e){failure=e.errors;}
   const preserved=before===r.exportScene()&&r.revision===revision&&viewer.active.generation===generation&&JSON.stringify(settings)===JSON.stringify(viewer.diagnostics().rendering);
   adapter.fault=false;await r.applyChanges([]);return {failure,preserved,recovered:r.revision===revision+1};
  }finally{r.dispose();viewer.dispose();holder.remove();}
 });expect(result.failure.some(e=>e.code==='BUILD_FAILED')).toBe(true);expect(result.preserved).toBe(true);expect(result.recovered).toBe(true);
});
test('P3 R09 R10 R18 transformed winter assemblies and boundary controls produce finite canvas uniforms',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{
  const d=world.getScene();const root={id:'review-root',type:'assembly.group',typeVersion:1,parentId:null,params:{},transform:{position:[20,3,-10],rotation:[0,.2,0],scale:.7}};
  const commands=[{op:'create',object:root},...d.objects.filter(o=>o.parentId===null).map(o=>({op:'update',id:o.id,changes:{parentId:root.id}})),{op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{wall:{patternScale:.25,relief:2,roughness:.08,snow:1},glass:{roughness:1}},weather:{size:2,opacity:1},lighting:{ambientIntensity:4,directionalIntensity:4},rendering:{exposure:4}}}}];
  await world.applyChanges(commands);const moved=await courtyard.reviewFrame({view:'window',weatherTime:86400});
  await world.applyChanges([{op:'update',id:root.id,changes:{transform:{position:[25,4,-5],rotation:[0,.3,0],scale:.65}}}]);
  const edited=await courtyard.reviewFrame({view:'window',weatherTime:17});
  const gl=document.querySelector('#scene canvas').getContext('webgl2');
  const {RenderAdapter}=await import('/src/engine/render/adapter.js'),{World}=await import('/src/engine/world/world.js'),{createRegistry}=await import('/src/definitions/index.js');
  // Inspect the actual programs used by a renderer attached to a separate canvas.
  const THREE=await import('/node_modules/three/build/three.module.js');const renderer=new THREE.WebGLRenderer(),camera=new THREE.PerspectiveCamera(53,1,.07,500);camera.position.set(0,20,60);camera.lookAt(0,10,0);
  const adapter=new RenderAdapter({registry:createRegistry(),renderer,camera});let g;
  try{g=adapter.prepare(new World(world.getScene(),world.revision));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.render(g.root,camera);
   const context=renderer.getContext(),uniforms=[];for(const p of renderer.info.programs)for(let i=0,n=context.getProgramParameter(p.program,context.ACTIVE_UNIFORMS);i<n;i++){const info=context.getActiveUniform(p.program,i),location=context.getUniformLocation(p.program,info.name);if(location===null)continue;const v=context.getUniform(p.program,location);uniforms.push({name:info.name,value:ArrayBuffer.isView(v)?Array.from(v):[v]});}
   return {moved,edited,finite:uniforms.every(u=>u.value.every(v=>typeof v==='boolean'||Number.isFinite(v))),uniformCount:uniforms.length,glError:gl.getError()};
  }finally{g?.dispose();renderer.dispose();}
 });expect(result.finite).toBe(true);expect(result.uniformCount).toBeGreaterThan(0);expect(result.glError).toBe(0);expect(result.moved.world.revision).toBeLessThan(result.edited.world.revision);
});
for(const variant of ['target','shadow'])test(`P3 R25 ${variant}-only shader fault rejects the prepared winter generation`,async({page})=>{
 await ready(page);const result=await page.evaluate(async variant=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{createRegistry}=await import('/src/definitions/index.js'),{Viewer}=await import('/src/viewer.js'),THREE=await import('/node_modules/three/build/three.module.js');
  const holder=document.createElement('div');document.body.append(holder);const viewer=new Viewer(holder),registry=createRegistry();
  registry.register({type:'test.visual-fault',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,generate:(_,{scene,own})=>{
   const material=own(new THREE.MeshStandardMaterial());if(variant==='target')material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','#ifndef TONE_MAPPING\nBROKEN_TARGET_VARIANT\n#endif\n#include <tonemapping_fragment>');};
   const mesh=new THREE.Mesh(own(new THREE.BoxGeometry(2,2,2)),material);mesh.castShadow=true;
   if(variant==='shadow'){mesh.customDepthMaterial=own(new THREE.MeshDepthMaterial());mesh.customDepthMaterial.onBeforeCompile=s=>{s.vertexShader='BROKEN_SHADOW_VARIANT';};}
   scene.add(mesh);
  }});
  const r=new WorldRuntime({registry,adapter:new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),viewer});try{
   await r.loadScene(world.getScene());const before=r.exportScene(),revision=r.revision;let errors;
   try{await r.applyChanges([{op:'create',object:{id:'fault',type:'test.visual-fault',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{}}}]);}catch(e){errors=e.errors;}
   const preserved=r.exportScene()===before&&r.revision===revision;await r.applyChanges([]);return {errors,preserved,recovered:r.revision===revision+1};
  }finally{r.dispose();viewer.dispose();holder.remove();}
 },variant);expect(result.errors.some(e=>e.code==='BUILD_FAILED')).toBe(true);expect(result.preserved).toBe(true);expect(result.recovered).toBe(true);
});
test('P3 R19 R26 winter navigation and repeated visual replacement retain bounded live resources',async({page})=>{
 await ready(page);const rows=[];
 for(let i=0;i<3;i++){
  await page.evaluate(i=>world.applyChanges([{op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{wall:{color:i%2?'#838a8f':'#949995'}}}}}]),i);
  await page.evaluate(()=>courtyard.reviewFrame({view:'window',weatherTime:17}));rows.push(await page.evaluate(()=>sceneDiagnostics()));
 }
 expect(rows[2].geometries).toBe(rows[1].geometries);expect(rows[2].textures).toBe(rows[1].textures);expect(rows[2].programs).toBe(rows[1].programs);
 const before=await page.evaluate(()=>world.exportScene());await page.locator('#scene canvas').click({position:{x:320,y:200}});await page.keyboard.down('KeyW');await page.waitForTimeout(150);await page.keyboard.up('KeyW');const after=await page.evaluate(()=>sceneDiagnostics());expect(after.camera).not.toEqual(rows[2].camera);expect(await page.evaluate(()=>world.exportScene())).toBe(before);
 await page.evaluate(()=>world.dispose());const disposed=await page.evaluate(()=>sceneDiagnostics());expect(disposed.geometries).toBe(0);
 // Three.js retains its shared 32 by 32 DFG LUT for the reusable renderer context.
 expect(disposed.textures).toBe(1);
 await page.evaluate(()=>{window.__disposedGl=document.querySelector('#scene canvas').getContext('webgl2');courtyard.shutdown();});await expect.poll(()=>page.evaluate(()=>window.__disposedGl.isContextLost())).toBe(true);
 writeFileSync(`${output}/resource-lifecycle.json`,JSON.stringify({rows,disposed,rendererCache:{name:'Three.js DFG LUT',width:32,height:32,textures:1},contextLostOnShutdown:true},null,2)+'\n');
});
test('P3 R06 R10 unsupported live legacy pose rejects a winter edit and valid load or view recovers',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{
  const winter=world.getScene(),legacy={profileId:'legacy-courtyard',profileVersion:1,overrides:{}};
  await world.applyChanges([{op:'replaceVisual',visual:legacy}]);await courtyard.reviewFrame({view:{id:'far-legacy',position:[100000,20,100000],target:[0,0,0],fov:53},weatherTime:17});
  const before=world.exportScene(),revision=world.revision;let errors;
  try{await world.applyChanges([{op:'replaceVisual',visual:winter.visual}]);}catch(e){errors=e.errors;}
  const preserved=world.exportScene()===before&&world.revision===revision;courtyard.applyView('window');await world.applyChanges([{op:'replaceVisual',visual:winter.visual}]);
  await world.applyChanges([{op:'replaceVisual',visual:legacy}]);await courtyard.reviewFrame({view:{id:'far-again',position:[100000,20,100000],target:[0,0,0],fov:53},weatherTime:17});await world.loadScene(winter);
  return {errors,preserved,loaded:sceneDiagnostics().visual.profileId==='winter-courtyard',camera:sceneDiagnostics().camera};
 });expect(result.errors.some(e=>e.path==='/camera')).toBe(true);expect(result.preserved).toBe(true);expect(result.loaded).toBe(true);expect(Math.max(...result.camera.map(Math.abs))).toBeLessThan(4096);
});
test('P3 R14 controlled linear display fixture matches material, sky and weather canvas output',async({page})=>{
 await ready(page);const result=await page.evaluate(async()=>{
  const THREE=await import('/node_modules/three/build/three.module.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{World}=await import('/src/engine/world/world.js'),{createRegistry}=await import('/src/definitions/index.js'),{createVisualPalette,appearanceAttributes}=await import('/src/engine/visual/materials.js');
  const renderer=new THREE.WebGLRenderer({antialias:false});renderer.setSize(32,32);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
  const camera=new THREE.PerspectiveCamera(53,1,.07,10);camera.position.set(0,0,3);camera.lookAt(0,0,0);
  const g=new RenderAdapter({registry:createRegistry(),camera}).prepare(new World(world.getScene(),world.revision));
  const effective=world.inspectVisual().effective;Object.assign(effective.materials.warm,{color:'#000000',emissive:'#808080',emissiveIntensity:1,aging:0,relief:0});const palette=createVisualPalette(effective),geometry=new THREE.PlaneGeometry(2,2);
  appearanceAttributes(geometry,Array.from({length:geometry.attributes.position.count},()=>({frame:new THREE.Matrix4(),variation:.5})),false);
  const basic=new THREE.MeshBasicMaterial({color:'#808080'}),sky=g.sky.material.clone(),snow=g.weather[0].points.material.clone(),particleGeometry=new THREE.BufferGeometry();
  sky.uniforms.uHorizon.value.set('#808080');sky.uniforms.uZenith.value.set('#808080');sky.side=THREE.DoubleSide;
  snow.uniforms.uTint.value.set('#808080');snow.vertexShader='varying float vAlpha,vNear,vSeed;void main(){vAlpha=1.;vNear=0.;vSeed=0.;gl_Position=vec4(0.,0.,0.,1.);gl_PointSize=32.;}';particleGeometry.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0],3));
  const samples={};try{
   for(const [name,object] of [['basic',new THREE.Mesh(geometry,basic)],['material',new THREE.Mesh(geometry,palette.warm)],['sky',new THREE.Mesh(geometry,sky)],['weather',new THREE.Points(particleGeometry,snow)]]){
    const scene=new THREE.Scene();scene.add(object);renderer.render(scene,camera);const gl=renderer.getContext(),pixel=new Uint8Array(4);gl.readPixels(16,16,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);samples[name]=Array.from(pixel);scene.remove(object);
   }
   return {samples,exposure:renderer.toneMappingExposure,outputColorSpace:renderer.outputColorSpace};
  }finally{g.dispose();for(const m of Object.values(palette))m.dispose();basic.dispose();sky.dispose();snow.dispose();geometry.dispose();particleGeometry.dispose();renderer.dispose();renderer.forceContextLoss();}
 });
 for(const name of ['material','sky','weather'])for(let c=0;c<3;c++)expect(Math.abs(result.samples[name][c]-result.samples.basic[c]),`${name} channel ${c}`).toBeLessThanOrEqual(1);
 writeFileSync(`${output}/color-pipeline.json`,JSON.stringify(result,null,2)+'\n');
});
