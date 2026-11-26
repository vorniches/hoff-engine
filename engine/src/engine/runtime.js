import { listDefinitions,describeDefinition,listTemplates,describeTemplate,describeEnvironment } from './construction/catalog.js';
import { expandTemplate } from './construction/templates.js';
import { anchorFrom,placeAtAnchor } from './construction/anchors.js';
import { queryRoute } from './construction/connections.js';
import { registry as defaultRegistry } from '../definitions/index.js';
import { validateScene, requireScene } from './scene/validation.js';
import { parseScene } from './scene/serialization.js';
import { World } from './world/world.js';
import { applyCommands } from './world/commands.js';
import { RenderAdapter } from './render/adapter.js';
import { WorldError, diagnostic, fail } from './scene/errors.js';
import { listVisualProfiles,describeVisualProfile,inspectSceneVisual } from './visual/profiles.js';
import { migrateScene } from './scene/migration.js';
/** Atomic scene runtime. Viewer publication invokes commit synchronously at its frame boundary. */
export class WorldRuntime {
 #world=null;#generation=null;#tail=Promise.resolve();#disposed=false;#abort=new AbortController();#errors=[];#simulation=null;
 constructor({registry=defaultRegistry,adapter,viewer=null,preparationTimeoutMs=10000}={}){
  if(!Number.isFinite(preparationTimeoutMs)||preparationTimeoutMs<=0)fail('INVALID_PARAMS','/preparationTimeoutMs','Expected a finite positive timeout');
  this.registry=registry;this.adapter=adapter??null;this.viewer=viewer;this.preparationTimeoutMs=preparationTimeoutMs;
 }
 listDefinitions(){return listDefinitions(this.registry);}
 describeDefinition(type,version){return describeDefinition(this.registry,type,version);}
 listTemplates(){return listTemplates();}
 describeTemplate(id,version){return describeTemplate(id,version);}
 describeEnvironment(){return describeEnvironment();}
 listVisualProfiles(){return listVisualProfiles();}
 describeVisualProfile(id,version){return describeVisualProfile(id,version,this.registry);}
 migrateScene(input){return migrateScene(input,this.registry);}
 inspectVisual(){if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return inspectSceneVisual(this.getScene(),this.revision);}
 inspectSemantics(id){return structuredClone(this.#world?.semantics.get(id)??null);}
 resolveAnchor(reference){if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return anchorFrom(this.#world.semantics,reference);}
 placeAtAnchor(request){if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return placeAtAnchor(this.#world,request);}
 queryRoute(request){if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return queryRoute(this.#world,request);}
 expandTemplate(request,repairs=[]){
  this.#assertActive();const result=expandTemplate(this.getScene(),this.revision,request);
  result.candidate=requireScene(applyCommands(result.candidate,repairs),this.registry);
  const old=new Map((this.getScene()?.objects??[]).map(o=>[o.id,o])),next=new Map(result.candidate.objects.map(o=>[o.id,o]));
  result.changes.created=[...next.keys()].filter(id=>!old.has(id));result.changes.removed=[...old.keys()].filter(id=>!next.has(id));result.changes.changed=[...next.keys()].filter(id=>old.has(id)&&JSON.stringify(old.get(id))!==JSON.stringify(next.get(id)));
  const previousViews=new Map((this.getScene()?.views??[]).map(v=>[v.id,v])),nextViews=new Map(result.candidate.views.map(v=>[v.id,v]));
  result.changes.views={created:[...nextViews.keys()].filter(id=>!previousViews.has(id)),removed:[...previousViews.keys()].filter(id=>!nextViews.has(id)),changed:[...nextViews.keys()].filter(id=>previousViews.has(id)&&JSON.stringify(previousViews.get(id))!==JSON.stringify(nextViews.get(id)))};
  result.changes.affected=[...new Set([...result.changes.affected,...result.changes.created,...result.changes.changed,...result.changes.removed,...Object.values(result.changes.views).flat().map(id=>`view:${id}`)])];
  return result;
 }
 applyConstruction(input){
  let plan;try{plan=parseScene(input);}catch(error){return Promise.reject(error);}
  return this.#enqueue(()=>{
   if(!plan||!Number.isInteger(plan.sourceRevision)||plan.sourceRevision!==this.revision)fail('STALE_REVISION','/sourceRevision','Construction source revision is stale; expand again');
   return plan.candidate;
  },this.#world===null);
 }
 get revision(){return this.#world?.revision??0;}
 get disposed(){return this.#disposed;}
 validateScene(document){return validateScene(document,this.registry);}
 getScene(){return this.#world?.getScene()??null;}
 listObjects(filter){return this.#world?.listObjects(filter)??[];}
 getObject(id){const o=this.#world?.getObject(id);return o?{...o,render:this.#generation?{generationId:this.#generation.id,parts:this.#generation.ownership.inspect(id),localDigest:this.#generation.digests.get(id)}:null}:null;}
 exportScene(){if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return this.#world.exportScene();}
 resolveOwner(location){return this.#generation?.ownership.resolve(location)??null;}
 diagnostics(){return {revision:this.revision,disposed:this.#disposed,generationId:this.#generation?.id??null,instances:this.#generation?.batch.count??0,errors:structuredClone(this.#errors)};}
 /** @param {import("./contracts.js").SceneDocument|string} document */
 loadScene(document){if(this.#disposed)return this.#enqueue(()=>null,true);let copy;try{copy=parseScene(document);}catch(error){return Promise.reject(error);}return this.#enqueue(()=>copy,true);}
 /** @param {import("./contracts.js").Command[]} commands */
 applyChanges(commands){if(this.#disposed)return this.#enqueue(()=>null,false);let copy;try{copy=parseScene(commands);}catch(error){return Promise.reject(error);}return this.#enqueue(()=>{if(!this.#world)fail('MISSING_SCENE','','Load a scene first');return applyCommands(this.#world.getScene(),copy);},false);}
 #assertActive(){if(this.#disposed)fail('DISPOSED_RUNTIME','','Runtime has been disposed');}
 bindSimulation(owner,prepare){
  const operation=this.#tail.then(async()=>{
   this.#assertActive();if(this.#simulation)fail('WORLD_PINNED','/simulation','Unload the attached simulation first');
   if(!this.#world)fail('MISSING_SCENE','','Load a scene first');
   const activation=await prepare(this.getScene(),this.revision);
   try{this.#assertActive();activation.commit();this.#simulation=owner;}catch(error){activation.discard();throw error;}
  });this.#tail=operation.catch(()=>{});return operation;
 }
 releaseSimulation(owner){if(this.#simulation===owner)this.#simulation=null;}
 #enqueue(candidate,replace){
  if(this.#disposed)return Promise.reject(new WorldError([diagnostic('DISPOSED_RUNTIME','','Runtime has been disposed')]));
  const operation=this.#tail.then(async()=>{
   this.#assertActive();
   if(this.#simulation)fail('WORLD_PINNED','/simulation','Unload the simulation before changing its authored world');
   const document=requireScene(candidate(),this.registry),world=new World(document,this.revision+1,this.registry);
   let generation,previous,committed=false,timer,onAbort,expired=false;
   const deadline=performance.now()+this.preparationTimeoutMs;
   const cancellation=new AbortController();
   try{
    const pending=Promise.resolve().then(()=>{this.adapter??=new RenderAdapter({registry:this.registry});return this.adapter.prepare(world,{signal:cancellation.signal,replace});});
    pending.then(g=>{if(expired||this.#disposed){const errors=g.dispose();this.#errors.push(...errors);}},()=>{});
    const interrupted=new Promise((_,reject)=>{
     timer=setTimeout(()=>{expired=true;reject(new WorldError([diagnostic('BUILD_FAILED','/render','Preparation exceeded configured timeout')]));cancellation.abort();},this.preparationTimeoutMs);
     onAbort=()=>{reject(new WorldError([diagnostic('DISPOSED_RUNTIME','','Preparation cancelled by disposal')]));cancellation.abort();};this.#abort.signal.addEventListener('abort',onAbort,{once:true});
    });
    generation=await Promise.race([pending,interrupted]);
    this.#assertActive();
    const commit=()=>{
     this.#assertActive();
     if(expired||performance.now()>deadline)fail('BUILD_FAILED','/render','Publication exceeded configured timeout');
     previous=this.#generation;
     // This synchronous callback is the only publication point.
     this.#world=world;this.#generation=generation;committed=true;

    };
    if(this.viewer)await Promise.race([this.viewer.publish({generation,world,replace,commit,signal:cancellation.signal}),interrupted]);else commit();
    return {revision:this.revision};
   }catch(error){cancellation.abort();if(generation&&!committed)this.#errors.push(...generation.dispose());throw error.errors?error:new WorldError([diagnostic('BUILD_FAILED','/render',error.message)]);}
   finally{if(committed&&previous)this.#errors.push(...previous.dispose());clearTimeout(timer);if(onAbort)this.#abort.signal.removeEventListener('abort',onAbort);}
  });
  this.#tail=operation.catch(()=>{});return operation;
 }
 dispose(){if(this.#disposed)return;this.#disposed=true;this.#abort.abort();this.#simulation?.disposeFromWorld();this.#simulation=null;this.viewer?.detach(this.#generation);if(this.#generation)this.#errors.push(...this.#generation.dispose());this.#generation=null;}
}
export { validateScene } from './scene/validation.js';
