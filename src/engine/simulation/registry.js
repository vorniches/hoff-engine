import { scenarioSchema,rulesSchema,SHAPE,LIMITS,exact } from './contracts.js';
import { fail } from '../scene/errors.js';
import { pickupActivity,moveActivity,deliveryActivity,waitActivity } from './activities.js';
import { checkpointSchema } from './checkpoint.js';

const actor={id:'courier',version:1,parameterSchema:exact('courier'),shape:SHAPE,units:{radius:'meter',height:'meter',speed:'meter/second'},parts:['coat','head','hat','scarf','left-arm','right-arm','left-leg','right-leg','left-boot','right-boot','parcel'],requiredAnchors:['entrance-approach'],transitions:['idle','waiting','pickup','travelling','delivery'],limits:{...LIMITS,partsPerActor:11},examples:[{id:'courier',version:1}]};
const operations={wait:{preconditions:['idle actor at owned terminal'],result:'deadline-controlled dispatch eligibility'},'move-along-route':{preconditions:['complete-trip reservation','parcel carried by assigned actor','prepared route'],result:'world-meter progress and exact arrival'},pickup:{preconditions:['actor at source','source owns parcel','complete-trip reservation'],result:'timed transfer to actor'},delivery:{preconditions:['actor at destination','actor owns parcel','complete-trip reservation'],result:'timed transfer and single delivery credit'}};
const activities=Object.entries(operations).map(([id,contract])=>({id,version:1,parameterSchema:exact(id),...contract,persistenceFields:['phase','deadline','route','progress','parcelOwner','ticket'],failureOutcomes:['INVALID_ACTIVITY','BLOCKED','FAULTED'],examples:[{id,version:1}]}));
const scenario={id:'courtyard-deliveries',version:1,parameterSchema:scenarioSchema,rulesSchema,checkpointSchema,limits:{...LIMITS,supportSurfaces:256},requiredAnchors:['entrance-approach','path-end','path-center'],transitions:['dispatch','waiting','pickup','travelling','delivery','round-complete','repeat-wait'],examples:['scenes/simulation/compact.scenario.json','scenes/simulation/linear.scenario.json'],persistence:'Complete simulation-1 checkpoint; exact scene/scenario binding'};
const entries={actor:[actor],activity:activities,scenario:[scenario]};
const handlers=new Map([['wait@1',waitActivity],['move-along-route@1',moveActivity],['pickup@1',pickupActivity],['delivery@1',deliveryActivity]]);
export function activityHandler(id,version){const handler=handlers.get(`${id}@${version}`);if(!handler)fail('UNSUPPORTED_VERSION','/activity','Activity requires a registered engine handler');return handler;}
export function listSimulationDefinitions(kind){return structuredClone(entries[kind]?.map(({id,version})=>({id,version}))??[]);}
export function describeSimulationDefinition(kind,id,version){const entry=entries[kind]?.find(e=>e.id===id&&e.version===version);if(!entry)fail('UNSUPPORTED_VERSION',`/${kind}`,'An exact registered simulation definition is required');return structuredClone(entry);}
export const listActorDefinitions=()=>listSimulationDefinitions('actor');
export const describeActorDefinition=(id,version)=>describeSimulationDefinition('actor',id,version);
export const listActivities=()=>listSimulationDefinitions('activity');
export const describeActivity=(id,version)=>describeSimulationDefinition('activity',id,version);
export const listScenarios=()=>listSimulationDefinitions('scenario');
export const describeScenario=(id,version)=>describeSimulationDefinition('scenario',id,version);
