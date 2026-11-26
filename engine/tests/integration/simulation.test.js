import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { WorldRuntime } from '../../src/engine/runtime.js';
import { SimulationRuntime } from '../../src/engine/simulation/runtime.js';
import { prepareScenario,routesConflict } from '../../src/engine/simulation/navigation.js';
import { initialState,transition } from '../../src/engine/simulation/core.js';
import { fingerprint,canonical } from '../../src/engine/simulation/identity.js';
import { checkpointFor,validateCheckpoint } from '../../src/engine/simulation/checkpoint.js';
import { normalizeScenario } from '../../src/engine/simulation/contracts.js';
import * as discovery from '../../src/engine/simulation/registry.js';
import { acquire } from '../../src/engine/simulation/reservations.js';
import { deliveryActivity } from '../../src/engine/simulation/activities.js';
import { groundObstructions } from '../../src/engine/simulation/ground.js';
import { World } from '../../src/engine/world/world.js';
import { requireScene } from '../../src/engine/scene/validation.js';
import os from 'node:os';
import { advanceMovement } from '../../src/engine/simulation/movement.js';
import { RenderAdapter } from '../../src/engine/render/adapter.js';
import { registry } from '../../src/definitions/index.js';
import { Vector3 } from 'three';

const read=async file=>JSON.parse(await fs.readFile(new URL(`../../scenes/simulation/${file}`,import.meta.url)));
const scene=await read('compact.scene.json'),scenario=await read('compact.scenario.json'),prepared=await prepareScenario(scene,scenario);
export const controls=runtime=>{const s=runtime.inspectSimulation();return {instanceToken:s.instanceToken,expectedRevision:s.controlRevision};};
async function setup(t,name='compact',override){
 const world=new WorldRuntime();await world.loadScene(name==='compact'?scene:await read(`${name}.scene.json`));
 const sim=new SimulationRuntime({world});t.after(()=>{sim.dispose();world.dispose();});await sim.loadScenario(override??(name==='compact'?scenario:await read(`${name}.scenario.json`)),{runId:'test-run',...controls(sim)});return {world,sim};
}
test('contracts: strict versions, fields, finite values, references and capacity',async()=>{
 for(const change of [s=>s.extra=1,s=>s.scenarioVersion=2,s=>s.rules.speed=Infinity,s=>s.actors[1].id=s.actors[0].id,s=>s.actors[1].stationId=s.actors[0].stationId,s=>s.stations=s.stations.slice(0,2)]){
  const s=structuredClone(scenario);change(s);assert.throws(()=>normalizeScenario(s));
 }
 const invalid=structuredClone(scenario);invalid.networkId='missing';await assert.rejects(prepareScenario(scene,invalid),/MISSING_REFERENCE/);
});
test('catalog: detached schemas, explicit versions and shared validation',()=>{
 assert.equal(discovery.listActivities().length,4);const first=discovery.describeActorDefinition('courier',1);first.shape.radius=100;assert.equal(discovery.describeActorDefinition('courier',1).shape.radius,.28);
 assert.throws(()=>discovery.describeActorDefinition('courier',2),/UNSUPPORTED_VERSION/);assert.deepEqual(normalizeScenario(scenario),prepared.scenario);
});
test('identity: canonical object key order and exact scene binding',async()=>{
 assert.equal(await fingerprint({b:2,a:1}),await fingerprint({a:1,b:2}));
 const changed=structuredClone(scene);changed.objects[0].name='Changed';await assert.rejects(prepareScenario(changed,scenario),/SCENE_MISMATCH/);
});
test('lifecycle: paused load, explicit controls, stale requests and completed round',async t=>{
 const {sim}=await setup(t);assert.equal(sim.inspectSimulation().lifecycle,'paused');const detached=sim.inspectSimulation();detached.state.actors[0].position[0]=999;assert.notEqual(sim.inspectSimulation().state.actors[0].position[0],999);const stale=controls(sim);await sim.start(stale);await assert.rejects(sim.advanceTicks(1,controls(sim)),/INVALID_TRANSITION/);await sim.pause(controls(sim));await assert.rejects(sim.start(stale),/STALE_REVISION/);
 await sim.advanceTicks(4000,controls(sim));const s=sim.inspectSimulation();assert.equal(s.lifecycle,'completed');assert.equal(s.state.counters.delivered,scenario.rules.objective);assert.equal(s.state.reservations.length,0);
});
test('pinning: queued scene and visual mutations reject while attached',async t=>{
 const {sim,world}=await setup(t);const before=world.exportScene(),revision=world.revision;
 await assert.rejects(world.loadScene(scene),/WORLD_PINNED/);await assert.rejects(world.applyChanges([]),/WORLD_PINNED/);assert.equal(world.exportScene(),before);assert.equal(world.revision,revision);
 await sim.unload(controls(sim));await world.loadScene(scene);assert.equal(world.revision,revision+1);
});
test('transactions: cooperative cancellation preserves state and event cursor',async t=>{
 const {sim}=await setup(t),before=await sim.exportCheckpoint(),controller=new AbortController();
 const pending=sim.advanceTicks(100000,{...controls(sim),signal:controller.signal});setTimeout(()=>controller.abort(new Error('cancel requested')),0);await assert.rejects(pending,/cancel requested/);
 assert.deepEqual(await sim.exportCheckpoint(),before);assert.equal(sim.inspectSimulation().lifecycle,'paused');
 const state=initialState(prepared,'failure');assert.throws(()=>transition(state,prepared,{beforeCommit:()=>{throw new Error('handler failed');}}),/handler failed/);assert.equal(state.tick,0);assert.equal(state.events.nextSequence,1);
});
test('bounds: invalid advances and maximum arithmetic horizons reject',async t=>{
 const {sim}=await setup(t);for(const n of [-1,NaN,Infinity,.5,100001])await assert.rejects(sim.advanceTicks(n,controls(sim)),/INVALID_PARAMS/);
 const s=initialState(prepared,'bound');s.tick=1000000000;assert.throws(()=>transition(s,prepared),/RESOURCE_LIMIT/);
});
test('continuation: travel, timed interaction and contention checkpoints reproduce state',async()=>{
 let state=initialState(prepared,'branch');const phases=new Map();
 for(let tick=0;tick<1200&&phases.size<3;tick++){state=transition(state,prepared);if(state.actors.some(a=>a.phase==='pickup'))phases.set('pickup',structuredClone(state));if(state.actors.some(a=>a.phase==='travelling'))phases.set('travel',structuredClone(state));if(state.jobs.some(j=>j.phase==='waiting'&&j.blockers.length))phases.set('contention',structuredClone(state));}
 assert.equal(phases.size,3);
 for(const [name,start]of phases){let restored=await validateCheckpoint(prepared,await checkpointFor(prepared,start)),uninterrupted=start;for(let i=0;i<150;i++){restored=transition(restored,prepared);uninterrupted=transition(uninterrupted,prepared);}assert.equal(canonical(restored),canonical(uninterrupted),name);}
});
test('restore: semantic corruption rejects even with a recomputed digest',async t=>{
 const {sim}=await setup(t);await sim.advanceTicks(20,controls(sim));const before=await sim.exportCheckpoint();
 const corruptions=[s=>s.actors[0].position[0]+=1,s=>s.counters.delivered++,s=>s.reservations.push(s.reservations[0]),s=>s.jobs[0].parcelOwner={kind:'actor',id:s.actors[1].id},s=>s.jobs[0].deadline++,s=>{s.nextJobId++;s.nextTicket++;}];
 for(const mutate of corruptions){const cp=structuredClone(before);mutate(cp.state);cp.stateDigest=await fingerprint(cp.state);await assert.rejects(sim.restoreCheckpoint(cp,controls(sim)));assert.deepEqual(await sim.exportCheckpoint(),before);}
});
test('events: bounded detached observations, explicit gaps and stale epochs',async t=>{
 const small=structuredClone(scenario);small.rules.eventRetention=32;
 const {sim}=await setup(t,'compact',small);await sim.advanceTicks(1000,controls(sim));const events=sim.readEvents();assert.equal(events.gap,true);assert.ok(events.events.length<=32);events.events[0].tick=-1;assert.ok(sim.readEvents().events[0].tick>=0);
 const cp=await sim.exportCheckpoint();await sim.restoreCheckpoint(cp,controls(sim));assert.throws(()=>sim.readEvents(events.cursor),/STALE_INSTANCE/);
});
test('layouts: independent authored courts complete the same scenario',async t=>{
 const {sim}=await setup(t,'linear');await sim.advanceTicks(4000,controls(sim));assert.equal(sim.inspectSimulation().lifecycle,'completed');assert.equal(sim.inspectSimulation().state.counters.delivered,3);
});
test('soak: repeat execution retains bounded live state and progresses',async()=>{
 const repeat=structuredClone(scenario);repeat.rules.repeat=true;repeat.rules.eventRetention=32;const p=await prepareScenario(scene,repeat);let s=initialState(p,'soak');
 for(let i=0;i<12000;i++)s=transition(s,p);
 assert.ok(s.counters.rounds>1);assert.ok(s.jobs.length<=repeat.actors.length);assert.ok(s.events.records.length<=32);await validateCheckpoint(p,await checkpointFor(p,s));
});
test('navigation: narrow support, missing turn pad and physical obstacles reject',async()=>{
 for(const mutate of [
  s=>{for(const o of s.objects)if(o.type==='surface.path')o.params.depth=.4;},
  s=>{s.objects=s.objects.filter(o=>!o.id.includes(':turn-pad-'));},
  s=>{s.objects.push({id:'blocking-car',type:'vehicle.sedan',typeVersion:1,parentId:null,transform:{position:[-17.7,0,-15.2],rotation:[0,0,0],scale:1},params:{color:'dark'}});}
 ]){const changed=structuredClone(scene);mutate(changed);const normalized=requireScene(changed),request=structuredClone(scenario);request.sceneDigest=await fingerprint(normalized);await assert.rejects(prepareScenario(normalized,request),/CLEARANCE|OBSTRUCTED_ROUTE/);}
});
test('movement: transformed assemblies preserve world-meter speed and exact route endpoints',async()=>{
 const moved=structuredClone(scene),root=moved.objects.find(o=>o.id==='compact');root.transform={position:[10,3,-20],rotation:[0,.5,0],scale:2};const normalized=requireScene(moved),request=structuredClone(scenario);request.sceneDigest=await fingerprint(normalized);const p=await prepareScenario(normalized,request);let s=initialState(p,'world-speed');
 for(let i=0;i<30;i++){const before=s;s=transition(s,p);const a=s.actors.find(a=>a.phase==='travelling'&&a.walkDistance>0);if(a){const old=before.actors.find(o=>o.id===a.id);assert.ok(Math.abs(Math.hypot(...a.position.map((n,i)=>n-old.position[i]))-.14)<1e-7);assert.ok(Math.abs(a.position[1]-3.07)<1e-7);return;}}
 assert.fail('Expected movement to begin');
});
test('reservations: crossing and adjacent routes conflict while disjoint trips run concurrently',()=>{
 const route=geometry=>({geometry});assert.equal(routesConflict(route([[-2,0,0],[2,0,0]]),route([[0,0,-2],[0,0,2]])),true);assert.equal(routesConflict(route([[-2,0,0],[2,0,0]]),route([[-2,0,.5],[2,0,.5]])),true);assert.equal(routesConflict(route([[-2,0,0],[2,0,0]]),route([[-2,0,2],[2,0,2]])),false);
 const state={occupancy:{a:'actor:a',c:'actor:c'},reservations:[]},nav={conflicts:{ab:['ab'],cd:['cd']}};
 assert.deepEqual(acquire(state,{id:'job:1',actorId:'actor:a',routeId:'ab',from:'a',to:'b'},nav),[]);assert.deepEqual(acquire(state,{id:'job:2',actorId:'actor:c',routeId:'cd',from:'c',to:'d'},nav),[]);assert.equal(state.reservations.length,2);
 assert.ok(acquire(state,{id:'job:3',actorId:'actor:e',routeId:'ab',from:'e',to:'b'},nav).length>0);assert.equal(state.reservations.length,2);
});
test('activities: delivery credits once and rejects wrong phases and ownership',()=>{
 let state=initialState(prepared,'interactions');while(!state.jobs.some(j=>j.phase==='delivery'))state=transition(state,prepared);
 const job=state.jobs.find(j=>j.phase==='delivery'),actor=state.actors.find(a=>a.id===job.actorId),bad=structuredClone(state),badJob=bad.jobs.find(j=>j.id===job.id),badActor=bad.actors.find(a=>a.id===actor.id);bad.tick=badJob.deadline;badJob.parcelOwner.id='actor:wrong';assert.throws(()=>deliveryActivity(bad,badActor,badJob,prepared,()=>{}),/INVALID_ACTIVITY/);
 state.tick=job.deadline;deliveryActivity(state,actor,job,prepared,()=>{});assert.equal(state.counters.delivered,1);assert.throws(()=>deliveryActivity(state,actor,job,prepared,()=>{}),/INVALID_ACTIVITY/);assert.equal(state.counters.delivered,1);
});
test('ground: lamp illumination and tall canopy are distinct from physical ground bounds',()=>{
 const changed=structuredClone(scene);changed.objects.push({id:'lamp-bound',type:'lighting.lamp',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{height:4,localLight:true}},{id:'tree-bound',type:'vegetation.winter-tree',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{height:10,birch:false}});const world=new World(requireScene(changed),0),bounds=groundObstructions(world,1.72);
 assert.ok(Math.max(...bounds.find(o=>o.objectId==='lamp-bound').polygon.flat().map(Math.abs))<.04);assert.ok(Math.max(...bounds.find(o=>o.objectId==='tree-bound').polygon.flat().map(Math.abs))<1.3);assert.ok(world.layouts.get('tree-bound').envelope.max[0]>10);
});
test('blocked: impossible component capacity rejects and unreachable targets stay explicit',async()=>{
 const changed=structuredClone(scene),network=changed.objects.find(o=>o.type==='network.connections');network.params.links=network.params.links.filter(l=>l.id!=='compact:holding-2.join');const normalized=requireScene(changed),request=structuredClone(scenario);request.sceneDigest=await fingerprint(normalized);await assert.rejects(prepareScenario(normalized,request),/INVALID_CAPACITY/);request.actors=request.actors.slice(0,1);const p=await prepareScenario(normalized,request);assert.equal(p.navigation.unreachable.length,4);let state=initialState(p,'unreachable');for(let i=0;i<4000&&state.round.status!=='completed';i++)state=transition(state,p);assert.equal(state.counters.delivered,request.rules.objective);assert.ok(state.events.records.length<=request.rules.eventRetention);
});
test('progress: maximum actor/station fixture completes with bounded repeat state',async()=>{
 const started=performance.now(),memoryBefore=process.memoryUsage(),scene=await read('capacity.scene.json'),scenario=await read('capacity.scenario.json');scenario.rules.repeat=true;
 const network=scene.objects.find(o=>o.type==='network.connections'),base=network.params.nodes.find(n=>n.anchor.anchorId==='start');let alias=0;while(network.params.nodes.length<128){const id=`budget-node-${alias++}`;network.params.nodes.push({id,anchor:structuredClone(base.anchor)});network.params.links.push({id:`budget-link-${network.params.links.length}`,from:base.id,to:id,kind:'junction'});}while(network.params.links.length<256)network.params.links.push({id:`budget-link-${network.params.links.length}`,from:base.id,to:'budget-node-0',kind:'junction'});
 const normalized=requireScene(scene);scenario.sceneDigest=await fingerprint(normalized);const preparationStart=performance.now(),p=await prepareScenario(normalized,scenario),preparationMs=performance.now()-preparationStart;assert.equal(p.navigation.routes.length,56);assert.equal(p.navigation.budgets.nodes,128);assert.equal(p.navigation.budgets.links,256);let s=initialState(p,'capacity-soak');const credits=new Map();let maxTickMs=0,maxJobs=0,maxReservations=0,maxEvents=0;
 for(let i=0;i<12000;i++){const tickStart=performance.now();s=transition(s,p);maxTickMs=Math.max(maxTickMs,performance.now()-tickStart);maxJobs=Math.max(maxJobs,s.jobs.length);maxReservations=Math.max(maxReservations,s.reservations.length);maxEvents=Math.max(maxEvents,s.events.records.length);for(const event of s.events.records)if(event.tick===s.tick&&event.type==='delivery-complete')credits.set(event.actorId,(credits.get(event.actorId)??0)+1);if(i%128===0)await validateCheckpoint(p,await checkpointFor(p,s));}
 assert.equal(credits.size,4);assert.ok(s.counters.rounds>1);assert.ok(s.events.records.length<=1024);assert.ok(s.jobs.length<=4);
 const checkpoint=await checkpointFor(p,s),sourceDirectory=new URL('../../src/engine/simulation/',import.meta.url),sources=Object.fromEntries(await Promise.all((await fs.readdir(sourceDirectory)).sort().map(async name=>[name,await fs.readFile(new URL(name,sourceDirectory),'utf8')])));
 await fs.writeFile(new URL('../../docs/verification/phase-4/capacity-resources.json',import.meta.url),JSON.stringify({evidence:'automation-model-only',runtime:{node:process.version,platform:process.platform,arch:process.arch,cpu:os.cpus()[0]?.model},engineSourceDigest:await fingerprint(sources),tickBudget:12000,actors:4,stations:8,navigation:p.navigation.budgets,preparationMs,totalMs:performance.now()-started,maxTickMs,maxJobs,maxReservations,maxEvents,credits:Object.fromEntries(credits),counters:s.counters,checkpointBytes:Buffer.byteLength(JSON.stringify(checkpoint)),memoryBefore,memoryAfter:process.memoryUsage()},null,2)+'\n');
});
test('pinning races: pending world edits, binding, disposal and unload have one publication order',async t=>{
 const world=new WorldRuntime();t.after(()=>world.dispose());await world.loadScene(scene);const sim=new SimulationRuntime({world});t.after(()=>sim.dispose());
 const edit=world.applyChanges([]),load=sim.loadScenario(scenario,{runId:'race',...controls(sim)});await edit;await load;await assert.rejects(world.applyChanges([]),/WORLD_PINNED/);await sim.unload(controls(sim));await world.applyChanges([]);
 const changing=world.applyChanges([{op:'update',id:'compact:north',changes:{params:{width:40,depth:12,floors:6}}}]),staleBinding=sim.loadScenario(scenario,{runId:'changed-world',...controls(sim)});await changing;await assert.rejects(staleBinding,/SCENE_MISMATCH/);await world.loadScene(scene);
 const cp=await checkpointFor(prepared,initialState(prepared,'fresh'));await sim.restoreCheckpoint(cp,{scenario,...controls(sim)});const stale=controls(sim);await sim.reset(stale);await assert.rejects(sim.advanceTicks(1,stale),/STALE_INSTANCE/);
 const disposedWorld=new WorldRuntime();await disposedWorld.loadScene(scene);const disposedSim=new SimulationRuntime({world:disposedWorld}),pending=disposedSim.loadScenario(scenario,{runId:'dispose-race',...controls(disposedSim)});disposedSim.dispose();await assert.rejects(pending,/DISPOSED_RUNTIME/);await disposedWorld.applyChanges([]);disposedWorld.dispose();
});
test('determinism: semantic ordering and inspection leave tick state and events identical',async()=>{
 const changed=structuredClone(scene);changed.objects.reverse();const graph=changed.objects.find(o=>o.type==='network.connections');graph.params.nodes.reverse();graph.params.links.reverse();const normalized=requireScene(changed),request=structuredClone(scenario);request.actors.reverse();request.stations.reverse();request.sceneDigest=await fingerprint(normalized);const reordered=await prepareScenario(normalized,request);let a=initialState(prepared,'ordering'),b=initialState(reordered,'ordering');for(let i=0;i<200;i++){a=transition(a,prepared);structuredClone(a);b=transition(b,reordered);}assert.equal(canonical(a),canonical(b));
});
test('short links: one movement step crosses bounded segments and clamps exact arrival',()=>{
 const actor={walkDistance:0},job={progress:0},route={geometry:[[0,0,0],[.01,0,0],[.01,0,0],[.02,0,0],[.02,0,.02],[1,0,.02]],distance:1.02};assert.equal(advanceMovement(actor,job,route,4),true);assert.deepEqual(actor.position,[1,0,.02]);assert.equal(job.progress,1.02);assert.equal(actor.walkDistance,1.02);
});
test('late preparation: world disposal rejects activation and disposes its candidate',async()=>{
 const world=new WorldRuntime();await world.loadScene(scene);let entered,finish,discarded=0,committed=0;const started=new Promise(resolve=>entered=resolve),pendingPrepare=new Promise(resolve=>finish=resolve),presentation={prepare:async()=>{entered();await pendingPrepare;return {};},commit:()=>committed++,discard:()=>discarded++,detach:()=>{}};
 const sim=new SimulationRuntime({world,presentation}),loading=sim.loadScenario(scenario,{runId:'late',...controls(sim)});await started;world.dispose();finish();await assert.rejects(loading,/DISPOSED_RUNTIME/);assert.equal(committed,0);assert.equal(discarded,1);assert.equal(sim.inspectSimulation().lifecycle,'unloaded');sim.dispose();
});
test('ground correspondence: generated physical vertices lie within their obstruction metadata',()=>{
 const document=structuredClone(scene);document.objects=document.objects.filter(o=>o.id==='compact');const examples=[['lighting.lamp',{height:1,localLight:false}],['vegetation.winter-tree',{height:3,birch:false}],['prop.bench',{}],['vehicle.sedan',{color:'dark'}],['structure.shelter',{width:11}],['prop.parking-hoop',{width:1.6}],['prop.drying-rack',{}],['terrain.snow-bank',{width:1,height:.2,depth:2}]];
 for(const [i,[type,params]]of examples.entries())document.objects.push({id:`physical-${i}`,type,typeVersion:1,parentId:null,transform:{position:[i*20,0,0],rotation:[0,0,0],scale:1},params});
 const world=new World(requireScene(document),0),obstacles=groundObstructions(world,1.72),generation=new RenderAdapter({registry}).prepare(world);let checked=0;
 try{for(const part of generation.batch.parts){const bounds=obstacles.filter(o=>o.objectId===part.ownerId),matrix=world.matrices.get(part.ownerId).clone().multiply(part.localMatrix),positions=part.geometry.attributes.position;for(let i=0;i<positions.count;i++){const p=new Vector3().fromBufferAttribute(positions,i).applyMatrix4(matrix);if(p.y<.035||p.y>1.755)continue;assert.ok(bounds.some(b=>p.y>=b.minY-1e-6&&p.y<=b.maxY+1e-6&&b.polygon.every((a,i)=>{const next=b.polygon[(i+1)%b.polygon.length];return (next[0]-a[0])*(p.z-a[1])-(next[1]-a[1])*(p.x-a[0])>=-1e-5;})),`${part.ownerId} physical vertex is uncovered`);checked++;}}assert.ok(checked>100);}finally{generation.dispose();}
});
test('owners: inspection reports current resources between retry boundaries',async t=>{
 const {sim}=await setup(t);await sim.advanceTicks(492,controls(sim));const before=await sim.exportCheckpoint(),waiting=sim.listJobs().find(j=>j.phase==='waiting');assert.ok(waiting);assert.ok(waiting.currentBlockers.some(b=>b.resource.startsWith('terminal:')));assert.ok(sim.inspectSimulation().activities.find(a=>a.phase==='waiting').blockers.some(b=>b.resource.startsWith('terminal:')));assert.deepEqual(await sim.exportCheckpoint(),before);
});
test('JSON identifiers: inherited JavaScript names remain ordinary vacant terminals',async()=>{
 const request=structuredClone(scenario);request.stations[2].id='constructor';const p=await prepareScenario(scene,request);let state=initialState(p,'json-identifiers');for(let i=0;i<4000&&state.round.status!=='completed';i++)state=transition(state,p);assert.equal(state.round.status,'completed');assert.equal(state.counters.delivered,3);await validateCheckpoint(p,await checkpointFor(p,state));
});
