import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {WorldRuntime} from '../../src/engine/runtime.js';import {createRegistry} from '../../src/definitions/index.js';import {checked} from '../../src/engine/construction/data.js';import {requireScene,resolveMatrices} from '../../src/engine/scene/validation.js';import {deriveSemantics} from '../../src/engine/construction/anchors.js';import {localMatrix} from '../../src/engine/world/transforms.js';import {Matrix4,Vector3} from 'three';
const request=(templateId='compact-courtyard',config={})=>({templateId,templateVersion:1,namespace:'test',seed:123,config});
const runtime=()=>new WorldRuntime();const error=code=>e=>e.errors?.some(d=>d.code===code);
test('P2-R01 P2-R03 catalog schemas, defaults, examples and snapshots match registered contracts',()=>{
 const registry=createRegistry(),r=new WorldRuntime({registry});try{assert.equal(r.adapter,null);for(const summary of r.listDefinitions()){
 const d=r.describeDefinition(summary.type,summary.typeVersion),definition=registry.get(summary.type,summary.typeVersion);assert.deepEqual(d.parameterSchema,definition.schema);assert.deepEqual(d.defaults,definition.defaults);assert(d.description&&d.coordinates&&d.examples.length);for(const p of d.examples)checked(d.parameterSchema,p);d.parameterSchema.additionalProperties=true;assert.equal(r.describeDefinition(summary.type,summary.typeVersion).parameterSchema.additionalProperties,false);
 }const t=r.describeTemplate('compact-courtyard',1);t.defaults.floors=0;assert.equal(r.describeTemplate('compact-courtyard',1).defaults.floors,5);assert.equal(r.diagnostics().generationId,null);assert.equal(r.getScene(),null);}finally{r.dispose();}
});
test('P2-R02 exact definition and template versions coexist without substitution',()=>{
 const registry=createRegistry();const old=registry.get('prop.bench',1);registry.register({...old,typeVersion:3,defaults:{marker:true}});assert.equal(registry.get('prop.bench').typeVersion,1);assert.equal(registry.get('prop.bench',3).typeVersion,3);assert.equal(registry.get('prop.bench',4),undefined);
 const r=new WorldRuntime({registry});assert.throws(()=>r.describeDefinition('prop.bench',4),error('UNSUPPORTED_VERSION'));assert.throws(()=>r.expandTemplate({...request(),templateVersion:2}),error('UNSUPPORTED_VERSION'));r.dispose();
});
test('P2-R04 P2-R05 required semantic coverage is concrete for every existing family',()=>{
 const r=runtime();try{const plan=r.expandTemplate(request());const doc=plan.candidate,registry=createRegistry(),derived=deriveSemantics(doc,registry,resolveMatrices(doc));
 const house=derived.semantics.get('test:north');assert.equal(house.layout.floors.length,5);assert.equal(house.layout.entrances.length,2);assert(house.anchors.some(a=>a.kind==='entrance-landing'));assert(house.anchors.some(a=>a.kind==='attachment'));
 for(const d of registry.values()){const params=d.authoring.examples[0];const layout=d.layout(params);assert(layout.envelope&&layout.anchors.length,d.type);assert(layout.envelope.min.every(Number.isFinite));}
 }finally{r.dispose();}
});
test('P2-R10 P2-R28 template limits reject invalid combinations and excessive counts before expansion',()=>{
 const r=runtime();try{
 for(const config of [{floors:1e20},{buildingWidth:81},{courtWidth:16},{lamps:9},{trees:1e20}])assert.throws(()=>r.expandTemplate(request('compact-courtyard',config)));
 for(const id of ['compact-courtyard','linear-courtyard']){
  const p=r.expandTemplate(request(id,{buildingWidth:80,buildingDepth:20,floors:12,courtWidth:160,courtDepth:160,clearance:20,benches:8,trees:8,lamps:8}));assert(p.candidate.objects.length<=128);const net=p.candidate.objects.find(o=>o.type==='network.connections');assert(net.params.nodes.length<=512&&net.params.links.length<=1024);
  const houses=p.candidate.objects.filter(o=>o.type==='residential.apartment-block');const matrices=resolveMatrices(p.candidate),derived=deriveSemantics(p.candidate,createRegistry(),matrices);
  const bounds=houses.map(o=>{const e=derived.layouts.get(o.id).envelope,points=[];for(const x of [e.min[0],e.max[0]])for(const z of [e.min[2],e.max[2]])points.push(new Vector3(x,0,z).applyMatrix4(matrices.get(o.id)));return {min:[Math.min(...points.map(p=>p.x)),Math.min(...points.map(p=>p.z))],max:[Math.max(...points.map(p=>p.x)),Math.max(...points.map(p=>p.z))]};});
  for(let i=0;i<bounds.length;i++)for(let j=i+1;j<bounds.length;j++)assert(Math.max(bounds[j].min[0]-bounds[i].max[0],bounds[i].min[0]-bounds[j].max[0],bounds[j].min[1]-bounds[i].max[1],bounds[i].min[1]-bounds[j].max[1])>=20-1e-8);
 }
 assert.throws(()=>r.expandTemplate({...request(),namespace:'test; process.exit()'}));
 }finally{r.dispose();}
});
test('P2-R13 P2-R14 invalid surface geometry, orientation, anchors, kinds and graph budgets reject',()=>{
 const r=runtime();try{const p=r.expandTemplate(request());const mutate=fn=>{const doc=structuredClone(p.candidate);fn(doc,doc.objects.find(o=>o.type==='network.connections'));assert.throws(()=>requireScene(doc));};
 mutate((d,n)=>n.params.nodes[0].anchor.anchorId='missing');mutate((d,n)=>n.params.nodes[0].anchor={objectId:'test:north',anchorId:'floor-0'});mutate((d,n)=>n.params.links[0].surfaceId='test:north');mutate((d,n)=>{const id=n.params.links[0].surfaceId;d.objects.find(o=>o.id===id).transform.rotation[0]=.1;});mutate((d,n)=>{const id=n.params.links[0].surfaceId;d.objects.find(o=>o.id===id).transform.position[0]+=3;});mutate((d,n)=>n.params.tolerance=1);mutate((d,n)=>n.params.nodes=Array(513).fill(n.params.nodes[0]));mutate((d,n)=>n.params.links=Array(1025).fill(n.params.links[0]));
 }finally{r.dispose();}
});
test('P2-R13 supporting surface containment and aggregate distances are verified before allocation',()=>{
 const r=runtime();try{const doc=r.expandTemplate(request()).candidate,network=doc.objects.find(o=>o.type==='network.connections');const other=doc.objects.find(o=>o.type==='surface.path'&&o.id!==network.params.links[0].surfaceId);const bad=structuredClone(doc);bad.objects.find(o=>o.id===network.id).params.links[0].surfaceId=other.id;assert.throws(()=>requireScene(bad),error('INVALID_CONNECTION'));
 const huge=structuredClone(doc),path=huge.objects.find(o=>o.type==='surface.path');path.params.width=1e38;path.transform={position:[0,0,0],rotation:[0,0,0],scale:1};const n=huge.objects.find(o=>o.id===network.id);n.params={tolerance:.01,nodes:[{id:'a',anchor:{objectId:path.id,anchorId:'start'}},{id:'b',anchor:{objectId:path.id,anchorId:'end'}}],links:Array.from({length:4},(_,i)=>({id:`link-${i}`,from:'a',to:'b',kind:'surface',surfaceId:path.id}))};assert.throws(()=>requireScene(huge),e=>e.errors?.some(d=>d.message.includes('Aggregate route distance')));
 }finally{r.dispose();}
});
test('P2-R10 exact envelope boundary is supported and a smaller clearance combination rejects',()=>{
 const r=runtime();try{for(const id of ['compact-courtyard','linear-courtyard']){const config={buildingWidth:20,buildingDepth:4,floors:1,clearance:2,courtWidth:27.6,courtDepth:27.6,benches:0,lamps:0,trees:0};assert(r.expandTemplate(request(id,config)).candidate.objects.length);assert.throws(()=>r.expandTemplate(request(id,{...config,courtWidth:27.6-1e-9})),error('INVALID_LAYOUT'));}}finally{r.dispose();}
});
test('P2-R03 P2-R28 derived semantic envelopes reject non-finite construction data',()=>{
 const r=runtime();try{const doc=r.expandTemplate(request()).candidate;doc.objects.push({id:'oversized-tree',type:'vegetation.winter-tree',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{height:1e308,birch:false}});const result=r.validateScene(doc);assert.equal(result.valid,false);assert(result.errors.some(d=>d.objectId==='oversized-tree'&&d.code==='INVALID_PARAMS'));}finally{r.dispose();}
});
test('P2-R01 P2-R03 validation snapshots cannot mutate declared defaults through array aliases',()=>{
 const r=runtime();try{const doc=r.expandTemplate(request()).candidate;doc.objects.find(o=>o.type==='weather.snowfall').params={};const first=r.validateScene(doc);assert.equal(first.valid,true);first.document.objects.find(o=>o.type==='weather.snowfall').params.exclusions.push('caller-mutation');assert.deepEqual(r.describeDefinition('weather.snowfall',1).defaults.exclusions,[]);assert.deepEqual(r.validateScene(doc).document.objects.find(o=>o.type==='weather.snowfall').params.exclusions,[]);}finally{r.dispose();}
});
