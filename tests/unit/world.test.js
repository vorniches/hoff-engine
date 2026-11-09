import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateScene,requireScene,resolveMatrices } from '../../src/engine/scene/validation.js';
import { applyCommands } from '../../src/engine/world/commands.js';
import { World } from '../../src/engine/world/world.js';
import { createRandom,deriveSeed } from '../../src/engine/random.js';
import { serializeScene } from '../../src/engine/scene/serialization.js';
const fixture=JSON.parse(readFileSync(new URL('../../scenes/minimal.scene.json',import.meta.url)));
const scene=()=>structuredClone(fixture);
const check=(mutate,code)=>{const doc=scene();mutate(doc);const r=validateScene(doc);assert.equal(r.valid,false);assert(r.errors.some(e=>e.code===code),JSON.stringify(r.errors));assert(r.errors.every(e=>typeof e.path==='string'&&e.message));};
test('R01 strict schema, definition, profile and version contracts',()=>{
 assert.equal(validateScene(scene()).valid,true);
 for(const mutate of [d=>d.extra=true,d=>d.objects[0].extra=true,d=>d.objects[0].transform.extra=true,d=>d.views[0].extra=true,d=>d.environment.extra=true])check(mutate,'INVALID_SCHEMA');
 check(d=>d.schemaVersion=3,'UNSUPPORTED_VERSION');check(d=>d.objects[0].typeVersion=2,'UNSUPPORTED_VERSION');check(d=>d.objects[0].type='toString','UNKNOWN_TYPE');check(d=>d.environment.profile='winter-dusk-v2','UNSUPPORTED_VERSION');check(d=>d.environment.overrides.extra=true,'INVALID_PARAMS');
});
test('R02 finite JSON, geometry requirements and camera validation',()=>{
 for(const value of [NaN,Infinity,-Infinity,undefined,()=>1,1n])check(d=>d.objects[0].params.width=value,'INVALID_SCHEMA');
 check(d=>d.objects[0].params.width=0,'INVALID_PARAMS');check(d=>d.objects[0].params.floors=1.5,'INVALID_PARAMS');check(d=>d.objects[0].params.width='62','INVALID_PARAMS');
 check(d=>d.objects[0].transform.position=[0,0],'INVALID_SCHEMA');check(d=>d.objects[0].transform.scale=0,'INVALID_SCHEMA');
 check(d=>d.views[0].target=d.views[0].position,'INVALID_PARAMS');check(d=>d.views[0].near=600,'INVALID_PARAMS');check(d=>d.views[0].fov=180,'INVALID_SCHEMA');
 check(d=>d.views[0].fov=Number.MIN_VALUE,'INVALID_PARAMS');check(d=>{d.views[0].near=1e200;d.views[0].far=1e201;},'INVALID_PARAMS');check(d=>d.objects[0].transform.scale=1e-40,'INVALID_PARAMS');
 const cyclic=scene();cyclic.self=cyclic;assert.equal(validateScene(cyclic).valid,false);
 const accessor=scene();Object.defineProperty(accessor,'bad',{get(){throw new Error('Getter must never execute');}});assert.equal(validateScene(accessor).valid,false);
});
test('R03 unique identity-safe IDs and detached snapshots',()=>{
 check(d=>d.objects.push(d.objects[0]),'DUPLICATE_ID');check(d=>d.views.push(d.views[0]),'DUPLICATE_ID');
 const doc=scene();doc.objects[0].id='__proto__';const world=new World(requireScene(doc),1);const o=world.getObject('__proto__');assert(o);o.params.width=0;world.getScene().objects.length=0;assert.equal(world.getObject('__proto__').params.width,62);
});
test('R04 nested translation, rotation, scale and invalid hierarchy',()=>{
 const doc=scene();const parent=doc.objects[0],child=doc.objects[1];parent.transform={position:[10,2,0],rotation:[0,Math.PI/2,0],scale:2};child.parentId=parent.id;child.transform={position:[0,1,3],rotation:[.1,.2,.3],scale:3};
 const m=resolveMatrices(requireScene(doc)).get(child.id);assert(Math.abs(m.elements[12]-16)<1e-10);assert.equal(m.elements[13],4);assert(Math.abs(m.elements[14])<1e-10);
 check(d=>d.objects[0].parentId='missing','MISSING_REFERENCE');check(d=>d.objects[0].parentId=d.objects[0].id,'CYCLIC_HIERARCHY');check(d=>{d.objects[0].parentId=d.objects[1].id;d.objects[1].parentId=d.objects[0].id;},'CYCLIC_HIERARCHY');
});
test('R05 typed weather references and saved views',()=>{
 check(d=>d.objects.find(o=>o.type==='weather.snowfall').params.exclusions=['north-right'],'MISSING_REFERENCE');
 check(d=>d.objects.find(o=>o.type==='weather.snowfall').params.exclusions=['window-room','window-room'],'INVALID_PARAMS');
 check(d=>d.initialViewId='missing','MISSING_REFERENCE');check(d=>d.views[0].relativeTo='missing','MISSING_REFERENCE');
});
test('R06 full field replacement, create and immutable definition identity',()=>{
 const doc=requireScene(scene()),id='north-right';
 const changed=applyCommands(doc,[{op:'update',id,changes:{params:{width:50}}}]);assert.deepEqual(changed.objects[0].params,{width:50});assert.equal(requireScene(changed).objects[0].params.floors,7);
 for(const key of ['id','type','typeVersion','extra'])assert.throws(()=>applyCommands(doc,[{op:'update',id,changes:{[key]:'x'}}]));
 assert.equal(applyCommands(doc,[{op:'create',object:{...doc.objects[0],id:'new'}}]).objects.length,doc.objects.length+1);
 assert.throws(()=>applyCommands(doc,[{op:'update',id,changes:[]} ]));assert.throws(()=>applyCommands(doc,[{op:'toString'}]));
});
test('R07 explicit cascade, surviving references, and supplied local reparent pose',()=>{
 const doc=requireScene(scene());assert.throws(()=>applyCommands(doc,[{op:'remove',id:'south-left'}]),/window-room/);
 const removed=applyCommands(doc,[{op:'remove',id:'south-left',cascade:true}]);assert.equal(validateScene(removed).valid,false);
 const moved=applyCommands(doc,[{op:'update',id:'window-room',changes:{parentId:'north-right'}}]);assert.deepEqual(moved.objects.find(o=>o.id==='window-room').transform,doc.objects.find(o=>o.id==='window-room').transform);
});
test('R10 normalization is copied, idempotent and JSON round-trips',()=>{
 const raw=scene(),before=structuredClone(raw),normalized=requireScene(raw);assert.deepEqual(raw,before);assert.deepEqual(requireScene(normalized),normalized);assert.deepEqual(requireScene(serializeScene(normalized)),normalized);
});
test('R12 stable seed fixtures and prototype-compatible LCG',()=>{
 assert.equal(createRandom(317021).getState(),317021);assert.equal(createRandom(0).random(),1013904223/4294967296);
 assert.equal(deriveSeed(317021,'north-right'),1921598433);
 assert.notEqual(deriveSeed(317021,'north-right'),deriveSeed(317021,'north-left'));
});
test('R27 structured diagnostics carry object and path context',()=>{const doc=scene();doc.objects[0].params.floors=-1;const r=validateScene(doc);assert(r.errors.some(e=>e.objectId==='north-right'&&e.path.includes('/params/floors')));});
test('F1 R02 dimension-driven construction rejects oversized shelters and bounds integer loops',async()=>{
 const {execFileSync}=await import('node:child_process');
 const {shelterGenerator,buildingGenerator}=await import('../../src/definitions/generators.js');
 const {createRandom}=await import('../../src/engine/random.js');
 const doc=scene();doc.objects.push({id:'shelter',type:'structure.shelter',typeVersion:1,parentId:null,transform:{position:[0,0,0],rotation:[0,0,0],scale:1},params:{width:1e20}});
 let result=validateScene(doc);assert.equal(result.valid,false);assert(result.errors.some(e=>e.objectId==='shelter'&&e.path.endsWith('/params/width')));
 for(const width of [201,1e8,Number.MAX_VALUE]){doc.objects.at(-1).params.width=width;assert.equal(validateScene(doc).valid,false);}
 const material=new Proxy({},{get:(_t,k)=>k});let parts=0;const batch={box:()=>{parts++;},local:(_x,_z,_r,fn)=>fn()};
 for(const [width,expected] of [[3,9],[11,19],[39,58],[200,271]]){parts=0;shelterGenerator({width},{batch,m:material});assert.equal(parts,expected);}
 parts=0;buildingGenerator({width:200,depth:50,floors:40},{batch,m:material,...createRandom(0)});assert(parts>0&&parts<200000);
 // A child-process watchdog makes a termination regression a test failure instead of a hung suite.
 const code=`import {shelterGenerator} from './src/definitions/generators.js';let count=0;try{shelterGenerator({width:1e20},{batch:{box(){count++}},m:{}});process.exit(1);}catch(error){if(!(error instanceof RangeError)||count!==0)process.exit(2);}`;
 execFileSync(process.execPath,['--input-type=module','-e',code],{cwd:new URL('../../',import.meta.url),timeout:2000});
});
test('F3 R02 finite shader arithmetic envelope validates every environment numeric input',()=>{
 const keys=['exposure','hemisphereIntensity','ambientIntensity','directionalIntensity','fogDensity'];
 for(const key of keys){
  for(const value of [1e100,Number.MAX_VALUE])check(d=>d.environment.overrides[key]=value,'INVALID_PARAMS');
  const d=scene();d.environment.overrides[key]=key==='fogDensity'?1:65536;assert.equal(validateScene(d).valid,true);
  check(d=>d.environment.overrides[key]=key==='fogDensity'?1.001:65537,'INVALID_PARAMS');
 }
 // Bound the ACES quadratic intermediates for the supported broad illumination.
 const energy=Math.fround(Math.fround(3*65536)*Math.fround(65536/.6));assert(Number.isFinite(Math.fround(energy*energy*16)));
});
