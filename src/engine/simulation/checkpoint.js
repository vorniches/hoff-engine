import { recordSchema } from '../definitions/registry.js';
import { checked,text,vec } from '../construction/data.js';
import { fail } from '../scene/errors.js';
import { LIMITS,integer,number } from './contracts.js';
import { fingerprint,canonical } from './identity.js';
import { positionAt } from './movement.js';
import { EVENT_FIELDS } from './events.js';
import { terminalOwner } from './reservations.js';

const uint=integer(0,4294967295),tick=integer(0,LIMITS.ticks+1000000),counter=integer(0,LIMITS.ticks*16),nullableText={anyOf:[text,{type:'null'}]},phase={enum:['idle','waiting','pickup','travelling','delivery']};
const actor=recordSchema({id:text,stationId:text,phase,deadline:tick,position:vec,yaw:number(-Math.PI,Math.PI),walkDistance:number(0,LIMITS.ticks*4),jobId:nullableText,rng:uint,activityRng:uint});
const owner=recordSchema({kind:{enum:['station','actor']},id:text});
const job=recordSchema({id:text,parcelId:text,actorId:text,from:text,to:text,phase:{enum:['waiting','pickup','travelling','delivery','completed']},parcelOwner:owner,routeId:text,progress:number(0,LIMITS.coordinate*LIMITS.nodes*2),ticket:counter,createdTick:tick,interactionStart:tick,deadline:tick,nextRetry:tick,waitReason:nullableText,blockers:{type:'array',maxItems:LIMITS.actors+1,items:recordSchema({resource:text,owner:text})}});
const reservation=recordSchema({jobId:text,actorId:text,routeId:text,source:text,destination:text});
const event={...recordSchema({id:text,runId:text,sequence:counter,tick,type:{enum:Object.keys(EVENT_FIELDS)},actorId:text,jobId:text,stationId:text,from:text,to:text,ticket:counter,reason:text,round:counter,delivered:counter}),required:['id','runId','sequence','tick','type']};
export const stateSchema=recordSchema({runId:text,tick:integer(0,LIMITS.ticks),revision:integer(0,LIMITS.ticks),actors:{type:'array',minItems:1,maxItems:LIMITS.actors,items:actor},jobs:{type:'array',maxItems:LIMITS.actors,items:job},reservations:{type:'array',maxItems:LIMITS.actors,items:reservation},occupancy:{type:'object',maxProperties:LIMITS.stations,additionalProperties:text},nextJobId:counter,nextTicket:counter,dispatchRng:uint,round:recordSchema({index:counter,delivered:counter,completed:counter,nextTick:tick,status:{enum:['active','repeat-wait','completed']}}),counters:recordSchema({delivered:counter,rounds:counter,unreachable:counter}),events:recordSchema({nextSequence:counter,records:{type:'array',maxItems:LIMITS.events,items:event}})});
const digest={type:'string',pattern:'^[a-f0-9]{64}$'};
export const checkpointSchema=recordSchema({schemaVersion:{const:1},engineVersion:{const:'simulation-1'},sceneDigest:digest,scenarioDigest:digest,stateDigest:digest,state:stateSchema});
export async function checkpointFor(prepared,state){return {schemaVersion:1,engineVersion:'simulation-1',sceneDigest:prepared.sceneDigest,scenarioDigest:prepared.scenarioDigest,stateDigest:await fingerprint(state),state:structuredClone(state)};}
export async function validateCheckpoint(prepared,input){
 const checkpoint=checked(checkpointSchema,input,'/checkpoint');
 if(checkpoint.sceneDigest!==prepared.sceneDigest||checkpoint.scenarioDigest!==prepared.scenarioDigest)fail('CHECKPOINT_MISMATCH','/checkpoint','Checkpoint must match the exact scene and scenario');
 if(await fingerprint(checkpoint.state)!==checkpoint.stateDigest)fail('CHECKPOINT_CORRUPT','/checkpoint/stateDigest','Checkpoint state digest does not match');
 validateState(prepared,checkpoint.state);return checkpoint.state;
}
export function validateState(prepared,input){
 const state=checked(stateSchema,input,'/state'),{rules,actors:initial}=prepared.scenario,nav=prepared.navigation;
 const require=(condition,message)=>{if(!condition)fail('INVALID_CHECKPOINT','/checkpoint/state',message);};
 const near=(a,b)=>a.length===b.length&&a.every((n,i)=>Math.abs(n-b[i])<1e-7);
 require(canonical(state.actors.map(a=>a.id))===canonical(initial.map(a=>a.id)),'Actor identities and canonical order must match');
 require(state.revision===state.tick,'State revision must match committed tick progression');
 require(state.nextJobId>=1&&state.nextTicket===state.nextJobId,'Next identity counters must be positive and consistent');
 require(state.nextJobId===state.counters.delivered+state.jobs.filter(j=>j.phase!=='completed').length+1,'Every allocated parcel/job must be live or credited exactly once');
 require(state.counters.delivered<state.nextJobId&&state.nextJobId<=state.tick*LIMITS.actors+1&&state.counters.unreachable<=state.tick*LIMITS.stations,'Counters must remain within committed dispatch work');
 require(new Set(state.jobs.map(j=>j.id)).size===state.jobs.length&&new Set(state.jobs.map(j=>j.actorId)).size===state.jobs.length,'One current job per actor with unique identities');
 for(const job of state.jobs)require(state.actors.some(actor=>actor.id===job.actorId),'Every job must reference an existing actor');
 require(state.round.index>=1&&state.round.delivered<=rules.objective,'Round objective bounds must hold');
 require(state.counters.delivered===(state.round.index-1)*rules.objective+state.round.delivered&&state.counters.rounds===state.round.completed,'Delivery and round counters must agree');
 require(state.round.completed===state.round.index-(state.round.status==='active'?1:0),'Completed rounds must agree with the current round');
 require(state.round.status==='active'||state.round.delivered===rules.objective,'Terminal rounds require the objective');
 require(state.round.status!=='active'||state.round.delivered<rules.objective,'Satisfied rounds must reach their terminal transition');
 require(state.round.status!=='completed'||!rules.repeat,'Repeat scenarios remain runnable');
 require(state.round.status!=='repeat-wait'||rules.repeat&&state.round.nextTick>state.tick&&state.round.nextTick<=state.tick+rules.repeatDelayTicks,'Repeat deadline must be consistent');
 require(state.round.status==='repeat-wait'||state.round.nextTick===0,'Inactive repeat deadline must be zero');
 require(state.round.delivered+state.jobs.filter(j=>j.phase!=='completed').length<=rules.objective,'Dispatch cannot overshoot the round objective');
 const expectedOccupancy={},expectedReservations=[];
 for(const actor of state.actors){
  require(nav.stations.some(s=>s.id===actor.stationId),'Actor station must exist');
  require(actor.position.every(n=>Number.isFinite(Math.fround(n))&&Math.abs(n)<=LIMITS.coordinate),'Actor GPU position must be supported');
  require(actor.walkDistance<=state.tick*rules.speed*rules.tickMs/1000+1e-5,'Walk distance cannot exceed elapsed travel budget');
  require(actor.deadline<=state.tick+Math.max(rules.waitTicks,rules.retryTicks,rules.pickupTicks,rules.deliveryTicks),'Actor deadline must stay within its bounded activity horizon');
  const job=state.jobs.find(j=>j.actorId===actor.id),active=job&&job.phase!=='completed';
  require(active?actor.jobId===job.id&&actor.phase===job.phase:actor.jobId===null&&actor.phase==='idle','Actor and job phases must agree');
  if(!active||job.phase!=='travelling'){
   require(!Object.hasOwn(expectedOccupancy,actor.stationId),'Terminal occupancy must be exclusive');expectedOccupancy[actor.stationId]=actor.id;
   require(near(actor.position,nav.stations.find(s=>s.id===actor.stationId).position),'Stationary actor must be at its terminal');
  }
  if(!job)continue;
  const sequence=Number(job.id.slice(4));require(/^job:[1-9]\d*$/.test(job.id)&&sequence<state.nextJobId&&job.parcelId===`parcel:${sequence}`&&job.ticket===sequence,'Job, parcel and ticket identities must agree');
  require(job.createdTick<=state.tick&&job.ticket>0&&job.interactionStart<=state.tick,'Job timing must name committed ticks');
  const route=nav.routes.find(r=>r.id===job.routeId&&r.from===job.from&&r.to===job.to);require(Boolean(route),'Job must use its exact certified route');
  require(job.progress>=0&&job.progress<=route.distance,'Route progress must be in range');
  require(job.progress<=actor.walkDistance+1e-5,'Trip progress cannot exceed the actor total walked distance');
  if(['travelling','delivery','completed'].includes(job.phase)){
   require(job.interactionStart>=job.createdTick,'Interaction timing must follow job creation');
   // Travel starts after pickup. Delivery/completed records retain arrival time;
   // their pickup start is bounded below by job creation.
   const travelTicks=job.phase==='travelling'?state.tick-job.interactionStart-rules.pickupTicks:job.interactionStart-job.createdTick-rules.pickupTicks;
   const budget=travelTicks*rules.speed*rules.tickMs/1000;
   // Forward-error allowance for repeated floating-point movement additions.
   const rounding=(Math.max(0,travelTicks)+1)*Number.EPSILON;
   const tolerance=1e-7+Math.abs(budget)*rounding/(1-rounding);
   require(travelTicks>=0&&job.progress<=budget+tolerance,'Trip progress cannot exceed its elapsed travel budget');
  }
  const carrying=['travelling','delivery'].includes(job.phase),where=job.phase==='completed'?job.to:carrying?actor.id:job.from;
  require(job.parcelOwner.kind===(carrying?'actor':'station')&&job.parcelOwner.id===where,'Parcel ownership must match the activity');
  if(['waiting','pickup'].includes(job.phase))require(job.progress===0&&actor.stationId===job.from,'Pickup/waiting remains at source');
  if(job.phase==='waiting')require(job.deadline===0&&actor.deadline===0&&job.nextRetry<=state.tick+rules.retryTicks,'Waiting deadlines must match the retry policy');
  if(['travelling','pickup'].includes(job.phase))expectedReservations.push({jobId:job.id,actorId:actor.id,routeId:route.id,source:job.from,destination:job.to});
  if(job.phase==='travelling'){const pose=positionAt(route,job.progress);require(near(actor.position,pose.position)&&Math.abs(actor.yaw-pose.yaw)<1e-7,'Travelling pose must match authoritative progress');require(job.deadline===0&&actor.deadline===0,'Travel has no interaction deadline');}
  if(['pickup','delivery'].includes(job.phase)){const duration=job.phase==='pickup'?rules.pickupTicks:rules.deliveryTicks;require(job.deadline===job.interactionStart+duration&&job.deadline>state.tick&&job.deadline===actor.deadline,'Interaction deadline and elapsed progress must agree');}
  if(['delivery','completed'].includes(job.phase))require(job.progress===route.distance&&actor.stationId===job.to,'Delivery and completion require exact arrival');
  if(job.phase==='completed')require(job.deadline===0&&state.tick>=job.interactionStart+rules.deliveryTicks,'Completed delivery must finish its timed interaction and retire its deadline');
 }
 require(canonical(expectedOccupancy)===canonical(state.occupancy),'Terminal occupancy must match actor state');
 const byJob=(a,b)=>a.jobId<b.jobId?-1:a.jobId>b.jobId?1:0;
 require(canonical(expectedReservations.sort(byJob))===canonical([...state.reservations].sort(byJob)),'Complete reservations must match activity claims');
 for(let i=0;i<state.reservations.length;i++){
  const held=state.reservations[i],occupant=terminalOwner(state,held.destination);require(!occupant||occupant===held.actorId,'Reserved destination must be free or owned');
  for(let j=0;j<i;j++)require(!nav.conflicts[held.routeId].includes(state.reservations[j].routeId),'Reservations must be geometrically compatible');
 }
 const records=state.events.records;require(records.length===Math.min(rules.eventRetention,state.events.nextSequence-1)&&state.events.nextSequence>=1,'Event retention bounds must hold');
 for(let i=0;i<records.length;i++){const e=records[i];require(e.id===`event:${e.sequence}`&&e.runId===state.runId&&e.tick<=state.tick&&e.sequence===state.events.nextSequence-records.length+i,'Retained events must be ordered and contiguous');require(canonical(Object.keys(e).sort())===canonical(['id','runId','sequence','tick','type',...EVENT_FIELDS[e.type]].sort()),'Event payload must match its registered transition');if(e.actorId)require(initial.some(a=>a.id===e.actorId),'Event actor must exist');if(e.jobId)require(/^job:[1-9]\d*$/.test(e.jobId)&&Number(e.jobId.slice(4))<state.nextJobId,'Event job must have been allocated');for(const key of ['stationId','from','to'])if(e[key])require(nav.stations.some(s=>s.id===e[key]),'Event terminal must exist');if(i)require(e.tick>=records[i-1].tick,'Event ticks must be ordered');}
 return state;
}
