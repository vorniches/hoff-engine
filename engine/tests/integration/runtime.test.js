import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { WorldRuntime } from '../../src/engine/runtime.js';
import { RenderAdapter } from '../../src/engine/render/adapter.js';
import { createRegistry } from '../../src/definitions/index.js';
import { Resources } from '../../src/engine/render/ownership.js';
const fixture=JSON.parse(readFileSync(new URL('../../scenes/minimal.scene.json',import.meta.url)));
const full=JSON.parse(readFileSync(new URL('../../scenes/winter-courtyard.scene.json',import.meta.url)));
const scene=()=>structuredClone(fixture);
const update=(id,changes)=>({op:'update',id,changes});
const err=code=>error=>error.errors?.some(e=>e.code===code);
class TrackingAdapter extends RenderAdapter {
 generations=[];
 prepare(world){const g=super.prepare(world);this.generations.push(g);return g;}
}
const setup=async()=>{const registry=createRegistry(),adapter=new TrackingAdapter({registry}),runtime=new WorldRuntime({registry,adapter});await runtime.loadScene(scene());return {runtime,adapter,registry};};
test('R08 R09 R10 R24 public acceptance exercise and final-state reference repair',async()=>{
 const {runtime:r}=await setup();try{
 const original=r.getScene();const unrelated=r.getObject('car-001');const house=r.getObject('north-right');
 await r.applyChanges([update(house.id,{transform:{position:[31,2,-28],rotation:[0,.5,0],scale:1},params:{...house.params,floors:8}}),{op:'remove',id:'bench-001'}]);
 assert.equal(r.getObject(house.id).params.floors,8);assert.equal(r.getObject('bench-001'),null);assert.equal(r.getObject('car-001').render.localDigest,unrelated.render.localDigest);
 const fresh=new WorldRuntime();await fresh.loadScene(r.exportScene());assert.deepEqual(fresh.getScene(),r.getScene());fresh.dispose();
 await r.applyChanges([{op:'remove',id:'south-left',cascade:true},update('snowfall',{params:{exclusions:[]}}),{op:'replaceViews',views:[{id:'only',position:[1,2,3],target:[0,0,0],fov:53}],initialViewId:'only'}]);
 assert.equal(r.getObject('window-room'),null);assert.deepEqual(r.getObject('snowfall').params.exclusions,[]);
 const before=r.exportScene(),revision=r.revision;await assert.rejects(r.applyChanges([update('north-right',{params:{floors:-1,width:62,depth:12}})]),err('INVALID_PARAMS'));assert.equal(r.revision,revision);assert.equal(r.exportScene(),before);assert.notDeepEqual(r.getScene(),original);
 }finally{r.dispose();}
});
test('R12 deterministic local parts across reorder, unrelated edit/removal, parents and reload',async()=>{
 const {runtime:r}=await setup();try{
 const ids=r.listObjects().map(o=>o.id),before=new Map(ids.map(id=>[id,r.getObject(id).render.localDigest]));
 const reversed=r.getScene();reversed.objects.reverse();await r.loadScene(reversed);for(const id of ids)assert.equal(r.getObject(id).render.localDigest,before.get(id),id);
 await r.applyChanges([update('south-left',{transform:{position:[4,1,9],rotation:[.2,.3,.4],scale:2}}),{op:'remove',id:'bench-001'}]);
 for(const id of ids.filter(id=>id!=='bench-001'))assert.equal(r.getObject(id).render.localDigest,before.get(id),id);
 await r.loadScene(r.exportScene());for(const id of ids.filter(id=>id!=='bench-001'))assert.equal(r.getObject(id).render.localDigest,before.get(id),id);
 }finally{r.dispose();}
});
test('R13 R14 ownership maps, nested rotated parts and generation-stale locations',async()=>{
 const {runtime:r,adapter}=await setup();try{
 const part=r.getObject('north-right').render.parts[0];assert.equal(r.resolveOwner(part),'north-right');
 await r.applyChanges([update('north-right',{parentId:'south-left',transform:{position:[3,1,2],rotation:[.2,.4,.1],scale:2}})]);
 const object=r.getObject('north-right');assert.equal(r.resolveOwner(part),null);
 for(const p of object.render.parts){
  const expected=new THREE.Matrix4().fromArray(object.worldTransform.matrix).multiply(new THREE.Matrix4().fromArray(p.localMatrix));assert.deepEqual(p.worldMatrix,expected.toArray());assert.equal(r.resolveOwner(p),object.id);
  const mesh=adapter.generations.at(-1).root.children.find(n=>n.userData.meshId===p.meshId);const actual=new THREE.Matrix4();mesh.getMatrixAt(p.instanceIndex,actual);for(let i=0;i<16;i++)assert(Math.abs(actual.elements[i]-expected.elements[i])<1e-4);
 }
 }finally{r.dispose();}
});
test('R15 standalone lamp, terrain, room, vehicle and weather follow owners and disappear',async()=>{
 const {runtime:r,adapter}=await setup();try{
 for(const id of ['lamp-001','ground','window-room','car-001','snowfall']){
  const object=r.getObject(id);assert(object.render.parts.length,id);
  if(id==='lamp-001')assert(object.render.parts.some(p=>p.kind==='PointLight'));
  await r.applyChanges([update(id,{transform:{position:[2,3,4],rotation:[.1,.4,.2],scale:2}})]);
  const moved=r.getObject(id);for(const p of moved.render.parts)assert.deepEqual(p.worldMatrix,new THREE.Matrix4().fromArray(moved.worldTransform.matrix).multiply(new THREE.Matrix4().fromArray(p.localMatrix)).toArray());
 }
 await r.applyChanges([{op:'remove',id:'lamp-001'}]);assert.equal(r.getObject('lamp-001'),null);assert.equal(adapter.generations.at(-1).root.getObjectByName('lamp-001'),undefined);
 }finally{r.dispose();}
});
test('R16 generator failure preserves authored state, revision, ownership and visible root',async()=>{
 const {runtime:r,adapter,registry}=await setup();try{
 const before=r.exportScene(),revision=r.revision,active=adapter.generations.at(-1);
 registry.register({type:'test.failure',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,generate:(_p,{own,scene})=>{const material=own(new THREE.MeshBasicMaterial());scene.add(new THREE.Mesh(own(new THREE.BoxGeometry()),material));throw new Error('Injected construction failure');}});
 await assert.rejects(r.applyChanges([{op:'create',object:{...scene().objects[0],id:'broken',type:'test.failure',params:{}}}]),err('BUILD_FAILED'));
 assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);assert.equal(active.disposed,false);assert.equal(r.getObject('north-right').render.generationId,active.id);
 await r.applyChanges([]);assert.equal(r.revision,revision+1);
 }finally{r.dispose();}
});
test('R18 staged preparation publishes model and render together at one frame boundary',async()=>{
 const registry=createRegistry(),adapter=new RenderAdapter({registry});let boundary;let root=null;
 const viewer={publish:request=>new Promise(resolve=>{boundary=()=>{request.commit();root=request.generation;resolve();};}),detach:()=>{root=null;}};
 const r=new WorldRuntime({registry,adapter,viewer});const loading=r.loadScene(scene());await new Promise(setImmediate);assert.equal(r.revision,0);assert.equal(root,null);boundary();await loading;
 const old=root,revision=r.revision;
 for(const resource of old.resources.items)if(resource.addEventListener)resource.addEventListener('dispose',()=>assert.equal(root.id,r.getObject('north-right').render.generationId));
 const editing=r.applyChanges([update('north-right',{name:'Edited'})]);await new Promise(setImmediate);assert.equal(r.revision,revision);assert.equal(root,old);assert.equal(old.disposed,false);boundary();await editing;assert.equal(r.revision,revision+1);assert.equal(old.disposed,true);assert.equal(r.getObject('north-right').render.generationId,root.id);r.dispose();
});
test('R19 allocations dispose exactly once on replacement, generator failure and disposal',async()=>{
 const registry=createRegistry();const counts=new Map();
 registry.register({type:'test.tracked',typeVersion:1,schema:{type:'object',additionalProperties:false,properties:{fail:{type:'boolean'}}},normalize:p=>p,generate:(p,{own,scene})=>{
  const geo=own(new THREE.BoxGeometry()),mat=own(new THREE.MeshBasicMaterial());for(const resource of [geo,mat]){counts.set(resource,0);resource.addEventListener('dispose',()=>counts.set(resource,counts.get(resource)+1));}scene.add(new THREE.Mesh(geo,mat));if(p.fail)throw new Error('fail');
 }});
 const r=new WorldRuntime({registry});const doc=scene();doc.objects.push({...doc.objects[0],id:'tracked',type:'test.tracked',params:{fail:false}});await r.loadScene(doc);await r.applyChanges([]);
 await assert.rejects(r.applyChanges([update('tracked',{params:{fail:true}})]));r.dispose();r.dispose();for(const n of counts.values())assert.equal(n,1);
 const resources=new Resources();let attempted=false;resources.own({dispose(){throw new Error('cleanup');}});resources.own({dispose(){attempted=true;}});assert.equal(resources.dispose()[0].code,'CLEANUP_FAILED');assert(attempted);resources.dispose();
});
test('R20 serialized latest-revision commands, failure recovery, disposal during preparation',async()=>{
 const {runtime:r}=await setup();const first=r.applyChanges([update('north-right',{name:'first'})]);const invalid=r.applyChanges([update('north-right',{params:{width:0}})]);const last=r.applyChanges([update('north-right',{tags:['last']})]);await first;await assert.rejects(invalid);await last;assert.equal(r.getObject('north-right').name,'first');assert.deepEqual(r.getObject('north-right').tags,['last']);assert.equal(r.revision,3);r.dispose();await assert.rejects(r.applyChanges([]),err('DISPOSED_RUNTIME'));
 let release,disposed=0;const waiting=new WorldRuntime({adapter:{prepare:()=>new Promise(resolve=>release=()=>resolve({dispose(){disposed++;return [];}}))}});const pending=waiting.loadScene(scene()),queued=waiting.applyChanges([]);await new Promise(setImmediate);waiting.dispose();await assert.rejects(pending,err('DISPOSED_RUNTIME'));await assert.rejects(queued,err('DISPOSED_RUNTIME'));release();await new Promise(setImmediate);assert.equal(disposed,1);assert.equal(waiting.revision,0);
});
test('R20 bounded asynchronous preparation and late-result cleanup',async()=>{
 let release,disposed=0;const r=new WorldRuntime({preparationTimeoutMs:10,adapter:{prepare:()=>new Promise(resolve=>release=()=>resolve({dispose(){disposed++;return [];}}))}});
 await assert.rejects(r.loadScene(scene()),err('BUILD_FAILED'));release();await new Promise(setImmediate);assert.equal(disposed,1);assert.equal(r.revision,0);r.dispose();
});
test('R22 complete authored inventory and every generated part has an owner',async()=>{
 const registry=createRegistry(),adapter=new RenderAdapter({registry}),r=new WorldRuntime({registry,adapter});let generation;const prepare=adapter.prepare.bind(adapter);adapter.prepare=w=>(generation=prepare(w));
 try{await r.loadScene(full);assert.equal(r.listObjects().length,186);assert.equal(generation.batch.count,42641);assert.equal(new Set(r.listObjects().map(o=>o.type)).size,14);
 for(const object of r.listObjects())assert(r.getObject(object.id).render.parts.length,object.id);
 const owners=new Set(r.listObjects().map(o=>o.id));for(const p of generation.batch.parts)assert(owners.has(p.ownerId));
 }finally{r.dispose();}
});
test('R23 reference-derived room exclusion tracks movement, rotation, scale and reparenting',async()=>{
 const {runtime:r,adapter}=await setup();try{
 await r.applyChanges([update('window-room',{parentId:'north-right',transform:{position:[1,2,3],rotation:[.2,.5,.1],scale:2}})]);
 const gen=adapter.generations.at(-1),inverse=gen.weather[0].uniforms.uRoom0.value,world=new THREE.Matrix4().fromArray(r.getObject('window-room').worldTransform.matrix);const product=inverse.clone().multiply(world);for(let i=0;i<16;i++)assert(Math.abs(product.elements[i]-new THREE.Matrix4().elements[i])<1e-10);
 await r.applyChanges([update('snowfall',{params:{exclusions:[]}})]);const snow=adapter.generations.at(-1).root.getObjectByName('snowfall').children[0];assert(!snow.material.vertexShader.includes('uniform mat4 uRoom'));assert(snow.material.vertexShader.includes('bool inRoom = false;'));
 }finally{r.dispose();}
});
test('R27 invalid initial load recovers through the same public runtime',async()=>{const r=new WorldRuntime();await assert.rejects(r.loadScene({schemaVersion:3}),err('UNSUPPORTED_VERSION'));assert.equal(r.revision,0);await r.loadScene(scene());assert.equal(r.revision,1);r.dispose();});
test('R19 all real generation resources and light shadows release exactly once',async()=>{
 const {runtime:r,adapter}=await setup();const generation=adapter.generations.at(-1),counts=new Map();
 const watch=resource=>{if(!resource?.dispose||counts.has(resource))return;counts.set(resource,0);const original=resource.dispose.bind(resource);resource.dispose=()=>{counts.set(resource,counts.get(resource)+1);return original();};};
 for(const resource of generation.resources.items){watch(resource);if(resource.shadow)watch(resource.shadow);}
 await r.applyChanges([]);for(const n of counts.values())assert.equal(n,1);r.dispose();for(const n of counts.values())assert.equal(n,1);
});
test('R20 publication timeout cancels the viewer and preserves committed state',async()=>{
 const registry=createRegistry(),adapter=new RenderAdapter({registry});let abortObserved=false;
 const viewer={publish:({signal})=>new Promise((_,reject)=>signal.addEventListener('abort',()=>{abortObserved=true;reject(new Error('cancelled'));},{once:true})),detach(){}};
 const r=new WorldRuntime({registry,adapter,viewer,preparationTimeoutMs:10});await assert.rejects(r.loadScene(scene()),err('BUILD_FAILED'));assert(abortObserved);assert.equal(r.revision,0);assert.equal(r.getScene(),null);r.dispose();
});
test('F1 F3 R16 R20 R26 invalid construction and environment edits preserve state and recover',async()=>{
 const {runtime:r,adapter}=await setup();try{
 const before=r.exportScene(),revision=r.revision,active=adapter.generations.at(-1),prepared=adapter.generations.length;
 const invalidShelter={...scene().objects[0],id:'oversized-shelter',type:'structure.shelter',params:{width:1e20}};
 assert.equal(r.validateScene({...r.getScene(),objects:[...r.getScene().objects,invalidShelter]}).valid,false);
 await assert.rejects(r.applyChanges([{op:'create',object:invalidShelter}]),err('INVALID_PARAMS'));
 for(const key of ['exposure','hemisphereIntensity','ambientIntensity','directionalIntensity','fogDensity'])await assert.rejects(r.applyChanges([{op:'replaceEnvironment',environment:{profile:'winter-dusk-v1',overrides:{[key]:1e100}}}]),err('INVALID_PARAMS'));
 assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);assert.equal(adapter.generations.length,prepared);assert.equal(active.disposed,false);
 await r.applyChanges([{op:'create',object:{...invalidShelter,params:{width:200}}}]);assert.equal(r.revision,revision+1);assert.equal(r.getObject('oversized-shelter').params.width,200);
 }finally{r.dispose();}
});
