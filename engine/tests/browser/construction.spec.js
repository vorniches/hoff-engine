import {test,expect} from '@playwright/test';import {readFileSync,mkdtempSync,rmSync,existsSync} from 'node:fs';import os from 'node:os';import path from 'node:path';
import {captureFrames} from '../../scripts/lib/browser.js';
const compact=JSON.parse(readFileSync('scenes/examples/compact.scene.json')),linear=JSON.parse(readFileSync('scenes/examples/linear.scene.json'));
test('P2-R20 P2-R21 P2-R25 requested scenes, saved/explicit views and diagnostics use actual publication',async({page})=>{
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);expect(await page.evaluate(()=>world.getScene())).toBeNull();
 for(const document of [compact,linear]){
  await page.evaluate(document=>world.loadScene(document),document);await page.locator('[data-view=ground]').click();expect(await page.evaluate(()=>sceneDiagnostics().viewMode)).toBe(`${document.id}:ground`);await expect(page.locator('[data-view=window]')).toBeDisabled();await page.locator('[data-view=overview]').click();const overview=document.views[0].id;
  const result=await page.evaluate(async view=>courtyard.reviewFrame({view,weatherTime:17}),overview);expect(result.world.revision).toBeGreaterThan(0);expect(result.completedDraws).toBeGreaterThan(0);expect(result.elapsed).toBe(17);expect(result.viewMode).toBe(overview);
  const sem=await page.evaluate(id=>world.inspectSemantics(id),`${document.id}:north`);expect(sem.layout.entrances.length).toBeGreaterThan(0);
  const before=await page.evaluate(()=>world.exportScene());await page.evaluate(()=>courtyard.reviewFrame({view:{id:'explicit',position:[70,30,70],target:[0,4,0],fov:53},weatherTime:0}));expect(await page.evaluate(()=>world.exportScene())).toBe(before);
 }
 await page.evaluate(async()=>{try{await world.loadScene({schemaVersion:2});}catch{}});expect(await page.evaluate(()=>world.getScene().id)).toBe('linear');await page.evaluate(doc=>world.loadScene(doc),compact);expect(await page.evaluate(()=>world.getScene().id)).toBe('compact');
});
test('P2-R21 P2-R22 console failure after preparation rejects a capture frame',async({page})=>{
 const directory=mkdtempSync(path.join(os.tmpdir(),'frame-failure-'));
 try{
 await page.route('**/src/main.js*',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'cache-control':'no-store'},body:(await response.text()).replace('viewer.frame(performance.now());',"console.error('Injected draw error');viewer.frame(performance.now());")});});
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);await page.evaluate(doc=>world.loadScene(doc),compact);
 await expect(captureFrames(page,{views:['compact:overview'],weatherTime:0,viewport:{width:640,height:400},timeoutMs:30000},directory)).rejects.toThrow('Injected draw error');expect(existsSync(path.join(directory,'manifest.json'))).toBe(false);
 }finally{rmSync(directory,{recursive:true,force:true});}
});
test('P2-R21 P2-R27 broken candidate shader blocks publication in tooling and valid reload recovers',async({page})=>{
 await page.route('**/src/engine/visual/legacy-materials.js*',async route=>{const response=await route.fetch();await route.fulfill({response,headers:{...response.headers(),'cache-control':'no-store'},body:(await response.text()).replace(/mat\.onBeforeCompile\s*=\s*\(?shader\)?\s*=>\s*\{/ ,"mat.onBeforeCompile = shader => { shader.vertexShader='BROKEN_GLSL';")});});
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);const result=await page.evaluate(async doc=>{try{await world.loadScene(doc);return {accepted:true};}catch(error){return {accepted:false,errors:error.errors,revision:world.revision};}},compact);expect(result.accepted).toBe(false);expect(result.revision).toBe(0);expect(result.errors.some(e=>e.code==='BUILD_FAILED')).toBe(true);
 await page.unroute('**/src/engine/visual/legacy-materials.js*');const cdp=await page.context().newCDPSession(page);await cdp.send('Network.clearBrowserCache');await page.reload();await page.waitForFunction(()=>window.world);await page.evaluate(doc=>world.loadScene(doc),compact);expect(await page.evaluate(()=>sceneDiagnostics().ready)).toBe(true);
});
test('P2-R21 invalid review camera/time preserves observer state and rejects GPU overflow',async({page})=>{
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);await page.evaluate(doc=>world.loadScene(doc),compact);
 const result=await page.evaluate(async()=>{courtyard.setPaused(true);courtyard.setWeatherTime(17);const before=sceneDiagnostics(),failures=[];for(const input of [{view:'missing',weatherTime:0},{view:'compact:overview',weatherTime:1e100},{view:{id:'bad',position:[1,1,1],target:[1,1,1],fov:53},weatherTime:0}])try{await courtyard.reviewFrame(input);}catch(error){failures.push(error.errors);}const after=sceneDiagnostics();return {failures,before,after};});
 expect(result.failures).toHaveLength(3);for(const key of ['camera','target','paused','elapsed'])expect(result.after[key]).toEqual(result.before[key]);
});
test('P2-R21 explicit review poses are exact through later draws, including low and near-target cameras',async({page})=>{
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);await page.evaluate(doc=>world.loadScene(doc),compact);
 const state=await page.evaluate(async()=>{const view={id:'low',position:[0,.1,0],target:[0,.1,-.01],fov:53};const result=await courtyard.reviewFrame({view,weatherTime:0});await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));return {result,after:sceneDiagnostics()};});
 expect(state.result.camera).toEqual([0,.1,0]);expect(state.after.camera).toEqual([0,.1,0]);expect(state.after.target).toEqual([0,.1,-.01]);await page.locator('[data-view=ground]').click();expect(await page.evaluate(()=>sceneDiagnostics().viewMode)).toBe('compact:ground');
});
test('P2-R06 P2-R27 actual snowfall GPU camera follows a moved, rotated and scaled assembly',async({page})=>{
 await page.goto('/?tooling=1');await page.waitForFunction(()=>window.world);
 const result=await page.evaluate(async()=>{
  const {Viewer}=await import('/src/viewer.js'),{WorldRuntime}=await import('/src/engine/runtime.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{createRegistry}=await import('/src/definitions/index.js'),THREE=await import('/node_modules/three/build/three.module.js');
  const container=document.createElement('div');document.body.append(container);const viewer=new Viewer(container),registry=createRegistry(),adapter=new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera});let generation;const prepare=adapter.prepare.bind(adapter);adapter.prepare=w=>(generation=prepare(w));const runtime=new WorldRuntime({registry,adapter,viewer}),samples=[];
  try{await runtime.applyConstruction(runtime.expandTemplate({templateId:'compact-courtyard',templateVersion:1,namespace:'snow-test',seed:123,config:{},transform:{position:[40,3,-20],rotation:[0,.6,0],scale:1.5}}));viewer.setPaused(true);viewer.setWeatherTime(17);viewer.frame(performance.now());
   for(const transform of [null,{position:[-10,2,8],rotation:[0,-.4,0],scale:2}]){
    if(transform)await runtime.applyChanges([{op:'update',id:'snow-test',changes:{transform}}]);viewer.frame(performance.now());
    const matrix=new THREE.Matrix4().fromArray(runtime.getObject('snow-test:weather').worldTransform.matrix),expected=viewer.camera.position.clone().applyMatrix4(matrix.clone().invert()).toArray(),gl=viewer.renderer.getContext();let uploaded;
    const material=generation.root.getObjectByName('snow-test:weather').children.find(node=>node.isPoints).material,program=viewer.renderer.properties.get(material).currentProgram;const location=gl.getUniformLocation(program.program,'uCamera');uploaded=Array.from(gl.getUniform(program.program,location));
    samples.push({expected,uploaded,cpu:generation.weather[0].uniforms.uCamera.value.toArray(),revision:runtime.revision,completedDraws:viewer.completedDraws});
   }return samples;
  }finally{runtime.dispose();viewer.dispose();container.remove();}
 });
 expect(result).toHaveLength(2);for(const sample of result){expect(sample.uploaded).toHaveLength(3);expect(sample.completedDraws).toBeGreaterThan(0);for(let i=0;i<3;i++){expect(sample.cpu[i]).toBeCloseTo(sample.expected[i],8);expect(sample.uploaded[i]).toBeCloseTo(sample.expected[i],4);}}
});
