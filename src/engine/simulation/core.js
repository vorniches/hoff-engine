import { deriveSeed } from '../random.js';
import { fail } from '../scene/errors.js';
import { LIMITS,compare } from './contracts.js';
import { emit } from './events.js';
import { acquire,terminalOwner } from './reservations.js';
import { activityHandler } from './registry.js';
import { beginPickup } from './activities.js';

export function random(stream,key){let x=stream[key]>>>0;x=(x+0x6d2b79f5)>>>0;stream[key]=x;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;}
export function initialState(prepared,runId){
 const {scenario,navigation}=prepared;
 return {runId,tick:0,revision:0,actors:scenario.actors.map(a=>({id:a.id,stationId:a.stationId,phase:'idle',deadline:scenario.rules.waitTicks,position:[...navigation.stations.find(s=>s.id===a.stationId).position],yaw:0,walkDistance:0,jobId:null,rng:deriveSeed(scenario.seed,a.id),activityRng:deriveSeed(scenario.seed,`activity:${a.id}`)})),jobs:[],reservations:[],occupancy:Object.fromEntries(scenario.actors.map(a=>[a.stationId,a.id])),nextJobId:1,nextTicket:1,dispatchRng:deriveSeed(scenario.seed,'dispatch'),round:{index:1,delivered:0,completed:0,nextTick:0,status:'active'},counters:{delivered:0,rounds:0,unreachable:0},events:{nextSequence:1,records:[]}};
}
export function transition(previous,prepared,{beforeCommit}={}){
 const state=structuredClone(previous),{rules}=prepared.scenario,navigation=prepared.navigation;
 if(state.tick>=LIMITS.ticks)fail('RESOURCE_LIMIT','/tick','Simulation reached its supported tick horizon');
 if(state.round.status==='completed')fail('INVALID_TRANSITION','/round','Reset or restore before advancing a completed finite round');
 state.tick++;state.revision++;
 const event=(type,context)=>emit(state,rules.eventRetention,type,context);
 for(const actor of state.actors){const job=state.jobs.find(j=>j.id===actor.jobId);if(job&&job.phase!=='waiting'){const name=job.phase==='travelling'?'move-along-route':job.phase;activityHandler(name,prepared.scenario.activities[name])(state,actor,job,prepared,event);}}
 const active=()=>state.jobs.filter(j=>j.phase!=='completed');
 if(state.round.status==='active'&&state.round.delivered===rules.objective&&!active().length){
  state.round.completed++;state.counters.rounds++;event('round-complete',{round:state.round.index,delivered:state.round.delivered});
  state.round.status=rules.repeat?'repeat-wait':'completed';state.round.nextTick=rules.repeat?state.tick+rules.repeatDelayTicks:0;
 }
 if(state.round.status==='repeat-wait'&&state.tick>=state.round.nextTick){state.round.index++;state.round.delivered=0;state.round.status='active';state.round.nextTick=0;state.jobs=[];event('round-start',{round:state.round.index});}
 for(const actor of state.actors){
  if(state.round.status!=='active'||actor.phase!=='idle'||!activityHandler('wait',prepared.scenario.activities.wait)(state,actor)||state.round.delivered+active().length>=rules.objective)continue;
  const vacant=navigation.stations.filter(s=>s.id!==actor.stationId&&!terminalOwner(state,s.id));
  const eligible=vacant.map(to=>({to,route:navigation.routes.find(r=>r.from===actor.stationId&&r.to===to.id)})).filter(x=>x.route);
  if(!eligible.length){actor.deadline=state.tick+rules.retryTicks;state.counters.unreachable+=vacant.length;
   event('blocked',{actorId:actor.id,reason:vacant.length?'unreachable':'no-vacant-terminal'});continue;
  }
  const selected=eligible[Math.floor(random(state,'dispatchRng')*eligible.length)],id=state.nextJobId++;
  state.jobs=state.jobs.filter(j=>j.actorId!==actor.id||j.phase!=='completed');
  const job={id:`job:${id}`,parcelId:`parcel:${id}`,actorId:actor.id,from:actor.stationId,to:selected.to.id,phase:'waiting',parcelOwner:{kind:'station',id:actor.stationId},routeId:selected.route.id,progress:0,ticket:state.nextTicket++,createdTick:state.tick,interactionStart:0,deadline:0,nextRetry:state.tick,waitReason:null,blockers:[]};
  state.jobs.push(job);actor.phase='waiting';actor.jobId=job.id;actor.deadline=0;event('dispatch',{actorId:actor.id,jobId:job.id,from:job.from,to:job.to});
 }
 const waiting=state.jobs.filter(j=>j.phase==='waiting').sort((a,b)=>a.ticket-b.ticket||compare(a.id,b.id));
 for(const job of waiting){if(state.tick<job.nextRetry)continue;const actor=state.actors.find(a=>a.id===job.actorId);
  if(terminalOwner(state,job.to)&&terminalOwner(state,job.to)!==actor.id){
   const alternatives=navigation.routes.filter(r=>r.from===job.from&&!terminalOwner(state,r.to)&&!state.reservations.some(held=>held.destination===r.to||held.source===r.to));
   if(alternatives.length){const selected=alternatives[Math.floor(random(state,'dispatchRng')*alternatives.length)];job.to=selected.to;job.routeId=selected.id;event('reroute',{actorId:actor.id,jobId:job.id,from:job.from,to:job.to});}
  }
  const owners=acquire(state,job,navigation);
  if(owners.length){job.waitReason='occupied';job.blockers=owners;job.nextRetry=state.tick+rules.retryTicks;event('waiting',{actorId:actor.id,jobId:job.id,ticket:job.ticket,reason:'occupied'});}
  else beginPickup(state,actor,job,rules,event);
 }
 beforeCommit?.(state);
 return state;
}
