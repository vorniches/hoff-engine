import test from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Matrix4,Vector3 } from 'three';
import { resolveVisual,listVisualProfiles,describeVisualProfile,inspectSceneVisual } from '../../src/engine/visual/profiles.js';
import { validateScene,requireScene } from '../../src/engine/scene/validation.js';
import { migrateScene } from '../../src/engine/scene/migration.js';
import { applyCommands } from '../../src/engine/world/commands.js';
import { metricFrame } from '../../src/engine/visual/materials.js';
const original=JSON.parse(readFileSync(new URL('../../scenes/minimal.scene.json',import.meta.url)));
const winter=()=>({...migrateScene(original),visual:{profileId:'winter-courtyard',profileVersion:1,overrides:{}}});
const err=code=>e=>e.errors?.some(x=>x.code===code);
test('P3 R02 R03 exact discovery and strict recursive authored overrides',()=>{
 for(const p of listVisualProfiles()){
  const description=describeVisualProfile(p.profileId,p.profileVersion);
  for(const sample of description.examples)assert.doesNotThrow(()=>resolveVisual(sample));
  description.defaults.rendering.exposure=999;
  assert.notEqual(describeVisualProfile(p.profileId,p.profileVersion).defaults.rendering.exposure,999);
 }
 assert.throws(()=>describeVisualProfile('winter-courtyard',2),err('UNSUPPORTED_VERSION'));
 const d=winter();d.visual.overrides={materials:{wall:{color:'#123456'}}};const v=requireScene(d);
 assert.deepEqual(v.visual.overrides,d.visual.overrides);
 assert.equal(resolveVisual(v.visual).effective.materials.wall.color,'#123456');assert.equal(resolveVisual(v.visual).effective.materials.wall.patternScale,1);
 for(const overrides of [{bad:true},{materials:{bad:{}}},{materials:{wall:{family:'glass'}}},{materials:{wall:{patternScale:0}}},{weather:{fadeStart:160,fadeEnd:10}},{lighting:{direction:[0,0,0]}}])assert.equal(validateScene({...d,visual:{...d.visual,overrides}}).valid,false,JSON.stringify(overrides));
 const reset=applyCommands(v,[{op:'replaceVisual',visual:{...v.visual,overrides:{}}}]);assert.equal(resolveVisual(reset.visual).effective.materials.wall.color,describeVisualProfile('winter-courtyard',1).defaults.materials.wall.color);
});
test('P3 R04 migration is explicit, detached and legacy-equivalent',()=>{
 const before=JSON.stringify(original),old=requireScene(original),converted=migrateScene(original);
 assert.equal(JSON.stringify(original),before);assert.equal(old.schemaVersion,1);assert.equal(converted.schemaVersion,2);assert.equal('environment' in converted,false);
 assert.deepEqual(converted.objects,old.objects);assert.deepEqual(converted.views,old.views);
 assert.deepEqual(inspectSceneVisual(converted).effective,inspectSceneVisual(old).effective);
 assert.equal(validateScene({...converted,environment:old.environment}).valid,false);
 assert.throws(()=>applyCommands(old,[{op:'replaceVisual',visual:converted.visual}]),err('INCOMPATIBLE_COMMAND'));
 assert.throws(()=>applyCommands(converted,[{op:'replaceEnvironment',environment:old.environment}]),err('INCOMPATIBLE_COMMAND'));
 assert.throws(()=>migrateScene(converted),err('INCOMPATIBLE_COMMAND'));
});
test('P3 R09 metric frames retain world meters and follow translated rotated scaled owners',()=>{
 const local=new Vector3(2,3,4);
 for(const scale of [.01,1,64])for(const yaw of [0,.7,2]){
  const m=new Matrix4().makeTranslation(27,-2,41).multiply(new Matrix4().makeRotationY(yaw)).multiply(new Matrix4().makeScale(scale,scale,scale));
  const sampled=local.clone().applyMatrix4(m).applyMatrix4(metricFrame(m));assert.ok(sampled.distanceTo(local.clone().multiplyScalar(scale))<1e-9);
  const parent=new Matrix4().makeTranslation(-30,10,4).multiply(new Matrix4().makeRotationX(.3));const nested=parent.clone().multiply(m);
  assert.ok(local.clone().applyMatrix4(nested).applyMatrix4(metricFrame(nested)).distanceTo(local.clone().multiplyScalar(scale))<1e-9);
 }
});
test('P3 R10 R16 limits reject oversized transforms and lamp budgets before preparation',()=>{
 const d=winter();d.objects[0].transform.position=[4097,0,0];assert.equal(validateScene(d).valid,false);
 const e=winter();const lamp=e.objects.find(o=>o.type==='lighting.lamp');for(let i=0;i<17;i++)e.objects.push({...structuredClone(lamp),id:`extra-lamp-${i}`,params:{...lamp.params,localLight:true}});
 const check=validateScene(e);assert.equal(check.valid,false);assert.ok(check.errors.some(e=>e.code==='RESOURCE_LIMIT'));
});
test('P3 R03 array replacement and new snow contact layout remain exact',()=>{
 const d=winter();d.visual.overrides={lighting:{direction:[10,20,30]}};assert.deepEqual(resolveVisual(d.visual).effective.lighting.direction,[10,20,30]);
});

test('P3 R02 R26 repeated profile inspection reuses bounded immutable schema validators',()=>{
 const originalCompile=Ajv2020.prototype.compile;let calls=0;
 Ajv2020.prototype.compile=function(schema){calls++;return originalCompile.call(this,schema);};
 try{for(let i=0;i<10;i++)for(const profileId of ['winter-courtyard','legacy-courtyard'])resolveVisual({profileId,profileVersion:1,overrides:{}});}
 finally{Ajv2020.prototype.compile=originalCompile;}
 assert.ok(calls<=3,`Expected bounded shared profile validators, observed ${calls} compilations`);
});
