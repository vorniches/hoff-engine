import { createServer } from 'vite';
import { createServer as createHTTPServer } from 'node:http';
import { chromium } from '@playwright/test';
import { randomUUID,createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { writeFile,rm,lstat } from 'node:fs/promises';
import path from 'node:path';
import { MAX_PRESENTATION_TIME } from '../../src/engine/presentation.js';
import { requireScene } from '../../src/engine/scene/validation.js';
import { checked } from '../../src/engine/construction/data.js';
import { recordSchema } from '../../src/engine/definitions/registry.js';
import { fail,WorldError } from '../../src/engine/scene/errors.js';
import { stageBundle,publishBundle } from './files.js';
import { prepareScenario } from '../../src/engine/simulation/navigation.js';
import { validateCheckpoint } from '../../src/engine/simulation/checkpoint.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
export function bounded(promise,timeoutMs,signal,label){
 return new Promise((resolve,reject)=>{
  const finish=(fn,value)=>{clearTimeout(timer);signal?.removeEventListener('abort',abort);fn(value);};
  const abort=()=>finish(reject,signal.reason??new Error(`${label} aborted`));
  const timer=setTimeout(()=>finish(reject,new Error(`${label} timed out`)),timeoutMs);
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});Promise.resolve(promise).then(v=>finish(resolve,v),e=>finish(reject,e));
 });
}
export async function startSession(document,{port=0,timeoutMs=15000,signal,scenario=null,snapshot=null,runId=null}={}){
 signal?.throwIfAborted();const scene=requireScene(document),sessionId=randomUUID();let vite,http,pending;
 if(snapshot&&!scenario)fail('INVALID_ARGUMENT','/scenario','A checkpoint requires its authored scenario');
 if(scenario){const prepared=await prepareScenario(scene,scenario,{signal});if(snapshot){await validateCheckpoint(prepared,snapshot);if(runId!==null&&runId!==snapshot.state.runId)fail('CHECKPOINT_MISMATCH','/runId','Use the checkpoint run ID');}else if(typeof runId!=='string'||!runId.length||runId.length>128)fail('INVALID_ARGUMENT','/runId','An explicit run ID is required');}
 async function close(){
  const errors=[];
  if(vite)await bounded(vite.close(),timeoutMs,null,'Vite shutdown').catch(error=>errors.push(error));
  if(http){http.closeAllConnections();await bounded(new Promise(resolve=>http.close(()=>resolve())),timeoutMs,null,'HTTP shutdown').catch(error=>errors.push(error));}
  if(errors.length)throw errors[0];
 }
 try{
  http=createHTTPServer((req,res)=>{if(req.url===`/__scene/${sessionId}`){res.setHeader('Content-Type','application/json');res.end(JSON.stringify(scene));}else if(req.url===`/__simulation/${sessionId}`){res.setHeader('Content-Type','application/json');res.end(JSON.stringify({scenario,snapshot,runId}));}else if(vite)vite.middlewares(req,res,()=>{res.statusCode=404;res.end('Not found');});else{res.statusCode=503;res.end('Session initializing');}});
  await bounded(new Promise((resolve,reject)=>{http.once('error',reject);http.listen({host:'127.0.0.1',port},resolve);}),timeoutMs,signal,'server startup');signal?.throwIfAborted();
  // CSS imports load Vite's client even when HMR is disabled. Keep that client's
  // socket on this session's owned HTTP listener, with source watching disabled.
  pending=createServer({root,configFile:false,logLevel:'silent',server:{middlewareMode:true,watch:null,hmr:{server:http,host:'127.0.0.1',clientPort:http.address().port}}});
  vite=await bounded(pending,timeoutMs,signal,'server creation');signal?.throwIfAborted();
  return {sessionId,url:`http://127.0.0.1:${http.address().port}/?tooling=1&session=${sessionId}&timeoutMs=${timeoutMs}`,close};
 }catch(error){
  if(!vite&&pending)try{vite=await bounded(pending,timeoutMs,null,'cancelled server creation');}catch{pending.then(value=>value.close().catch(()=>{}),()=>{});}
  await close();throw error;
 }
}
const cameraSchema={type:'object',additionalProperties:false,properties:{id:{type:'string',minLength:1},position:{type:'array',items:{type:'number'},minItems:3,maxItems:3},target:{type:'array',items:{type:'number'},minItems:3,maxItems:3},fov:{type:'number',exclusiveMinimum:0,exclusiveMaximum:180},near:{type:'number',exclusiveMinimum:0},far:{type:'number',exclusiveMinimum:0},relativeTo:{anyOf:[{type:'string'},{type:'null'}]}},required:['id','position','target','fov']};
export const captureSchema={...recordSchema({views:{type:'array',minItems:1,maxItems:8,items:{anyOf:[{type:'string',minLength:1},cameraSchema]}},weatherTime:{type:'number',minimum:0,maximum:MAX_PRESENTATION_TIME},viewport:recordSchema({width:{type:'integer',minimum:64,maximum:2048},height:{type:'integer',minimum:64,maximum:2048}}),timeoutMs:{type:'integer',minimum:100,maximum:120000},port:{type:'integer',minimum:0,maximum:65535},pixelRatio:{type:'number',minimum:1,maximum:2},diagnostics:{type:'object',additionalProperties:false,properties:{baseColor:{type:'boolean'},weather:{type:'boolean'},atmosphere:{type:'boolean'}}}}),required:['views','weatherTime','viewport']};
export async function captureScene(document,input,output,{replace=false,signal,onProgress=()=>{},scenario=null,snapshot=null,runId=null}={}){
 const request=checked(captureSchema,input,'/capture'),timeoutMs=request.timeoutMs??30000;let session,browserServer,browser,staging,abandoned=false;const errors=[];
 let cleanupDone=false;
 async function closeOwned(){
  if(cleanupDone)return;cleanupDone=true;abandoned=true;
  if(browser)await bounded(browser.close(),timeoutMs,null,'browser disconnect').catch(()=>{});
  if(browserServer)try{await bounded(browserServer.close(),timeoutMs,null,'browser shutdown');}catch{await browserServer.kill();}
  if(session)await session.close();
 }
 const abort=()=>{void browser?.close().catch(()=>{});};signal?.addEventListener('abort',abort,{once:true});
 try{
  requireScene(document);if(!replace&&await lstat(output).then(()=>true,error=>{if(error.code==='ENOENT')return false;throw error;}))fail('OUTPUT_EXISTS',output,'Capture output exists; explicit --replace is required');staging=await stageBundle(output);
  session=await startSession(document,{port:request.port??0,timeoutMs,signal,scenario,snapshot,runId});onProgress({event:'capture-server-ready',sessionId:session.sessionId,url:session.url});
  const pendingBrowser=chromium.launchServer({handleSIGINT:false,handleSIGTERM:false,handleSIGHUP:false,timeout:timeoutMs,args:process.platform==='darwin'?['--use-angle=metal']:[]});pendingBrowser.then(value=>{if(abandoned)void value.kill().catch(()=>{});},()=>{});
  browserServer=await bounded(pendingBrowser,timeoutMs,signal,'browser startup');
  browser=await bounded(chromium.connect(browserServer.wsEndpoint(),{timeout:timeoutMs}),timeoutMs,signal,'browser connection');onProgress({event:'capture-browser-ready',pid:browserServer.process().pid});
  const page=await bounded(browser.newPage({viewport:request.viewport,deviceScaleFactor:request.pixelRatio??1}),timeoutMs,signal,'page creation');
  page.on('pageerror',error=>errors.push(error.message));page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  await bounded(page.goto(session.url,{waitUntil:'domcontentloaded',timeout:timeoutMs}),timeoutMs,signal,'page load');
  await bounded(page.waitForFunction(()=>window.sceneDiagnostics?.().ready||document.querySelector('#error')?.hidden===false,{},{timeout:timeoutMs}),timeoutMs,signal,'world publication');
  if(!await page.evaluate(()=>window.sceneDiagnostics?.().ready))fail('RENDER_FAILED','/startup',await page.locator('#error').innerText());
  if(scenario){
   await bounded(page.waitForFunction(()=>['paused','completed'].includes(window.simulation?.inspectSimulation().lifecycle)||document.querySelector('#error')?.hidden===false,{},{timeout:timeoutMs}),timeoutMs,signal,'simulation publication');
   if(!await page.evaluate(()=>['paused','completed'].includes(simulation.inspectSimulation().lifecycle)))fail('RENDER_FAILED','/simulation',await page.locator('#error').innerText());
  }
  const graphics=await bounded(page.evaluate(()=>{const gl=document.querySelector('#scene canvas').getContext('webgl2'),debug=gl.getExtension('WEBGL_debug_renderer_info');return {renderer:gl.getParameter(debug?debug.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(debug?debug.UNMASKED_VENDOR_WEBGL:gl.VENDOR),pointSizeRange:Array.from(gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE)),maxTextureSize:gl.getParameter(gl.MAX_TEXTURE_SIZE),maxVertexAttributes:gl.getParameter(gl.MAX_VERTEX_ATTRIBS),version:gl.getParameter(gl.VERSION),shadingLanguageVersion:gl.getParameter(gl.SHADING_LANGUAGE_VERSION),browser:navigator.userAgent};}),timeoutMs,signal,'graphics diagnostics');
  const manifest={graphics,controller:{node:process.version,platform:process.platform,arch:process.arch},evidence:'browser-render',sessionId:session.sessionId,sceneId:document.id,frames:[]};
  manifest.frames=await captureFrames(page,request,staging,{signal,errors});
  if(scenario){const checkpoint=await bounded(page.evaluate(()=>simulation.exportCheckpoint()),timeoutMs,signal,'captured checkpoint');manifest.simulation={engineVersion:checkpoint.engineVersion,sceneDigest:checkpoint.sceneDigest,scenarioDigest:checkpoint.scenarioDigest,stateDigest:checkpoint.stateDigest,runId:checkpoint.state.runId,tick:checkpoint.state.tick,lifecycle:await page.evaluate(()=>simulation.inspectSimulation().lifecycle),eventRange:{first:checkpoint.state.events.records[0]?.sequence??checkpoint.state.events.nextSequence,last:checkpoint.state.events.nextSequence-1}};for(const frame of manifest.frames)if(frame.diagnostics.simulation.presentation?.authoritativeTick!==checkpoint.state.tick||frame.diagnostics.simulation.presentation?.interpolation!==1)fail('RENDER_FAILED','/simulation/tick','All capture frames must represent the same paused tick');}
  manifest.visual=manifest.frames[0]?.diagnostics.visual;manifest.visualDigest=createHash('sha256').update(JSON.stringify(manifest.visual)).digest('hex');manifest.definitions=manifest.frames[0]?.diagnostics.definitions;
  await writeFile(path.join(staging,'manifest.json'),JSON.stringify(manifest,null,2)+'\n',{signal});signal?.throwIfAborted();
  await closeOwned();if(errors.length)fail('RENDER_FAILED','/browser',errors.join('\n'));signal?.throwIfAborted();const cleanupDiagnostics=[];await publishBundle(staging,output,{replace,signal,diagnostics:cleanupDiagnostics});staging=null;return {output:path.resolve(output),cleanupDiagnostics,...manifest};
 }finally{
  abandoned=true;signal?.removeEventListener('abort',abort);
  try{await closeOwned();}finally{if(staging)await rm(staging,{recursive:true,force:true});}
 }
}

