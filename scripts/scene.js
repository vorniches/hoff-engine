import { WorldRuntime } from '../src/engine/runtime.js';
import { requireScene } from '../src/engine/scene/validation.js';
import { fail } from '../src/engine/scene/errors.js';
import { readJSON,atomicWrite,stageBundle,publishBundle } from './lib/files.js';
import { writeFile,rm } from 'node:fs/promises';
import path from 'node:path';
import { SimulationRuntime,prepareScenario } from '../src/engine/simulation/runtime.js';
import * as simulationCatalog from '../src/engine/simulation/registry.js';
import { checked } from '../src/engine/construction/data.js';
import { runSchema } from '../src/engine/simulation/contracts.js';
import { startSession,captureScene,bounded } from './lib/browser.js';
const [operation,...args]=process.argv.slice(2),flags={};
const allowed={catalog:['output','overwrite'],describe:['type','template','environment','visual-profile','actor','activity','scenario','version','output','overwrite'],validate:['input'],inspect:['input','id','visual'],migrate:['input','output','overwrite'],assemble:['input','request','repairs','output','overwrite'],edit:['input','request','output','overwrite'],route:['input','request'],preview:['input','port','timeout','scenario','snapshot','run-id'],capture:['input','request','output','replace','scenario','snapshot','run-id'],'validate-scenario':['input','scenario'],simulate:['input','scenario','request','output','snapshot','replace'],'inspect-simulation':['input','scenario','snapshot']};
const controller=new AbortController(),signal=controller.signal;
const interrupt=()=>controller.abort(new Error('Operation interrupted'));
process.on('SIGINT',interrupt);process.on('SIGTERM',interrupt);
const emit=(success,result=null,diagnostics=[])=>process.stdout.write(JSON.stringify({operation:operation??null,success,result,diagnostics})+'\n');
let runtime,session,simulation;const cleanupDiagnostics=[];
try{
 if(!Object.hasOwn(allowed,operation))fail('INVALID_ARGUMENT','/command','Unknown command');
 for(let i=0;i<args.length;i++){
  const flag=args[i];if(!flag.startsWith('--')||!allowed[operation].includes(flag.slice(2))||Object.hasOwn(flags,flag.slice(2)))fail('INVALID_ARGUMENT','/flags',`Unknown or repeated flag ${flag}`);
  const key=flag.slice(2);if(['overwrite','replace','visual'].includes(key)){flags[key]=true;continue;}
  if(!args[i+1]||args[i+1].startsWith('--'))fail('INVALID_ARGUMENT',`/${key}`,'Flag requires a value');flags[key]=args[++i];
 }
 const need=key=>{if(flags[key]===undefined)fail('INVALID_ARGUMENT',`/${key}`,`--${key} is required`);return flags[key];};
 const numeric=(key,fallback)=>{if(flags[key]===undefined)return fallback;if(!/^\d+$/.test(flags[key]))fail('INVALID_ARGUMENT',`/${key}`,'Expected a nonnegative integer');const n=Number(flags[key]);if(!Number.isSafeInteger(n))fail('INVALID_ARGUMENT',`/${key}`,'Integer exceeds supported range');return n;};
 const load=async()=>{runtime??=new WorldRuntime();await runtime.loadScene(await readJSON(need('input'),signal));};
 const write=async document=>atomicWrite(need('output'),JSON.stringify(document,null,2)+'\n',{overwrite:flags.overwrite,signal,diagnostics:cleanupDiagnostics});
 const simulationInputs=async()=>{if((flags.snapshot||flags['run-id'])&&!flags.scenario)fail('INVALID_ARGUMENT','/scenario','Simulation options require --scenario');return {scenario:flags.scenario?await readJSON(flags.scenario,signal):null,snapshot:flags.snapshot?await readJSON(flags.snapshot,signal):null,runId:flags['run-id']??null};};
 const credentials=()=>{const state=simulation.inspectSimulation();return {instanceToken:state.instanceToken,expectedRevision:state.controlRevision};};
 runtime=new WorldRuntime();let result;
 switch(operation){
 case 'catalog':result={source:{registry:'src/definitions/index.js',catalogVersion:1,sceneSchemaVersion:1,sceneSchemaVersions:[1,2]},definitions:runtime.listDefinitions(),templates:runtime.listTemplates(),environment:runtime.describeEnvironment(),visualProfiles:runtime.listVisualProfiles(),actors:simulationCatalog.listActorDefinitions(),activities:simulationCatalog.listActivities(),scenarios:simulationCatalog.listScenarios()};if(flags.output)await write(result);break;
 case 'describe':{
  if(['type','template','environment','visual-profile','actor','activity','scenario'].filter(k=>flags[k]!==undefined).length!==1)fail('INVALID_ARGUMENT','/describe','Choose exactly one definition selector');
  const version=numeric('version');if(version===undefined)need('version');
  if(flags.actor)result=simulationCatalog.describeActorDefinition(flags.actor,version);else if(flags.activity)result=simulationCatalog.describeActivity(flags.activity,version);else if(flags.scenario)result=simulationCatalog.describeScenario(flags.scenario,version);else if(flags['visual-profile'])result=runtime.describeVisualProfile(flags['visual-profile'],version);else if(flags.environment){if(flags.environment!=='winter-dusk-v1'||version!==1)fail('UNSUPPORTED_VERSION','/environment','Unknown environment version');result=runtime.describeEnvironment();}else result=flags.type?runtime.describeDefinition(flags.type,version):runtime.describeTemplate(flags.template,version);if(flags.output)await write(result);break;
 }
 case 'validate':result={evidence:'model-only',scene:requireScene(await readJSON(need('input'),signal)).id};break;
 case 'migrate':result={evidence:'model-only',output:await write(runtime.migrateScene(await readJSON(need('input'),signal)))};break;
 case 'inspect':await load();if(flags.visual){if(flags.id)fail('INVALID_ARGUMENT','/inspect','Choose --visual or --id');result={evidence:'model-only',...runtime.inspectVisual()};break;}result={evidence:'model-only',object:runtime.getObject(need('id')),semantics:runtime.inspectSemantics(flags.id)};if(!result.object)fail('MISSING_REFERENCE','/id','Object must exist',flags.id);break;
 case 'assemble':{
  if(flags.input)await load();const plan=runtime.expandTemplate(await readJSON(need('request'),signal),flags.repairs?await readJSON(flags.repairs,signal):[]);await runtime.applyConstruction(plan);const output=await write(runtime.getScene());result={evidence:'model-only',output,changes:plan.changes,revision:runtime.revision};break;
 }
 case 'edit':await load();await runtime.applyChanges(await readJSON(need('request'),signal));result={evidence:'model-only',output:await write(runtime.getScene()),revision:runtime.revision};break;
 case 'route':await load();result={evidence:'model-only',...runtime.queryRoute(await readJSON(need('request'),signal))};break;
 case 'validate-scenario':{const prepared=await prepareScenario(await readJSON(need('input'),signal),await readJSON(need('scenario'),signal),{signal});result={evidence:'model-only',valid:true,sceneDigest:prepared.sceneDigest,scenarioDigest:prepared.scenarioDigest,navigation:prepared.navigation};break;}
 case 'simulate':case 'inspect-simulation':{
  await load();simulation=new SimulationRuntime({world:runtime});const authored=await readJSON(need('scenario'),signal);
  const request=operation==='simulate'?checked(runSchema,await readJSON(need('request'),signal),'/request'):null;
  if(operation==='inspect-simulation'||flags.snapshot){const snapshot=await readJSON(need('snapshot'),signal);if(request&&snapshot.state?.runId!==request.runId)fail('CHECKPOINT_MISMATCH','/request/runId','Continuation must retain the checkpoint run ID');await simulation.restoreCheckpoint(snapshot,{scenario:authored,...credentials()});}
  else await simulation.loadScenario(authored,{runId:request.runId,...credentials()});
  if(operation==='inspect-simulation'){result={evidence:'model-only',...simulation.inspectSimulation(),navigation:simulation.inspectNavigation()};break;}
  const startingTick=simulation.inspectSimulation().state.tick;
  if(request.ticks)await simulation.advanceTicks(request.ticks,{...credentials(),signal});
  const checkpoint=await simulation.exportCheckpoint(),events=simulation.readEvents(),report={evidence:'model-only',requestedTicks:request.ticks,startingTick,actualTick:checkpoint.state.tick,lifecycle:simulation.inspectSimulation().lifecycle,stateDigest:checkpoint.stateDigest,counters:checkpoint.state.counters,navigation:simulation.inspectNavigation().budgets};
  const manifest={evidence:'model-only',engineVersion:checkpoint.engineVersion,sceneDigest:checkpoint.sceneDigest,scenarioDigest:checkpoint.scenarioDigest,stateDigest:checkpoint.stateDigest,runId:checkpoint.state.runId,tick:checkpoint.state.tick,controller:{node:process.version,platform:process.platform,arch:process.arch},files:['checkpoint.json','events.json','report.json','manifest.json']};
  const output=need('output');let staging=await stageBundle(output);
  try{for(const [name,value]of [['checkpoint.json',checkpoint],['events.json',events],['report.json',report],['manifest.json',manifest]]){signal.throwIfAborted();await writeFile(path.join(staging,name),JSON.stringify(value,null,2)+'\n',{signal,flag:'wx'});}await publishBundle(staging,output,{replace:flags.replace,signal,diagnostics:cleanupDiagnostics});staging=null;}finally{if(staging)await rm(staging,{recursive:true,force:true});}
  result={output:path.resolve(output),...report};break;
 }
 case 'preview':{
  const timeoutMs=numeric('timeout',15000),port=numeric('port',0);if(timeoutMs<100||timeoutMs>120000||port>65535)fail('INVALID_ARGUMENT','/preview','Port or timeout exceeds supported limits');
  session=await startSession(await readJSON(need('input'),signal),{port,timeoutMs,signal,...await simulationInputs()});emit(true,{evidence:'model-only',sessionId:session.sessionId,url:session.url});
  await new Promise(resolve=>{if(signal.aborted)resolve();else signal.addEventListener('abort',resolve,{once:true});});break;
 }
 case 'capture':result=await captureScene(await readJSON(need('input'),signal),await readJSON(need('request'),signal),need('output'),{replace:flags.replace,signal,...await simulationInputs(),onProgress:event=>process.stderr.write(JSON.stringify(event)+'\n')});break;
 }
 if(operation!=='preview')emit(true,result,[...cleanupDiagnostics,...(result?.cleanupDiagnostics??[])]);
}catch(error){emit(false,null,error.errors??[{code:signal.aborted?'CANCELLED':error.code??'TOOL_FAILED',path:'',message:error.message}]);process.exitCode=signal.aborted?130:1;}
finally{simulation?.dispose();runtime?.dispose();if(session)try{await session.close();}catch(error){emit(false,null,[{code:'CLEANUP_FAILED',path:'/session',message:error.message}]);process.exitCode=1;}process.off('SIGINT',interrupt);process.off('SIGTERM',interrupt);}
