import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { actorSocket, applyPose, createActor, solveArm, soleWorld, solveLeg } from '../../src/story/actors.js';

test('a rotated palm reaches its contact point and releases back to the authored pose', () => {
  const actor = createActor({ id: 'typist' });
  actor.root.position.set(2, .4, -1);
  actor.root.rotation.y = 1.4;
  const rest = { from: 'type', to: 'type', blend: 1 };
  applyPose(actor, rest);

  for (const [side, x] of [['L', -.14], ['R', .14]]) {
    const point = actor.torso.localToWorld(new THREE.Vector3(x, .23, .28));
    const palm = actor.root.getWorldQuaternion(new THREE.Quaternion())
      .multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI/2));
    solveArm(actor, side, point, 1, palm);
    assert.ok(actorSocket(actor, 'hand' + side).distanceTo(point) < 1e-6);
    const actual = actor.arms[side].hand.getWorldQuaternion(new THREE.Quaternion());
    assert.ok(actual.angleTo(palm) < 1e-6);
  }
  applyPose(actor, rest);
  for (const arm of Object.values(actor.arms)) {
    assert.ok(arm.wrist.quaternion.angleTo(new THREE.Quaternion()) < 1e-6);
  }
});

test('a planted sole reaches the step when the shin rotates', () => {
  const actor = createActor({ id: 'walker' });
  applyPose(actor, { from: 'sit', to: 'sit', blend: 1 });
  const target = actor.hips.localToWorld(new THREE.Vector3(.1, -.51, .34));
  solveLeg(actor, 'R', target);
  assert.ok(soleWorld(actor, 'R').distanceTo(target) < 1e-6);
});

test('standalone factory reproduces a seeded actor and gives authored faces and builds independent geometry', async () => {
  const { createActor } = await import('hoff-engine/actors');
  const make = (id, options) => createActor({ id, appearance: { seed: 'street', ...options } });
  const first = make('one', {}), repeat = make('two', {});
  const lean = make('three', { build: 'lean', face: 'round', outfit: 'workshirt' });
  const heavy = make('four', { build: 'heavy', face: 'round', outfit: 'workshirt' });
  const otherFace = make('five', { build: 'lean', face: 'lined', outfit: 'workshirt' });
  const geometryOf = (actor, attribute) => Array.from(actor.faceMesh.geometry.attributes[attribute].array);
  assert.deepEqual(geometryOf(first,'position'),geometryOf(repeat,'position'));
  assert.deepEqual(geometryOf(first,'uv'),geometryOf(repeat,'uv'));
  assert.equal(first.faceMesh.material.color.getHex(),repeat.faceMesh.material.color.getHex());
  assert.deepEqual(geometryOf(lean,'position'),geometryOf(heavy,'position'));
  assert.deepEqual(geometryOf(lean,'uv'),geometryOf(heavy,'uv'));
  assert.ok(heavy.arms.R.shoulder.position.x > lean.arms.R.shoulder.position.x);
  assert.notDeepEqual(geometryOf(lean,'position'),geometryOf(otherFace,'position'));
  assert.notDeepEqual(geometryOf(lean,'uv'),geometryOf(otherFace,'uv'));
  assert.throws(() => make('bad', { face: 'missing' }), /Unknown actor face/);
  for (const actor of [first,repeat,lean,heavy,otherFace]) actor.dispose();
});

test('disposing an actor releases its geometry and materials once and keeps the shared atlas alive', async () => {
  const { createActor } = await import('hoff-engine/actors');
  const a = createActor({ id: 'a' }), b = createActor({ id: 'b' });
  const atlas = a.faceMesh.material.map;
  assert.equal(b.faceMesh.material.map,atlas);
  assert.notEqual(a.faceMesh.material,b.faceMesh.material);
  const scene = new THREE.Scene();
  scene.add(a.root,b.root);
  let geometries = 0, materials = 0, textures = 0;
  a.faceMesh.geometry.addEventListener('dispose',() => geometries++);
  a.faceMesh.material.addEventListener('dispose',() => materials++);
  const onDispose = () => textures++;
  atlas.addEventListener('dispose',onDispose);
  a.dispose(); a.dispose();
  assert.deepEqual([geometries,materials,textures],[1,1,0]);
  assert.deepEqual(scene.children,[b.root]);
  atlas.removeEventListener('dispose',onDispose);
  b.dispose();
});

