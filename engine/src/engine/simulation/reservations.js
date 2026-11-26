import { compare } from './contracts.js';
export const terminalOwner=(state,id)=>Object.hasOwn(state.occupancy,id)?state.occupancy[id]:null;

export function blockers(state,job,navigation){
 const owners=[];
 const occupant=terminalOwner(state,job.to);if(occupant&&occupant!==job.actorId)owners.push({resource:`terminal:${job.to}`,owner:occupant});
 for(const held of state.reservations)if(held.jobId!==job.id&&(
  held.source===job.to||held.destination===job.to||held.destination===job.from||navigation.conflicts[job.routeId].includes(held.routeId)
 ))owners.push({resource:`route:${held.routeId}`,owner:held.actorId});
 return owners.sort((a,b)=>compare(a.resource,b.resource)||compare(a.owner,b.owner));
}
export function acquire(state,job,navigation){
 const conflicts=blockers(state,job,navigation);if(conflicts.length)return conflicts;
 state.reservations.push({jobId:job.id,actorId:job.actorId,routeId:job.routeId,source:job.from,destination:job.to});
 return [];
}
export function release(state,job){state.reservations=state.reservations.filter(r=>r.jobId!==job.id);}
