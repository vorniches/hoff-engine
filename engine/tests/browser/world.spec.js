import { test,expect } from '@playwright/test';
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
const minimal=JSON.parse(readFileSync('scenes/minimal.scene.json','utf8'));
const courtyard=JSON.parse(readFileSync('scenes/winter-courtyard.scene.json','utf8'));
const output=process.env.LEGACY_BROWSER_OUTPUT??'docs/verification/phase-1';
mkdirSync(output,{recursive:true});
async function ready(page){await page.goto('/');await page.waitForFunction(()=>window.sceneDiagnostics?.().ready,{},{timeout:120000});}
test('R11 R21 R24 R26 full courtyard acceptance, presentation and single viewer lifecycle',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});await ready(page);
 const evidence=await page.evaluate(async()=>{
  courtyard.setPaused(true);courtyard.setWeatherTime(12);courtyard.applyView('overview');
  const before=sceneDiagnostics(),house=world.getObject('north-right'),tree=world.getObject('tree-001');const start=performance.now();
  await world.applyChanges([{op:'update',id:house.id,changes:{transform:{position:[31,0,-28],rotation:[0,.12,0],scale:1},params:{...house.params,floors:8}}},{op:'remove',id:'bench-001'}]);
  const latency=performance.now()-start,after=sceneDiagnostics(),edited=world.getObject(house.id),stable=tree.render.localDigest===world.getObject(tree.id).render.localDigest;
  const exported=world.exportScene();await courtyard.restart(exported);const reloaded=world.getScene();
  const revision=world.revision,valid=world.exportScene();let invalid;
  try{await world.applyChanges([{op:'update',id:'north-right',changes:{params:{width:62,depth:12,floors:-1}}}]);}catch(e){invalid=e.errors;}
  return {before,after,latency,edited:edited.params,stable,exported,reloaded,invalid,unchanged:revision===world.revision&&valid===world.exportScene(),restarted:sceneDiagnostics(),canvases:document.querySelectorAll('canvas').length};
 });
 expect(evidence.stable).toBe(true);expect(evidence.edited.floors).toBe(8);expect(evidence.after.camera).toEqual(evidence.before.camera);expect(evidence.after.target).toEqual(evidence.before.target);expect(evidence.after.elapsed).toBe(12);expect(evidence.after.paused).toBe(true);expect(evidence.unchanged).toBe(true);expect(evidence.invalid[0].objectId).toBe('north-right');expect(evidence.canvases).toBe(1);expect(evidence.restarted.animationLoops).toBe(1);expect(evidence.restarted.elapsed).toBeLessThan(1);expect(evidence.restarted.paused).toBe(false);
 expect(JSON.parse(evidence.exported)).toEqual(evidence.reloaded);
 const memory=[];for(let i=0;i<2;i++){await page.evaluate(doc=>world.loadScene(doc),minimal);memory.push(await page.evaluate(()=>sceneDiagnostics().geometries));}expect(memory[1]).toBe(memory[0]);
 await page.evaluate(()=>{document.activeElement.blur();courtyard.setPaused(true);});const before=await page.evaluate(()=>sceneDiagnostics());
 await page.keyboard.press('Space');expect(await page.evaluate(()=>sceneDiagnostics().paused)).toBe(false);
 await page.keyboard.down('KeyW');await page.waitForTimeout(100);await page.keyboard.up('KeyW');expect(await page.evaluate(()=>sceneDiagnostics().camera)).not.toEqual(before.camera);
 await page.setViewportSize({width:390,height:844});expect(await page.evaluate(()=>sceneDiagnostics().width)).toBe(390);
 await page.evaluate(()=>world.dispose());expect(await page.evaluate(()=>sceneDiagnostics().ready)).toBe(false);expect(await page.evaluate(()=>sceneDiagnostics().geometries)).toBe(0);
 await page.evaluate(doc=>courtyard.restart(doc),minimal);expect(await page.evaluate(()=>sceneDiagnostics().animationLoops)).toBe(1);
 expect(errors).toEqual([]);writeFileSync(`${output}/acceptance.json`,JSON.stringify({...evidence,errors},null,2)+'\n');
});
for(const variant of ['unconditional','tone-mapping'])test(`F2 R16 R17 R19 ${variant} shader failure blocks publication and recovers`,async({page})=>{
 await ready(page);
 const result=await page.evaluate(async variant=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js');const {RenderAdapter}=await import('/src/engine/render/adapter.js');const {createRegistry}=await import('/src/definitions/index.js');const {Viewer}=await import('/src/viewer.js');const THREE=await import('/node_modules/three/build/three.module.js');
  const container=document.createElement('div');document.body.append(container);const viewer=new Viewer(container),registry=createRegistry(),disposals=[];
  registry.register({type:'test.broken-shader',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,generate:(_,{scene,own})=>{
   const material=own(variant==='unconditional'?new THREE.ShaderMaterial({vertexShader:'BROKEN_GLSL',fragmentShader:'void main(){gl_FragColor=vec4(1.);}'}):new THREE.MeshBasicMaterial());
   if(variant==='tone-mapping')material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>','#ifdef TONE_MAPPING\nINVALID_ONSCREEN_SHADER_TOKEN\n#endif\n#include <tonemapping_fragment>');};
   const geometry=own(new THREE.BoxGeometry());for(const resource of [material,geometry]){const counter={count:0};disposals.push(counter);resource.addEventListener('dispose',()=>counter.count++);}scene.add(new THREE.Mesh(geometry,material));
  }});
  const runtime=new WorldRuntime({registry,adapter:new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),viewer});
  try{
   const doc=world.getScene();doc.objects=doc.objects.filter(o=>['north-right','ground'].includes(o.id));doc.views=[{id:'test',position:[0,20,80],target:[0,0,0],relativeTo:null,fov:53}];doc.initialViewId='test';await runtime.loadScene(doc);
   viewer.setPaused(true);viewer.setWeatherTime(12);
   const revision=runtime.revision,before=runtime.exportScene(),root=viewer.active.generation,observer=viewer.diagnostics();let diagnostics;
   const handler=viewer.renderer.debug.onShaderError,exposure=viewer.renderer.toneMappingExposure;
   try{await runtime.applyChanges([{op:'create',object:{...doc.objects[0],id:'bad',type:'test.broken-shader',params:{}}}]);}catch(error){diagnostics=error.errors;}
   const after=viewer.diagnostics(),preserved=runtime.revision===revision&&runtime.exportScene()===before&&viewer.active.generation===root&&!root.disposed;
   const presentationPreserved=JSON.stringify([observer.camera,observer.target,observer.elapsed,observer.paused])===JSON.stringify([after.camera,after.target,after.elapsed,after.paused]);
   const rendererRestored=viewer.renderer.debug.onShaderError===handler&&viewer.renderer.toneMappingExposure===exposure&&viewer.renderer.getRenderTarget()===null;
   const candidateReleased=disposals.length===2&&disposals.every(c=>c.count===1);
   await runtime.applyChanges([]);const recovered=runtime.revision===revision+1;return {diagnostics,preserved,presentationPreserved,rendererRestored,candidateReleased,recovered};
  }finally{runtime.dispose();viewer.dispose();container.remove();}
 },variant);
 expect(result.diagnostics.some(e=>e.code==='BUILD_FAILED'&&e.path==='/render/shaders')).toBe(true);
 for(const key of ['preserved','presentationPreserved','rendererRestored','candidateReleased','recovered'])expect(result[key],key).toBe(true);
});
test('F1 F3 R02 R26 R27 unsafe edits reject before generation and supported GPU uniforms stay finite',async({page})=>{
 await ready(page);
 const result=await page.evaluate(async()=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js');const {RenderAdapter}=await import('/src/engine/render/adapter.js');const {createRegistry}=await import('/src/definitions/index.js');const {Viewer}=await import('/src/viewer.js');
  const {MAX_ENVIRONMENT_GAIN,MAX_FOG_DENSITY}=await import('/src/definitions/limits.js');
  const container=document.createElement('div');document.body.append(container);const viewer=new Viewer(container),registry=createRegistry();
  const adapter=new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera});let prepared=0;const prepare=adapter.prepare.bind(adapter);adapter.prepare=w=>{prepared++;return prepare(w);};
  const runtime=new WorldRuntime({registry,adapter,viewer});
  try{
   const doc=world.getScene();doc.objects=doc.objects.filter(o=>['north-right','ground','lamp-001'].includes(o.id));doc.views=[{id:'test',position:[0,20,80],target:[0,0,0],relativeTo:null,fov:53}];doc.initialViewId='test';await runtime.loadScene(doc);viewer.setPaused(true);viewer.setWeatherTime(12);
   const before=runtime.exportScene(),revision=runtime.revision,root=viewer.active.generation,observer=viewer.diagnostics(),errors=[];
   const shelter={...doc.objects[0],id:'shelter',type:'structure.shelter',params:{width:1e20}};
   const commands=[[{op:'create',object:shelter}],...['exposure','hemisphereIntensity','ambientIntensity','directionalIntensity','fogDensity'].map(key=>[{op:'replaceEnvironment',environment:{profile:'winter-dusk-v1',overrides:{[key]:1e100}}}])];
   for(const batch of commands)try{await runtime.applyChanges(batch);}catch(error){errors.push(error.errors);}
   const after=viewer.diagnostics(),preserved=runtime.exportScene()===before&&runtime.revision===revision&&root===viewer.active.generation&&prepared===1&&JSON.stringify([observer.camera,observer.target,observer.elapsed,observer.paused])===JSON.stringify([after.camera,after.target,after.elapsed,after.paused]);
   await runtime.applyChanges([{op:'create',object:{...shelter,params:{width:11}}},{op:'replaceEnvironment',environment:{profile:'winter-dusk-v1',overrides:{exposure:MAX_ENVIRONMENT_GAIN,hemisphereIntensity:MAX_ENVIRONMENT_GAIN,ambientIntensity:MAX_ENVIRONMENT_GAIN,directionalIntensity:MAX_ENVIRONMENT_GAIN,fogDensity:MAX_FOG_DENSITY}}}]);
   const gl=viewer.renderer.getContext(),uniforms=[];
   for(const program of viewer.renderer.info.programs){
    if(!gl.getProgramParameter(program.program,gl.LINK_STATUS))continue;
    for(let i=0,n=gl.getProgramParameter(program.program,gl.ACTIVE_UNIFORMS);i<n;i++){
     const info=gl.getActiveUniform(program.program,i),location=gl.getUniformLocation(program.program,info.name);if(location===null)continue;
     const value=gl.getUniform(program.program,location);uniforms.push({name:info.name,values:ArrayBuffer.isView(value)?Array.from(value):[value]});
    }
   }
   return {errors,preserved,uniforms,recovered:runtime.revision===revision+1,maximum:MAX_ENVIRONMENT_GAIN};
  }finally{runtime.dispose();viewer.dispose();container.remove();}
 });
 expect(result.errors).toHaveLength(6);expect(result.errors.every(group=>group.some(e=>e.code==='INVALID_PARAMS'))).toBe(true);expect(result.preserved).toBe(true);expect(result.recovered).toBe(true);
 expect(result.uniforms.length).toBeGreaterThan(0);for(const uniform of result.uniforms)expect(uniform.values.every(value=>typeof value==='boolean'||Number.isFinite(value)),uniform.name).toBe(true);
 expect(result.uniforms.some(u=>u.name==='toneMappingExposure'&&u.values[0]===result.maximum)).toBe(true);
 expect(result.uniforms.some(u=>u.name==='fogDensity'&&u.values[0]===1)).toBe(true);
 writeFileSync(`${output}/review-regressions.json`,JSON.stringify(result,null,2)+'\n');
});
test('R23 real shaders compile after room transforms and final exclusion removal',async({page})=>{
 await ready(page);await page.evaluate(doc=>world.loadScene(doc),minimal);
 await page.evaluate(async()=>{
  await world.applyChanges([{op:'update',id:'window-room',changes:{parentId:'north-right',transform:{position:[1,20,0],rotation:[.1,.5,.1],scale:1.5}}}]);
  await world.applyChanges([{op:'update',id:'snowfall',changes:{params:{exclusions:[]}}}]);
 });expect(await page.evaluate(()=>world.getObject('snowfall').params.exclusions)).toEqual([]);
});
test('R25 fixed-time migration frames and spatial review views',async({page})=>{
 await ready(page);const stats={};mkdirSync(`${output}/migrated`,{recursive:true});
 await page.evaluate(()=>{courtyard.setPaused(true);courtyard.setWeatherTime(0);});
 for(const view of ['window','ground','overview']){await page.evaluate(view=>courtyard.applyView(view),view);await page.evaluate(()=>new Promise(requestAnimationFrame));stats[view]=await page.evaluate(()=>sceneDiagnostics());await page.screenshot({path:`${output}/migrated/${view}.png`});}
 await page.evaluate(async()=>{
  const doc=world.getScene();doc.views.push({id:'rear-review',relativeTo:null,position:[0,30,-85],target:[0,12,-30],fov:53},{id:'side-review',relativeTo:null,position:[110,32,-65],target:[20,12,-30],fov:53},{id:'window-outside',relativeTo:null,position:[4,21,32],target:[0,21,42],fov:53});
  await world.applyChanges([{op:'replaceViews',views:doc.views,initialViewId:doc.initialViewId}]);
 });
 for(const view of ['rear-review','side-review','window-outside']){await page.evaluate(view=>courtyard.applyView(view),view);await page.evaluate(()=>new Promise(requestAnimationFrame));stats[view]=await page.evaluate(()=>sceneDiagnostics());await page.screenshot({path:`${output}/migrated/${view}.png`});}
 writeFileSync(`${output}/render-stats.json`,JSON.stringify(stats,null,2)+'\n');
});
test('R27 invalid initial scene shows actionable error and valid load recovers',async({page})=>{
 await page.route('**/scenes/winter-courtyard.scene.json*',route=>route.fulfill({contentType:'application/javascript',body:'export default {schemaVersion:3};'}));
 await page.goto('/');await expect(page.locator('#error')).toContainText('UNSUPPORTED_VERSION');
 await page.evaluate(doc=>world.loadScene(doc),minimal);await expect(page.locator('#error')).toBeHidden();expect(await page.evaluate(()=>sceneDiagnostics().ready)).toBe(true);
});
