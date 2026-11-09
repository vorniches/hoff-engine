import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3} from 'three';
import {WorldRuntime} from '../../src/engine/runtime.js';
import {RenderAdapter} from '../../src/engine/render/adapter.js';
import {createRegistry} from '../../src/definitions/index.js';
import {migrateScene} from '../../src/engine/scene/migration.js';
const original=JSON.parse(readFileSync(new URL('../../scenes/minimal.scene.json',import.meta.url)));
const winter=()=>({...migrateScene(original),visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}}});
class Tracking extends RenderAdapter{generations=[];prepare(world){const g=super.prepare(world);this.generations.push(g);return g;}}
test('P3 R05 R06 R08 R26 visual edits preserve identity, reject atomically and recover',async()=>{
 const registry=createRegistry(),adapter=new Tracking({registry}),r=new WorldRuntime({registry,adapter});
 try{
 await r.loadScene(winter());const state=r.getScene(),semantics=Object.fromEntries(r.listObjects().map(o=>[o.id,r.inspectSemantics(o.id).layout])),digests=Object.fromEntries(r.listObjects().map(o=>[o.id,r.getObject(o.id).render.localDigest]));
 const snapshot=r.inspectVisual();snapshot.effective.materials.wall.color='#ffffff';assert.notEqual(r.inspectVisual().effective.materials.wall.color,'#ffffff');
 const command={op:'replaceVisual',visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{materials:{wall:{color:'#7c8589'}},lighting:{ambientIntensity:.3},weather:{opacity:.5}}}};
 const old=adapter.generations[0];await r.applyChanges([command]);assert.equal(old.disposed,true);
 for(const o of state.objects){assert.deepEqual(r.inspectSemantics(o.id).layout,semantics[o.id]);assert.equal(r.getObject(o.id).render.localDigest,digests[o.id]);}
 const before=r.exportScene(),revision=r.revision;await assert.rejects(r.applyChanges([{...command,visual:{...command.visual,profileVersion:99}}]));assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);
 await r.applyChanges([{...command,visual:{...command.visual,overrides:{}}}]);
 const fresh=new WorldRuntime();try{await fresh.loadScene(r.exportScene());assert.deepEqual(fresh.inspectVisual().effective,r.inspectVisual().effective);}finally{fresh.dispose();}
 }finally{r.dispose();assert.ok(adapter.generations.every(g=>g.disposed));}
});
test('P3 R07 R09 all winter palette materials receive finite owner frame attributes',async()=>{
 const registry=createRegistry(),adapter=new Tracking({registry}),r=new WorldRuntime({registry,adapter});try{
 await r.loadScene(winter());const g=adapter.generations.at(-1);let consumers=0;
 g.root.traverse(node=>{if(node.material?.userData.visualUniforms){consumers++;for(const key of ['aMaterialRow0','aMaterialRow1','aMaterialRow2','aMaterialVariation'])assert.ok(Array.from(node.geometry.attributes[key].array).every(Number.isFinite));}});
 assert.ok(consumers>0);assert.equal(g.visual.profileId,'winter-courtyard');
 }finally{r.dispose();}
});
test('P3 R10 R16 R26 unsupported coverage, hardware and tiny GPU parts preserve the world',async()=>{
 const r=new WorldRuntime();try{
 await r.loadScene(winter());const before=r.exportScene(),revision=r.revision;
 const ground=r.getScene().objects.find(o=>o.type==='terrain.snow');
 await assert.rejects(r.applyChanges([{op:'update',id:ground.id,changes:{transform:{position:[0,0,0],rotation:[0,0,0],scale:2}}}]),e=>e.errors.some(x=>x.code==='UNSUPPORTED_COVERAGE'));
 const tiny={id:'tiny',type:'surface.path',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:1e-40,depth:2}};
 await assert.rejects(r.applyChanges([{op:'create',object:tiny}]));
 assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);await r.applyChanges([]);
 }finally{r.dispose();}
 const registry=createRegistry();const renderer={getPixelRatio:()=>1,getContext:()=>({MAX_VERTEX_ATTRIBS:1,MAX_TEXTURE_SIZE:2,getParameter:()=>1})};
 const unsupported=new WorldRuntime({registry,adapter:new RenderAdapter({registry,renderer})});try{await assert.rejects(unsupported.loadScene(winter()),e=>e.errors.some(x=>x.code==='UNSUPPORTED_CAPABILITY'));assert.equal(unsupported.revision,0);}finally{unsupported.dispose();}
});
test('P3 R20 new snow definitions preserve support anchors and actual geometry envelopes',async()=>{
 const d=winter();const old={id:'path-v2',type:'surface.path',typeVersion:2,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:20,depth:2}};d.objects.push(old);
 d.objects.push({id:'bank-v2',type:'terrain.snow-bank',typeVersion:2,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:2,height:.5,depth:3},seed:42});
 const registry=createRegistry(),adapter=new Tracking({registry}),r=new WorldRuntime({registry,adapter});try{
 await r.loadScene(d);const g=adapter.generations.at(-1);
 const THREE=await import('three');for(const id of [old.id,'bank-v2']){
  const e=r.inspectSemantics(id).layout.envelope,box=new THREE.Box3(new THREE.Vector3(...e.min),new THREE.Vector3(...e.max));
  const tolerance=1e-6;box.expandByScalar(tolerance);
  const group=g.root.getObjectByName(id);group.traverse(node=>{if(node.geometry){const a=node.geometry.attributes.position;for(let i=0;i<a.count;i++){const p=new THREE.Vector3().fromBufferAttribute(a,i).applyMatrix4(node.matrix);assert.ok(box.containsPoint(p),`${id}: ${p.toArray()}`);}}});
 }
 const support=r.inspectSemantics(old.id).layout;assert.equal(support.top,.035);assert.equal(support.anchors.find(a=>a.id==='start').frame.position[1],.035);
 }finally{r.dispose();}
});
test('P3 R26 aggregate instance and vertex pressure reject with bounded allocation and corrected retry',async()=>{
 const r=new WorldRuntime();try{
 await r.loadScene(winter());const before=r.exportScene(),revision=r.revision;
 const house=r.getScene().objects.find(o=>o.type==='residential.apartment-block');
 const huge={...house,id:'over-budget-building',parentId:null,params:{width:200,depth:50,floors:40}};
 await assert.rejects(r.applyChanges([{op:'create',object:huge}]),e=>e.errors.some(x=>x.code==='RESOURCE_LIMIT'));
 const ground=r.getScene().objects.find(o=>o.type==='terrain.snow');const many=Array.from({length:10},(_,i)=>({op:'create',object:{...ground,id:`over-budget-ground-${i}`}}));
 await assert.rejects(r.applyChanges(many),e=>e.errors.some(x=>x.code==='RESOURCE_LIMIT'));
 assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);await r.applyChanges([]);
 }finally{r.dispose();}
});
test('P3 R06 ordered queued visual replacements use the latest committed revision',async()=>{
 const r=new WorldRuntime();try{await r.loadScene(winter());const v={profileId:'winter-courtyard',profileVersion:1,overrides:{}};
 const first=r.applyChanges([{op:'replaceVisual',visual:{...v,overrides:{rendering:{exposure:1.1}}}}]),second=r.applyChanges([{op:'replaceVisual',visual:{...v,overrides:{weather:{opacity:.4}}}}]);await Promise.all([first,second]);assert.equal(r.revision,3);assert.equal(r.inspectVisual().effective.weather.opacity,.4);assert.equal(r.inspectVisual().effective.rendering.exposure,.91);
 }finally{r.dispose();}
});
test('P3 R08 standalone structural digests survive owner movement and object reorder',async()=>{
 const registry=createRegistry(),adapter=new Tracking({registry}),r=new WorldRuntime({registry,adapter});try{
 await r.loadScene(winter());const before=Object.fromEntries(r.listObjects().map(o=>[o.id,r.getObject(o.id).render.localDigest]));
 const d=r.getScene();d.objects.reverse();await r.loadScene(d);for(const [id,hash] of Object.entries(before))assert.equal(r.getObject(id).render.localDigest,hash);
 const room=r.getScene().objects.find(o=>o.type==='interior.window-room');await r.applyChanges([{op:'update',id:room.id,changes:{transform:{position:[2,15,2],rotation:[.1,.4,.05],scale:1.2}}}]);
 for(const [id,hash] of Object.entries(before))assert.equal(r.getObject(id).render.localDigest,hash,id);
 }finally{r.dispose();}
});
test('P3 R13 snow caps contact actual bench and shelter support geometry and path shoulders face upward',async()=>{
 const d=winter();const bench=d.objects.find(o=>o.type==='prop.bench');bench.typeVersion=2;
 d.objects.push({id:'contact-shelter',type:'structure.shelter',typeVersion:2,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:11}});
 d.objects.push({id:'contact-path',type:'surface.path',typeVersion:2,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:20,depth:2}});
 const registry=createRegistry(),adapter=new Tracking({registry}),r=new WorldRuntime({registry,adapter});try{
 await r.loadScene(d);const g=adapter.generations.at(-1),center=p=>p.localMatrix.elements[13],halfHeight=p=>new Vector3().setFromMatrixScale(p.localMatrix).y/2;
 const benchParts=g.batch.parts.filter(p=>p.ownerId===bench.id),seat=benchParts.find(p=>p.mat.name==='wood'&&Math.abs(center(p)-.6)<1e-9),cap=benchParts.find(p=>p.mat.name==='snow'&&center(p)<1);
 assert.ok(Math.abs(center(seat)+halfHeight(seat)-(center(cap)-halfHeight(cap)))<1e-12);
 const shelterParts=g.batch.parts.filter(p=>p.ownerId==='contact-shelter'),roof=shelterParts.find(p=>p.mat.name==='ledge');for(const snow of shelterParts.filter(p=>p.mat.name==='snow'))assert.ok(Math.abs(center(roof)+halfHeight(roof)-(center(snow)-halfHeight(snow)))<1e-12);
 g.root.getObjectByName('contact-path').traverse(node=>{if(node.geometry){const n=node.geometry.attributes.normal;for(let i=0;i<n.count;i++)assert.ok(n.getY(i)>=0,'Snow shoulder normal must face upward');}});
 }finally{r.dispose();}
});
test('P3 R17 hardware minimum and maximum sprite limits reject before publication',async()=>{
 for(const pointRange of [[2,511],[1,8]]){
  const registry=createRegistry(),gl={MAX_VERTEX_ATTRIBS:1,MAX_TEXTURE_SIZE:2,ALIASED_POINT_SIZE_RANGE:3,getParameter(key){return key===1?16:key===2?16384:pointRange;}};
  const renderer={getPixelRatio:()=>1,getContext:()=>gl},r=new WorldRuntime({registry,adapter:new RenderAdapter({registry,renderer})});
  try{await assert.rejects(r.loadScene(winter()),e=>e.errors.some(x=>x.code==='UNSUPPORTED_CAPABILITY'&&x.path==='/visual/weather/size'));assert.equal(r.revision,0);assert.equal(r.getScene(),null);}finally{r.dispose();}
 }
});
test('P3 R05 R06 generators receive immutable effective visual state',async()=>{
 const registry=createRegistry();registry.register({type:'test.mutate-visual',typeVersion:1,schema:{type:'object',additionalProperties:false},normalize:p=>p,generate:(_,{visual})=>{visual.weather.opacity=0;}});
 const r=new WorldRuntime({registry});try{
 await r.loadScene(winter());const before=r.exportScene(),revision=r.revision;
 await assert.rejects(r.applyChanges([{op:'create',object:{id:'mutator',type:'test.mutate-visual',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{}}}]),e=>e.errors.some(x=>x.code==='BUILD_FAILED'));
 assert.equal(r.exportScene(),before);assert.equal(r.revision,revision);await r.applyChanges([]);assert.equal(r.inspectVisual().effective.weather.opacity,.72);
 }finally{r.dispose();}
});
