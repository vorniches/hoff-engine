import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {WorldRuntime} from '../../src/engine/runtime.js';
import {SimulationRuntime} from '../../src/engine/simulation/runtime.js';

const read=async path=>JSON.parse(await fs.readFile(new URL(path,import.meta.url),'utf8'));
const scene=await read('../../scenes/simulation/compact.scene.json');
const scenario=await read('../../scenes/simulation/compact.scenario.json');
const canonical=value=>value===null||typeof value!=='object'?JSON.stringify(value):Array.isArray(value)?`[${value.map(canonical).join(',')}]`:`{${Object.keys(value).sort().map(key=>`${JSON.stringify(key)}:${canonical(value[key])}`).join(',')}}`;
const resign=checkpoint=>{checkpoint.stateDigest=createHash('sha256').update(canonical(checkpoint.state)).digest('hex');return checkpoint;};
const controls=sim=>{const current=sim.inspectSimulation();return {instanceToken:current.instanceToken,expectedRevision:current.controlRevision};};
async function harness(){
 const world=new WorldRuntime(),sim=new SimulationRuntime({world});
 try{await world.loadScene(scene);await sim.loadScenario(scenario,{runId:'review-fix-regression',...controls(sim)});return {world,sim,close(){sim.dispose();world.dispose();}};}
 catch(error){sim.dispose();world.dispose();throw error;}
}
let captured;
async function snapshots(){
 if(captured)return captured;
 const h=await harness(),phases=new Map();
 try{
  const navigation=h.sim.inspectNavigation(),step=scenario.rules.speed*scenario.rules.tickMs/1000;
  const budget=scenario.rules.objective*(Math.ceil(Math.max(...navigation.routes.map(route=>route.distance))/step)+scenario.rules.pickupTicks+scenario.rules.deliveryTicks+scenario.rules.waitTicks+scenario.rules.retryTicks*scenario.actors.length);
  let laterTravel;
  for(let tick=0;tick<budget&&(phases.size<5||!laterTravel);tick++){
   await h.sim.advanceTicks(1,controls(h.sim));
   const state=h.sim.inspectSimulation().state;
   for(const job of state.jobs)if(!phases.has(job.phase))phases.set(job.phase,await h.sim.exportCheckpoint());
   if(!laterTravel&&state.jobs.some(job=>job.phase==='travelling'&&job.progress===0&&state.actors.find(actor=>actor.id===job.actorId).walkDistance>step))laterTravel=await h.sim.exportCheckpoint();
  }
  assert.equal(phases.size,5,'All job phases must come from actual public execution');assert.ok(laterTravel,'The fixture must exercise a later trip after prior walking');
  captured={phases,laterTravel,navigation};return captured;
 }finally{h.close();}
}
async function rejectsWithoutChanges(h,checkpoint,message){
 const before=await h.sim.exportCheckpoint(),control=controls(h.sim),world=h.world.diagnostics();
 await assert.rejects(h.sim.restoreCheckpoint(resign(checkpoint),control),error=>error.errors?.some(item=>item.code==='INVALID_CHECKPOINT'&&item.message.includes(message)));
 assert.deepEqual(await h.sim.exportCheckpoint(),before);assert.deepEqual(controls(h.sim),control);assert.deepEqual(h.world.diagnostics(),world);
}
test('IR-01 orphan jobs in every phase reject before replacing state and valid restore still works',async()=>{
 const h=await harness();
 try{
  const {phases,navigation}=await snapshots();
  for(const [phase,valid] of phases){
   const checkpoint=structuredClone(valid),job=checkpoint.state.jobs.find(job=>job.phase===phase),actor=checkpoint.state.actors.find(actor=>actor.id===job.actorId);
   job.actorId='actor:missing';actor.phase='idle';actor.jobId=null;actor.deadline=checkpoint.state.tick+scenario.rules.waitTicks;
   actor.position=[...navigation.stations.find(station=>station.id===actor.stationId).position];checkpoint.state.occupancy[actor.stationId]=actor.id;
   checkpoint.state.reservations=checkpoint.state.reservations.filter(reservation=>reservation.jobId!==job.id);
   await rejectsWithoutChanges(h,checkpoint,'existing actor');
   await h.sim.restoreCheckpoint(valid,controls(h.sim));await h.sim.advanceTicks(1,controls(h.sim));
  }
  const invalid=structuredClone(phases.get('pickup')),actor=invalid.state.actors.find(actor=>actor.phase==='pickup');actor.jobId='job:missing';
  await rejectsWithoutChanges(h,invalid,'Actor and job phases');
 }finally{h.close();}
});
function positionAt(route,progress){
 let remaining=progress;
 for(let i=1;i<route.geometry.length;i++){
  const a=route.geometry[i-1],b=route.geometry[i],length=Math.hypot(...a.map((value,index)=>b[index]-value));if(length<1e-8)continue;
  if(remaining<=length)return {position:a.map((value,index)=>value+(b[index]-value)*remaining/length),yaw:Math.atan2(b[0]-a[0],b[2]-a[2])};remaining-=length;
 }
 throw new Error('The test progress must be inside the actual route');
}
test('IR-03 progress respects cumulative distance, later-trip time and arrival/interaction deadlines',async()=>{
 const h=await harness();
 try{
  const {phases,laterTravel,navigation}=await snapshots();
  for(const valid of [phases.get('travelling'),laterTravel]){
   const checkpoint=structuredClone(valid),job=checkpoint.state.jobs.find(job=>job.phase==='travelling'&&job.progress===0),actor=checkpoint.state.actors.find(actor=>actor.id===job.actorId),route=navigation.routes.find(route=>route.id===job.routeId);
   job.progress=Math.min(route.distance/2,actor.walkDistance?actor.walkDistance/2:route.distance/2);
   Object.assign(actor,positionAt(route,job.progress));
   await rejectsWithoutChanges(h,checkpoint,actor.walkDistance?'elapsed travel budget':'total walked distance');
  }
  const arrival=structuredClone(phases.get('delivery')),arrived=arrival.state.jobs.find(job=>job.phase==='delivery');arrived.createdTick=arrived.interactionStart-scenario.rules.pickupTicks;
  await rejectsWithoutChanges(h,arrival,'elapsed travel budget');
  const completed=structuredClone(phases.get('completed')),credited=completed.state.jobs.find(job=>job.phase==='completed');credited.interactionStart=completed.state.tick;
  await rejectsWithoutChanges(h,completed,'timed interaction');
  for(const valid of [...phases.values(),laterTravel]){await h.sim.restoreCheckpoint(valid,controls(h.sim));await h.sim.advanceTicks(1,controls(h.sim));}
 }finally{h.close();}
});
