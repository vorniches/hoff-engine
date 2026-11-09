import fs from 'node:fs/promises';
import {chromium} from '@playwright/test';
import {startSession} from '../../../scripts/lib/browser.js';

const output=await fs.mkdtemp('/tmp/videos-independent-probe-');
const scene={schemaVersion:2,id:'independent-visual-review',name:'Independent visual review',seed:1,visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}},objects:[],views:[{id:'top',position:[0,6,.01],target:[0,0,0],fov:40,near:.07,far:20}],initialViewId:'top'};
let session,browser;
try{
 session=await startSession(scene,{port:0,timeoutMs:20000});
 browser=await chromium.launch({headless:true,handleSIGINT:false,handleSIGTERM:false,handleSIGHUP:false,args:process.platform==='darwin'?['--use-angle=metal']:[]});
 const page=await browser.newPage({viewport:{width:320,height:320},deviceScaleFactor:1});
 await page.goto(session.url);await page.waitForFunction(()=>window.world&&window.sceneDiagnostics?.().ready,{},{timeout:20000});
 const results=await page.evaluate(async scene=>{
  const {WorldRuntime}=await import('/src/engine/runtime.js'),{createRegistry}=await import('/src/definitions/index.js'),{RenderAdapter}=await import('/src/engine/render/adapter.js'),{Viewer}=await import('/src/viewer.js');
  const registry=createRegistry();registry.register({type:'review.cube',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,layout:()=>({anchors:[],envelope:{min:[-1,-1,-1],max:[1,1,1]}}),generate:(_,{batch,m})=>batch.box(m.red,0,0,0,2,2,2)});
  const holder=document.createElement('div');document.body.append(holder);const viewer=new Viewer(holder);viewer.renderer.setAnimationLoop(null);
  const runtime=new WorldRuntime({registry,adapter:new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),viewer:null});
  const samples=[];
  try{
   for(const rotation of [0,Math.PI/2]){
    const doc=structuredClone(scene);doc.visual.overrides={materials:{red:{color:'#ff0000',snow:1,aging:0,relief:0},snow:{color:'#ffffff'}},atmosphere:{fogDensity:0},rendering:{shadows:false}};
    doc.objects=[{id:'cube',type:'review.cube',typeVersion:1,parentId:null,params:{},transform:{position:[0,0,0],rotation:[0,0,rotation],scale:1}}];
    let generation;const adapter=new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera});
    const {World}=await import('/src/engine/world/world.js');const valid=runtime.validateScene(doc);if(!valid.valid)throw new Error(JSON.stringify(valid.errors));
    generation=adapter.prepare(new World(valid.document,1,registry),{replace:true});
    try{
     generation.root.traverse(n=>{for(const mat of [n.material].flat().filter(Boolean))if(mat.userData.visualUniforms)mat.userData.visualUniforms.uBaseColor.value=1;});
     viewer.camera.position.set(0,6,.01);viewer.camera.lookAt(0,0,0);viewer.camera.fov=40;viewer.camera.near=.07;viewer.camera.far=20;viewer.camera.updateProjectionMatrix();
     viewer.renderer.toneMappingExposure=1;viewer.renderer.render(generation.root,viewer.camera);
     const gl=viewer.renderer.getContext(),pixel=new Uint8Array(4);gl.readPixels(160,160,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     samples.push({rotationZ:rotation,worldFacingSurface:'up',centerPixel:Array.from(pixel),glError:gl.getError()});
    }finally{generation.dispose();}
   }
  }finally{runtime.dispose();viewer.dispose();holder.remove();}
  const before=sceneDiagnostics(),snapshot={camera:before.camera,target:before.target,elapsed:before.elapsed,paused:before.paused,reviewSettings:before.reviewSettings};
  let error;try{await courtyard.reviewFrame({view:'missing',weatherTime:0,diagnostics:{weather:false}});}catch(e){error=e.errors;}
  const after=sceneDiagnostics();
  return {snowOrientation:{expected:'Both identical world-up cube faces receive the same snow coverage',samples},invalidReview:{rejected:Boolean(error),errors:error,preserved:JSON.stringify(snapshot)===JSON.stringify({camera:after.camera,target:after.target,elapsed:after.elapsed,paused:after.paused,reviewSettings:after.reviewSettings})}};
 },scene);
 await fs.writeFile(`${output}/browser-results.json`,JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify({output,results},null,2));
}finally{await browser?.close();await session?.close();}
