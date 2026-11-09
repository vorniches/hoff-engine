import { recordSchema } from '../definitions/registry.js';
import { text,anchorReferenceSchema,checked } from '../construction/data.js';
import { fail } from '../scene/errors.js';

export const LIMITS=Object.freeze({actors:4,stations:8,nodes:128,links:256,events:1024,ticks:1000000000,advance:100000,chunk:64,polygonPieces:4096,coordinate:8192});
export const SHAPE=Object.freeze({radius:.28,height:1.72});
export const integer=(minimum,maximum)=>({type:'integer',minimum,maximum});
export const number=(minimum,maximum)=>({type:'number',minimum,maximum});
export const exact=(id)=>recordSchema({id:{const:id},version:{const:1}});
export const activitiesSchema=recordSchema(Object.fromEntries(['wait','move-along-route','pickup','delivery'].map(id=>[id,{const:1}])));
export const rulesSchema=recordSchema({tickMs:integer(20,1000),speed:number(.1,4),pickupTicks:integer(1,1000000),deliveryTicks:integer(1,1000000),waitTicks:integer(1,1000000),retryTicks:integer(1,1000000),objective:integer(1,1000000),repeat:{type:'boolean'},repeatDelayTicks:integer(1,1000000),eventRetention:integer(32,LIMITS.events)});
export const scenarioSchema=recordSchema({schemaVersion:{const:1},id:text,scenarioId:{const:'courtyard-deliveries'},scenarioVersion:{const:1},sceneDigest:{type:'string',pattern:'^[a-f0-9]{64}$'},seed:integer(0,4294967295),networkId:text,actorDefinition:exact('courier'),activities:activitiesSchema,actors:{type:'array',minItems:1,maxItems:LIMITS.actors,items:recordSchema({id:{...text,pattern:'^actor:[A-Za-z0-9_.:-]+$'},stationId:text})},stations:{type:'array',minItems:2,maxItems:LIMITS.stations,items:recordSchema({id:{type:'string',minLength:1,maxLength:48,pattern:'^[A-Za-z0-9][A-Za-z0-9_.:-]*$'},nodeId:text,entrance:anchorReferenceSchema})},rules:rulesSchema});
export const runSchema=recordSchema({runId:text,ticks:integer(0,LIMITS.advance)});
export function normalizeScenario(input){
 const scenario=checked(scenarioSchema,input,'/scenario');
 scenario.actors.sort((a,b)=>compare(a.id,b.id));scenario.stations.sort((a,b)=>compare(a.id,b.id));
 for(const key of ['actors','stations'])if(new Set(scenario[key].map(x=>x.id)).size!==scenario[key].length)fail('DUPLICATE_ID',`/scenario/${key}`,'Identities must be unique');
 if(scenario.stations.length<=scenario.actors.length)fail('INVALID_CAPACITY','/scenario/stations','Provide at least one vacant terminal');
 if(new Set(scenario.actors.map(a=>a.stationId)).size!==scenario.actors.length)fail('INVALID_CAPACITY','/scenario/actors','Initial terminals must be distinct');
 for(const actor of scenario.actors)if(!scenario.stations.some(s=>s.id===actor.stationId))fail('MISSING_REFERENCE','/scenario/actors/stationId','Initial terminal must exist',actor.id);
 return scenario;
}
export const compare=(a,b)=>a<b?-1:a>b?1:0;
