import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
const run=(...args)=>{const p=spawnSync(process.execPath,['scripts/scene.js',...args],{encoding:'utf8',timeout:120000});assert.equal(p.error,undefined);return {status:p.status,...JSON.parse(p.stdout)};};
test('P3 R04 R22 R27 public discovery migration edits resets and fresh-process reload preserve files',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'phase3-cli-'));try{
 const before=await readFile('scenes/examples/compact.scene.json');const source=path.join(dir,'scene.json'),edited=path.join(dir,'edited.json'),request=path.join(dir,'edit.json');
 const catalog=run('catalog');assert.ok(catalog.result.visualProfiles.some(p=>p.profileId==='winter-courtyard'));
 assert.equal(run('describe','--visual-profile','winter-courtyard','--version','1').success,true);
 assert.equal(run('describe','--visual-profile','winter-courtyard','--version','2').success,false);
 assert.equal(run('migrate','--input','scenes/examples/compact.scene.json','--output',source).success,true);
 const visual={profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{wall:{color:'#838a8f'}},lighting:{ambientIntensity:.25},weather:{opacity:.5}}};await writeFile(request,JSON.stringify([{op:'replaceVisual',visual}]));
 assert.equal(run('edit','--input',source,'--request',request,'--output',edited).success,true);
 const inspected=run('inspect','--visual','--input',edited);assert.deepEqual(inspected.result.authored,visual);assert.equal(inspected.result.effective.weather.opacity,.5);
 const valid=await readFile(edited);await writeFile(request,JSON.stringify([{op:'replaceVisual',visual:{...visual,profileVersion:999}}]));
 assert.equal(run('edit','--input',edited,'--request',request,'--output',edited,'--overwrite').success,false);assert.deepEqual(await readFile(edited),valid);
 assert.equal(run('migrate','--input','scenes/examples/compact.scene.json','--output',edited).success,false);assert.deepEqual(await readFile(edited),valid);
 assert.equal(run('validate','--input',edited).success,true);assert.deepEqual(await readFile('scenes/examples/compact.scene.json'),before);
 await writeFile(request,JSON.stringify([{op:'replaceVisual',visual:{...visual,overrides:{}}}]));assert.equal(run('edit','--input',edited,'--request',request,'--output',source,'--overwrite').success,true);assert.deepEqual(run('inspect','--visual','--input',source).result.authored.overrides,{});
 assert.equal(run('inspect','--visual','--id','bad','--input',source).success,false);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P3 R23 R24 R27 new-profile capture provenance and failed replacement preserve complete prior artifacts',async()=>{
 const dir=await mkdtemp(path.join(tmpdir(),'phase3-capture-'));try{
 const source=path.join(dir,'scene.json'),request=path.join(dir,'capture.json'),output=path.join(dir,'frames');
 const {migrateScene}=await import('../../src/engine/scene/migration.js');const d=migrateScene(JSON.parse(await readFile('scenes/minimal.scene.json','utf8')));d.visual={profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{wall:{color:'#838a8f'}},lighting:{ambientIntensity:.25},weather:{opacity:.5}}};await writeFile(source,JSON.stringify(d));
 const capture={views:['window'],weatherTime:17,viewport:{width:320,height:200},timeoutMs:30000,pixelRatio:2,diagnostics:{weather:false,atmosphere:false}};await writeFile(request,JSON.stringify(capture));
 const first=run('capture','--input',source,'--request',request,'--output',output);assert.equal(first.success,true,JSON.stringify(first.diagnostics));
 const manifestBytes=await readFile(path.join(output,'manifest.json')),frame=await readFile(path.join(output,'frame-0.png')),manifest=JSON.parse(manifestBytes);assert.equal(manifest.visual.profileId,'winter-courtyard');assert.equal(manifest.visual.effective.materials.wall.color,'#838a8f');assert.equal(manifest.visual.effective.lighting.ambientIntensity,.25);assert.equal(manifest.visual.effective.weather.opacity,.5);assert.equal(manifest.frames[0].diagnostics.pixelRatio,2);assert.equal(manifest.frames[0].diagnostics.reviewSettings.weather,false);assert.ok(manifest.visualDigest.length===64);assert.ok(manifest.definitions.length>0);
 await writeFile(request,JSON.stringify({...capture,views:['missing-view']}));const failed=run('capture','--input',source,'--request',request,'--output',output,'--replace');assert.equal(failed.success,false);assert.deepEqual(await readFile(path.join(output,'manifest.json')),manifestBytes);assert.deepEqual(await readFile(path.join(output,'frame-0.png')),frame);
 await writeFile(request,JSON.stringify({...capture,diagnostics:{}}));assert.equal(run('capture','--input',source,'--request',request,'--output',output,'--replace').success,true);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P3 R26 independent active sessions own their client sockets and close with browsers connected',async()=>{
 const {startSession}=await import('../../scripts/lib/browser.js'),{chromium}=await import('@playwright/test');const d=JSON.parse(await readFile('scenes/examples/compact.visual.scene.json','utf8'));
 let first,second,browser;try{
  first=await startSession(d);second=await startSession(d);browser=await chromium.launch({handleSIGINT:false,handleSIGTERM:false,handleSIGHUP:false,args:process.platform==='darwin'?['--use-angle=metal']:[]});
  const errors=[];for(const session of [first,second]){const page=await browser.newPage();page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});await page.goto(session.url);await page.waitForFunction(()=>window.sceneDiagnostics?.().ready,{},{timeout:30000});const client=await (await page.request.get(new URL('/@vite/client',session.url).href)).text();assert.ok(client.includes(`const hmrPort = ${new URL(session.url).port}`));}
  assert.deepEqual(errors,[]);await first.close();first=null;assert.equal((await fetch(second.url)).ok,true);
 }finally{await browser?.close();await first?.close();await second?.close();}
});
