import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { WorldRuntime } from '../../../../src/engine/runtime.js';
import { validateScene } from '../../../../src/engine/scene/validation.js';
import { RenderAdapter } from '../../../../src/engine/render/adapter.js';
import { createRegistry } from '../../../../src/definitions/index.js';
const raw=JSON.parse(fs.readFileSync('scenes/minimal.scene.json','utf8'));
const results={};
const shelter={id:'review-shelter',type:'structure.shelter',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:1e20}};
const dangerous=structuredClone(raw);dangerous.objects=[shelter];dangerous.views=[{id:'v',position:[0,5,10],target:[0,0,0],fov:53}];dangerous.initialViewId='v';
results.largeShelterValidation=validateScene(dangerous);
// Exercise a generator in a bounded child process so the review cannot hang the application.
const code=`import {shelterGenerator} from './src/definitions/generators.js';let calls=0;const mat={};shelterGenerator({width:1e20},{batch:{box(){calls++}},m:{ledge:mat,snow:mat,metal:mat,dark:mat,wood:mat}});console.log(JSON.stringify({completed:true,calls}));`;
results.largeShelterGeneration=await new Promise(resolve=>{const child=spawn(process.execPath,['--input-type=module','-e',code],{cwd:process.cwd()});let out='',error='';child.stdout.on('data',d=>out+=d);child.stderr.on('data',d=>error+=d);const timer=setTimeout(()=>child.kill('SIGKILL'),1500);child.on('close',(exitCode,signal)=>{clearTimeout(timer);resolve({exitCode,signal,out,error});});});
const env=structuredClone(raw);env.environment.overrides.exposure=1e100;results.overflowExposureValidation=validateScene(env).valid;
// The timeout must terminate publication even after synchronous preparation work has exceeded the deadline.
const registry=createRegistry();const adapter=new RenderAdapter({registry});let disposed=0;
const late=new WorldRuntime({registry,preparationTimeoutMs:5,adapter:{prepare(world){const g=adapter.prepare(world);const original=g.dispose;g.dispose=()=>{disposed++;return original();};return g;}}});
try{await late.loadScene(raw);results.syncTimeout={accepted:true};}catch(e){results.syncTimeout={accepted:false,errors:e.errors,revision:late.revision,disposed};}finally{late.dispose();}
// A normal in-process load and a very small but positive lamp height.
const tiny=structuredClone(raw);tiny.objects=tiny.objects.filter(o=>o.type==='lighting.lamp');tiny.objects[0].params.height=Number.MIN_VALUE;tiny.views=[{id:'v',position:[0,5,10],target:[0,0,0],fov:53}];tiny.initialViewId='v';results.tinyLampValidation=validateScene(tiny).valid;
fs.writeFileSync('docs/verification/phase-1/review/core-results.json',JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2));
