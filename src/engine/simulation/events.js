import { fail } from '../scene/errors.js';
import { checked,text } from '../construction/data.js';
import { recordSchema } from '../definitions/registry.js';
const cursorSchema=recordSchema({instanceToken:text,after:{type:'integer',minimum:0,maximum:16000000000}});
export const EVENT_FIELDS=Object.freeze({dispatch:['actorId','jobId','from','to'],reroute:['actorId','jobId','from','to'],waiting:['actorId','jobId','ticket','reason'],'pickup-start':['actorId','jobId','stationId'],'pickup-complete':['actorId','jobId'],departure:['actorId','jobId','stationId'],arrival:['actorId','jobId','stationId'],'delivery-start':['actorId','jobId','stationId'],'delivery-complete':['actorId','jobId','stationId','delivered'],'round-complete':['round','delivered'],'round-start':['round'],blocked:['actorId','reason']});

export function emit(state,retention,type,context={}){
 if(!EVENT_FIELDS[type]||Object.keys(context).sort().join(',')!==[...EVENT_FIELDS[type]].sort().join(','))fail('INVALID_EVENT','/events','Event payload must match its registered type');
 const sequence=state.events.nextSequence++;
 state.events.records.push({id:`event:${sequence}`,runId:state.runId,sequence,tick:state.tick,type,...context});
 if(state.events.records.length>retention)state.events.records.splice(0,state.events.records.length-retention);
}
export function readEvents(state,token,cursor){
 if(cursor!==undefined)cursor=checked(cursorSchema,cursor,'/cursor');
 if(cursor&&cursor.instanceToken!==token)fail('STALE_INSTANCE','/cursor','Read from the current runtime instance');
 const after=cursor?.after??0;
 if(!Number.isSafeInteger(after)||after<0||after>=state.events.nextSequence)fail('INVALID_CURSOR','/cursor/after','Cursor must name a committed event boundary');
 const first=state.events.records[0]?.sequence??state.events.nextSequence;
 return {gap:after<first-1,available:{first,last:state.events.nextSequence-1},events:structuredClone(state.events.records.filter(e=>e.sequence>after)),cursor:{instanceToken:token,after:state.events.nextSequence-1}};
}
