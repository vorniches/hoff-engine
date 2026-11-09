import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync,spawn } from 'node:child_process';
import { mkdtemp,writeFile,readFile,rm,readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
const scene='scenes/simulation/compact.scene.json',scenario='scenes/simulation/compact.scenario.json';
function run(...args){const result=spawnSync(process.execPath,['scripts/scene.js',...args],{encoding:'utf8',timeout:30000});assert.equal(result.error,undefined);return {status:result.status,data:JSON.parse(result.stdout.trim()),stderr:result.stderr};}
test('public: discovery, validation and fresh-process checkpoint continuation',async t=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'simulation-cli-'));t.after(()=>rm(directory,{recursive:true,force:true}));
 assert.equal(run('catalog').data.result.actors[0].id,'courier');assert.equal(run('describe','--activity','pickup','--version','1').status,0);assert.notEqual(run('describe','--actor','courier','--version','2').status,0);
 assert.equal(run('validate-scenario','--input',scene,'--scenario',scenario).status,0);
 const request=path.join(directory,'request.json');await writeFile(request,JSON.stringify({runId:'cli-continuation',ticks:100}));
 const first=path.join(directory,'first'),restored=path.join(directory,'restored'),whole=path.join(directory,'whole');
 assert.equal(run('simulate','--input',scene,'--scenario',scenario,'--request',request,'--output',first).status,0);
 assert.equal(run('inspect-simulation','--input',scene,'--scenario',scenario,'--snapshot',path.join(first,'checkpoint.json')).data.result.state.tick,100);
 assert.equal(run('simulate','--input',scene,'--scenario',scenario,'--request',request,'--snapshot',path.join(first,'checkpoint.json'),'--output',restored).status,0);
 await writeFile(request,JSON.stringify({runId:'cli-continuation',ticks:200}));assert.equal(run('simulate','--input',scene,'--scenario',scenario,'--request',request,'--output',whole).status,0);
 assert.deepEqual(JSON.parse(await readFile(path.join(restored,'checkpoint.json'))),JSON.parse(await readFile(path.join(whole,'checkpoint.json'))));
});
test('publication: rejected output replacement and invalid continuation preserve bytes',async t=>{
 const directory=await mkdtemp(path.join(os.tmpdir(),'simulation-publication-'));t.after(()=>rm(directory,{recursive:true,force:true}));const request=path.join(directory,'request.json'),output=path.join(directory,'output');await writeFile(request,JSON.stringify({runId:'preservation',ticks:20}));
 const args=['simulate','--input',scene,'--scenario',scenario,'--request',request,'--output',output];assert.equal(run(...args).status,0);
 const bytes=async()=>Object.fromEntries(await Promise.all((await readdir(output)).sort().map(async name=>[name,await readFile(path.join(output,name),'utf8')]))),before=await bytes();
 assert.notEqual(run(...args).status,0);assert.deepEqual(await bytes(),before);
 const bad=path.join(directory,'bad.json'),checkpoint=JSON.parse(before['checkpoint.json']);checkpoint.state.actors[0].position[0]+=1;await writeFile(bad,JSON.stringify(checkpoint));assert.notEqual(run(...args,'--snapshot',bad,'--replace').status,0);assert.deepEqual(await bytes(),before);
 await writeFile(request,JSON.stringify({runId:'preservation',ticks:100001}));assert.notEqual(run(...args,'--replace').status,0);assert.deepEqual(await bytes(),before);
 assert.deepEqual((await readdir(directory)).sort(),['bad.json','output','request.json']);
});
test('preview: a scenario session is paused input with an owned shutdown',async t=>{
 const child=spawn(process.execPath,['scripts/scene.js','preview','--input',scene,'--scenario',scenario,'--run-id','preview-acceptance'],{stdio:['ignore','pipe','pipe']});t.after(()=>{if(child.exitCode===null)child.kill('SIGTERM');});
 const ready=await new Promise((resolve,reject)=>{let text='';const timer=setTimeout(()=>reject(new Error('Preview startup timeout')),30000);child.stdout.on('data',chunk=>{text+=chunk;if(text.includes('\n')){clearTimeout(timer);resolve(JSON.parse(text.split('\n')[0]));}});child.once('error',e=>{clearTimeout(timer);reject(e);});});assert.equal(ready.success,true);const url=new URL(ready.result.url),session=url.searchParams.get('session'),response=await fetch(`${url.origin}/__simulation/${session}`),input=await response.json();assert.equal(input.runId,'preview-acceptance');assert.equal(input.scenario.id,'compact-deliveries');
 const stopped=new Promise(resolve=>child.once('exit',(code,signal)=>resolve({code,signal})));child.kill('SIGTERM');assert.equal((await stopped).code,0);await assert.rejects(fetch(url.origin));
});