test('planted walking holds each support point through a turn and repeated seeks', async () => {
  const { createTimeline } = await import('../../src/story/build.js');
  const { SurfaceMap } = await import('../../src/story/surfaces.js');
  const actor=createActor({id:'reader'});
  const actions={reader:[
    {do:'place',p:[0,0],ry:Math.PI},
    {do:'walk',to:[1.8,0],speed:1,planted:true},
  ]};
  const timeline=createTimeline({actions,duration:2,camera:[{t:0,from:{p:[0,2,2],l:[0,1,0]}}]},
    {location:{anchors:{}},actors:{reader:actor},props:{},surfaces:new SurfaceMap()});
  const sample=(t,side)=>{
    timeline.evaluate(t);
    return soleWorld(actor,side);
  };
  const {buildCueSheet}=await import('../../src/story/sound.js');
  const landings=buildCueSheet(timeline).events.filter(e=>e.sound==='footstep');
  assert.equal(landings.length,5);
  for(let i=0;i<5;i++){
    const side=i%2===0?'R':'L';
    const at=f=>(i+f)*1.8/5;
    assert.ok(Math.abs(landings[i].t-at(1))<1e-8);
    const expected=sample(at(.12),side);
    for(const f of [.86,.31,.64,.12]){
      sample(1.95,side);
      const position=sample(at(f),side);
      assert.ok(position.distanceTo(expected)<1e-6);
      assert.ok(Math.abs(position.y)<1e-6);
    }
  }
  assert.ok(sample(.18,'L').y>.04);
  actor.dispose();
});

test('facepalm lifts smoothly and rests the open palm against the brow, seated and standing',()=>{
  const actor=createActor({id:'reader'});
  actor.root.rotation.y=1.3;
  const arm=actor.arms.R;
  for(const [from,to] of [['stand','facepalm'],['sit','sitFacepalm']]){
    let previous;
    for(let frame=0;frame<=100;frame++){
      applyPose(actor,{from,to,blend:frame/100,time:0});
      const orientation=arm.hand.getWorldQuaternion(new THREE.Quaternion());
      if(previous)assert.ok(previous.angleTo(orientation)<.10,'no wrist flip during the lift');
      previous=orientation;
    }
    const head=actor.head.getWorldQuaternion(new THREE.Quaternion());
    const local=head.invert().multiply(previous);
    assert.ok(new THREE.Vector3(0,0,-1).applyQuaternion(local).z<-.9,'palm faces skin');
    assert.ok(new THREE.Vector3(0,-1,0).applyQuaternion(local).y>.7,'fingers point toward the hairline');
    const palm=actor.head.worldToLocal(actorSocket(actor,'handR'));
    assert.ok(palm.y>.02&&palm.y<.09&&palm.z>.10&&palm.z<.14,'contact at the brow');
    assert.ok(arm.elbow.getWorldPosition(new THREE.Vector3()).y<arm.wrist.getWorldPosition(new THREE.Vector3()).y);
    applyPose(actor,{from:to,to:from,blend:1,time:0});
    assert.ok(arm.wrist.quaternion.angleTo(new THREE.Quaternion())<1e-6);
  }
  actor.dispose();
});

test('a close or backward grip respects the elbow, wrist and shoulder stops',()=>{
  const actor=createActor({id:'carrier'});
  for(const [side,sign] of [['L',-1],['R',1]]){
    const arm=actor.arms[side];
    for(const offset of [[.01,0,0],[0,-.02,-.58]]){
      applyPose(actor,{from:'carryWalk',to:'carryWalk',blend:1});
      const target=actor.torso.localToWorld(arm.shoulder.position.clone().add(new THREE.Vector3(...offset)));
      const palm=new THREE.Quaternion().setFromEuler(new THREE.Euler(2.4,-1.7,.9));
      solveArm(actor,side,target,1,palm);
      const upper=new THREE.Vector3(0,-1,0).applyQuaternion(arm.shoulder.quaternion);
      assert.ok(upper.z>=-.800001 && upper.x*sign>=-.770001);
      assert.ok(Math.abs(arm.elbow.rotation.x)<=2.680001);
      assert.ok(arm.wrist.quaternion.angleTo(new THREE.Quaternion())<=1.480001);
    }
  }
});
