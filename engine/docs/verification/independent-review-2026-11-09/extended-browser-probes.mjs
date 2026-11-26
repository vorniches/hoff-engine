import fs from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {startSession} from '../../../scripts/lib/browser.js';

const output=await fs.mkdtemp('/tmp/videos-extended-review-');
const scene={schemaVersion:2,id:'independent-canvas-gate',name:'Independent canvas gate',seed:1,visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}},objects:[],views:[{id:'top',position:[0,6,.01],target:[0,0,0],fov:40,near:.07,far:20}],initialViewId:'top'};
let session,browser;
try{
 session=await startSession(scene,{port:0,timeoutMs:20000});browser=await chromium.launch({headless:true,handleSIGINT:false,handleSIGTERM:false,handleSIGHUP:false,args:process.platform==='darwin'?['--use-angle=metal']:[]});
 const page=await browser.newPage({viewport:{width:320,height:320},deviceScaleFactor:1});await page.goto(session.url);await page.waitForFunction(()=>window.world&&window.sceneDiagnostics?.().ready,{},{timeout:20000});
 const results=await page.evaluate(async scene=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js'),{createRegistry}=await import('/src/definitions/index.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{Viewer}=await import('/src/viewer.js');
  const registry=createRegistry();registry.register({type:'review.cube',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,layout:()=>({anchors:[],envelope:{min:[-1,-1,-1],max:[1,1,1]}}),generate:(_,{batch,m})=>batch.box(m.red,0,0,0,2,2,2)});
  class IndependentFaultAdapter extends RenderAdapter{
   inject=false;
   checkShaders(generation){
    if(this.inject){const altered=new Set();generation.root.traverse(node=>{const material=node.material;if(material?.name==='red'&&!altered.has(material)){altered.add(material);const compile=material.onBeforeCompile;material.onBeforeCompile=shader=>{compile(shader);shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>','#ifdef TONE_MAPPING\nINDEPENDENT_CANVAS_FAULT\n#endif\n#include <tonemapping_fragment>');};material.customProgramCacheKey=()=>`independent-review-canvas-fault`;}});}
    return super.checkShaders(generation);
   }
  }
  const holder=document.createElement('div');document.body.append(holder);const viewer=new Viewer(holder),adapter=new IndependentFaultAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),runtime=new WorldRuntime({registry,adapter,viewer});
  const results=[];
  try{
   const doc=structuredClone(scene);doc.objects=[{id:'cube',type:'review.cube',typeVersion:1,parentId:null,params:{},transform:{position:[0,0,0],rotation:[0,0,0],scale:1}}];await runtime.loadScene(doc);viewer.setPaused(true);viewer.setWeatherTime(5);
   const before={scene:runtime.exportScene(),world:runtime.diagnostics(),camera:viewer.camera.position.toArray(),exposure:viewer.renderer.toneMappingExposure,shadows:viewer.renderer.shadowMap.enabled,elapsed:viewer.elapsed};
   adapter.inject=true;let error=null;try{await runtime.applyChanges([{op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{rendering:{exposure:2,shadows:false}}}}]);}catch(e){error=e.errors??e.message;}
   const after={scene:runtime.exportScene(),world:runtime.diagnostics(),camera:viewer.camera.position.toArray(),exposure:viewer.renderer.toneMappingExposure,shadows:viewer.renderer.shadowMap.enabled,elapsed:viewer.elapsed};
   adapter.inject=false;await runtime.applyChanges([]);viewer.frame(performance.now());
   results.push({probe:'canvas-only fault and corrected retry',rejected:Boolean(error),error,preserved:JSON.stringify(before)===JSON.stringify(after),recovered:runtime.revision===before.world.revision+1,drawCompleted:viewer.completedDraws>0});
   const legacy={...doc,schemaVersion:1,environment:{profile:'winter-dusk-v1',overrides:{exposure:.73,directionalIntensity:.6}}};delete legacy.visual;
   await runtime.loadScene(legacy);viewer.setPaused(true);viewer.frame(performance.now());
   const gl=viewer.renderer.getContext(),pixel=()=>{viewer.frame(performance.now());const p=new Uint8Array(4);gl.readPixels(160,160,1,1,gl.RGBA,gl.UNSIGNED_BYTE,p);return Array.from(p);};
   const originalPixel=pixel(),originalObjects=JSON.stringify(runtime.getScene().objects),migrated=runtime.migrateScene(runtime.getScene());await runtime.loadScene(migrated);viewer.setPaused(true);const migratedPixel=pixel();
   results.push({probe:'explicit legacy migration canvas equivalence',originalPixel,migratedPixel,identical:JSON.stringify(originalPixel)===JSON.stringify(migratedPixel),objectsPreserved:originalObjects===JSON.stringify(runtime.getScene().objects),profile:runtime.inspectVisual().profileId,glError:gl.getError()});
  }finally{runtime.dispose();viewer.dispose();holder.remove();}
  return results;
 },scene);
 await fs.writeFile(`${output}/extended-browser-results.json`,JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({output,results},null,2));
}finally{await browser?.close();await session?.close();}
