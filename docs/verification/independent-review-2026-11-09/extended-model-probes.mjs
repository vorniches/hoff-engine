import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {WorldRuntime} from '../../../src/engine/runtime.js';
import {SimulationRuntime} from '../../../src/engine/simulation/runtime.js';

const output=await fs.mkdtemp('/tmp/videos-extended-review-');
const read=async p=>JSON.parse(await fs.readFile(new URL(`../../../${p}`,import.meta.url),'utf8'));
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?`[${v.map(canonical).join(',')}]`:`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
const hash=v=>createHash('sha256').update(canonical(v)).digest('hex');
const controls=s=>{const x=s.inspectSimulation();return {instanceToken:x.instanceToken,expectedRevision:x.controlRevision};};
const results=[];
const scene=await read('scenes/simulation/compact.scene.json'),scenario=await read('scenes/simulation/compact.scenario.json');
const world=new WorldRuntime(),sim=new SimulationRuntime({world});
try{
 await world.loadScene(scene);
 const originalDigest=hash(world.getScene()),worldRevision=world.revision;
 const repeat=structuredClone(scenario);repeat.rules.repeat=true;repeat.rules.eventRetention=32;
 await sim.loadScenario(repeat,{runId:'extended-review',...controls(sim)});
 let blocked=null;try{await world.applyChanges([]);}catch(e){blocked=e.errors;}
 results.push({probe:'paused world pin',rejected:blocked?.some(e=>e.code==='WORLD_PINNED')??false,worldPreserved:hash(world.getScene())===originalDigest&&world.revision===worldRevision});
 const stale=controls(sim),tick=sim.inspectSimulation().state.tick;
 const queue=await Promise.allSettled([sim.pause(stale),sim.advanceTicks(1,stale)]);
 results.push({probe:'stale queued control',first:queue[0].status,second:queue[1].status,error:queue[1].reason?.errors,unintendedTick:sim.inspectSimulation().state.tick!==tick});
 const beforeCancel=await sim.exportCheckpoint(),abort=new AbortController();
 const pending=sim.advanceTicks(100000,{...controls(sim),signal:abort.signal});setTimeout(()=>abort.abort(new Error('independent cancellation')),0);
 let cancellation=null;try{await pending;}catch(e){cancellation=e.message;}
 results.push({probe:'cancel after cooperative staging',rejected:Boolean(cancellation),error:cancellation,checkpointPreserved:hash(await sim.exportCheckpoint())===hash(beforeCancel),lifecycle:sim.inspectSimulation().lifecycle});
 await sim.advanceTicks(2000,controls(sim));const split=await sim.exportCheckpoint();
 results.push({probe:'event history retention',retained:split.state.events.records.length,totalSequences:split.state.events.nextSequence-1,explicitGap:sim.readEvents().gap,completedRounds:split.state.counters.rounds});
 await sim.advanceTicks(100,controls(sim));const uninterrupted=await sim.exportCheckpoint();
 const freshWorld=new WorldRuntime(),fresh=new SimulationRuntime({world:freshWorld});
 try{
  await freshWorld.loadScene(scene);await fresh.restoreCheckpoint(split,{scenario:repeat,...controls(fresh)});await fresh.advanceTicks(100,controls(fresh));
  results.push({probe:'fresh-runtime continuation beyond event retention',completeStateMatches:hash((await fresh.exportCheckpoint()).state)===hash(uninterrupted.state)});
 }finally{fresh.dispose();freshWorld.dispose();}
 await sim.unload(controls(sim));await sim.loadScenario(scenario,{runId:'movement-check',...controls(sim)});
 let checkpoint;for(let i=0;i<100;i++){await sim.advanceTicks(1,controls(sim));checkpoint=await sim.exportCheckpoint();if(checkpoint.state.actors.some(a=>a.phase==='travelling'))break;}
 const altered=structuredClone(checkpoint),actor=altered.state.actors.find(a=>a.phase==='travelling');assert.ok(actor);
 const job=altered.state.jobs.find(j=>j.id===actor.jobId),route=sim.inspectNavigation().routes.find(r=>r.id===job.routeId);
 const from=[...actor.position],recordedDistance=actor.walkDistance;
 job.progress=route.distance-scenario.rules.speed*scenario.rules.tickMs/2000;
 let remaining=job.progress;
 for(let i=1;i<route.geometry.length;i++){
  const a=route.geometry[i-1],b=route.geometry[i],length=Math.hypot(...a.map((x,j)=>b[j]-x));if(length<1e-8)continue;
  if(remaining<=length){actor.position=a.map((x,j)=>x+(b[j]-x)*remaining/length);actor.yaw=Math.atan2(b[0]-a[0],b[2]-a[2]);break;}remaining-=length;
 }
 altered.stateDigest=hash(altered.state);await fs.writeFile(`${output}/impossible-progress.checkpoint.json`,JSON.stringify(altered,null,2)+'\n');
 let restoreError=null;try{await sim.restoreCheckpoint(altered,controls(sim));}catch(e){restoreError=e.errors??e.message;}
 const published=sim.inspectSimulation();let phaseAfterTick=null;if(!restoreError){await sim.advanceTicks(1,controls(sim));phaseAfterTick=sim.getActor(actor.id).phase;}
 results.push({probe:'progress greater than total walked distance',expected:'reject impossible movement state before activation',accepted:!restoreError,error:restoreError,tick:checkpoint.state.tick,routeProgress:job.progress,totalWalkedDistance:recordedDistance,originalPosition:from,publishedPosition:published.state.actors.find(a=>a.id===actor.id).position,phaseAfterTick});
 await sim.unload(controls(sim));await world.applyChanges([]);
 results.push({probe:'world editable after unload',revisionAdvanced:world.revision===worldRevision+1});
}finally{sim.dispose();world.dispose();}
await fs.writeFile(`${output}/extended-model-results.json`,JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({output,results},null,2));
