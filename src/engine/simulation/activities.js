import { fail } from '../scene/errors.js';
import { advanceMovement,positionAt } from './movement.js';
import { release,terminalOwner } from './reservations.js';

const requireActivity=(condition,message,actorId)=>{if(!condition)fail('INVALID_ACTIVITY','/activities',message,actorId);};
export function beginPickup(state,actor,job,rules,emit){
 requireActivity(actor.stationId===job.from&&terminalOwner(state,job.from)===actor.id&&job.parcelOwner.kind==='station'&&job.parcelOwner.id===job.from&&state.reservations.some(r=>r.jobId===job.id),'Pickup requires source ownership and a complete reservation',actor.id);
 actor.phase=job.phase='pickup';job.interactionStart=state.tick;actor.deadline=job.deadline=state.tick+rules.pickupTicks;job.waitReason=null;job.blockers=[];
 emit('pickup-start',{actorId:actor.id,jobId:job.id,stationId:job.from});
}
export function pickupActivity(state,actor,job,prepared,emit){
 requireActivity(job.phase==='pickup'&&actor.phase==='pickup','Pickup handler requires pickup phase',actor.id);
 const rules=prepared.scenario.rules,route=prepared.navigation.routes.find(r=>r.id===job.routeId);
 if(state.tick>=job.deadline){
  requireActivity(state.tick===job.deadline&&actor.stationId===job.from&&job.parcelOwner.kind==='station'&&job.parcelOwner.id===job.from&&terminalOwner(state,job.from)===actor.id&&state.reservations.some(r=>r.jobId===job.id),'Pickup deadline, position, owner and reservation must agree',actor.id);
  job.parcelOwner={kind:'actor',id:actor.id};job.phase=actor.phase='travelling';job.deadline=actor.deadline=0;delete state.occupancy[job.from];
  Object.assign(actor,positionAt(route,0));
  emit('pickup-complete',{actorId:actor.id,jobId:job.id});emit('departure',{actorId:actor.id,jobId:job.id,stationId:job.from});
 }
}
export function moveActivity(state,actor,job,prepared,emit){
 requireActivity(job.phase==='travelling'&&actor.phase==='travelling','Movement handler requires travelling phase',actor.id);
 const rules=prepared.scenario.rules,route=prepared.navigation.routes.find(r=>r.id===job.routeId);
  requireActivity(job.parcelOwner.kind==='actor'&&job.parcelOwner.id===actor.id&&state.reservations.some(r=>r.jobId===job.id),'Movement requires parcel and complete-trip ownership',actor.id);
  if(advanceMovement(actor,job,route,rules.speed*rules.tickMs/1000)){
   requireActivity(!terminalOwner(state,job.to),'Arrival requires an available destination',actor.id);
   state.occupancy[job.to]=actor.id;actor.stationId=job.to;actor.phase=job.phase='delivery';job.interactionStart=state.tick;actor.deadline=job.deadline=state.tick+rules.deliveryTicks;release(state,job);
   emit('arrival',{actorId:actor.id,jobId:job.id,stationId:job.to});emit('delivery-start',{actorId:actor.id,jobId:job.id,stationId:job.to});
  }
}
export function deliveryActivity(state,actor,job,prepared,emit){
 requireActivity(job.phase==='delivery'&&actor.phase==='delivery','Delivery handler requires delivery phase',actor.id);
 const rules=prepared.scenario.rules;
 if(state.tick>=job.deadline){
  requireActivity(state.tick===job.deadline&&actor.stationId===job.to&&terminalOwner(state,job.to)===actor.id&&job.parcelOwner.kind==='actor'&&job.parcelOwner.id===actor.id,'Delivery requires destination ownership and its exact deadline',actor.id);
  job.parcelOwner={kind:'station',id:job.to};job.phase='completed';actor.phase='idle';actor.jobId=null;actor.deadline=state.tick+rules.waitTicks;job.deadline=0;
  state.counters.delivered++;state.round.delivered++;
  emit('delivery-complete',{actorId:actor.id,jobId:job.id,stationId:job.to,delivered:state.counters.delivered});
 }
}
export function waitActivity(state,actor){
 requireActivity(actor.phase==='idle'&&terminalOwner(state,actor.stationId)===actor.id,'Waiting requires an idle actor at an owned terminal',actor.id);
 return state.tick>=actor.deadline;
}
