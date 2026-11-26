import { fail,WorldError,diagnostic } from '../scene/errors.js';
import { parseScene } from '../scene/serialization.js';
import { LIMITS } from './contracts.js';
import { prepareScenario,validateScenario } from './navigation.js';
import { initialState,transition } from './core.js';
import { readEvents } from './events.js';
import { checkpointFor,validateCheckpoint } from './checkpoint.js';
import { blockers } from './reservations.js';
export * from './registry.js';
export { prepareScenario,validateScenario };

export class SimulationRuntime {
 #world;#prepared=null;#state=null;#tail=Promise.resolve();#token=crypto.randomUUID();#revision=0;#lifecycle='unloaded';#abort=new AbortController();#presentation;#fault=null;
 constructor({world,presentation=null}={}){if(!world)fail('MISSING_SCENE','/world','A world runtime is required');this.#world=world;this.#presentation=presentation;}
 inspectSimulation(){
  const activities=(this.#state?.actors??[]).map(actor=>{const job=this.#state.jobs.find(j=>j.id===actor.jobId),route=this.#prepared.navigation.routes.find(r=>r.id===job?.routeId),owners=job?.phase==='waiting'?blockers(this.#state,job,this.#prepared.navigation):[];return {actorId:actor.id,phase:actor.phase,elapsedTicks:job&&['pickup','delivery'].includes(job.phase)?this.#state.tick-job.interactionStart:0,remainingTicks:Math.max(0,actor.deadline-this.#state.tick),remainingDistance:route?route.distance-job.progress:0,waitingReason:job?.phase==='waiting'?(owners.length?'occupied':this.#state.tick<job.nextRetry?'retry-delay':null):null,blockers:owners};});
  const causes=this.#state?.events.records.filter(e=>e.type==='blocked').slice(-this.#state.actors.length)??[];
  const progressing=activities.some(a=>['pickup','travelling','delivery'].includes(a.phase));
  const status=!this.#state?'unloaded':this.#state.round.status!=='active'?this.#state.round.status:progressing?'progressing':activities.some(a=>a.waitingReason)||causes.length?'blocked':'waiting';
  return {lifecycle:this.#lifecycle,instanceToken:this.#token,controlRevision:this.#revision,sceneDigest:this.#prepared?.sceneDigest??null,scenarioDigest:this.#prepared?.scenarioDigest??null,state:structuredClone(this.#state),activities,progress:{status,causes:structuredClone(causes)},fault:structuredClone(this.#fault)};
 }
 getActor(id){const actor=this.#state?.actors.find(a=>a.id===id);return actor?{...structuredClone(actor),render:this.#presentation?.inspectActor(id)??null}:null;}
 listJobs(){return (this.#state?.jobs??[]).map(job=>({...structuredClone(job),currentBlockers:job.phase==='waiting'?blockers(this.#state,job,this.#prepared.navigation):[]}));}
 inspectNavigation(){return structuredClone(this.#prepared?.navigation??null);}
 exportScenario(){return structuredClone(this.#prepared?.scenario??null);}
 readEvents(cursor){this.#loaded();return readEvents(this.#state,this.#token,cursor);}
 #loaded(){if(!this.#state)fail('MISSING_SIMULATION','/simulation','Load a scenario first');}
 #active(){if(this.#lifecycle==='disposed'||this.#abort.signal.aborted)fail('DISPOSED_RUNTIME','/simulation','Simulation runtime is disposed');}
 #check(options){if(options?.instanceToken!==this.#token)fail('STALE_INSTANCE','/instanceToken','Use the current simulation instance');if(options.expectedRevision!==this.#revision)fail('STALE_REVISION','/expectedRevision','Inspect simulation and retry the control');}
 #enqueue(callback,options,mutates=true){const expected=options?{instanceToken:options.instanceToken,expectedRevision:options.expectedRevision}:null;const operation=this.#tail.then(async()=>{this.#active();if(expected)this.#check(expected);const value=await callback();this.#active();if(mutates)this.#revision++;return value??this.inspectSimulation();});this.#tail=operation.catch(()=>{});return operation;}
 async #stage(prepared,state){
  const candidate=await this.#presentation?.prepare(prepared,state,{signal:this.#abort.signal});
  return {commit:()=>{this.#active();this.#presentation?.commit(candidate,state);this.#prepared=prepared;this.#state=state;this.#token=crypto.randomUUID();this.#lifecycle='paused';this.#fault=null;},discard:()=>this.#presentation?.discard(candidate)};
 }
 async #activate(prepared,state){const activation=await this.#stage(prepared,state);try{activation.commit();}catch(error){activation.discard();throw error;}}
 loadScenario(input,{runId,...options}={}){
  const scenario=parseScene(input);if(typeof runId!=='string'||!runId.length||runId.length>128)fail('INVALID_PARAMS','/runId','Run ID must be a bounded nonempty string');
  return this.#enqueue(async()=>{if(this.#lifecycle!=='unloaded')fail('INVALID_TRANSITION','/simulation','Unload before loading another scenario');
   await this.#world.bindSimulation(this,async scene=>{const prepared=await prepareScenario(scene,scenario,{signal:this.#abort.signal,definitionRegistry:this.#world.registry});return this.#stage(prepared,initialState(prepared,runId));});
  },options);
 }
 start(options){return this.#enqueue(()=>{this.#loaded();if(this.#lifecycle!=='paused'||this.#state.round.status==='completed')fail('INVALID_TRANSITION','/simulation','Start requires a paused unfinished round');this.#lifecycle='running';},options??{});}
 pause(options){return this.#enqueue(()=>{this.#loaded();if(this.#lifecycle==='running')this.#lifecycle='paused';},options??{});}
 advanceTicks(ticks,options){return this.#advance(ticks,options,false);}
 realtimeTick(options){return this.#advance(1,options,true);}
 #advance(ticks,options={},realtime){
  options={...options};
  return this.#enqueue(async()=>{
   this.#loaded();if(this.#lifecycle!==(realtime?'running':'paused'))fail('INVALID_TRANSITION','/simulation','Tick advancement requires the matching clock state');
   if(!Number.isInteger(ticks)||ticks<0||ticks>LIMITS.advance)fail('INVALID_PARAMS','/ticks','Tick count exceeds the bounded advancement contract');
   if(this.#state.tick+ticks>LIMITS.ticks)fail('RESOURCE_LIMIT','/ticks','Tick request exceeds the supported horizon');
   let candidate=this.#state;try{
    for(let i=0;i<ticks;i++){
     options.signal?.throwIfAborted();this.#active();if(candidate.round.status==='completed')break;
     candidate=transition(candidate,this.#prepared);
     if((i+1)%LIMITS.chunk===0){await new Promise(resolve=>setTimeout(resolve,0));options.signal?.throwIfAborted();this.#active();}
    }
   }catch(error){if(options.signal?.aborted||this.#abort.signal.aborted)throw error;this.#fault={code:error.errors?.[0]?.code??'TICK_FAILED',message:error.message,tick:this.#state.tick};this.#lifecycle='faulted';throw error.errors?error:new WorldError([diagnostic('TICK_FAILED','/simulation/tick',error.message)]);}
   options.signal?.throwIfAborted();this.#active();this.#state=candidate;if(candidate.round.status==='completed')this.#lifecycle='completed';
   this.#presentation?.sample(candidate);
  },options);
 }
 reset(options){return this.#enqueue(async()=>{this.#loaded();await this.#activate(this.#prepared,initialState(this.#prepared,this.#state.runId));},options??{});}
 exportCheckpoint(){return this.#enqueue(async()=>{this.#loaded();return checkpointFor(this.#prepared,this.#state);},undefined,false);}
 restoreCheckpoint(input,{scenario,...options}={}){
  const checkpoint=parseScene(input),authored=scenario===undefined?null:parseScene(scenario);
  return this.#enqueue(async()=>{
   if(this.#lifecycle==='running')fail('INVALID_TRANSITION','/simulation','Pause before restoring a checkpoint');
   const restore=async(scene)=>{const prepared=this.#prepared??await prepareScenario(scene,authored,{signal:this.#abort.signal,definitionRegistry:this.#world.registry}),state=await validateCheckpoint(prepared,checkpoint);return this.#stage(prepared,state);};
   if(this.#lifecycle==='unloaded'){if(!authored)fail('MISSING_REFERENCE','/scenario','Fresh restore requires the authored scenario');await this.#world.bindSimulation(this,restore);}
   else{const activation=await restore();try{activation.commit();}catch(error){activation.discard();throw error;}}
  },options);
 }
 unload(options){return this.#enqueue(()=>{this.#loaded();this.#presentation?.detach();this.#prepared=null;this.#state=null;this.#lifecycle='unloaded';this.#token=crypto.randomUUID();this.#world.releaseSimulation(this);},options??{});}
 executionFault(error){if(this.#lifecycle==='disposed')return;this.#fault={code:error.errors?.[0]?.code??'DRIVER_FAILED',message:error.message,tick:this.#state?.tick??0};if(this.#state)this.#lifecycle='faulted';}
 presentationFault(error){if(this.#lifecycle==='disposed')return;this.#fault={code:'PRESENTATION_FAILED',message:error.message,tick:this.#state?.tick??0};if(this.#state)this.#lifecycle='faulted';}
 disposeFromWorld(){this.dispose();}
 dispose(){if(this.#lifecycle==='disposed')return;this.#abort.abort();this.#lifecycle='disposed';this.#token=crypto.randomUUID();try{this.#presentation?.detach();}catch(error){this.#fault={code:'CLEANUP_FAILED',message:error.message,tick:this.#state?.tick??0};}finally{this.#world.releaseSimulation(this);}}
}
