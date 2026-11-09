import { validateWeatherTime } from './engine/presentation.js';
import { WorldError,fail } from './engine/scene/errors.js';
import { Viewer } from './viewer.js';
import { WorldRuntime } from './engine/runtime.js';
import { RenderAdapter } from './engine/render/adapter.js';
import { registry } from './definitions/index.js';
import { SimulationRuntime } from './engine/simulation/runtime.js';
import * as simulationCatalog from './engine/simulation/registry.js';
import { DynamicActors } from './engine/simulation/dynamic.js';
import { SimulationDriver } from './engine/simulation/driver.js';
import courtyard from '../scenes/winter-courtyard.scene.json';
import './style.css';
const startup=new URLSearchParams(location.search);
const toolingTimeout=Number(startup.get('timeoutMs')??30000);
if(startup.get('tooling')==='1'&&(!Number.isInteger(toolingTimeout)||toolingTimeout<100||toolingTimeout>120000))throw new Error('Tooling timeout must be between 100 and 120000 milliseconds');
const initialLoadStart=performance.now();let initialLoadMs=null;
const errorElement=document.querySelector('#error');
function showError(error){errorElement.hidden=false;errorElement.textContent=error.errors?.map(e=>`${e.code} ${e.path}${e.objectId?` (${e.objectId})`:''}: ${e.message}`).join('\n')??error.message;}
let viewer,runtime,simulation,driver,dynamicActors;
try{viewer=new Viewer(document.querySelector('#scene'));}catch(error){showError(new Error(`WebGL initialization failed: ${error.message}`));throw error;}
function attachRuntime(){driver?.dispose();simulation?.dispose();viewer.simulationRenderError=null;runtime=new WorldRuntime({registry,preparationTimeoutMs:startup.get('tooling')==='1'?toolingTimeout:10000,adapter:new RenderAdapter({registry,renderer:viewer.renderer,camera:viewer.camera}),viewer});dynamicActors=new DynamicActors(viewer);simulation=new SimulationRuntime({world:runtime,presentation:dynamicActors});driver=new SimulationDriver(simulation);Object.assign(viewer,{simulation,simulationDriver:driver,dynamicActors});return runtime;}
attachRuntime();
const simulationControls=()=>{const s=simulation.inspectSimulation();return {instanceToken:s.instanceToken,expectedRevision:s.controlRevision};};
const control=(method)=>async(value,options)=>{try{const result=await simulation[method](value,options);errorElement.hidden=true;return result;}catch(error){showError(error);throw error;}};
const simInvoke=(method)=>async(options)=>{try{const result=await simulation[method](options??simulationControls());errorElement.hidden=true;return result;}catch(error){showError(error);throw error;}};
window.simulation=Object.freeze({listActorDefinitions:simulationCatalog.listActorDefinitions,describeActorDefinition:simulationCatalog.describeActorDefinition,listActivities:simulationCatalog.listActivities,describeActivity:simulationCatalog.describeActivity,listScenarios:simulationCatalog.listScenarios,describeScenario:simulationCatalog.describeScenario,
 validateScenario:(scene,scenario)=>import('./engine/simulation/navigation.js').then(m=>m.validateScenario(scene,scenario)),
 prepareScenario:scenario=>import('./engine/simulation/navigation.js').then(m=>m.prepareScenario(runtime.getScene(),scenario)),
 loadScenario:(scenario,options)=>control('loadScenario')(scenario,{...simulationControls(),...options}),
 restoreCheckpoint:(checkpoint,options)=>control('restoreCheckpoint')(checkpoint,{...simulationControls(),...options}),
 advanceTicks:(ticks,options)=>control('advanceTicks')(ticks,{...simulationControls(),...options}),
 start:simInvoke('start'),pause:simInvoke('pause'),reset:simInvoke('reset'),unload:simInvoke('unload'),
 inspectSimulation:()=>simulation.inspectSimulation(),getActor:id=>simulation.getActor(id),listJobs:()=>simulation.listJobs(),inspectNavigation:()=>simulation.inspectNavigation(),readEvents:cursor=>simulation.readEvents(cursor),exportScenario:()=>simulation.exportScenario(),exportCheckpoint:()=>simulation.exportCheckpoint(),setSpeed:value=>driver.setSpeed(value),resolveOwner:mesh=>dynamicActors.resolveOwner(mesh),
});
for(const [id,action]of [['simulation-start',()=>window.simulation.start()],['simulation-pause',()=>window.simulation.pause()],['simulation-step',()=>window.simulation.advanceTicks(1)]])document.getElementById(id)?.addEventListener('click',()=>{void action().catch(showError);},{signal:viewer.listeners.signal});
const invoke=method=>async(...args)=>{try{const result=await runtime[method](...args);errorElement.hidden=true;return result;}catch(error){showError(error);throw error;}};
/** The bridge delegates every authored operation to the currently attached runtime. */
window.world=Object.freeze({validateScene:doc=>runtime.validateScene(doc),loadScene:invoke('loadScene'),getScene:()=>runtime.getScene(),listObjects:filter=>runtime.listObjects(filter),getObject:id=>runtime.getObject(id),applyChanges:invoke('applyChanges'),exportScene:()=>runtime.exportScene(),resolveOwner:location=>runtime.resolveOwner(location),listDefinitions:()=>runtime.listDefinitions(),describeDefinition:(type,version)=>runtime.describeDefinition(type,version),listTemplates:()=>runtime.listTemplates(),describeTemplate:(id,version)=>runtime.describeTemplate(id,version),describeEnvironment:()=>runtime.describeEnvironment(),listVisualProfiles:()=>runtime.listVisualProfiles(),describeVisualProfile:(id,version)=>runtime.describeVisualProfile(id,version),inspectVisual:()=>runtime.inspectVisual(),migrateScene:input=>runtime.migrateScene(input),inspectSemantics:id=>runtime.inspectSemantics(id),resolveAnchor:reference=>runtime.resolveAnchor(reference),placeAtAnchor:request=>runtime.placeAtAnchor(request),queryRoute:request=>runtime.queryRoute(request),expandTemplate:(request,repairs)=>runtime.expandTemplate(request,repairs),applyConstruction:invoke('applyConstruction'),dispose:()=>runtime.dispose(),get revision(){return runtime.revision;}});
function resolveReviewView(view){
 if(typeof view==='string'){const saved=runtime.getScene()?.views.find(v=>v.id===view);if(!saved)fail('MISSING_REFERENCE','/view',`Saved view ${view} must exist`);return saved;}
 const doc=runtime.getScene();if(!doc)fail('MISSING_SCENE','','Load a scene first');
 const validation=runtime.validateScene({...doc,views:[view],initialViewId:view?.id});if(!validation.valid)throw new WorldError(validation.errors);
 return validation.document.views[0];
}
window.courtyard=Object.freeze({restoreReviewSettings:()=>viewer.restoreReviewSettings(),reviewFrame:async({view,weatherTime,diagnostics={}})=>{
 const selected=resolveReviewView(view);validateWeatherTime(weatherTime);viewer.setReviewSettings(diagnostics);viewer.setPaused(true);viewer.setWeatherTime(weatherTime);viewer.applyViewRecord(selected,true);
 const before=viewer.completedDraws;viewer.frame(performance.now());if(viewer.completedDraws!==before+1)fail('RENDER_FAILED','/frame','Review frame requires a completed draw');
 const gl=viewer.renderer.getContext();if(gl.isContextLost()||viewer.renderer.info.programs.some(program=>!gl.getProgramParameter(program.program,gl.LINK_STATUS)))fail('RENDER_FAILED','/frame','Visible program or WebGL context failed');
 return window.sceneDiagnostics();
},applyView:id=>viewer.applyView(id),setPaused:value=>viewer.setPaused(value),setWeatherTime:time=>viewer.setWeatherTime(time),
 loadFile:async file=>window.world.loadScene(await file.text()),restart:async document=>{runtime.dispose();attachRuntime();return window.world.loadScene(document);},shutdown:()=>{runtime.dispose();viewer.dispose();}});
window.sceneDiagnostics=()=>({...viewer.diagnostics(),initialLoadMs,world:runtime.diagnostics(),simulation:{...simulation.inspectSimulation(),state:undefined,presentation:dynamicActors.diagnostics(),driver:driver.diagnostics(),renderError:viewer.simulationRenderError??null}});
if(startup.get('tooling')==='1'){
 const session=startup.get('session');if(session)fetch(`/__scene/${encodeURIComponent(session)}`).then(response=>{if(!response.ok)throw new Error('Scene session is unavailable');return response.json();}).then(async document=>{await window.world.loadScene(document);const response=await fetch(`/__simulation/${encodeURIComponent(session)}`);if(!response.ok)throw new Error('Simulation session is unavailable');const inputs=await response.json();if(!inputs.scenario)return;if(inputs.snapshot)await window.simulation.restoreCheckpoint(inputs.snapshot,{scenario:inputs.scenario});else await window.simulation.loadScenario(inputs.scenario,{runId:inputs.runId});}).catch(showError);
}else window.world.loadScene(courtyard).then(()=>{initialLoadMs=performance.now()-initialLoadStart;}).catch(()=>{});
