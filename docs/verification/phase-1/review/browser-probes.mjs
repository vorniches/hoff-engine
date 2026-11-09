import { chromium } from '@playwright/test';
import fs from 'node:fs';
const browser=await chromium.launch({headless:true,args:process.platform==='darwin'?['--use-angle=metal']:[]});
const page=await browser.newPage({viewport:{width:640,height:400}});
const consoleErrors=[];page.on('console',m=>{if(m.type()==='error')consoleErrors.push(m.text());});
try{
 await page.goto('http://localhost:5173');await page.waitForFunction(()=>window.sceneDiagnostics?.().ready);
 const results=await page.evaluate(async()=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js');const {RenderAdapter}=await import('/src/engine/render/adapter.js');const {createRegistry}=await import('/src/definitions/index.js');const {Viewer}=await import('/src/viewer.js');const THREE=await import('/node_modules/three/build/three.module.js');
  const container=document.createElement('div');document.body.append(container);const viewer=new Viewer(container),registry=createRegistry();
  const doc=world.getScene();doc.objects=doc.objects.filter(o=>o.id==='north-right');doc.views=[{id:'test',relativeTo:null,position:[29,15,40],target:[29,12,-30],fov:53}];doc.initialViewId='test';
  registry.register({type:'test.tone-mapping-failure',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,generate:(_,{scene,own})=>{
   const mat=own(new THREE.MeshBasicMaterial({color:'white'}));
   mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <tonemapping_fragment>','#ifdef TONE_MAPPING\nINVALID_ONSCREEN_SHADER_TOKEN\n#endif\n#include <tonemapping_fragment>');};
   scene.add(new THREE.Mesh(own(new THREE.BoxGeometry(3,3,3)),mat));
  }});
  const adapter=new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),runtime=new WorldRuntime({registry,adapter,viewer});
  const result={};
  await runtime.loadScene(doc);const before=runtime.revision;
  try{await runtime.applyChanges([{op:'create',object:{...doc.objects[0],id:'bad',type:'test.tone-mapping-failure',params:{},transform:{position:[29,12,-20],rotation:[0,0,0],scale:1}}}]);result.shaderGate={accepted:true,revision:runtime.revision,before};}catch(e){result.shaderGate={accepted:false,errors:e.errors,revision:runtime.revision,before};}
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  const programs=viewer.renderer.info.programs;
  result.failedProgramCount=programs.filter(p=>p.diagnostics?.runnable===false).length;
  await runtime.loadScene(doc);
  const extreme=structuredClone(doc);extreme.environment.overrides.exposure=1e100;
  result.exposureValidation=runtime.validateScene(extreme).valid;
  try{await runtime.loadScene(extreme);await new Promise(requestAnimationFrame);result.exposure={accepted:true,exposure:viewer.renderer.toneMappingExposure,gpuUniforms:[]};const gl=viewer.renderer.getContext();for(const program of viewer.renderer.info.programs){const loc=gl.getUniformLocation(program.program,'toneMappingExposure');if(loc!==null){const value=gl.getUniform(program.program,loc);result.exposure.gpuUniforms.push({value:String(value),finite:Number.isFinite(value)});}}}catch(e){result.exposure={accepted:false,errors:e.errors};}
  runtime.dispose();viewer.dispose();container.remove();
  return result;
 });
 fs.writeFileSync('docs/verification/phase-1/review/browser-results.json',JSON.stringify({results,consoleErrors},null,2));console.log(JSON.stringify({results,consoleErrors},null,2));
}finally{await browser.close();}