/** Shared capture boundary used by the CLI runner and actual-browser failure tests. */
export async function captureFrames(page,request,staging,{signal,errors=[]}={}){
 const frames=[],timeoutMs=request.timeoutMs??30000;
 const consoleError=message=>{if(message.type()==='error')errors.push(message.text());},pageError=error=>errors.push(error.message);
 page.on('console',consoleError);page.on('pageerror',pageError);
 try{
  for(const [index,view]of request.views.entries()){
   const response=await bounded(page.evaluate(async({view,weatherTime,diagnostics})=>{try{return {ok:true,value:await window.courtyard.reviewFrame({view,weatherTime,diagnostics})};}catch(error){return {ok:false,errors:error.errors??[{code:'RENDER_FAILED',path:'/frame',message:error.message}]};}},{view,weatherTime:request.weatherTime,diagnostics:request.diagnostics??{}}),timeoutMs,signal,'review draw');
   if(!response.ok)throw new WorldError(response.errors);const diagnostics=response.value;
   const filename=`frame-${index}.png`;await bounded(page.screenshot({path:path.join(staging,filename),timeout:timeoutMs}),timeoutMs,signal,'frame capture');
   if(errors.length)fail('RENDER_FAILED','/browser',errors.join('\n'));
   frames.push({file:filename,selectedView:view,weatherTime:request.weatherTime,viewport:request.viewport,revision:diagnostics.world.revision,diagnostics});
  }
  return frames;
 }finally{try{await bounded(page.evaluate(()=>window.courtyard.restoreReviewSettings?.()),timeoutMs,null,'restore diagnostic settings');}finally{page.off('console',consoleError);page.off('pageerror',pageError);}}
}
