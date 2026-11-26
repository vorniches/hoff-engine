import fs from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { WorldRuntime } from '../src/engine/runtime.js';
import { SimulationRuntime } from '../src/engine/simulation/runtime.js';
import { atomicWrite } from './lib/files.js';

const parent=path.resolve('docs/verification/phase-4'),directory=await fs.mkdtemp(path.join(parent,'acceptance-')),commands=[];
const read=async file=>JSON.parse(await fs.readFile(file,'utf8'));
const write=async(name,value)=>{const file=path.join(directory,name);await atomicWrite(file,JSON.stringify(value,null,2)+'\n');return file;};
function cli(args){const start=performance.now(),stdout=execFileSync(process.execPath,['scripts/scene.js',...args],{encoding:'utf8',timeout:120000,stdio:['ignore','pipe','pipe']});const result=JSON.parse(stdout);commands.push({command:['node','scripts/scene.js',...args],exitCode:0,elapsedMs:performance.now()-start,result:result.operation==='capture'?{output:result.result.output,frames:result.result.frames.length,simulation:result.result.simulation}:result.result});if(!result.success)throw new Error(stdout);return result.result;}
const acceptance={evidence:'automation using public programmatic and CLI operations',directory,layouts:[],commands};
for(const name of ['compact','linear']){
 const scene=`scenes/simulation/${name}.scene.json`,scenario=`scenes/simulation/${name}.scenario.json`,runId=`phase-4-${name}`;
 cli(['validate-scenario','--input',scene,'--scenario',scenario]);
 const world=new WorldRuntime();await world.loadScene(await read(scene));const simulation=new SimulationRuntime({world}),controls=()=>{const s=simulation.inspectSimulation();return {instanceToken:s.instanceToken,expectedRevision:s.controlRevision};};let deliveryTick;
 try{await simulation.loadScenario(await read(scenario),{runId,...controls()});await simulation.advanceTicks(70,controls());while(!simulation.inspectSimulation().state.actors.some(a=>a.phase==='delivery'))await simulation.advanceTicks(1,controls());deliveryTick=simulation.inspectSimulation().state.tick;}finally{simulation.dispose();world.dispose();}
 const branches=[];
 for(const [phase,ticks]of [['interaction-and-contention',15],['travel',70],['delivery',deliveryTick]]){
  const request=await write(`${name}-${phase}.request.json`,{runId,ticks}),output=path.join(directory,`${name}-${phase}`);cli(['simulate','--input',scene,'--scenario',scenario,'--request',request,'--output',output]);const checkpoint=await read(path.join(output,'checkpoint.json'));
  const step=await write(`${name}-${phase}-continue.request.json`,{runId,ticks:50}),continued=path.join(directory,`${name}-${phase}-continued`);cli(['simulate','--input',scene,'--scenario',scenario,'--request',step,'--snapshot',path.join(output,'checkpoint.json'),'--output',continued]);
  const wholeRequest=await write(`${name}-${phase}-whole.request.json`,{runId,ticks:checkpoint.state.tick+50}),whole=path.join(directory,`${name}-${phase}-whole`);cli(['simulate','--input',scene,'--scenario',scenario,'--request',wholeRequest,'--output',whole]);const a=await read(path.join(continued,'checkpoint.json')),b=await read(path.join(whole,'checkpoint.json'));if(a.stateDigest!==b.stateDigest)throw new Error('Checkpoint continuation mismatch');branches.push({phase,tick:checkpoint.state.tick,continuedTick:a.state.tick,stateDigest:a.stateDigest,equal:true});
  if(phase==='travel'){
   const actor=checkpoint.state.actors.find(a=>a.phase==='travelling'),p=actor.position,captureRequest=await write(`${name}-capture.request.json`,{views:[{id:'courier',position:[p[0]+3,2.4,p[2]+4],target:[p[0],1,p[2]],fov:53},`${name}:overview`,`${name}:ground`],weatherTime:0,viewport:{width:640,height:400},timeoutMs:60000});
   cli(['capture','--input',scene,'--scenario',scenario,'--snapshot',path.join(output,'checkpoint.json'),'--request',captureRequest,'--output',path.join(directory,`${name}-frames`)]);
  }
 }
 const completeRequest=await write(`${name}-complete.request.json`,{runId,ticks:4000}),completed=cli(['simulate','--input',scene,'--scenario',scenario,'--request',completeRequest,'--output',path.join(directory,`${name}-complete`)]);if(completed.lifecycle!=='completed')throw new Error('Finite round did not complete');acceptance.layouts.push({name,branches,completed});
}
await write('commands.json',commands);await atomicWrite(path.join(parent,'acceptance.json'),JSON.stringify(acceptance,null,2)+'\n',{overwrite:process.argv.includes('--replace')});process.stdout.write(JSON.stringify({directory,layouts:acceptance.layouts.map(l=>({name:l.name,completed:l.completed.counters,continuations:l.branches.length}))})+'\n');
