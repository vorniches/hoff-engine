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
