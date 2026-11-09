import test from 'node:test';import assert from 'node:assert/strict';import {spawn} from 'node:child_process';import {mkdtemp,writeFile,readFile,readdir,rm,mkdir} from 'node:fs/promises';import path from 'node:path';import os from 'node:os';import net from 'node:net';
import {atomicWrite,publishBundle,stageBundle} from '../../scripts/lib/files.js';import {bounded,startSession} from '../../scripts/lib/browser.js';
const root=new URL('../../',import.meta.url),cli=new URL('../../scripts/scene.js',import.meta.url).pathname;
const call=(args,env={})=>new Promise(resolve=>{const child=spawn(process.execPath,[cli,...args],{cwd:root,env:{...process.env,...env}});let out='',stderr='';child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>stderr+=d);const timeout=setTimeout(()=>child.kill('SIGKILL'),60000);child.on('close',(code,signal)=>{clearTimeout(timeout);let result;try{result=JSON.parse(out);}catch{}resolve({code,signal,result,out,stderr});});});
const fresh=()=>mkdtemp(path.join(os.tmpdir(),'courtyard-cli-'));
const request={templateId:'linear-courtyard',templateVersion:1,namespace:'cli',seed:19,config:{buildingWidth:20,courtWidth:48,courtDepth:48,trees:0}};
async function authored(dir){const file=path.join(dir,'request.json'),scene=path.join(dir,'scene.json');await writeFile(file,JSON.stringify(request));const result=await call(['assemble','--request',file,'--output',scene]);assert.equal(result.code,0,result.out);return scene;}
async function freePort(){const s=net.createServer();await new Promise(resolve=>s.listen(0,'127.0.0.1',resolve));const port=s.address().port;await new Promise(resolve=>s.close(resolve));return port;}
async function bind(port){const s=net.createServer();await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(port,'127.0.0.1',resolve);});return s;}
test('P2-R17 P2-R19 P2-R24 CLI contracts reject unknown flags, versions, malformed and executable-looking data',async()=>{
 const dir=await fresh();try{
 for(const args of [[],['unknown'],['catalog','--unknown'],['catalog','--output'],['describe','--type','prop.bench'],['describe','--type','prop.bench','--version','99'],['validate','--input','missing.json'],['catalog','--overwrite','--overwrite']]){const r=await call(args);assert.notEqual(r.code,0);assert.equal(r.result?.success,false,r.out);assert(r.result.diagnostics.length);}
 const catalog=await call(['catalog']);assert.equal(catalog.code,0);assert(catalog.result.result.definitions.length);assert.equal(catalog.out.trim().split('\n').length,1);
 const bad=path.join(dir,'bad.json');await writeFile(bad,'{"broken":');assert.equal((await call(['validate','--input',bad])).result.diagnostics[0].code,'INVALID_SCHEMA');
 const req=path.join(dir,'request.json');await writeFile(req,JSON.stringify({...request,config:{buildingWidth:'process.exit()'}}));assert.notEqual((await call(['assemble','--request',req,'--output',path.join(dir,'out.json')])).code,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P2-R18 P2-R19 P2-R25 P2-R29 process authoring, inspection, routes, edits and fresh reload',async()=>{
 const dir=await fresh();try{
 const scene=await authored(dir),original=await readFile(scene,'utf8');assert.equal((await call(['validate','--input',scene])).code,0);
 const inspected=await call(['inspect','--input',scene,'--id','cli:north']);assert.equal(inspected.code,0);assert(inspected.result.result.semantics.layout.entrances.length);
 const query=path.join(dir,'route.json');await writeFile(query,JSON.stringify({networkId:'cli:connections',from:'north.entrance-0',to:'south.entrance-0'}));assert.equal((await call(['route','--input',scene,'--request',query])).result.result.status,'connected');
 const commands=path.join(dir,'edit.json'),output=path.join(dir,'edited.json');await writeFile(commands,JSON.stringify([{op:'update',id:'cli:north',changes:{params:{width:20,depth:12,floors:6}}}]));assert.equal((await call(['edit','--input',scene,'--request',commands,'--output',output])).code,0);assert.equal(await readFile(scene,'utf8'),original);
 const edited=await readFile(output,'utf8');await writeFile(commands,JSON.stringify([{op:'update',id:'cli:north',changes:{params:{width:1e20}}}]));assert.notEqual((await call(['edit','--input',scene,'--request',commands,'--output',output,'--overwrite'])).code,0);assert.equal(await readFile(output,'utf8'),edited);
 await writeFile(commands,'[]');assert.notEqual((await call(['edit','--input',scene,'--request',commands,'--output',output])).code,0);assert.equal(await readFile(output,'utf8'),edited);assert.equal((await call(['edit','--input',scene,'--request',commands,'--output',output,'--overwrite'])).code,0);assert.equal((await call(['inspect','--input',output,'--id','cli:north'])).code,0);
 assert(!(await readdir(dir)).some(n=>n.includes('.tmp-')));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P2-R18 P2-R22 atomic file/bundle failures preserve prior outputs and clean owned staging',async()=>{
 const dir=await fresh();try{
 const output=path.join(dir,'output');await atomicWrite(output,'old');await assert.rejects(atomicWrite(output,'new'));assert.equal(await readFile(output,'utf8'),'old');
 await assert.rejects(atomicWrite(path.join(output,'child'),'new'));assert.equal(await readFile(output,'utf8'),'old');
 const bundle=path.join(dir,'bundle');await mkdir(bundle);await writeFile(path.join(bundle,'manifest.json'),'old');const staging=await stageBundle(bundle);await writeFile(path.join(staging,'manifest.json'),'new');
 await assert.rejects(publishBundle(staging,bundle));assert.equal(await readFile(path.join(bundle,'manifest.json'),'utf8'),'old');
 await assert.rejects(publishBundle(path.join(dir,'missing-staging'),bundle,{replace:true}));assert.equal(await readFile(path.join(bundle,'manifest.json'),'utf8'),'old');
 const abort=new AbortController();abort.abort();await assert.rejects(publishBundle(staging,bundle,{replace:true,signal:abort.signal}));assert.equal(await readFile(path.join(bundle,'manifest.json'),'utf8'),'old');
 await publishBundle(staging,bundle,{replace:true});assert.equal(await readFile(path.join(bundle,'manifest.json'),'utf8'),'new');assert(!(await readdir(dir)).some(n=>n.includes('.backup-')||n.endsWith('.lock')));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P2-R23 bounded waits reject timeout and cancellation',async()=>{
 await assert.rejects(bounded(new Promise(()=>{}),10,null,'probe'),/timed out/);const c=new AbortController();const p=bounded(new Promise(()=>{}),1000,c.signal,'probe');c.abort(new Error('cancelled'));await assert.rejects(p,/cancelled/);
});
test('P2-R23 preview refuses occupied ports and releases only its owned server on interrupt',async()=>{
 const port=await freePort(),unrelated=await bind(port);try{const result=await call(['preview','--input','scenes/examples/compact.scene.json','--port',String(port)]);assert.notEqual(result.code,0);assert(unrelated.listening);}finally{await new Promise(resolve=>unrelated.close(resolve));}
 const child=spawn(process.execPath,[cli,'preview','--input','scenes/examples/compact.scene.json'],{cwd:root});let out='';const ready=await new Promise((resolve,reject)=>{const timer=setTimeout(()=>{child.kill('SIGKILL');reject(new Error('Preview readiness timed out'));},20000);child.stdout.on('data',d=>{out+=d;if(out.includes('\n')){clearTimeout(timer);resolve(JSON.parse(out.trim()));}});});assert.equal(ready.success,true);const url=new URL(ready.result.url),owned=Number(url.port);assert((await fetch(url)).ok);child.kill('SIGINT');await new Promise(resolve=>child.once('close',resolve));const free=await bind(owned);await new Promise(resolve=>free.close(resolve));
});
test('P2-R22 P2-R23 missing browser cleans session and preserves prior artifact directory',async()=>{
 const dir=await fresh(),port=await freePort();try{
 const capture=path.join(dir,'capture.json'),output=path.join(dir,'frames');await mkdir(output);await writeFile(path.join(output,'manifest.json'),'prior');await writeFile(capture,JSON.stringify({views:['compact:overview'],weatherTime:0,viewport:{width:320,height:200},port,timeoutMs:10000}));
 const result=await call(['capture','--input','scenes/examples/compact.scene.json','--request',capture,'--output',output,'--replace'],{PLAYWRIGHT_BROWSERS_PATH:path.join(dir,'missing-browser')});assert.notEqual(result.code,0);assert.equal(await readFile(path.join(output,'manifest.json'),'utf8'),'prior');assert(!(await readdir(dir)).some(n=>n.includes('.stage-')));const free=await bind(port);await new Promise(resolve=>free.close(resolve));
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P2-R21 P2-R22 actual capture failure preserves the previous bundle and valid retry publishes',async()=>{
 const dir=await fresh();try{
 const output=path.join(dir,'frames'),requestFile=path.join(dir,'capture.json');await mkdir(output);await writeFile(path.join(output,'manifest.json'),'previous');
 const config={views:['missing-view'],weatherTime:0,viewport:{width:320,height:200},timeoutMs:30000};await writeFile(requestFile,JSON.stringify(config));
 const failed=await call(['capture','--input','scenes/examples/compact.scene.json','--request',requestFile,'--output',output,'--replace']);assert.notEqual(failed.code,0);assert.equal(await readFile(path.join(output,'manifest.json'),'utf8'),'previous');assert(!(await readdir(dir)).some(n=>n.includes('.stage-')));
 await writeFile(requestFile,JSON.stringify({...config,views:['compact:overview']}));const success=await call(['capture','--input','scenes/examples/compact.scene.json','--request',requestFile,'--output',output,'--replace']);assert.equal(success.code,0,success.out);const manifest=JSON.parse(await readFile(path.join(output,'manifest.json'),'utf8'));assert.equal(manifest.evidence,'browser-render');assert.equal(typeof manifest.graphics.renderer,'string');assert(manifest.graphics.version.includes('WebGL'));assert.equal(manifest.controller.node,process.version);assert.equal(manifest.frames[0].weatherTime,0);assert(manifest.frames[0].diagnostics.completedDraws>0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('P2-R23 interruption during capture cleans owned processes and preserves artifacts',async()=>{
 const dir=await fresh(),port=await freePort();let child;try{
 const output=path.join(dir,'frames'),request=path.join(dir,'capture.json');await mkdir(output);await writeFile(path.join(output,'manifest.json'),'previous');await writeFile(request,JSON.stringify({views:['compact:overview'],weatherTime:0,viewport:{width:640,height:400},timeoutMs:30000,port}));
 child=spawn(process.execPath,[cli,'capture','--input','scenes/examples/compact.scene.json','--request',request,'--output',output,'--replace'],{cwd:root});let stdout='';child.stdout.on('data',d=>stdout+=d);let progress='';child.stderr.on('data',d=>progress+=d);const done=new Promise(resolve=>child.once('close',code=>resolve(code)));
 await bounded((async()=>{while(!progress.includes('capture-browser-ready'))await new Promise(resolve=>setTimeout(resolve,20));})(),15000,null,'browser readiness');child.kill('SIGINT');await bounded(done,35000,null,'capture cancellation');assert.equal(JSON.parse(stdout).success,false);assert.equal(await readFile(path.join(output,'manifest.json'),'utf8'),'previous');assert(!(await readdir(dir)).some(n=>n.includes('.stage-')));const browserPid=JSON.parse(progress.trim().split('\n').find(line=>line.includes('capture-browser-ready'))).pid;assert.throws(()=>process.kill(browserPid,0));const free=await bind(port);await new Promise(resolve=>free.close(resolve));
 }finally{if(child?.exitCode===null)child.kill('SIGKILL');await rm(dir,{recursive:true,force:true});}
});
test('P2-R23 readiness timeout releases an actual owned session and preserves an unrelated listener',async()=>{
 const document=JSON.parse(await readFile('scenes/examples/compact.scene.json','utf8')),otherPort=await freePort(),other=await bind(otherPort);let session;
 try{session=await startSession(document);const ownedPort=Number(new URL(session.url).port);try{await assert.rejects(bounded(new Promise(()=>{}),10,null,'injected controller readiness'),/timed out/);}finally{await session.close();session=null;}assert(other.listening);const free=await bind(ownedPort);await new Promise(resolve=>free.close(resolve));}finally{if(session)await session.close();await new Promise(resolve=>other.close(resolve));}
});
test('P2-R12 P2-R19 CLI replacement repairs external references in the same candidate',async()=>{
 const dir=await fresh();try{const scene=await authored(dir),edits=path.join(dir,'add.json'),external=path.join(dir,'external.json'),template=path.join(dir,'replace.json'),repairs=path.join(dir,'repairs.json'),output=path.join(dir,'result.json');
 await writeFile(edits,JSON.stringify([{op:'create',object:{id:'external-network',type:'network.connections',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{tolerance:.01,nodes:[{id:'a',anchor:{objectId:'cli:south',anchorId:'entrance-0.approach'}}],links:[]}}}]));assert.equal((await call(['edit','--input',scene,'--request',edits,'--output',external])).code,0);
 await writeFile(template,JSON.stringify({...request,templateId:'compact-courtyard',policy:'replace'}));await writeFile(output,'prior');const args=['assemble','--input',external,'--request',template,'--output',output,'--overwrite'];assert.notEqual((await call(args)).code,0);assert.equal(await readFile(output,'utf8'),'prior');
 await writeFile(repairs,JSON.stringify([{op:'update',id:'external-network',changes:{params:{tolerance:.01,nodes:[{id:'a',anchor:{objectId:'cli:north',anchorId:'entrance-0.approach'}}],links:[]}}}]));const success=await call([...args,'--repairs',repairs]);assert.equal(success.code,0,success.out);assert(success.result.result.changes.referenceAffected.includes('external-network'));assert(success.result.result.changes.changed.includes('external-network'));assert.equal((await call(['validate','--input',output])).code,0);
 }finally{await rm(dir,{recursive:true,force:true});}
});
