import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {WorldRuntime} from '../../../src/engine/runtime.js';
import {SimulationRuntime} from '../../../src/engine/simulation/runtime.js';

const output=await fs.mkdtemp('/tmp/videos-independent-probe-');
const read=async p=>JSON.parse(await fs.readFile(new URL(`../../../${p}`,import.meta.url),'utf8'));
const canonical=v=>v===null||typeof v!=='object'?JSON.stringify(v):Array.isArray(v)?`[${v.map(canonical).join(',')}]`:`{${Object.keys(v).sort().map(k=>`${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
const hash=v=>createHash('sha256').update(canonical(v)).digest('hex');
const controls=s=>{const v=s.inspectSimulation();return {instanceToken:v.instanceToken,expectedRevision:v.controlRevision};};
const results=[];
const scene=await read('scenes/simulation/compact.scene.json'),scenario=await read('scenes/simulation/compact.scenario.json');
const world=new WorldRuntime(),sim=new SimulationRuntime({world});
try{
 await world.loadScene(scene);
 await sim.loadScenario(scenario,{runId:'independent-review',...controls(sim)});
 await sim.advanceTicks(scenario.rules.waitTicks,controls(sim));
 const original=await sim.exportCheckpoint();
 const waiting=original.state.jobs.find(j=>j.phase==='waiting');
 assert.ok(waiting,'The probe requires a real waiting job produced by public execution');
 await sim.advanceTicks(100,controls(sim));const branch=await sim.exportCheckpoint();
 await sim.restoreCheckpoint(original,controls(sim));await sim.advanceTicks(100,controls(sim));
 results.push({probe:'legitimate checkpoint continuation',equal:hash((await sim.exportCheckpoint()).state)===hash(branch.state)});
 await sim.restoreCheckpoint(original,controls(sim));
 const malformed=structuredClone(original),job=malformed.state.jobs.find(j=>j.id===waiting.id),actor=malformed.state.actors.find(a=>a.id===job.actorId);
 const originalActor=actor.id;job.actorId='actor:does-not-exist';actor.phase='idle';actor.jobId=null;actor.deadline=malformed.state.tick+scenario.rules.waitTicks;
 malformed.stateDigest=hash(malformed.state);
 await fs.writeFile(`${output}/orphan-job.checkpoint.json`,JSON.stringify(malformed,null,2)+'\n');
 let restoreError=null;try{await sim.restoreCheckpoint(malformed,controls(sim));}catch(e){restoreError=e.errors??e.message;}
 const after=sim.inspectSimulation();let advanceError=null;
 if(!restoreError){try{await sim.advanceTicks(scenario.rules.retryTicks*2,controls(sim));}catch(e){advanceError=e.errors??e.message;}}
 results.push({probe:'orphan job restore',expected:'reject before publication',restoreAccepted:!restoreError,originalActor,unknownActor:job.actorId,restoreError,publishedTick:after.state.tick,advanceError,lifecycleAfterAdvance:sim.inspectSimulation().lifecycle});
 await sim.unload(controls(sim));
 const doc=world.getScene(),visual=structuredClone(doc.visual),before=world.exportScene(),revision=world.revision;
 const invalid=structuredClone(visual);invalid.overrides={weather:{fadeStart:155,fadeEnd:85}};
 let rejected=false;try{await world.applyChanges([{op:'replaceVisual',visual:invalid}]);}catch{rejected=true;}
 results.push({probe:'invalid coupled visual settings',rejected,statePreserved:world.exportScene()===before&&world.revision===revision});
 const valid=structuredClone(visual);valid.overrides={materials:{wall:{color:'#869590'}}};
 await world.applyChanges([{op:'replaceVisual',visual:valid}]);const exported=world.exportScene();
 const fresh=new WorldRuntime();try{await fresh.loadScene(exported);results.push({probe:'visual override export/reload',authoredPreserved:canonical(fresh.getScene().visual)===canonical(valid),effectiveColor:fresh.inspectVisual().effective.materials.wall.color});}finally{fresh.dispose();}
}finally{sim.dispose();world.dispose();}
await fs.writeFile(`${output}/model-results.json`,JSON.stringify(results,null,2)+'\n');
console.log(JSON.stringify({output,results},null,2));
